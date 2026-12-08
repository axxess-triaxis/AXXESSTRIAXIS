import { NextResponse } from "next/server";
import { recordMilestone } from "../../../../../../repositories/leadWorkRepository";
import { auditLogsRepository } from "../../../../../../repositories/supabaseEnterpriseRepositories";
import { parseMilestoneInput } from "../../../../../../services/outbound/leadMilestones";
import { loadVisibleLead, requireCrmAccess } from "../../../leadAccess";

// Log a meeting or trial on a lead (GTM funnel follow-up, 2026-11-15). { kind, occurredAt?, note?, requestId? }
// Staff may log only on leads they can see, the same rule as logging a call. Logging stops the
// lead's active outreach enrollments, so no more cold emails go to someone who has engaged, and
// moves the stage forward (MILESTONE_STAGE_RULES). The insert, the stop and the stage move commit
// together in the database; a repeat of the same requestId is answered 200 and changes nothing, and
// a different milestone sent under a requestId already used is refused 409, so it is never reported logged.
// The funnel counts these rows.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireCrmAccess("/api/crm/leads/[id]/milestones", "POST");
  if (access instanceof NextResponse) return access;

  const parsed = parseMilestoneInput(await request.json().catch(() => null), new Date());
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const lead = await loadVisibleLead(access, id);
  if (lead instanceof NextResponse) return lead;

  const milestone = parsed.value;
  const result = await recordMilestone(access.scope, id, milestone);
  if (result.conflict) {
    return NextResponse.json({ error: "This request id was already used for a different milestone. Reload and log it again." }, { status: 409 });
  }
  const changes = result.stage ? { stage: result.stage } : {};
  const body = { kind: milestone.kind, occurredAt: milestone.occurredAt, changes, stoppedEnrollments: result.stoppedEnrollments };
  if (result.duplicate) return NextResponse.json({ ...body, duplicate: true }, { status: 200 });

  // The milestone is committed; a failed audit write must not turn that into an error the user retries,
  // but it must be visible to operators.
  await auditLogsRepository.record(access.scope, {
    action: "crm.lead.milestone_recorded", resourceType: "crm_lead", resourceId: id, category: "crm",
    metadata: { kind: milestone.kind, occurredAt: milestone.occurredAt, stoppedEnrollments: result.stoppedEnrollments, ...changes },
  }).catch((error: unknown) => {
    console.error("milestones: audit write failed", { leadId: id, kind: milestone.kind, error: error instanceof Error ? error.message : String(error) });
  });

  return NextResponse.json(body, { status: 201 });
}
