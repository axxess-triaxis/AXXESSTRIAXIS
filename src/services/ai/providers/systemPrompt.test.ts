import { afterEach, describe, expect, it, vi } from "vitest";
import { getAiProviderConfigurations } from "../model-routing-policy";
import type { AiPromptClassification, AiPromptRequest, AiProviderConfig } from "../types";
import { createGroqProvider } from "./groqProvider";
import { createOpenAiProvider } from "./openAiProvider";
import { createOpenRouterProvider } from "./openRouterProvider";

vi.mock("../aiSpendGuard", () => ({
  checkProviderBudgetHeadroom: async () => ({ ok: true }),
  recordProviderSpend: async () => undefined,
}));

const env = { GROQ_API_KEY: "k", OPENAI_API_KEY: "k", OPENROUTER_API_KEY: "k", AXXESS_AI_PAID_PROVIDERS: "enabled" } as unknown as NodeJS.ProcessEnv;
const request: AiPromptRequest = { prompt: "What is open?", context: { organizationId: "org-1", userId: "user-1", userRole: "Executive" } };

describe.each([
  ["groq", createGroqProvider],
  ["openai", createOpenAiProvider],
  ["deepseek", createOpenRouterProvider],
] as const)("%s system prompt", (name, create) => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function messagesFor(sent: AiPromptRequest) {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: "ok" } }] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const config = getAiProviderConfigurations(env).find((provider) => provider.name === name) as AiProviderConfig;
    await create(config, env).complete(sent, {} as AiPromptClassification);
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    return JSON.parse(String(init.body)).messages;
  }

  it("goes first, before the user's message", async () => {
    expect(await messagesFor({ ...request, systemPrompt: "Rules." })).toEqual([
      { role: "system", content: "Rules." },
      { role: "user", content: "What is open?" },
    ]);
  });

  it("is left out when the caller sets none", async () => {
    expect(await messagesFor(request)).toEqual([{ role: "user", content: "What is open?" }]);
  });
});
