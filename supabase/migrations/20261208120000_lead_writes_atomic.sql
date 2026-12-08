-- Lead writes made atomic (PR #503 review, 2026-12-08).
--
-- 1. record_lead_milestone: the milestone insert, the stop of the lead's active outreach enrollments and
--    the forward stage move commit together or not at all. A client request id makes a retry a no-op,
--    so a failed or repeated request cannot count the same meeting twice in the funnel. A request id
--    reused for a different lead, kind or note is refused (conflict), never reported as logged. The stage move
--    is conditional on the stage the database holds at that moment, under a row lock, so a concurrent
--    edit is never moved backwards. The stage rule itself (which stages move, and to what) is passed in
--    by the server from src/services/outbound/leadMilestones.ts, so it is written down once.
-- 2. find_or_create_agent_lead: an agent's upsert of a new contact takes a transaction-scoped advisory
--    lock on the organization + email and organization + phone, looks again, and inserts only if no
--    lead has that email or phone. Two agents reporting the same new contact at once get one lead.
--    (Email locks are always taken before phone locks, so two calls cannot wait on each other.)
--    apply_agent_lead_patch fills an existing lead's blank email or phone under the same locks and
--    checks again that no other lead has that contact, so a fill and a creation cannot make two leads
--    with one contact. The whole patch applies only if the lead is unchanged since the agent read it.
-- 3. lead_milestone_counts: the funnel's meeting and trial counts as a database aggregate, so they are
--    not cut short by the API row limit.
-- All of them run as the service role only; no other role may execute them.

alter table public.lead_milestones add column if not exists request_id uuid;
create unique index if not exists lead_milestones_request_uidx
  on public.lead_milestones(organization_id, request_id) where request_id is not null;

create or replace function public.record_lead_milestone(
  p_organization_id uuid,
  p_lead_id uuid,
  p_kind text,
  p_occurred_at timestamptz,
  p_note text,
  p_recorded_by uuid,
  p_request_id uuid,
  p_from_stages text[],
  p_to_stage text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lead_id uuid;
  v_milestone_id uuid;
  v_stopped integer := 0;
  v_moved integer := 0;
begin
  -- Lock the lead row first: concurrent milestone logs on one lead run one after the other.
  select id into v_lead_id from public.crm_leads
    where id = p_lead_id and organization_id = p_organization_id
    for update;
  if v_lead_id is null then
    raise exception 'lead % not found in organization', p_lead_id using errcode = 'P0002';
  end if;

  insert into public.lead_milestones (organization_id, lead_id, kind, occurred_at, note, recorded_by, request_id)
    values (p_organization_id, p_lead_id, p_kind, p_occurred_at, p_note, p_recorded_by, p_request_id)
    on conflict (organization_id, request_id) where request_id is not null do nothing
    returning id into v_milestone_id;

  if v_milestone_id is null then
    -- The request id is taken. A retry of the same request: everything it did is already in place.
    -- A different draft under the same id: refuse it, so the caller never reports an event that was not stored.
    if exists (
      select 1 from public.lead_milestones
      where organization_id = p_organization_id and request_id = p_request_id
        and lead_id = p_lead_id and kind = p_kind and note is not distinct from p_note
    ) then
      return jsonb_build_object('duplicate', true, 'conflict', false, 'stopped_enrollments', 0, 'stage', null);
    end if;
    return jsonb_build_object('duplicate', false, 'conflict', true, 'stopped_enrollments', 0, 'stage', null);
  end if;

  update public.outreach_enrollments
    set status = 'stopped', next_send_at = null, stop_reasons = array['milestone_' || p_kind], updated_at = now()
    where organization_id = p_organization_id and lead_id = p_lead_id and status = 'active';
  get diagnostics v_stopped = row_count;

  if p_to_stage is not null then
    update public.crm_leads
      set stage = p_to_stage, updated_at = now()
      where id = p_lead_id and organization_id = p_organization_id
        and stage = any(p_from_stages) and status not in ('won', 'lost');
    get diagnostics v_moved = row_count;
  end if;

  return jsonb_build_object(
    'duplicate', false,
    'conflict', false,
    'stopped_enrollments', v_stopped,
    'stage', case when v_moved > 0 then p_to_stage else null end
  );
end;
$$;

create or replace function public.find_or_create_agent_lead(
  p_organization_id uuid,
  p_contact_email text,
  p_contact_phone_e164 text,
  p_lead jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if p_contact_email is null and p_contact_phone_e164 is null then
    raise exception 'an agent lead needs an email or a phone' using errcode = '22023';
  end if;
  if p_contact_email is not null then
    perform pg_advisory_xact_lock(hashtextextended('crm_lead_contact:' || p_organization_id || ':email:' || p_contact_email, 0));
  end if;
  if p_contact_phone_e164 is not null then
    perform pg_advisory_xact_lock(hashtextextended('crm_lead_contact:' || p_organization_id || ':phone:' || p_contact_phone_e164, 0));
  end if;

  select id into v_id from public.crm_leads
    where organization_id = p_organization_id
      and ((p_contact_email is not null and contact_email = p_contact_email)
        or (p_contact_phone_e164 is not null and contact_phone_e164 = p_contact_phone_e164))
    order by created_at asc
    limit 1;
  if v_id is not null then
    return jsonb_build_object('id', v_id, 'created', false);
  end if;

  insert into public.crm_leads (
    organization_id, title, organization_name, contact_name, contact_email, contact_phone_e164, country,
    stage, status, priority, source, owner_user_id, created_by
  ) values (
    p_organization_id,
    p_lead->>'title',
    p_lead->>'organization_name',
    p_lead->>'contact_name',
    p_contact_email,
    p_contact_phone_e164,
    p_lead->>'country',
    coalesce(p_lead->>'stage', 'new'),
    'open',
    'medium',
    p_lead->>'source',
    nullif(p_lead->>'owner_user_id', '')::uuid,
    nullif(p_lead->>'owner_user_id', '')::uuid
  ) returning id into v_id;
  return jsonb_build_object('id', v_id, 'created', true);
end;
$$;

create or replace function public.apply_agent_lead_patch(
  p_organization_id uuid,
  p_lead_id uuid,
  p_expected_updated_at timestamptz,
  p_patch jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_patch jsonb := p_patch;
  v_dropped text[] := array[]::text[];
  v_id uuid;
begin
  -- The same locks, in the same order, as find_or_create_agent_lead.
  if v_patch ? 'contact_email' then
    perform pg_advisory_xact_lock(hashtextextended('crm_lead_contact:' || p_organization_id || ':email:' || (v_patch->>'contact_email'), 0));
  end if;
  if v_patch ? 'contact_phone_e164' then
    perform pg_advisory_xact_lock(hashtextextended('crm_lead_contact:' || p_organization_id || ':phone:' || (v_patch->>'contact_phone_e164'), 0));
  end if;
  -- A contact another lead already holds is not copied onto this one.
  if v_patch ? 'contact_email' and exists (
    select 1 from public.crm_leads where organization_id = p_organization_id and id <> p_lead_id and contact_email = v_patch->>'contact_email'
  ) then
    v_patch := v_patch - 'contact_email';
    v_dropped := array_append(v_dropped, 'contact_email');
  end if;
  if v_patch ? 'contact_phone_e164' and exists (
    select 1 from public.crm_leads where organization_id = p_organization_id and id <> p_lead_id and contact_phone_e164 = v_patch->>'contact_phone_e164'
  ) then
    v_patch := v_patch - 'contact_phone_e164';
    v_dropped := array_append(v_dropped, 'contact_phone_e164');
  end if;

  update public.crm_leads c set
    contact_name = case when v_patch ? 'contact_name' then v_patch->>'contact_name' else c.contact_name end,
    organization_name = case when v_patch ? 'organization_name' then v_patch->>'organization_name' else c.organization_name end,
    country = case when v_patch ? 'country' then v_patch->>'country' else c.country end,
    contact_email = case when v_patch ? 'contact_email' then v_patch->>'contact_email' else c.contact_email end,
    contact_phone_e164 = case when v_patch ? 'contact_phone_e164' then v_patch->>'contact_phone_e164' else c.contact_phone_e164 end,
    stage = case when v_patch ? 'stage' then v_patch->>'stage' else c.stage end,
    updated_at = now()
  where c.id = p_lead_id and c.organization_id = p_organization_id and c.updated_at = p_expected_updated_at
  returning c.id into v_id;

  return jsonb_build_object('applied', v_id is not null, 'dropped', to_jsonb(v_dropped));
end;
$$;

create or replace function public.lead_milestone_counts(p_organization_id uuid, p_since timestamptz)
returns table (kind text, total bigint)
language sql
stable
security definer
set search_path = public
as $$
  select m.kind, count(*)::bigint
  from public.lead_milestones m
  where m.organization_id = p_organization_id and m.occurred_at >= p_since
  group by m.kind;
$$;

revoke all on function public.record_lead_milestone(uuid, uuid, text, timestamptz, text, uuid, uuid, text[], text) from public, anon, authenticated;
revoke all on function public.find_or_create_agent_lead(uuid, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.apply_agent_lead_patch(uuid, uuid, timestamptz, jsonb) from public, anon, authenticated;
revoke all on function public.lead_milestone_counts(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.record_lead_milestone(uuid, uuid, text, timestamptz, text, uuid, uuid, text[], text) to service_role;
grant execute on function public.find_or_create_agent_lead(uuid, text, text, jsonb) to service_role;
grant execute on function public.apply_agent_lead_patch(uuid, uuid, timestamptz, jsonb) to service_role;
grant execute on function public.lead_milestone_counts(uuid, timestamptz) to service_role;
