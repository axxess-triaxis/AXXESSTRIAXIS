import { afterEach, describe, expect, it, vi } from "vitest";

type Call = { table: string; options: { method?: string; query?: URLSearchParams; body?: Record<string, unknown> } };
const calls: Call[] = [];
let respond: (call: Call) => unknown = () => [];

vi.mock("./supabaseAdmin", () => ({
  isSupabaseAdminConfigured: () => true,
  supabaseAdminRest: async (table: string, options: Call["options"] = {}) => {
    const call = { table, options };
    calls.push(call);
    return respond(call);
  },
}));
vi.mock("./leadWorkRepository", () => ({ loadLeadHistory: async () => [] }));

import { upsertAgentLead } from "./leadContextRepository";

const ORG = "org-1";
const row = (over: Record<string, unknown> = {}) => ({
  id: "lead-1", title: "Acme - Asha", organization_name: "Acme", contact_name: null, contact_email: "asha@acme.in", contact_phone_e164: null,
  country: null, consent_basis: null, stage: "new", status: "open", owner_user_id: "u-owner", source: "omnidamus", next_follow_up_at: null,
  created_at: "2026-11-16T10:00:00+00:00", updated_at: "2026-11-16T10:00:00+00:00", ...over,
});
const isLookup = (c: Call) => c.table === "crm_leads" && (c.options.method ?? "GET") === "GET";

describe("upsertAgentLead", () => {
  afterEach(() => { calls.length = 0; respond = () => []; });

  it("creates a new contact through the locked database get-or-create", async () => {
    let created = false;
    respond = (c) => {
      if (c.table === "rpc/find_or_create_agent_lead") { created = true; return { id: "lead-1", created: true }; }
      if (isLookup(c)) return created ? [row()] : [];
      return [];
    };
    const result = await upsertAgentLead(ORG, "u-owner", { source: "omnidamus", email: "asha@acme.in", organizationName: "Acme" });
    expect(result).toMatchObject({ created: true, changed: [], lead: { id: "lead-1" } });
    const rpc = calls.find((c) => c.table === "rpc/find_or_create_agent_lead");
    expect(rpc?.options.body).toMatchObject({
      p_organization_id: ORG, p_contact_email: "asha@acme.in", p_contact_phone_e164: null,
      p_lead: { title: "Acme - asha@acme.in", organization_name: "Acme", stage: "new", source: "omnidamus", owner_user_id: "u-owner" },
    });
    expect(calls.some((c) => c.table === "crm_leads" && c.options.method === "POST")).toBe(false);
  });

  it("updates the lead another agent created a moment earlier instead of adding a second one", async () => {
    let step: "lookup" | "raced" | "patched" = "lookup";
    respond = (c) => {
      if (c.table === "rpc/find_or_create_agent_lead") { step = "raced"; return { id: "lead-1", created: false }; }
      if (c.table === "rpc/apply_agent_lead_patch") { step = "patched"; return { applied: true, dropped: [] }; }
      if (isLookup(c)) return step === "lookup" ? [] : [row(step === "patched" ? { contact_name: "Asha" } : {})];
      return [];
    };
    const result = await upsertAgentLead(ORG, "u-owner", { source: "callismatic", email: "asha@acme.in", contactName: "Asha" });
    expect(result).toMatchObject({ created: false, changed: ["contact_name"] });
  });

  it("patches only if the lead is unchanged since it was read, and recomputes from a person's newer edit", async () => {
    let patches = 0;
    respond = (c) => {
      if (isLookup(c)) return patches === 0 ? [row()] : [row({ stage: "won", status: "won", updated_at: "2026-11-16T10:05:00+00:00" })];
      if (c.table === "rpc/apply_agent_lead_patch") { patches += 1; return { applied: false, dropped: [] }; } // someone else saved first
      return [];
    };
    const result = await upsertAgentLead(ORG, undefined, { source: "omnidamus", email: "asha@acme.in", stage: "proposal" });
    const patch = calls.find((c) => c.table === "rpc/apply_agent_lead_patch");
    expect(patch?.options.body).toMatchObject({ p_lead_id: "lead-1", p_expected_updated_at: "2026-11-16T10:00:00+00:00", p_patch: { stage: "proposal" } });
    // The re-read lead is won: the agent changes nothing rather than moving it back to proposal.
    expect(result).toMatchObject({ created: false, changed: [], lead: { stage: "won" } });
    expect(patches).toBe(1);
    expect(calls.some((c) => c.table === "crm_leads" && c.options.method === "PATCH")).toBe(false);
  });

  it("does not report a contact the database refused because another lead already holds it", async () => {
    let patched = false;
    respond = (c) => {
      if (c.table === "rpc/apply_agent_lead_patch") { patched = true; return { applied: true, dropped: ["contact_phone_e164"] }; }
      if (isLookup(c)) return [row(patched ? { contact_name: "Asha" } : {})];
      return [];
    };
    const result = await upsertAgentLead(ORG, undefined, { source: "omnidamus", email: "asha@acme.in", phoneE164: "+919800000000", contactName: "Asha" });
    const patch = calls.find((c) => c.table === "rpc/apply_agent_lead_patch");
    expect(patch?.options.body?.p_patch).toEqual({ contact_name: "Asha", contact_phone_e164: "+919800000000" });
    expect(result).toMatchObject({ created: false, changed: ["contact_name"] });
  });
});
