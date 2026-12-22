import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const state = {
  demo: false,
  prefetchFails: false,
  projectsFail: false,
  objectivesFail: false,
};

vi.mock("../../demo/demoMode", () => ({
  isDemoModeEnabled: () => state.demo,
  isDemoModeSsrSafe: () => state.demo,
}));

const data = vi.hoisted(() => ({
  fetchDashboardProjectsAndPrograms: vi.fn(),
  getDashboardProjects: vi.fn(),
  getDashboardStrategicObjectives: vi.fn(),
  getDashboardFallbackProjects: vi.fn(() => [{ name: "Demo project" }]),
}));

vi.mock("./data", () => data);

import { useDashboardProjects } from "./useDashboardProjects";

const scope = { organizationId: "org-1", userId: "user-1", role: "Executive" } as never;

function wire() {
  data.fetchDashboardProjectsAndPrograms.mockImplementation(async () => {
    if (state.prefetchFails) throw new Error("down");
    return { projectRecords: [], programRecords: [] };
  });
  data.getDashboardProjects.mockImplementation(async () => {
    if (state.projectsFail) throw new Error("projects down");
    return [{ name: "Live project" }];
  });
  data.getDashboardStrategicObjectives.mockImplementation(async () => {
    if (state.objectivesFail) throw new Error("objectives down");
    return [{ id: 1, name: "Grow" }];
  });
}

afterEach(() => {
  Object.assign(state, { demo: false, prefetchFails: false, projectsFail: false, objectivesFail: false });
  vi.clearAllMocks();
});

describe("useDashboardProjects", () => {
  it("starts empty for a live tenant and loads projects and objectives from one prefetch", async () => {
    wire();
    const { result } = renderHook(() => useDashboardProjects(scope, 0));
    expect(result.current.projects).toEqual([]);
    await waitFor(() => expect(result.current.projects).toEqual([{ name: "Live project" }]));
    expect(result.current.objectives).toEqual([{ id: 1, name: "Grow" }]);
    expect(data.fetchDashboardProjectsAndPrograms).toHaveBeenCalledTimes(1);
    expect(data.getDashboardStrategicObjectives).toHaveBeenCalledTimes(1);
  });

  it("does nothing without a tenant scope", () => {
    wire();
    renderHook(() => useDashboardProjects(undefined, 0));
    expect(data.fetchDashboardProjectsAndPrograms).not.toHaveBeenCalled();
  });

  it("never shows demo projects to a live tenant when loading fails", async () => {
    state.prefetchFails = true;
    wire();
    const { result } = renderHook(() => useDashboardProjects(scope, 0));
    await waitFor(() => expect(data.fetchDashboardProjectsAndPrograms).toHaveBeenCalled());
    await Promise.resolve();
    expect(result.current.projects).toEqual([]);
    expect(result.current.objectives).toEqual([]);
    expect(data.getDashboardFallbackProjects).not.toHaveBeenCalled();
  });

  it("keeps loaded objectives when only the projects call fails", async () => {
    state.projectsFail = true;
    wire();
    const { result } = renderHook(() => useDashboardProjects(scope, 0));
    await waitFor(() => expect(result.current.objectives).toEqual([{ id: 1, name: "Grow" }]));
    expect(result.current.projects).toEqual([]);
  });

  it("uses the demo projects in demo mode, including after a failure", async () => {
    state.demo = true;
    state.prefetchFails = true;
    wire();
    const { result } = renderHook(() => useDashboardProjects(scope, 0));
    expect(result.current.projects).toEqual([{ name: "Demo project" }]);
    await waitFor(() => expect(data.fetchDashboardProjectsAndPrograms).toHaveBeenCalled());
    expect(result.current.projects).toEqual([{ name: "Demo project" }]);
  });

  it("reloads only the objectives on Refresh", async () => {
    wire();
    const { result, rerender } = renderHook(({ token }) => useDashboardProjects(scope, token), { initialProps: { token: 0 } });
    await waitFor(() => expect(result.current.objectives).toHaveLength(1));
    data.getDashboardStrategicObjectives.mockResolvedValueOnce([{ id: 2, name: "Refreshed" }]);
    rerender({ token: 1 });
    await waitFor(() => expect(result.current.objectives).toEqual([{ id: 2, name: "Refreshed" }]));
    expect(data.fetchDashboardProjectsAndPrograms).toHaveBeenCalledTimes(1);
    expect(data.getDashboardStrategicObjectives).toHaveBeenLastCalledWith(scope);
  });
});
