import { afterEach, describe, expect, it, vi } from "vitest";

const routeAiRequestMock = vi.fn();
vi.mock("../ai/router/aiRouter", () => ({
  routeAiRequest: (...args: unknown[]) => routeAiRequestMock(...args),
}));

vi.mock("../../repositories/supabaseAdmin", () => ({
  isSupabaseAdminConfigured: () => false,
  supabaseAdminRest: vi.fn(async () => []),
}));

import type { TenantRagRepositories } from "./tenantRagWorkflow";
import { answerTenantQuestion } from "./tenantRagWorkflow";
import type { Document } from "../../domain";

const scope = {
  organizationId: "00000000-0000-4000-8000-000000000001",
  userId: "00000000-0000-4000-8000-000000000101",
  role: "Organization Admin" as const,
  accessToken: "token",
};
const question = "What is the Barpeta oxygen resilience plan?";

function document(classification: Document["classification"]): Document {
  return {
    id: "doc-1",
    title: "Oxygen resilience plan",
    organizationId: scope.organizationId,
    name: "Oxygen resilience plan",
    description: "Barpeta district oxygen resilience implementation plan",
    storagePath: "organizations/org/documents/doc-1.txt",
    mimeType: "text/plain",
    status: "active",
    visibility: "organization",
    classification,
    ownerId: scope.userId,
    tags: ["oxygen", "barpeta"],
    createdAt: "2026-07-26T00:00:00.000Z",
    updatedAt: "2026-07-26T00:00:00.000Z",
  };
}

function repositories(listed: Document, getById: () => Promise<Document | undefined>): TenantRagRepositories {
  return {
    documentsRepository: {
      list: vi.fn(async () => [listed]),
      getById: vi.fn(getById),
      create: vi.fn(), update: vi.fn(), archive: vi.fn(), restore: vi.fn(), softDelete: vi.fn(),
      listArchived: vi.fn(async () => []), listFavorites: vi.fn(async () => []), listSharedWithMe: vi.fn(async () => []),
      recordActivity: vi.fn(),
    },
    documentVersionsRepository: { list: vi.fn(async () => []), getById: vi.fn(), create: vi.fn(), update: vi.fn() },
    documentPermissionsRepository: { list: vi.fn(async () => []), getById: vi.fn(), create: vi.fn(), update: vi.fn() },
    knowledgeArticlesRepository: { list: vi.fn(async () => []), getById: vi.fn(), create: vi.fn(), update: vi.fn() },
    tasksRepository: { list: vi.fn(async () => []), getById: vi.fn(), create: vi.fn(), update: vi.fn() },
    auditLogsRepository: { list: vi.fn(async () => []), record: vi.fn(async () => ({ id: "audit-log-1" }) as never) },
  };
}

function answeredBy(providerUsed: string) {
  routeAiRequestMock.mockResolvedValue({ answer: "Routed answer.", providerUsed, modelUsed: `${providerUsed}-adapter`, confidence: 0.78, humanReviewRequired: false });
}

const sentSensitivity = () => routeAiRequestMock.mock.calls[0][0].context.sensitivity;

describe("knowledge answers follow the source label (J11 Stage 1)", () => {
  afterEach(() => {
    routeAiRequestMock.mockReset();
  });

  it("marks the request restricted, and says so, when a source is restricted", async () => {
    answeredBy("local");
    const source = document("restricted");
    const answer = await answerTenantQuestion(repositories(source, async () => source), scope, question);
    expect(answer.sources).toHaveLength(1);
    expect(sentSensitivity()).toBe("restricted");
    expect(answer.confidenceExplanation.answerMode).toBe("local_extractive_summary");
    expect(answer.rationale).toContain("No outside AI model was used");
  });

  it("marks the request restricted when a source label cannot be read", async () => {
    answeredBy("local");
    await answerTenantQuestion(repositories(document("internal"), async () => undefined), scope, question);
    expect(sentSensitivity()).toBe("restricted");
  });

  it("marks the request restricted when the label lookup fails", async () => {
    answeredBy("local");
    await answerTenantQuestion(repositories(document("internal"), async () => { throw new Error("lookup failed"); }), scope, question);
    expect(sentSensitivity()).toBe("restricted");
  });

  it("leaves an ordinary source on the normal route", async () => {
    answeredBy("kimi");
    const source = document("internal");
    const answer = await answerTenantQuestion(repositories(source, async () => source), scope, question);
    expect(sentSensitivity()).not.toBe("restricted");
    expect(answer.answer).toBe("Routed answer.");
    expect(answer.rationale).not.toContain("No outside AI model was used");
  });
});
