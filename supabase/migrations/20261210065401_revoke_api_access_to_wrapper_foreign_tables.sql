-- Applied directly to the production database on 2026-12-10 and recorded here so the
-- repository's migration history matches the remote one (Supabase Preview check).
--
-- Foreign tables (Supabase Wrappers) in public were readable by anon and authenticated through the Data API,
-- and RLS cannot protect foreign tables. Revoke API-role access; service_role and postgres keep theirs.
do $$
declare t record;
begin
  for t in
    select c.oid::regclass as tbl
    from pg_foreign_table ft join pg_class c on c.oid = ft.ftrelid
    where c.relnamespace = 'public'::regnamespace
  loop
    execute format('revoke all on %s from anon, authenticated', t.tbl);
  end loop;
end $$;
