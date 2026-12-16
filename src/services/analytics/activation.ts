// The five activation steps (gap 6, 2026-12-16): which event marks each one and where it is sent.
// Every event carries ids only (user, organization, workspace, provider), never names or contact details.
// "Completed a first task" is the first `task_completed` per user in PostHog; "returned within 7 days" is a
// PostHog retention query over these events (docs/ANALYTICS_ACTIVATION.md), not an event of its own.
import type { Task } from "../../domain";
import type { AnalyticsEventName } from "./types";

export type ActivationStep = {
  step: "signed_up" | "created_workspace" | "connected_integration" | "completed_first_task" | "returned_within_7_days";
  event: AnalyticsEventName | "$pageview";
  /** The file that sends the event; absent for the step that is a PostHog query. */
  source?: string;
};

export const activationEvents: ActivationStep[] = [
  { step: "signed_up", event: "sign_up_completed", source: "src/app/api/auth/sign-up/route.ts" },
  { step: "created_workspace", event: "workspace_created", source: "src/app/api/onboarding/provision/route.ts" },
  { step: "connected_integration", event: "integration_connected", source: "src/app/api/connectors/oauth/callback/route.ts" },
  { step: "completed_first_task", event: "task_completed", source: "src/services/analytics/activation.ts" },
  { step: "returned_within_7_days", event: "$pageview" },
];

/** Events for a task status change: `task_completed` is added when a task becomes completed. */
export function taskStatusEvents(previous: Task["status"], next: Task["status"]): AnalyticsEventName[] {
  return previous !== "completed" && next === "completed" ? ["task_status_changed", "task_completed"] : ["task_status_changed"];
}
