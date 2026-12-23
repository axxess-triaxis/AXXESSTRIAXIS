import { afterEach, describe, expect, it, vi } from "vitest";
import { classifyAiPrompt } from "./prompt-classifier";
import { routeAiRequest } from "./router/aiRouter";
import type { AiSensitivity } from "./types";

const context = { organizationId: "org-1", userId: "user-1", userRole: "Employee" };
const env = { GROQ_API_KEY: "test-key" } as unknown as NodeJS.ProcessEnv;

function stubProviderFetch() {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: "A live answer." } }] }), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("prompt sensitivity (J11 Stage 1)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each<AiSensitivity>(["public", "internal", "confidential"])("a caller asking for %s cannot lower what the prompt shows", (sensitivity) => {
    const result = classifyAiPrompt({ prompt: "Summarise the salary bands.", context: { ...context, sensitivity } });
    expect(result.sensitivity).toBe("restricted");
  });

  it("a caller can still raise the level", () => {
    const result = classifyAiPrompt({ prompt: "Write a short greeting.", context: { ...context, sensitivity: "restricted" } });
    expect(result.sensitivity).toBe("restricted");
  });

  it("keeps the requested level when the prompt shows nothing higher", () => {
    const result = classifyAiPrompt({ prompt: "Write a short greeting.", context: { ...context, sensitivity: "internal" } });
    expect(result.sensitivity).toBe("internal");
  });

  it("answers locally, with no provider request, when the prompt is restricted", async () => {
    const fetchMock = stubProviderFetch();
    const result = await routeAiRequest({ prompt: "Summarise the salary bands.", task: "rag_answer", context: { ...context, sensitivity: "internal" } }, env);
    expect(result.providerUsed).toBe("local");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("still uses a configured provider for an ordinary prompt", async () => {
    const fetchMock = stubProviderFetch();
    const result = await routeAiRequest({ prompt: "Summarise the oxygen plan.", task: "rag_answer", context: { ...context, sensitivity: "internal" } }, env);
    expect(fetchMock).toHaveBeenCalled();
    expect(result.answer).toBe("A live answer.");
  });
});
