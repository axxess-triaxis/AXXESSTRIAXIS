import { afterEach, describe, expect, it, vi } from "vitest";
import type { AgentScope } from "../../security/agentScope";
import type { TenantScope } from "../../repositories/interfaces";
import type { AiProviderAdapter, AiProviderCompletion } from "../ai/types";

type MockTool = {
  name: string;
  requiredCapability: string;
  criticality: "auto" | "critical";
  description: string;
  inputSchema: { type: "object"; properties: Record<string, { type: string }> };
  handler: (scope: AgentScope, args: Record<string, unknown>) => Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }>;
};

const toolState = vi.hoisted(() => ({ tools: [] as MockTool[] }));

vi.mock("../agents/toolRegistry", () => ({
  get agentToolRegistry() {
    return toolState.tools;
  },
  getAgentTool: (name: string) => toolState.tools.find((tool) => tool.name === name),
  validateAgentToolArguments: (_tool: MockTool, args: Record<string, unknown>) => ({ ok: true, args }),
}));

vi.mock("../agents/agentConnectionRepository", () => ({
  recordAgentToolAuditEvent: vi.fn(async () => undefined),
}));

import { runAgenticChatTurn } from "./agenticChatLoop";

const tenantScope: TenantScope = { organizationId: "org-1", userId: "user-1", role: "Super Admin" };

function mockAdapter(...responses: Partial<AiProviderCompletion>[]): AiProviderAdapter {
  const complete = vi.fn();
  for (const response of responses) {
    complete.mockResolvedValueOnce({ text: "", confidence: 0.8, ...response } as AiProviderCompletion);
  }
  return { config: { name: "openai", displayName: "OpenAI", configured: true, mode: "remote", status: "configured", capabilities: ["general_chat"], languages: ["english"], costTier: "medium", latencyTier: "low", supportsToolCalling: true }, complete };
}

function useTool(name: string, criticality: MockTool["criticality"], text: string) {
  const handler = vi.fn(async () => ({ content: [{ type: "text" as const, text }] }));
  toolState.tools = [{ name, requiredCapability: name, criticality, description: "test tool", inputSchema: { type: "object", properties: {} }, handler }];
  return handler;
}

const callTool = (name: string) => ({ toolCalls: [{ id: "call-1", name, arguments: {} }] });

describe("Copilot checks what a lookup returned (J11 Stage 1)", () => {
  afterEach(() => {
    toolState.tools = [];
    vi.clearAllMocks();
  });

  it.each([
    ["a sensitive term", "list_tasks", JSON.stringify([{ title: "Review salary bands" }])],
    ["a restricted document label", "list_documents", JSON.stringify([{ title: "Plan", classification: "restricted" }], null, 2)],
    ["a restricted source", "query_knowledge_hub", JSON.stringify({ confidenceExplanation: { sourceAuthorizationStatus: "restricted_source" } }, null, 2)],
  ])("stops with an explanation when a result holds %s", async (_label, name, text) => {
    useTool(name, "auto", text);
    const adapter = mockAdapter(callTool(name), { text: "Should not be reached." });

    const result = await runAgenticChatTurn({ tenantScope, role: "Super Admin", userMessage: "What is on my list?" }, { openAiAdapter: adapter });

    expect(adapter.complete).toHaveBeenCalledTimes(1);
    expect(result.status).toBe("final");
    if (result.status === "final") {
      expect(result.reply).toContain("may be restricted");
      expect(result.steps.map((step) => step.toolName)).toEqual([name]);
    }
  });

  it("does not stop because a document in a list is labelled confidential", async () => {
    useTool("list_documents", "auto", JSON.stringify([{ title: "Plan", classification: "confidential" }], null, 2));
    const adapter = mockAdapter(callTool("list_documents"), { text: "You have one document." });

    const result = await runAgenticChatTurn({ tenantScope, role: "Super Admin", userMessage: "What is on my list?" }, { openAiAdapter: adapter });

    expect(adapter.complete).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ status: "final", reply: "You have one document." });
  });

  it("checks the result of a confirmed action, and still reports the action as done", async () => {
    const handler = useTool("create_project", "critical", JSON.stringify({ name: "Patient records move" }));
    const adapter = mockAdapter({ text: "Should not be reached." });

    const result = await runAgenticChatTurn({
      tenantScope,
      role: "Super Admin",
      userMessage: "Create the project.",
      resume: { transcript: [], pendingTool: { id: "call-1", name: "create_project", arguments: {} }, userMessage: "Create the project.", iterationsUsed: 1, confirmed: true },
    }, { openAiAdapter: adapter });

    expect(handler).toHaveBeenCalledTimes(1);
    expect(adapter.complete).not.toHaveBeenCalled();
    expect(result.status).toBe("final");
    if (result.status === "final") {
      expect(result.reply).toContain("may be restricted");
      expect(result.steps).toHaveLength(1);
    }
  });
});
