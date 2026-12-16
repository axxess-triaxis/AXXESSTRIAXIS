import { vi } from "vitest";

// Module mocks shared by the TasksSection tab tests (gap 7, 2026-12-16). Use them from async vi.mock
// factories, for example:
//   vi.mock("../../auth/AuthProvider", async () => (await import("./tasksSectionTestMocks")).authProviderModule());
const user = { id: "user-1", organizationId: "org-1", role: "Employee" as const };

export const authProviderModule = () => ({
  useAuth: () => ({ session: { user, status: "authenticated" } }),
});

export const tenantScopeModule = () => ({
  tenantScopeFromUser: (scopeUser: { id: string; organizationId: string; role: string }) => ({
    userId: scopeUser.id,
    organizationId: scopeUser.organizationId,
    role: scopeUser.role,
  }),
});

export const analyticsModule = () => ({
  useAnalytics: () => ({ trackEvent: vi.fn() }),
  trackEvent: vi.fn(),
});

/** Empty repositories for every list TasksSection loads; pass a remindersRepository to add create(). */
export const serviceProviderModule = (remindersRepository: Record<string, unknown> = {}) => ({
  applicationServices: {
    tasksRepository: { list: async () => [] },
    remindersRepository: { list: async () => [], ...remindersRepository },
    projectsRepository: { list: async () => [] },
    programsRepository: { list: async () => [] },
    usersRepository: { listByOrganization: async () => [] },
  },
});
