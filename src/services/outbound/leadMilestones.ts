// Lead milestones (GTM funnel follow-up, 2026-11-15): a meeting booked or held, or a trial started,
// logged by staff against a lead. Pure rules only; the route and repository do the writing.
// Paid is not a milestone: revenue is reported only from billing records.

export const MILESTONE_KINDS = ["meeting_booked", "meeting_held", "trial_started"] as const;
export type MilestoneKind = (typeof MILESTONE_KINDS)[number];

export const MAX_MILESTONE_NOTE = 500;
/** How far ahead occurredAt may be: a meeting booked for tomorrow is fine, next month is a typo. */
export const MAX_FUTURE_MS = 86_400_000;

export function isMilestoneKind(value: unknown): value is MilestoneKind {
  return typeof value === "string" && (MILESTONE_KINDS as readonly string[]).includes(value);
}

/** Won and lost are the only closed outcomes; a stalled lead is still open pipeline (as in the funnel). */
export const CLOSED_OUTCOMES: ReadonlySet<string> = new Set(["won", "lost"]);

/**
 * The stage move each milestone makes: a meeting moves a new lead to qualifying; a trial moves a new or
 * qualifying lead to proposal. Leads further on, or won or lost, are left as they are. The database
 * applies this rule against the stage it holds at that moment (record_lead_milestone).
 */
export const MILESTONE_STAGE_RULES: Record<MilestoneKind, { from: readonly string[]; to: "qualifying" | "proposal" }> = {
  meeting_booked: { from: ["new"], to: "qualifying" },
  meeting_held: { from: ["new"], to: "qualifying" },
  trial_started: { from: ["new", "qualifying"], to: "proposal" },
};

export function leadChangesForMilestone(kind: MilestoneKind, lead: { stage: string; status: string }): { stage?: "qualifying" | "proposal" } {
  if (CLOSED_OUTCOMES.has(lead.stage) || CLOSED_OUTCOMES.has(lead.status)) return {};
  const rule = MILESTONE_STAGE_RULES[kind];
  return rule.from.includes(lead.stage) ? { stage: rule.to } : {};
}

/** True when an ISO string's date part names a real calendar day (Date.parse rolls 2026-02-30 into March). */
export function isRealCalendarDate(iso: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (month < 1 || month > 12 || day < 1) return false;
  return day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export type MilestoneInput = { kind: MilestoneKind; occurredAt: string; note: string | null; requestId: string | null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Validates the request body. Returns the cleaned input or an error message for a 400. */
export function parseMilestoneInput(body: unknown, now: Date): { ok: true; value: MilestoneInput } | { ok: false; error: string } {
  const input = (body && typeof body === "object" ? body : {}) as { kind?: unknown; occurredAt?: unknown; note?: unknown; requestId?: unknown };
  if (!isMilestoneKind(input.kind)) return { ok: false, error: `kind must be one of ${MILESTONE_KINDS.join(", ")}.` };

  let occurredAt = now.toISOString();
  if (input.occurredAt !== undefined) {
    if (typeof input.occurredAt !== "string" || Number.isNaN(Date.parse(input.occurredAt)) || !isRealCalendarDate(input.occurredAt)) {
      return { ok: false, error: "occurredAt must be an ISO date." };
    }
    const at = new Date(input.occurredAt);
    if (at.getTime() - now.getTime() > MAX_FUTURE_MS) return { ok: false, error: "occurredAt may be at most one day in the future." };
    occurredAt = at.toISOString();
  }

  if (input.note !== undefined && input.note !== null && (typeof input.note !== "string" || input.note.length > MAX_MILESTONE_NOTE)) {
    return { ok: false, error: `note must be text of at most ${MAX_MILESTONE_NOTE} characters.` };
  }
  const note = typeof input.note === "string" && input.note.trim() ? input.note.trim() : null;
  // The form sends one request id per draft, so a retry of the same log is recorded once.
  if (input.requestId !== undefined && (typeof input.requestId !== "string" || !UUID.test(input.requestId))) {
    return { ok: false, error: "requestId must be a UUID." };
  }
  const requestId = typeof input.requestId === "string" ? input.requestId.toLowerCase() : null;
  return { ok: true, value: { kind: input.kind, occurredAt, note, requestId } };
}
