import { NextResponse } from "next/server";
import { createAgentCallJob, latestAgentCallJobs, setAgentCallJobStatus } from "../../../../../../repositories/agentCallRepository";
import { loadCallContext, recordCall } from "../../../../../../repositories/leadWorkRepository";
import { getOrganizationName, loadAgentSettings } from "../../../../../../repositories/orgAgentSettingsRepository";
import { decideCall } from "../../../../../../services/outbound/callQueue";
import { callReadiness, isPlatformOperatorOrganization, registrationsOf } from "../../../../../../services/stack/agentSettings";
import { isCallismaticConfigured, startAgentCall } from "../../../../../../services/outbound/callismaticClient";
import { loadVisibleLead, requireCrmAccess } from "../../../leadAccess";
import { loadLeadContext } from "../../../../../../repositories/leadContextRepository";
import { leadBrief } from "../../../../../../services/crm/leadBrief";

// Call with agent (agent call pipeline, 2026-11-13): one click asks Callismatic's voice agent to call
// the lead. The contactability gate decides first, as channel voice_ai. Until India DLT, UAE TDRA and
// counsel sign-off are recorded it refuses every lead, and the refusal is logged like a human call's.
// An allowed attempt is logged only once Callismatic accepts the job, so a call that was never
// placed does not count toward the frequency caps.
//
// Since 2026-11-20 (customer-fireable stack, PR 5) the gate uses this organization's own recorded
// registrations, Callismatic must be on for it, and an organization other than Triaxis calls from its
// own caller ID with its own name and call purpose. Those are checked before the gate, so a call
// that could never be placed logs no attempt.
/** The longest the optional history brief (its read and the access recheck together) may delay a call; past it the call goes without the brief. */
const BRIEF_TIMEOUT_MS = 2_000;

function withinDeadline<T>(work: Promise<T>, deadline: number): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<undefined>((resolve) => { timer = setTimeout(resolve, Math.max(0, deadline - Date.now()), undefined); });
  return Promise.race([work.catch(() => undefined), timeout]).finally(() => clearTimeout(timer));
}

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireCrmAccess("/api/crm/leads/[id]/agent-calls", "POST");
  if (access instanceof NextResponse) return access;

  const lead = await loadVisibleLead(access, id);
  if (lead instanceof NextResponse) return lead;

  const organizationId = access.scope.organizationId;
  const settings = await loadAgentSettings(organizationId);
  const isTriaxis = isPlatformOperatorOrganization(organizationId);
  const notReady = callReadiness(settings, isTriaxis);
  if (notReady.length) {
    return NextResponse.json({ error: "Agent calls are not set up for this organization.", setup: notReady }, { status: 409 });
  }

  // The brief is background only: if the history cannot be read in time, the call goes ahead without
  // it. It is read before the suppression check, so that lookup does not widen the gap between the
  // check and dispatch.
  const briefDeadline = Date.now() + BRIEF_TIMEOUT_MS;
  let brief = await withinDeadline(loadLeadContext(organizationId, id)
    .then((loaded) => (loaded ? leadBrief(loaded.timeline) : undefined)), briefDeadline);
  // The lead's history leaves this system with the call, so the caller must still be allowed to see the
  // lead at dispatch, not only when the request began (a senior may have reassigned it meanwhile). The
  // recheck runs alongside the suppression read, so both are as close to dispatch as each other and
  // neither adds a step between the opt-out check and the call. It shares the history read's deadline:
  // if it is slow, fails or denies, the brief is dropped and the call goes ahead without it.
  const now = new Date();
  const [context, stillVisible] = await Promise.all([
    loadCallContext(access.scope, [lead], now),
    brief ? withinDeadline(loadVisibleLead(access, id).then((visible) => !(visible instanceof NextResponse)), briefDeadline) : Promise.resolve(false),
  ]);
  if (stillVisible !== true) brief = undefined;
  const decision = decideCall({
    lead,
    suppressed: Boolean(lead.phoneE164 && context.suppressedAi.has(lead.phoneE164)),
    attempts: context.attemptsByLead.get(lead.id) ?? [],
    registrations: registrationsOf(settings),
    now,
    channel: "voice_ai",
  });

  if (!decision.allowed) {
    await recordCall(access.scope, { leadId: id, decision: "refused", reasons: decision.reasons, outcome: null, note: null, channel: "voice_ai" });
    return NextResponse.json({ error: "The contactability gate refuses this agent call.", reasons: decision.reasons }, { status: 409 });
  }
  if (!isCallismaticConfigured()) {
    return NextResponse.json({ error: "Agent calls are not configured." }, { status: 503 });
  }

  const organizationName = isTriaxis ? null : await getOrganizationName(organizationId);
  if (!isTriaxis && !organizationName) {
    return NextResponse.json({ error: "Agent calls are not set up for this organization.", setup: ["organization_name_missing"] }, { status: 409 });
  }
  const job = await createAgentCallJob(access.scope, id);
  const started = await startAgentCall({
    jobId: job.id, leadId: id, organizationId, phoneE164: lead.phoneE164 ?? "",
    country: lead.country ?? "", title: lead.title, contactName: lead.contactName, company: lead.organizationName, context: brief,
    ...(isTriaxis ? {} : {
      customer: { callerId: settings.callerIdE164 ?? "", organizationName: organizationName ?? "", callPurpose: settings.callPurpose ?? "" },
    }),
  });
  if (!started.ok) {
    await setAgentCallJobStatus(access.scope, job.id, { status: "failed", failureReason: started.reason });
    return NextResponse.json({ error: "The voice agent could not start this call.", jobId: job.id, status: "failed", failureReason: started.reason }, { status: 502 });
  }

  await recordCall(access.scope, { leadId: id, decision: "allowed", reasons: [], outcome: null, note: null, channel: "voice_ai" });
  await setAgentCallJobStatus(access.scope, job.id, { status: "calling" });
  return NextResponse.json({ jobId: job.id, status: "calling" }, { status: 202 });
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireCrmAccess("/api/crm/leads/[id]/agent-calls", "GET");
  if (access instanceof NextResponse) return access;

  const lead = await loadVisibleLead(access, id);
  if (lead instanceof NextResponse) return lead;

  const jobs = await latestAgentCallJobs(access.scope, [id]);
  return NextResponse.json({ job: jobs.get(id) ?? null });
}
