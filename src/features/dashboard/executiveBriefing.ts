import type { LiveWorkspaceMetrics } from "../../services/live-platform/livePlatform";
import type { DashboardProject } from "./useDashboardProjects";

// The "Export Briefing" JSON payload, moved unchanged out of DashboardSection.tsx (gap 7,
// 2026-12-16) so it can be unit tested. Key order is the order in the downloaded file.
export type ExecutiveBriefingInput = {
  exportedAt: string;
  organizationId: string | null;
  enterpriseJourney: { completionPercent: number; actionQueue: Array<{ label: string; route: string }> };
  liveMetrics: LiveWorkspaceMetrics;
  projects: Array<Pick<DashboardProject, "name" | "status" | "progress" | "risk">>;
};

export function buildExecutiveBriefing({ exportedAt, organizationId, enterpriseJourney, liveMetrics, projects }: ExecutiveBriefingInput) {
  return {
    exportedAt,
    organizationId,
    onboardingCompletionPercent: enterpriseJourney.completionPercent,
    liveMetrics,
    priorityActions: enterpriseJourney.actionQueue.map((action) => ({ label: action.label, route: action.route })),
    projects: projects.map((project) => ({
      name: project.name,
      status: project.status,
      progress: project.progress,
      risk: project.risk,
    })),
  };
}
