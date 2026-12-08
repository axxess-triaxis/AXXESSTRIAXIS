// Automation plan Phase 1 (2026-11-16): data access for the lead context layer. Service-role REST like
// leadWorkRepository.ts; organization_id always comes from the caller's scope (an agent connection's
// organization or a human's server-derived TenantScope), never from tool arguments.
import type { CrmLeadStage } from "../domain";
import type { ConversationInput, ExistingLeadFields, UpsertLeadInput } from "../services/crm/leadContext";
import { agentLeadPatch, leadTitleFor, MAX_SEARCH_RESULTS } from "../services/crm/leadContext";
import { loadLeadHistory, type HistoryEntry } from "./leadWorkRepository";
import { isSupabaseAdminConfigured, supabaseAdminRest } from "./supabaseAdmin";

type LeadRow = {
  id: string; title: string; organization_name: string | null; contact_name: string | null; contact_email: string | null;
  contact_phone_e164: string | null; country: string | null; consent_basis: string | null; stage: CrmLeadStage; status: string;
  owner_user_id: string | null; source: string | null; next_follow_up_at: string | null; created_at: string; updated_at: string;
};
const LEAD_SELECT = "id,title,organization_name,contact_name,contact_email,contact_phone_e164,country,consent_basis,stage,status,owner_user_id,source,next_follow_up_at,created_at,updated_at";

export type ContextLead = {
  id: string; title: string; organizationName?: string; contactName?: string; contactEmail?: string; contactPhoneE164?: string;
  country?: string; consentBasis?: string; stage: CrmLeadStage; status: string; ownerUserId?: string; source?: string;
  nextFollowUpAt?: string; createdAt: string; updatedAt: string;
};

export type ConversationEntry = {
  kind: "conversation"; at: string; channel: string; direction: string; source: string; summary: string; externalId: string | null;
};

export type LeadContext = { lead: ContextLead; timeline: Array<HistoryEntry | ConversationEntry> };

function toLead(row: LeadRow): ContextLead {
  return {
    id: row.id, title: row.title, organizationName: row.organization_name ?? undefined, contactName: row.contact_name ?? undefined,
    contactEmail: row.contact_email ?? undefined, contactPhoneE164: row.contact_phone_e164 ?? undefined, country: row.country ?? undefined,
    consentBasis: row.consent_basis ?? undefined, stage: row.stage, status: row.status, ownerUserId: row.owner_user_id ?? undefined,
    source: row.source ?? undefined, nextFollowUpAt: row.next_follow_up_at ?? undefined, createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

function existingFields(lead: ContextLead): ExistingLeadFields {
  return {
    contactName: lead.contactName, organizationName: lead.organizationName, country: lead.country,
    contactEmail: lead.contactEmail, contactPhoneE164: lead.contactPhoneE164, stage: lead.stage, status: lead.status,
  };
}

function ensureConfigured() {
  if (!isSupabaseAdminConfigured()) throw new Error("Lead context repository is not configured (Supabase admin credentials missing).");
}

export async function getContextLead(organizationId: string, leadId: string): Promise<ContextLead | null> {
  ensureConfigured();
  const rows = await supabaseAdminRest<LeadRow[]>("crm_leads", { query: new URLSearchParams({
    organization_id: `eq.${organizationId}`, id: `eq.${leadId}`, select: LEAD_SELECT,
  }) });
  return rows[0] ? toLead(rows[0]) : null;
}

/** Leads whose email or phone matches exactly, oldest first, so the original record wins. */
export async function findLeadsByContact(organizationId: string, contact: { email?: string; phoneE164?: string }): Promise<ContextLead[]> {
  ensureConfigured();
  const filters: string[] = [];
  if (contact.email) filters.push(`contact_email.eq."${contact.email}"`);
  if (contact.phoneE164) filters.push(`contact_phone_e164.eq."${contact.phoneE164}"`);
  if (!filters.length) return [];
  const rows = await supabaseAdminRest<LeadRow[]>("crm_leads", { query: new URLSearchParams({
    organization_id: `eq.${organizationId}`, or: `(${filters.join(",")})`, select: LEAD_SELECT, order: "created_at.asc", limit: "5",
  }) });
  return rows.map(toLead);
}

export async function searchContextLeads(organizationId: string, term: string, ownerUserId?: string): Promise<ContextLead[]> {
  ensureConfigured();
  const like = `"*${term}*"`;
  const query = new URLSearchParams({
    organization_id: `eq.${organizationId}`,
    or: `(title.ilike.${like},contact_name.ilike.${like},organization_name.ilike.${like},contact_email.ilike.${like},contact_phone_e164.ilike.${like})`,
    select: LEAD_SELECT, order: "updated_at.desc", limit: String(MAX_SEARCH_RESULTS),
  });
  if (ownerUserId) query.set("owner_user_id", `eq.${ownerUserId}`);
  return (await supabaseAdminRest<LeadRow[]>("crm_leads", { query })).map(toLead);
}

export type UpsertResult = { lead: ContextLead; created: boolean; changed: string[] };

/** How many times an agent's patch is recomputed when a person or another agent changed the lead meanwhile. */
const PATCH_ATTEMPTS = 3;

/**
 * Creates the lead if no lead has this email or phone, else fills blanks and moves it forward under the
 * agent rules in agentLeadPatch. A new lead is owned by the human who issued the agent's key.
 * Creation is serialised in the database per organization and contact (find_or_create_agent_lead), so
 * two agents reporting the same new contact at once get one lead. The patch (apply_agent_lead_patch) is
 * applied only if the lead is unchanged since it was read (updated_at); otherwise it is recomputed from
 * the current row, so an agent never overwrites a person's newer decision. A contact another lead
 * already holds is not copied onto this one.
 */
export async function upsertAgentLead(organizationId: string, ownerUserId: string | undefined, input: UpsertLeadInput): Promise<UpsertResult> {
  ensureConfigured();
  let [existing] = await findLeadsByContact(organizationId, input);
  if (!existing) {
    const outcome = await supabaseAdminRest<{ id: string; created: boolean }>("rpc/find_or_create_agent_lead", {
      method: "POST",
      body: {
        p_organization_id: organizationId,
        p_contact_email: input.email ?? null,
        p_contact_phone_e164: input.phoneE164 ?? null,
        p_lead: {
          title: leadTitleFor(input),
          organization_name: input.organizationName ?? null,
          contact_name: input.contactName ?? null,
          country: input.country ?? null,
          stage: input.stage ?? "new",
          source: input.source,
          owner_user_id: ownerUserId ?? null,
        },
      },
    });
    const lead = outcome?.id ? await getContextLead(organizationId, outcome.id) : null;
    if (!lead) throw new Error("Lead creation did not return a row.");
    if (outcome.created) return { lead, created: true, changed: [] };
    existing = lead; // Another agent created it a moment ago: update it like any existing lead.
  }

  for (let attempt = 0; attempt < PATCH_ATTEMPTS; attempt += 1) {
    const patch = agentLeadPatch(existingFields(existing), input);
    if (!Object.keys(patch).length) return { lead: existing, created: false, changed: [] };
    // Applied in the database under the same per-contact locks as creation: an email or phone that
    // another lead already holds is dropped, so a fill and a concurrent creation never make two leads
    // with one contact. The patch applies only if the lead is unchanged since it was read.
    const outcome = await supabaseAdminRest<{ applied: boolean; dropped: string[] }>("rpc/apply_agent_lead_patch", {
      method: "POST",
      body: { p_organization_id: organizationId, p_lead_id: existing.id, p_expected_updated_at: existing.updatedAt, p_patch: patch },
    });
    const current = await getContextLead(organizationId, existing.id);
    if (!current) throw new Error("The lead was removed while it was being updated.");
    if (outcome?.applied) {
      const dropped = new Set(outcome.dropped ?? []);
      return { lead: current, created: false, changed: Object.keys(patch).filter((key) => !dropped.has(key)) };
    }
    existing = current;
  }
  throw new Error("The lead kept changing while it was being updated; try again.");
}

export type RecordedConversation = {
  id: string | null; duplicate: boolean;
  /** For a duplicate: the lead and direction the conversation was first stored with. */
  stored?: { leadId: string; direction: string };
};

async function findConversation(organizationId: string, source: string, externalId: string) {
  const rows = await supabaseAdminRest<{ id: string; lead_id: string; direction: string }[]>("lead_conversations", { query: new URLSearchParams({
    organization_id: `eq.${organizationId}`, source: `eq.${source}`, external_id: `eq.${externalId}`, select: "id,lead_id,direction",
  }) });
  return rows[0] ? { id: rows[0].id, duplicate: true, stored: { leadId: rows[0].lead_id, direction: rows[0].direction } } : null;
}

/**
 * Appends one conversation; a repeat of the same (source, externalId) is reported, not stored twice,
 * together with the lead and direction it was stored with, so the caller can tell a retry from a
 * different conversation sent under a reused id.
 */
export async function recordConversation(organizationId: string, agentConnectionId: string | null, input: ConversationInput): Promise<RecordedConversation> {
  ensureConfigured();
  if (input.externalId) {
    const existing = await findConversation(organizationId, input.source, input.externalId);
    if (existing) return existing;
  }
  try {
    const rows = await supabaseAdminRest<{ id: string }[]>("lead_conversations", {
      method: "POST",
      query: new URLSearchParams({ select: "id" }),
      body: {
        organization_id: organizationId, lead_id: input.leadId, channel: input.channel, direction: input.direction, source: input.source,
        external_id: input.externalId ?? null, summary: input.summary, occurred_at: input.occurredAt,
        recorded_by_agent_connection_id: agentConnectionId,
      },
    });
    return { id: rows[0]?.id ?? null, duplicate: false };
  } catch (error) {
    // A concurrent request won the race to the unique index: report the row it stored.
    if (input.externalId && error instanceof Error && / 409 /.test(error.message)) {
      const stored = await findConversation(organizationId, input.source, input.externalId);
      if (stored) return stored;
    }
    throw error;
  }
}

export async function loadLeadContext(organizationId: string, leadId: string): Promise<LeadContext | null> {
  const lead = await getContextLead(organizationId, leadId);
  if (!lead) return null;
  const [history, conversations] = await Promise.all([
    // loadLeadHistory reads only the scope's organization; the role and user are not used for reads.
    loadLeadHistory({ organizationId, userId: lead.ownerUserId ?? organizationId, role: "Organization Admin" }, leadId),
    supabaseAdminRest<{ occurred_at: string; channel: string; direction: string; source: string; summary: string; external_id: string | null }[]>(
      "lead_conversations", { query: new URLSearchParams({
        organization_id: `eq.${organizationId}`, lead_id: `eq.${leadId}`,
        select: "occurred_at,channel,direction,source,summary,external_id", order: "occurred_at.desc", limit: "200",
      }) }),
  ]);
  const timeline: Array<HistoryEntry | ConversationEntry> = [
    ...history,
    ...conversations.map((c) => ({ kind: "conversation" as const, at: c.occurred_at, channel: c.channel, direction: c.direction, source: c.source, summary: c.summary, externalId: c.external_id })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  return { lead, timeline };
}
