import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { CrmLead, FinancialWatchItem } from "../../domain";
import { buildDashboardSnapshot, type DashboardSnapshotInput } from "./buildDashboardSnapshot";

// Characterisation test (gap 7, 2026-12-16). The golden file holds buildDashboardSnapshot's tiles
// on main for each input below, recorded before the function was split by data source. Comparing
// JSON strings pins every tile, field and the tile order. Regenerate only for an intended change:
// UPDATE_GOLDEN=1 pnpm exec vitest run --config vitest.config.mjs <this file>
const goldenPath = join(process.cwd(), "src/services/dashboard/__fixtures__/buildDashboardSnapshot.golden.json");
const NOW = new Date("2026-12-16T09:00:00.000Z");

const metrics = (n: number) => ({
  activeProjects: n, openTasks: n, pendingApprovals: n, unreadNotifications: n,
  ragReadyDocuments: n, integrationConfigured: n, socialAlerts: n,
});

const loading: DashboardSnapshotInput = {
  liveMetrics: metrics(0),
  overdueTaskCount: undefined,
  overdueMeetingCount: undefined,
  pendingAiReviewCount: 0,
  auditLogCount: undefined,
  socialAlertsAnyLiveProviderConfigured: false,
  workflowTimelineEventCount: 0,
  projects: [],
  demoMode: false,
  mailSignals: undefined,
  crmLeads: undefined,
  socialSignals: undefined,
  calendarSignals: undefined,
  externalMeetingsSignals: undefined,
  financialWatchItems: undefined,
  threadsSignals: undefined,
  metaBusinessSignals: undefined,
};

const leads = [
  { id: "l1", status: "open", nextFollowUpAt: "2026-12-10T00:00:00.000Z" },
  { id: "l2", status: "open", nextFollowUpAt: "2026-12-30T00:00:00.000Z" },
  { id: "l3", status: "stalled" },
  { id: "l4", status: "won" },
] as unknown as CrmLead[];

const watchItems = [
  { id: "f1", status: "open", category: "budget", thresholdType: "above", thresholdAmount: 100, currentAmount: 150 },
  { id: "f2", status: "open", category: "budget", thresholdType: "above", thresholdAmount: 100, currentAmount: 50 },
  { id: "f3", status: "open", category: "bank_balance", thresholdType: "below", thresholdAmount: 1000, currentAmount: 200 },
  { id: "f4", status: "open", category: "accounts_actionable", thresholdType: "above", thresholdAmount: 0, dueAt: "2026-12-01T00:00:00.000Z" },
  { id: "f5", status: "resolved", category: "budget", thresholdType: "above", thresholdAmount: 1, currentAmount: 9 },
] as unknown as FinancialWatchItem[];

const live: DashboardSnapshotInput = {
  liveMetrics: metrics(3),
  overdueTaskCount: 4,
  overdueMeetingCount: 2,
  pendingAiReviewCount: 7,
  auditLogCount: 12,
  socialAlertsAnyLiveProviderConfigured: true,
  workflowTimelineEventCount: 9,
  projects: [{ risk: "high" }, { risk: "low" }, { risk: "urgent" }],
  demoMode: false,
  mailSignals: { gmailConnected: true, microsoftConnected: false, needingReplyCount: 5, oldestNeedingReplyDays: 4 },
  crmLeads: leads,
  socialSignals: { criticalAlertCount: 2, queryRan: true, xConfigured: true, facebookConfigured: false },
  calendarSignals: { todayCount: 3, upcomingCount: 6, hasMeetingWithinHour: true },
  externalMeetingsSignals: { zoomOAuthConnected: true, googleCalendarOAuthConnected: false },
  financialWatchItems: watchItems,
  threadsSignals: { oauthConnected: true, recentPostCount: 3, openReplyCount: 8 },
  metaBusinessSignals: { oauthConnected: true, recentPostCount: 2, activeCampaignCount: 4, overBudgetCampaignCount: 1 },
};

const cases: Array<[string, DashboardSnapshotInput]> = [
  ["everything loading", loading],
  ["everything loading, demo mode", { ...loading, demoMode: true }],
  ["live tenant, every source loaded", live],
  ["live data, demo mode", { ...live, demoMode: true }],
  ["live tenant, sources connected but empty", {
    ...live,
    overdueTaskCount: 0, overdueMeetingCount: 0, pendingAiReviewCount: 0, auditLogCount: 0, projects: [],
    liveMetrics: metrics(0), workflowTimelineEventCount: 0,
    mailSignals: { gmailConnected: false, microsoftConnected: true, needingReplyCount: 0, oldestNeedingReplyDays: null },
    crmLeads: [], financialWatchItems: [],
    socialSignals: { criticalAlertCount: 0, queryRan: true, xConfigured: false, facebookConfigured: false },
    calendarSignals: { todayCount: 0, upcomingCount: 0, hasMeetingWithinHour: false },
    threadsSignals: { oauthConnected: true, recentPostCount: 0, openReplyCount: 0 },
    metaBusinessSignals: { oauthConnected: true, recentPostCount: 0, activeCampaignCount: 0, overBudgetCampaignCount: 0 },
  }],
  ["live tenant, nothing connected, roles refused", {
    ...live,
    mailSignals: { gmailConnected: false, microsoftConnected: false, needingReplyCount: 0, oldestNeedingReplyDays: null },
    crmLeads: null, financialWatchItems: null,
    socialSignals: { criticalAlertCount: 0, queryRan: false, xConfigured: false, facebookConfigured: true },
    externalMeetingsSignals: { zoomOAuthConnected: false, googleCalendarOAuthConnected: true },
    threadsSignals: { oauthConnected: false, recentPostCount: 0, openReplyCount: 0 },
    metaBusinessSignals: { oauthConnected: false, recentPostCount: 0, activeCampaignCount: 0, overBudgetCampaignCount: 0 },
  }],
];

describe("buildDashboardSnapshot (characterisation)", () => {
  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterAll(() => {
    vi.useRealTimers();
  });

  if (process.env.UPDATE_GOLDEN) {
    it("writes the golden file", () => {
      const output = cases.map(([name, input]) => [name, buildDashboardSnapshot(input)]);
      writeFileSync(goldenPath, `${JSON.stringify(output, null, 2)}\n`);
    });
    return;
  }

  const golden = existsSync(goldenPath) ? JSON.parse(readFileSync(goldenPath, "utf8")) as Array<[string, unknown]> : [];

  it("has a golden output for every case", () => {
    expect(golden.map(([name]) => name)).toEqual(cases.map(([name]) => name));
  });

  it.each(cases.map(([name], index) => [name, index] as const))("%s", (_name, index) => {
    expect(JSON.stringify(buildDashboardSnapshot(cases[index][1]))).toBe(JSON.stringify(golden[index][1]));
  });
});
