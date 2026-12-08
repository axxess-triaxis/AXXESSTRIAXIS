import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WorkLead } from "../../../repositories/leadWorkRepository";
import { DEFAULT_AGENT_SETTINGS, type AgentSettings } from "../../../services/stack/agentSettings";
import { BRIEF_HEADER } from "../../../services/crm/leadBrief";

type Session = { user: { id: string; organizationId: string; role: string } };
const state = { session: null as Session | null, start: { ok: true } as { ok: true } | { ok: false; reason: string }, configured: true };
const calls = {
  recorded: [] as Array<Record<string, unknown>>,
  statuses: [] as Array<Record<string, unknown>>,
  started: [] as Array<Record<string, unknown>>,
  created: [] as string[],
};
let leads: WorkLead[] = [];
let settings: AgentSettings = { ...DEFAULT_AGENT_SETTINGS, callismaticEnabled: true };
const registered = () => { settings = { ...settings, dltIndiaRegistered: true, counselSignedOff: true }; };
let suppressedAi = new Set<string>();

const lead = (over: Partial<WorkLead> = {}): WorkLead => ({
  id: "l1", title: "Acme - Asha", phoneE164: "+919876543210", country: "IN", consentBasis: "opt_in", stage: "new", status: "open",
  ownerUserId: "emp", registryStatus: "unchecked", registryCheckedAt: null, ...over,
});

vi.mock("../../../auth/serverSession", () => ({ getServerAuthSession: async () => state.session }));
vi.mock("../../../repositories/supabaseEnterpriseRepositories", () => ({
  tenantScopeFromUser: (u: Session["user"]) => ({ userId: u.id, organizationId: u.organizationId, role: u.role }),
}));
vi.mock("../../../services/audit/auditEvents", () => ({ recordDeniedAttempt: async () => undefined }));
vi.mock("../../../repositories/leadWorkRepository", async (original) => ({
  isOwnLead: (await original<typeof import("../../../repositories/leadWorkRepository")>()).isOwnLead,
  getLead: async (_s: unknown, id: string) => leads.find((l) => l.id === id) ?? null,
  loadCallContext: async () => ({ suppressed: new Set<string>(), suppressedAi, attemptsByLead: new Map() }),
  recordCall: async (_s: unknown, c: Record<string, unknown>) => { calls.recorded.push(c); },
}));
vi.mock("../../../repositories/agentCallRepository", () => ({
  createAgentCallJob: async (_s: unknown, leadId: string) => { calls.created.push(leadId); return { id: "job-1", leadId, status: "queued" }; },
  setAgentCallJobStatus: async (_s: unknown, jobId: string, change: Record<string, unknown>) => { calls.statuses.push({ jobId, ...change }); },
  latestAgentCallJobs: async () => new Map([["l1", { id: "job-1", leadId: "l1", status: "completed", outcome: "interested" }]]),
}));
const history = { mode: "ready" as "ready" | "hang" | "reassign" };
vi.mock("../../../repositories/leadContextRepository", () => ({
  loadLeadContext: async (_org: string, id: string) => {
    if (history.mode === "hang") return new Promise(() => undefined);
    // A senior reassigns the lead away from the caller while its history is being read.
    if (history.mode === "reassign") leads = leads.map((l) => (l.id === id ? { ...l, ownerUserId: "other" } : l));
    return id === "l1"
      ? { lead: { id }, timeline: [{ kind: "milestone", at: "2026-11-14T09:00:00Z", milestone: "meeting_booked", note: "Demo Tue" }] }
      : null;
  },
}));

vi.mock("../../../repositories/orgAgentSettingsRepository", () => ({
  loadAgentSettings: async () => settings,
  getOrganizationName: async () => "Sharma Realty",
}));
vi.mock("../../../services/outbound/callismaticClient", () => ({
  isCallismaticConfigured: () => state.configured,
  startAgentCall: async (r: Record<string, unknown>) => { calls.started.push(r); return state.start; },
}));

import { GET, POST } from "./leads/[id]/agent-calls/route";

const as = (role: string, id = role === "Employee" ? "emp" : "mgr") => { state.session = { user: { id, organizationId: "org-1", role } }; };
const params = (id: string) => ({ params: Promise.resolve({ id }) });
const req = () => new Request("http://localhost/api/crm/leads/l1/agent-calls", { method: "POST" });
const TEN_IST = new Date("2026-11-13T04:30:00Z");

describe("agent call route", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(TEN_IST);
    leads = [lead(), lead({ id: "l2", ownerUserId: "other" })];
    suppressedAi = new Set();
    history.mode = "ready";
    state.start = { ok: true };
    state.configured = true;
    settings = { ...DEFAULT_AGENT_SETTINGS, callismaticEnabled: true };
    // org-1 is Triaxis's own organization in these tests: calls go out with Callismatic's defaults.
    vi.stubEnv("AXXESS_PLATFORM_OPERATOR_ORGANIZATION_ID", "org-1");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    for (const list of Object.values(calls)) list.length = 0;
  });

  it("refuses every agent call today: DLT and counsel sign-off are missing, and logs the refusal as voice_ai", async () => {
    as("Employee");
    const res = await POST(req(), params("l1"));
    expect(res.status).toBe(409);
    expect((await res.json()).reasons).toEqual(["dlt_registration_missing", "counsel_sign_off_missing"]);
    expect(calls.recorded).toEqual([expect.objectContaining({ leadId: "l1", decision: "refused", channel: "voice_ai" })]);
    expect(calls.created).toEqual([]);
    expect(calls.started).toEqual([]);
  });

  it("a history read that does not answer in time does not hold up the call; it goes without the brief", async () => {
    registered();
    as("Employee");
    history.mode = "hang";
    const res = await POST(req(), params("l1"));
    expect(res.status).toBe(202);
    expect(calls.started).toEqual([expect.objectContaining({ leadId: "l1", context: undefined })]);
  }, 10_000);

  it("does not send the lead's history if the caller lost sight of the lead while it was read", async () => {
    registered();
    as("Employee");
    history.mode = "reassign";
    const res = await POST(req(), params("l1"));
    expect(res.status).toBe(202);
    expect(calls.started).toEqual([expect.objectContaining({ leadId: "l1", context: undefined })]);
  });

  it("once registrations are recorded, starts the job and logs an allowed voice_ai attempt", async () => {
    registered();
    as("Employee");
    const res = await POST(req(), params("l1"));
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({ jobId: "job-1", status: "calling" });
    expect(calls.started).toEqual([expect.objectContaining({ jobId: "job-1", leadId: "l1", organizationId: "org-1", phoneE164: "+919876543210", country: "IN", context: `${BRIEF_HEADER}\n2026-11-14 meeting booked: "Demo Tue"` })]);
    expect(calls.recorded).toEqual([expect.objectContaining({ decision: "allowed", channel: "voice_ai", outcome: null })]);
    expect(calls.statuses).toEqual([{ jobId: "job-1", status: "calling" }]);
  });

  it("marks the job failed and logs no attempt when Callismatic cannot place the call", async () => {
    registered();
    state.start = { ok: false, reason: "provider_unavailable" };
    as("Manager");
    const res = await POST(req(), params("l1"));
    expect(res.status).toBe(502);
    expect((await res.json()).failureReason).toBe("provider_unavailable");
    expect(calls.statuses).toEqual([{ jobId: "job-1", status: "failed", failureReason: "provider_unavailable" }]);
    expect(calls.recorded).toEqual([]);
  });

  it("answers 503 without creating a job when Callismatic is not configured", async () => {
    registered();
    state.configured = false;
    as("Manager");
    const res = await POST(req(), params("l1"));
    expect(res.status).toBe(503);
    expect(calls.created).toEqual([]);
  });

  it("respects a voice_ai suppression", async () => {
    registered();
    suppressedAi = new Set(["+919876543210"]);
    as("Manager");
    const res = await POST(req(), params("l1"));
    expect(res.status).toBe(409);
    expect((await res.json()).reasons).toContain("suppressed");
  });

  it("hides another owner's lead from an Employee", async () => {
    as("Employee");
    expect((await POST(req(), params("l2"))).status).toBe(404);
    expect((await GET(req(), params("l2"))).status).toBe(404);
  });

  it("returns the latest job for a lead", async () => {
    as("Employee");
    const res = await GET(req(), params("l1"));
    expect((await res.json()).job).toEqual(expect.objectContaining({ id: "job-1", status: "completed", outcome: "interested" }));
  });

  // Customer-fireable stack, PR 5 (2026-11-20).
  it("refuses with the setup list, logging nothing, while Callismatic is off for the organization", async () => {
    registered();
    settings = { ...settings, callismaticEnabled: false };
    as("Manager");
    const res = await POST(req(), params("l1"));
    expect(res.status).toBe(409);
    expect((await res.json()).setup).toEqual(["callismatic_off"]);
    expect(calls.recorded).toEqual([]);
    expect(calls.created).toEqual([]);
  });

  it("a customer organization must have its caller ID and call purpose before anything is logged", async () => {
    vi.stubEnv("AXXESS_PLATFORM_OPERATOR_ORGANIZATION_ID", "org-triaxis");
    registered();
    as("Manager");
    const res = await POST(req(), params("l1"));
    expect(res.status).toBe(409);
    expect((await res.json()).setup).toEqual(["caller_id_missing", "call_purpose_missing"]);
    expect(calls.recorded).toEqual([]);
  });

  it("a set-up customer organization calls from its own caller ID, as itself", async () => {
    vi.stubEnv("AXXESS_PLATFORM_OPERATOR_ORGANIZATION_ID", "org-triaxis");
    registered();
    settings = { ...settings, callerIdE164: "+919800000001", callPurpose: "Ask about the flat viewing." };
    as("Manager");
    const res = await POST(req(), params("l1"));
    expect(res.status).toBe(202);
    expect(calls.started).toEqual([expect.objectContaining({
      organizationId: "org-1",
      customer: { callerId: "+919800000001", organizationName: "Sharma Realty", callPurpose: "Ask about the flat viewing." },
    })]);
  });

  it("Triaxis's own calls carry no customer identity", async () => {
    registered();
    as("Manager");
    await POST(req(), params("l1"));
    expect(calls.started[0]).not.toHaveProperty("customer");
  });

  it("uses the organization's own registrations: UAE TDRA recorded does not open an Indian call", async () => {
    settings = { ...settings, tdraUaeRegistered: true, counselSignedOff: true };
    as("Manager");
    const res = await POST(req(), params("l1"));
    expect((await res.json()).reasons).toEqual(["dlt_registration_missing"]);
  });
});
