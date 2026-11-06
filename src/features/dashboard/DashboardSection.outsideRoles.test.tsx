import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RoleName } from "../../domain";
import { AnalyticsProviderShell } from "../../services/analytics";
import { MockAnalyticsProvider } from "../../services/analytics/MockAnalyticsProvider";

const state = { role: "Guest" as RoleName };

vi.mock("../../auth/AuthProvider", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../auth/AuthProvider")>()),
  useAuth: () => ({
    session: { user: { id: "user-1", organizationId: "00000000-0000-4000-8000-000000000001", role: state.role, email: "user@example.invalid", displayName: "User" } },
  }),
}));

vi.mock("./data", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./data")>()),
  fetchDashboardProjectsAndPrograms: async () => ({ projectRecords: [], programRecords: [] }),
  getDashboardProjects: async () => [],
  getDashboardStrategicObjectives: async () => [{ id: 1, name: "Partial Program", status: "active", projectCount: 1, averageProgress: 40 }],
}));

import { DashboardSection } from "./DashboardSection";

const refusal = "Strategic objectives are not available for your role.";

async function renderFor(role: RoleName) {
  state.role = role;
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify([]), { status: 200 })));
  render(
    <AnalyticsProviderShell provider={new MockAnalyticsProvider()}>
      <DashboardSection />
    </AnalyticsProviderShell>,
  );
  expect(await screen.findByText("Strategic Objectives")).toBeInTheDocument();
}

// The panel's progress figure averages only the projects the viewer can see, so an outside role would
// read a wrong number, and its empty text tells them to create a program, which they cannot do.
describe("DashboardSection Strategic Objectives by role", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  for (const role of ["Consultant", "Guest"] as RoleName[]) {
    it(`shows ${role} a message in place of the objectives`, async () => {
      await renderFor(role);
      expect(await screen.findByText(refusal)).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByText("Partial Program")).not.toBeInTheDocument());
      expect(screen.queryByText(/Create a program/)).not.toBeInTheDocument();
    });
  }

  for (const role of ["Manager", "Employee"] as RoleName[]) {
    it(`shows ${role} the objectives`, async () => {
      await renderFor(role);
      expect(await screen.findByText("Partial Program")).toBeInTheDocument();
      expect(screen.queryByText(refusal)).not.toBeInTheDocument();
    });
  }
});
