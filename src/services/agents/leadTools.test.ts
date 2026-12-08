import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AgentScope } from "../../security/agentScope";

const LEAD = "11111111-2222-3333-4444-555555555555";
const CONNECTION = "99999999-8888-7777-6666-555555555555";
const state = {
  lead: null as null | { id: string; ownerUserId?: string; title: string; stage?: string; status?: string },
  stops: [] as Array<{ org: string; lead: string; reason: string }>,
  leadPatches: [] as Array<Record<string, unknown>>,
  audits: [] as Array<Record<string, unknown>>,
  searches: [] as Array<{ org: string; term: string; owner?: string }>,
  upserts: [] as Array<{ org: string; owner?: string; input: Record<string, unknown> }>,
  conversations: [] as Array<{ org: string; connection: string | null; input: Record<string, unknown> }>,
  duplicate: false,
  /** For a duplicate: the lead and direction it was first stored with; defaults to the request's own. */
  stored: null as { leadId: string; direction: string } | null,
};

vi.mock("../../repositories/leadContextRepository", () => ({
  getContextLead: async (_org: string, id: string) => (state.lead && state.lead.id === id ? state.lead : null),
  loadLeadContext: async (_org: string, id: string) => (state.lead && state.lead.id === id
    ? { lead: state.lead, timeline: [{ kind: "conversation", at: "2026-11-16T09:00:00Z", summary: "Asked for a demo" }] } : null),
  searchContextLeads: async (org: string, term: string, owner?: string) => {
    state.searches.push({ org, term, owner });
    return state.lead ? [{ ...state.lead, stage: "new", status: "open", updatedAt: "2026-11-16T09:00:00Z" }] : [];
  },
  upsertAgentLead: async (org: string, owner: string | undefined, input: Record<string, unknown>) => {
    state.upserts.push({ org, owner, input });
    return { lead: { id: LEAD, stage: "new", status: "open" }, created: true, changed: [] };
  },
  recordConversation: async (org: string, connection: string | null, input: Record<string, unknown>) => {
    state.conversations.push({ org, connection, input });
    if (!state.duplicate) return { id: "c-new", duplicate: false };
    return { id: "c-old", duplicate: true, stored: state.stored ?? { leadId: String(input.leadId), direction: String(input.direction) } };
  },
}));

const moveState = { active: 1, dbStage: "new" };

vi.mock("../../repositories/replyRepository", () => ({
  // Like the database: only active enrollments stop, and the stage moves only from the stage it is at.
  stopActiveEnrollments: async (org: string, lead: string, reason: string) => {
    state.stops.push({ org, lead, reason });
    const stopped = moveState.active;
    moveState.active = 0;
    return stopped;
  },
  moveLeadStageIf: async (_org: string, _lead: string, from: string, to: string) => {
    if (moveState.dbStage !== from) return false;
    moveState.dbStage = to;
    state.leadPatches.push({ stage: to });
    return true;
  },
  recordSystemAudit: async (_org: string, entry: Record<string, unknown>) => { state.audits.push(entry); },
}));

import { getAgentTool } from "./toolRegistry";

const stillScope: AgentScope = {
  organizationId: "org-1", agentConnectionId: CONNECTION, provider: "anthropic",
  capabilities: ["get_lead_context", "search_leads", "upsert_lead", "log_conversation"], issuedByUserId: "u-admin", issuedByRole: "Organization Admin",
};
const copilot = (role: string, userId = "u-emp"): AgentScope => ({
  organizationId: "org-1", agentConnectionId: `inapp:${userId}`, provider: "axxess_copilot_inapp",
  capabilities: ["get_lead_context", "search_leads"], issuedByUserId: userId, issuedByRole: role,
});
const call = (name: string, scope: AgentScope, args: Record<string, unknown>) => getAgentTool(name)!.handler(scope, args);
const body = (result: { content: Array<{ text: string }> }) => JSON.parse(result.content[0].text);

describe("lead context tools", () => {
  beforeEach(() => {
    state.lead = { id: LEAD, ownerUserId: "u-owner", title: "Acme - Asha" };
    state.stops = [];
    state.leadPatches = [];
    state.audits = [];
    moveState.active = 1; moveState.dbStage = "new";
    state.searches.length = 0; state.upserts.length = 0; state.conversations.length = 0; state.duplicate = false; state.stored = null;
  });

  it("are auto tools, each behind its own capability", () => {
    for (const name of ["get_lead_context", "search_leads", "upsert_lead", "log_conversation"]) {
      expect(getAgentTool(name)?.criticality).toBe("auto");
      expect(getAgentTool(name)?.requiredCapability).toBe(name);
    }
  });

  it("get_lead_context returns the lead and timeline, and refuses bad or unknown ids", async () => {
    expect(body(await call("get_lead_context", stillScope, { leadId: LEAD }))).toEqual(expect.objectContaining({ lead: expect.objectContaining({ id: LEAD }) }));
    expect((await call("get_lead_context", stillScope, { leadId: "l1" })).isError).toBe(true);
    state.lead = null;
    expect((await call("get_lead_context", stillScope, { leadId: LEAD })).isError).toBe(true);
  });

  it("the copilot shows an Employee only their own leads; a Manager sees every lead", async () => {
    expect((await call("get_lead_context", copilot("Employee"), { leadId: LEAD })).isError).toBe(true);
    expect((await call("get_lead_context", copilot("Employee", "u-owner"), { leadId: LEAD })).isError).toBeFalsy();
    expect((await call("get_lead_context", copilot("Manager"), { leadId: LEAD })).isError).toBeFalsy();

    await call("search_leads", copilot("Employee"), { query: "acme" });
    await call("search_leads", copilot("Manager"), { query: "acme" });
    await call("search_leads", stillScope, { query: "acme" });
    expect(state.searches).toEqual([
      { org: "org-1", term: "acme", owner: "u-emp" },
      { org: "org-1", term: "acme", owner: undefined },
      { org: "org-1", term: "acme", owner: undefined },
    ]);
  });

  it("search_leads needs at least 2 characters", async () => {
    expect((await call("search_leads", stillScope, { query: "a" })).isError).toBe(true);
    expect(state.searches).toEqual([]);
  });

  it("upsert_lead validates first, then creates under the key issuer as owner", async () => {
    expect((await call("upsert_lead", stillScope, { email: "asha@acme.in", source: "callismatic_inbound_call", stage: "won" })).isError).toBe(true);
    expect(state.upserts).toEqual([]);
    const result = body(await call("upsert_lead", stillScope, { phoneE164: "+971501234567", source: "callismatic_inbound_call", contactName: "Omar" }));
    expect(result).toEqual({ leadId: LEAD, created: true, changed: [], stage: "new", status: "open" });
    expect(state.upserts).toEqual([{ org: "org-1", owner: "u-admin", input: expect.objectContaining({ phoneE164: "+971501234567", source: "callismatic_inbound_call" }) }]);
  });

  it("log_conversation needs a lead in the organization and reports a repeat as a duplicate", async () => {
    const args = { leadId: LEAD, channel: "voice", direction: "inbound", source: "callismatic", externalId: "call-42", summary: "Wants pricing." };
    expect(body(await call("log_conversation", stillScope, args))).toEqual({ leadId: LEAD, conversationId: "c-new", duplicate: false, applied: ["stopped_1_enrollments"] });
    expect(state.conversations[0]).toEqual({ org: "org-1", connection: CONNECTION, input: expect.objectContaining({ externalId: "call-42" }) });
    state.duplicate = true;
    expect(body(await call("log_conversation", stillScope, args)).duplicate).toBe(true);
    state.lead = null;
    expect((await call("log_conversation", stillScope, args)).isError).toBe(true);
    expect((await call("log_conversation", stillScope, { ...args, channel: "fax" })).isError).toBe(true);
  });
  it("an inbound conversation stops the cold sequence and moves a new lead to qualifying, once", async () => {
    state.lead = { id: LEAD, ownerUserId: "u-owner", title: "Acme - Asha", stage: "new" };
    const args = { leadId: LEAD, channel: "whatsapp", direction: "inbound", source: "omnidamus", externalId: "omnidamus:e1", summary: "Booked a demo." };
    expect(body(await call("log_conversation", stillScope, args)).applied).toEqual(["stopped_1_enrollments", "stage_qualifying"]);
    expect(state.stops).toEqual([{ org: "org-1", lead: LEAD, reason: "conversation_omnidamus" }]);
    expect(state.leadPatches).toEqual([{ stage: "qualifying" }]);
    expect(state.audits[0]).toMatchObject({ action: "crm.lead.updated", resourceId: LEAD, metadata: { via: "conversation", source: "omnidamus" } });
    // A repeat of the same delivery changes nothing: the effects only act on what is still to do.
    state.duplicate = true;
    state.lead = { ...state.lead, stage: "qualifying" };
    expect(body(await call("log_conversation", stillScope, args)).applied).toEqual([]);
    expect(state.leadPatches).toHaveLength(1);
    expect(state.audits).toHaveLength(1);
  });

  it("a retry after a failure between the insert and its effects finishes the effects", async () => {
    state.lead = { id: LEAD, ownerUserId: "u-owner", title: "Acme - Asha", stage: "new" };
    state.duplicate = true; // the first attempt stored the conversation, then failed
    const args = { leadId: LEAD, channel: "sms", direction: "inbound", source: "omnidamus", externalId: "omnidamus:e2", summary: "Call me." };
    expect(body(await call("log_conversation", stillScope, args)).applied).toEqual(["stopped_1_enrollments", "stage_qualifying"]);
  });

  it("does not move a lead a person moved on after it was read, and audits no change", async () => {
    state.lead = { id: LEAD, ownerUserId: "u-owner", title: "Acme - Asha", stage: "new" };
    moveState.dbStage = "proposal";
    const args = { leadId: LEAD, channel: "sms", direction: "inbound", source: "omnidamus", externalId: "omnidamus:e3", summary: "Yes." };
    expect(body(await call("log_conversation", stillScope, args)).applied).toEqual(["stopped_1_enrollments"]);
    expect(moveState.dbStage).toBe("proposal");
    expect(state.audits).toEqual([]);
  });

  it("refuses an externalId already stored for another lead or direction, and changes nothing", async () => {
    state.lead = { id: LEAD, ownerUserId: "u-owner", title: "Acme - Asha", stage: "new" };
    const args = { leadId: LEAD, channel: "voice", direction: "inbound", source: "callismatic", externalId: "call-42", summary: "Call me back." };
    state.duplicate = true;
    state.stored = { leadId: "00000000-0000-4000-8000-0000000000ff", direction: "inbound" };
    expect((await call("log_conversation", stillScope, args)).isError).toBe(true);
    state.stored = { leadId: LEAD, direction: "outbound" };
    expect((await call("log_conversation", stillScope, args)).isError).toBe(true);
    expect(state.stops).toEqual([]);
    expect(state.leadPatches).toEqual([]);
  });

  it("a closed lead still at new keeps its stage on an inbound conversation", async () => {
    state.lead = { id: LEAD, ownerUserId: "u-owner", title: "Acme - Asha", stage: "new", status: "lost" };
    const args = { leadId: LEAD, channel: "sms", direction: "inbound", source: "omnidamus", externalId: "omnidamus:e9", summary: "Stop." };
    expect(body(await call("log_conversation", stillScope, args)).applied).toEqual(["stopped_1_enrollments"]);
    expect(state.leadPatches).toEqual([]);
  });

  it("an outbound conversation or a lead past new changes no stage and stops nothing outbound", async () => {
    state.lead = { id: LEAD, ownerUserId: "u-owner", title: "Acme - Asha", stage: "proposal" };
    const args = { leadId: LEAD, channel: "voice", direction: "outbound", source: "callismatic", externalId: "call-9", summary: "No answer." };
    expect(body(await call("log_conversation", stillScope, args)).applied).toEqual([]);
    expect(body(await call("log_conversation", stillScope, { ...args, direction: "inbound", externalId: "call-10" })).applied).toEqual(["stopped_1_enrollments"]);
    expect(state.leadPatches).toEqual([]);
  });
});
