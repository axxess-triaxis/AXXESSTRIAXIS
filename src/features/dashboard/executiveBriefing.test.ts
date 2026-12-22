import { describe, expect, it } from "vitest";
import { buildExecutiveBriefing } from "./executiveBriefing";

describe("buildExecutiveBriefing", () => {
  it("exports the page's metrics, priority actions and a trimmed project list, in a fixed key order", () => {
    const liveMetrics = {
      activeProjects: 2, openTasks: 5, pendingApprovals: 1, unreadNotifications: 0,
      ragReadyDocuments: 3, integrationConfigured: 1, socialAlerts: 0,
    };
    const briefing = buildExecutiveBriefing({
      exportedAt: "2026-12-16T09:00:00.000Z",
      organizationId: "org-1",
      enterpriseJourney: { completionPercent: 40, actionQueue: [{ label: "Upload a document", route: "/knowledge-hub", extra: true } as never] },
      liveMetrics,
      projects: [{ name: "Campus", status: "active", progress: 30, risk: "high", owner: "someone" } as never],
    });
    expect(Object.keys(briefing)).toEqual(["exportedAt", "organizationId", "onboardingCompletionPercent", "liveMetrics", "priorityActions", "projects"]);
    expect(briefing).toEqual({
      exportedAt: "2026-12-16T09:00:00.000Z",
      organizationId: "org-1",
      onboardingCompletionPercent: 40,
      liveMetrics,
      priorityActions: [{ label: "Upload a document", route: "/knowledge-hub" }],
      projects: [{ name: "Campus", status: "active", progress: 30, risk: "high" }],
    });
  });
});
