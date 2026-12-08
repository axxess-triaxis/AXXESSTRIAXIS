import { afterEach, describe, expect, it, vi } from "vitest";

type Call = { table: string; options: { method?: string; query?: URLSearchParams; body?: unknown; prefer?: string } };
const calls: Call[] = [];
let rowsFor: (table: string) => unknown[] = () => [];

vi.mock("./supabaseAdmin", () => ({
  isSupabaseAdminConfigured: () => true,
  supabaseAdminRest: async (table: string, options: Call["options"] = {}) => { calls.push({ table, options }); return rowsFor(table); },
}));

import { loadFunnel } from "./funnelRepository";
import { loadLeadHistory, recordMilestone } from "./leadWorkRepository";

const scope = { userId: "u1", organizationId: "org-1", role: "Manager" } as const;

describe("lead milestones in the repositories", () => {
  afterEach(() => { calls.length = 0; rowsFor = () => []; });

  it("records a milestone, its outreach stop and stage move in one database call, with the stage rule", async () => {
    rowsFor = () => ({ duplicate: false, stopped_enrollments: 2, stage: "qualifying" }) as never;
    const result = await recordMilestone(scope as never, "l1", { kind: "meeting_booked", occurredAt: "2026-11-15T10:00:00.000Z", note: "Demo", requestId: "r-1" });
    expect(result).toEqual({ duplicate: false, conflict: false, stoppedEnrollments: 2, stage: "qualifying" });
    expect(calls).toEqual([{ table: "rpc/record_lead_milestone", options: { method: "POST", body: {
      p_organization_id: "org-1", p_lead_id: "l1", p_kind: "meeting_booked", p_occurred_at: "2026-11-15T10:00:00.000Z", p_note: "Demo",
      p_recorded_by: "u1", p_request_id: "r-1", p_from_stages: ["new"], p_to_stage: "qualifying",
    } } }]);
  });

  it("reports a repeated request as a duplicate that changed nothing", async () => {
    rowsFor = () => ({ duplicate: true, stopped_enrollments: 0, stage: null }) as never;
    const result = await recordMilestone(scope as never, "l1", { kind: "trial_started", occurredAt: "2026-11-15T10:00:00.000Z", note: null, requestId: "r-1" });
    expect(result).toEqual({ duplicate: true, conflict: false, stoppedEnrollments: 0, stage: null });
    expect(calls[0].options.body).toMatchObject({ p_from_stages: ["new", "qualifying"], p_to_stage: "proposal" });
  });

  it("reports a request id reused for a different milestone as a conflict", async () => {
    rowsFor = () => ({ duplicate: false, conflict: true, stopped_enrollments: 0, stage: null }) as never;
    const result = await recordMilestone(scope as never, "l1", { kind: "trial_started", occurredAt: "2026-11-15T10:00:00.000Z", note: null, requestId: "r-1" });
    expect(result).toEqual({ duplicate: false, conflict: true, stoppedEnrollments: 0, stage: null });
  });

  it("adds milestones to the lead history and leaves their audit rows out", async () => {
    rowsFor = (table) => table === "lead_milestones"
      ? [{ occurred_at: "2026-11-15T10:00:00Z", kind: "trial_started", note: null }]
      : table === "lead_replies" ? [{ created_at: "2026-11-14T10:00:00Z", category: "interested", subject: "Re", from_email: "a@b.in" }] : [];
    const history = await loadLeadHistory(scope as never, "l1");
    expect(history).toEqual([
      { kind: "milestone", at: "2026-11-15T10:00:00Z", milestone: "trial_started", note: null },
      { kind: "reply", at: "2026-11-14T10:00:00Z", category: "interested", subject: "Re", fromEmail: "a@b.in" },
    ]);
    const milestoneQuery = calls.find((c) => c.table === "lead_milestones")?.options.query;
    expect(milestoneQuery?.get("organization_id")).toBe("eq.org-1");
    expect(milestoneQuery?.get("lead_id")).toBe("eq.l1");
    expect(calls.find((c) => c.table === "audit_logs")?.options.query?.get("action")).toBe("not.in.(outreach.reply.received,crm.lead.milestone_recorded)");
  });

  it("the funnel counts meetings and trials with a database aggregate over the window; only paid stays untracked", async () => {
    rowsFor = (table) => table === "rpc/lead_milestone_counts"
      ? [{ kind: "meeting_booked", total: 1500 }, { kind: "meeting_held", total: "1" }, { kind: "trial_started", total: 1 }]
      : [];
    const funnel = await loadFunnel(scope as never, 30, new Date("2026-11-15T00:00:00Z"));
    expect(funnel.activity).toMatchObject({ meetingsBooked: 1500, meetingsHeld: 1, trialsStarted: 1 });
    expect(funnel.notTracked).toEqual(["paid"]);
    const call = calls.find((c) => c.table === "rpc/lead_milestone_counts");
    expect(call?.options).toEqual({ method: "POST", body: { p_organization_id: "org-1", p_since: "2026-10-16T00:00:00.000Z" } });
  });

});
