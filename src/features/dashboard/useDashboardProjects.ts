import { useEffect, useState } from "react";
import { isDemoModeEnabled, isDemoModeSsrSafe } from "../../demo/demoMode";
import {
  type DashboardStrategicObjective,
  fetchDashboardProjectsAndPrograms,
  getDashboardFallbackProjects,
  getDashboardProjects,
  getDashboardStrategicObjectives,
} from "./data";

export type DashboardProject = Awaited<ReturnType<typeof getDashboardProjects>>[number];
type DashboardScope = Parameters<typeof getDashboardProjects>[0];

// Moved unchanged out of DashboardSection.tsx (gap 7, 2026-12-16): the dashboard's projects and
// strategic objectives, with their demo/live fallbacks. DashboardSection.test.tsx and
// useDashboardProjects.test.tsx cover the behaviour.
export function useDashboardProjects(tenantScope: DashboardScope | undefined, refreshToken: number) {
  // A-106 fix (2026-08-09): isDemoModeSsrSafe(), not isDemoModeEnabled(), for this initial-state seed --
  // see the identical reasoning in AuthProvider.tsx's getInitialClientSession(). The useEffect below
  // (which calls getDashboardProjects(), itself demo-mode-aware) corrects this to the real,
  // localStorage-aware value immediately after mount.
  const [projects, setProjects] = useState<DashboardProject[]>(() => (isDemoModeSsrSafe() ? getDashboardFallbackProjects() : []));
  const [objectives, setObjectives] = useState<DashboardStrategicObjective[]>([]);

  // A-20 (2026-08-15): getDashboardProjects and getDashboardStrategicObjectives both independently
  // re-fetched projects+programs for the same tenant -- fetched once here via
  // fetchDashboardProjectsAndPrograms and passed to both, preserving each effect's own original
  // trigger cadence below (projects only re-fetches on tenantScope change; objectives also
  // re-fetches on manual Refresh) and both functions' own error-fallback behavior unchanged.
  useEffect(() => {
    if (!tenantScope) return;

    let isMounted = true;
    fetchDashboardProjectsAndPrograms(tenantScope)
      .then((prefetched) => {
        if (!isMounted) return undefined;
        // Each call handles its own failure, so one failing never replaces the other's loaded rows.
        // The projects fallback is the same as the prefetch failure below.
        return Promise.all([
          getDashboardProjects(tenantScope, prefetched)
            .then((projectRows) => {
              if (isMounted) setProjects(projectRows);
            })
            .catch(() => {
              if (isMounted) setProjects(isDemoModeEnabled() ? getDashboardFallbackProjects() : []);
            }),
          getDashboardStrategicObjectives(tenantScope, prefetched)
            .then((objectiveRows) => {
              if (isMounted) setObjectives(objectiveRows);
            })
            .catch(() => {
              if (isMounted) setObjectives([]);
            }),
        ]);
      })
      .catch(() => {
        if (!isMounted) return;
        // A live-call failure must never surface fabricated demo projects to a real tenant (see
        // DEMO_DATA_LEAKAGE_AUDIT.md) -- getDashboardFallbackProjects() is demo data (186 seeded
        // records), so it must stay behind the same isDemoModeEnabled() gate as the initial state
        // above, not fall back unconditionally.
        setProjects(isDemoModeEnabled() ? getDashboardFallbackProjects() : []);
        setObjectives([]);
      });

    return () => {
      isMounted = false;
    };
  }, [tenantScope]);

  // Executive Dashboard Sprint ED-3: Strategic Objectives, derived from real programs -- a genuine
  // fetch failure must leave a real tenant with an honest empty list, never demo content.
  // Refresh-only reload (A-20, 2026-08-15): the effect above already loads objectives once per
  // tenantScope/mount, so this skips its own first run (refreshToken === 0) to avoid duplicating
  // that initial fetch -- it only re-fires on a later manual Refresh click, matching this effect's
  // cadence from before the A-20 merge above.
  useEffect(() => {
    if (!tenantScope || refreshToken === 0) return;

    let isMounted = true;
    getDashboardStrategicObjectives(tenantScope)
      .then((objectiveRows) => {
        if (!isMounted) return;
        setObjectives(objectiveRows);
      })
      .catch(() => {
        if (isMounted) setObjectives([]);
      });

    return () => {
      isMounted = false;
    };
  }, [tenantScope, refreshToken]);

  return { projects, objectives };
}
