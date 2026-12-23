// Sprint 1 agentic chatbot (2026-08-16): the plan->execute->observe->revise loop the founder asked
// for ("truly agentic like copilot not chatbot... automation part has to be real and seamless").
// Reuses the existing 15-tool dispatch triad (getAgentTool/validateAgentToolArguments/tool.handler,
// toolRegistry.ts) under a scope synthesized from the real human's own TenantScope+Role
// (chatbotAgentScope.ts) -- this is the second real caller of that triad outside MCP, alongside
// agentPendingToolCallExecutor.ts. Auto tools execute inline; a critical tool pauses the loop for an
// inline confirm, deliberately bypassing the async external-agent approval_requests/
// agent_pending_tool_calls/hasGrant machinery -- the human chatbot user is already synchronously
// present, so that machinery (built for an absent external agent) is the wrong tool here.
import { classifyAiPrompt } from "../ai/prompt-classifier";
import { TOOL_RESULT_RULES } from "../ai/sourceText";
import { buildTenantModelPolicy } from "../ai/tenantModelPolicy";
import { getAiProviderConfigurations } from "../ai/model-routing-policy";
import { createGroqProvider } from "../ai/providers/groqProvider";
import { createOpenAiProvider } from "../ai/providers/openAiProvider";
import { createOpenRouterProvider } from "../ai/providers/openRouterProvider";
import { traceAi } from "../ai/tracing/aiTracing";
import { traceModelCall } from "../ai/tracing/traceModelCall";
import type { AiConversationMessage, AiPromptClassification, AiPromptRequest, AiProviderAdapter, AiProviderCompletion, AiRoutingContext, AiToolDefinition } from "../ai/types";
import { agentToolRegistry, getAgentTool, validateAgentToolArguments, type McpToolDefinition } from "../agents/toolRegistry";
import { recordAgentToolAuditEvent } from "../agents/agentConnectionRepository";
import { synthesizeChatbotAgentScope } from "../../security/chatbotAgentScope";
import { agentScopeHasCapability, type AgentScope } from "../../security/agentScope";
import type { TenantScope } from "../../repositories/interfaces";
import type { RoleName } from "../../domain";

// Real AXXESS asks in this loop are 2-3-tool-call shaped; 5 gives headroom for one self-correction
// cycle (the model seeing its own invalid tool call/args and trying again) without opening the door
// to a runaway loop. Cost at gpt-4o-mini pricing is negligible, and each call independently passes
// aiSpendGuard's checkProviderBudgetHeadroom, so a loop naturally halts on real budget exhaustion
// rather than silently overspending mid-turn.
export const MAX_AGENTIC_LOOP_ITERATIONS = 5;

// Same 0.62 confidence split, same reasoning, as ChatbotPanel.tsx's legacy-path filter (aiRouter's
// provider adapters use confidence: 0.3 as their own deliberate "not a live model call" sentinel --
// a missing API key, budget guard skip, or a non-200 provider response; see openAiProvider.ts). Below
// it, completion.text is internal diagnostic prose (e.g. "OpenAI / ChatGPT request failed (429)...")
// never meant to reach an end user verbatim -- the "final" wire response has no confidence field for
// the client to filter on, so this substitution has to happen here, at the source.
const PROVIDER_UNAVAILABLE_MESSAGE = "AXXESS Copilot's AI provider is temporarily unavailable. Try again shortly.";

const RESTRICTED_RESULT_MESSAGE = "I stopped here because the information I found may be restricted, and it can't be sent to an outside AI model. You can open it directly in AXXESS. Any steps listed here are already done.";

export type AgenticChatStep = { toolName: string; summary: string };

export type PendingAgenticTool = { id: string; name: string; arguments: Record<string, unknown> };

export type AgenticChatResumeInput = {
  transcript: AiConversationMessage[];
  pendingTool: PendingAgenticTool;
  userMessage: string;
  iterationsUsed: number;
  confirmed: boolean;
};

export type AgenticChatLoopInput = {
  tenantScope: TenantScope;
  role: RoleName;
  userMessage: string;
  resume?: AgenticChatResumeInput;
};

export type AgenticChatLoopResult =
  | { status: "final"; reply: string; steps: AgenticChatStep[]; costUsd: number }
  | { status: "paused"; transcript: AiConversationMessage[]; pendingTool: PendingAgenticTool; userMessage: string; iterationsUsed: number; summary: string; steps: AgenticChatStep[]; costUsd: number }
  | { status: "cancelled" }
  | { status: "unavailable"; reason: string };

export type AgenticChatLoopDeps = {
  env?: NodeJS.ProcessEnv;
  // Overrides the primary reasoning adapter (tests). Named for its original provider; it is
  // whichever adapter runs first, and the tenant policy must still allow its config.name.
  openAiAdapter?: AiProviderAdapter;
  openRouterAdapter?: AiProviderAdapter;
};

// Sprint 2 agentic fallback (2026-08-16), primary updated 2026-10-05: Groq is primary when
// configured (free tier), else OpenAI; DeepSeek via OpenRouter is a same-turn fallback for when the primary's own
// response is a non-live-call (confidence < 0.62 -- missing key, budget skip, non-200, empty
// content -- see openAiProvider.ts), not an alternate default. Fixes the exact failure mode observed
// live: an OpenAI 429 previously dead-ended the whole turn.
type AdapterPair = { primary: AiProviderAdapter; fallback?: AiProviderAdapter };

async function completeWithFallback(
  pair: AdapterPair,
  request: AiPromptRequest,
  classification: AiPromptClassification,
): Promise<AiProviderCompletion> {
  const primaryResult = await traceModelCall(pair.primary, request, classification);
  if (primaryResult.confidence >= 0.62) return primaryResult;
  if (!pair.fallback?.config.configured) return primaryResult;

  const fallbackResult = await traceModelCall(pair.fallback, request, classification);
  return {
    ...fallbackResult,
    actualCostUsd: (primaryResult.actualCostUsd ?? 0) + (fallbackResult.actualCostUsd ?? 0),
  };
}

// End-user-facing copy only -- deliberately short, plain-language, no internal tool/schema jargon.
const toolStepSummaries: Record<string, string> = {
  create_task: "Created a task.",
  list_tasks: "Checked your tasks.",
  update_task_status: "Updated a task's status.",
  list_projects: "Checked your projects.",
  create_project: "Created a project.",
  list_meetings: "Checked your meetings.",
  create_meeting: "Scheduled a meeting.",
  list_stakeholders: "Checked your stakeholders.",
  create_stakeholder: "Added a stakeholder.",
  add_stakeholder_note: "Added a note to a stakeholder.",
  query_knowledge_hub: "Searched the Knowledge Hub.",
  list_documents: "Checked your documents.",
  get_dashboard_snapshot: "Checked your dashboard.",
  search_audit_logs: "Searched the audit logs.",
  get_lead_context: "Read a lead's history.",
  search_leads: "Searched your leads.",
};

const toolPauseSummaries: Record<string, string> = {
  update_task_status: "This will update a task's status.",
  create_meeting: "This will schedule a real meeting and notify attendees.",
  create_project: "This will create a real project.",
  create_stakeholder: "This will add a real stakeholder to your CRM.",
  add_stakeholder_note: "This will add a note to a stakeholder record.",
  search_audit_logs: "This will search your organization's audit logs.",
};

function summarizeStep(toolName: string): string {
  return toolStepSummaries[toolName] ?? `Ran ${toolName}.`;
}

function summarizePause(toolName: string): string {
  return `${toolPauseSummaries[toolName] ?? `This will run ${toolName}.`} Confirm to proceed?`;
}

function buildRoutingContext(tenantScope: TenantScope, role: RoleName): AiRoutingContext {
  return { organizationId: tenantScope.organizationId, userId: tenantScope.userId, userRole: role };
}

function buildToolDefinitions(scope: AgentScope): AiToolDefinition[] {
  return agentToolRegistry
    .filter((tool) => agentScopeHasCapability(scope, tool.requiredCapability))
    .map((tool) => ({ name: tool.name, description: tool.description, parameters: tool.inputSchema }));
}

function resultText(content: { type: "text"; text: string }[]): string {
  return content.map((entry) => entry.text).join("\n");
}

// A list of documents names each one's label. A "confidential" label says nothing about the listed text, so it
// is left out of the check; a "restricted" label is not.
function mayBeRestricted(text: string, context: AiRoutingContext): boolean {
  const prompt = text.replace(/"classification":\s*"confidential"/g, "");
  return classifyAiPrompt({ prompt, context }).sensitivity === "restricted";
}

// Traced by name, arguments and result text only; the scope never goes into a trace.
function runTool(tool: McpToolDefinition, scope: AgentScope, args: Record<string, unknown>) {
  return traceAi(
    () => ({
      name: `axxess-tool:${tool.name}`,
      kind: "tool",
      inputs: { arguments: args },
      outputs: (result) => ({ text: resultText(result.content), isError: Boolean(result.isError) }),
    }),
    () => tool.handler(scope, args),
  );
}

type LoopState = {
  transcript: AiConversationMessage[];
  iterationsUsed: number;
  steps: AgenticChatStep[];
  costUsd: number;
};

async function stepLoop(
  userMessage: string,
  state: LoopState,
  scope: AgentScope,
  pair: AdapterPair,
  tools: AiToolDefinition[],
  context: AiRoutingContext,
  holdRestricted: boolean,
): Promise<AgenticChatLoopResult> {
  const classification = classifyAiPrompt({ prompt: userMessage, context });

  while (state.iterationsUsed < MAX_AGENTIC_LOOP_ITERATIONS) {
    if (holdRestricted && state.transcript.some((message) => mayBeRestricted(message.content ?? "", context))) {
      return { status: "final", reply: RESTRICTED_RESULT_MESSAGE, steps: state.steps, costUsd: state.costUsd };
    }
    state.iterationsUsed += 1;
    const completion = await completeWithFallback(
      pair,
      { prompt: userMessage, systemPrompt: TOOL_RESULT_RULES, context, tools, priorMessages: state.transcript },
      classification,
    );
    state.costUsd += completion.actualCostUsd ?? 0;

    if (completion.confidence < 0.62) {
      return { status: "final", reply: PROVIDER_UNAVAILABLE_MESSAGE, steps: state.steps, costUsd: state.costUsd };
    }

    const call = completion.toolCalls?.[0];
    if (!call) {
      return { status: "final", reply: completion.text, steps: state.steps, costUsd: state.costUsd };
    }

    state.transcript.push({ role: "assistant", content: completion.text || null, toolCalls: [call] });

    const tool = getAgentTool(call.name);
    if (!tool || !agentScopeHasCapability(scope, tool.requiredCapability)) {
      state.transcript.push({
        role: "tool",
        toolCallId: call.id,
        name: call.name,
        content: `That action isn't available: ${call.name}.`,
      });
      continue;
    }

    const validation = validateAgentToolArguments(tool, call.arguments);
    if (!validation.ok) {
      state.transcript.push({ role: "tool", toolCallId: call.id, name: tool.name, content: `Invalid arguments: ${validation.message}` });
      continue;
    }

    if (tool.criticality === "critical") {
      return {
        status: "paused",
        transcript: state.transcript,
        pendingTool: { id: call.id, name: tool.name, arguments: validation.args },
        userMessage,
        iterationsUsed: state.iterationsUsed,
        summary: summarizePause(tool.name),
        steps: state.steps,
        costUsd: state.costUsd,
      };
    }

    try {
      const result = await runTool(tool, scope, validation.args);
      await recordAgentToolAuditEvent(scope, {
        toolName: tool.name,
        success: !result.isError,
        argsSummary: validation.args,
        errorMessage: result.isError ? resultText(result.content) : undefined,
      });
      state.transcript.push({ role: "tool", toolCallId: call.id, name: tool.name, content: resultText(result.content) });
      if (!result.isError) state.steps.push({ toolName: tool.name, summary: summarizeStep(tool.name) });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown tool execution error.";
      await recordAgentToolAuditEvent(scope, { toolName: tool.name, success: false, argsSummary: validation.args, errorMessage: message });
      state.transcript.push({ role: "tool", toolCallId: call.id, name: tool.name, content: `Tool execution failed: ${message}` });
    }
  }

  return {
    status: "final",
    reply: "This request needed more steps than AXXESS allows in a single turn. Try breaking it into smaller requests, or ask again to continue.",
    steps: state.steps,
    costUsd: state.costUsd,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// One turn writes at most an assistant message and a tool message per iteration.
const MAX_RESUME_TRANSCRIPT_ENTRIES = MAX_AGENTIC_LOOP_ITERATIONS * 2;

/** The resume payload as the browser sent it, or undefined if its shape is wrong. Shape only: what it
 *  asks for is checked again in executeConfirmedPendingTool. */
export function parseAgenticResume(value: unknown): AgenticChatResumeInput | undefined {
  if (!isRecord(value)) return undefined;
  const { transcript, pendingTool, userMessage, iterationsUsed, confirmed } = value;
  if (typeof confirmed !== "boolean" || typeof iterationsUsed !== "number") return undefined;
  if (typeof userMessage !== "string" || !userMessage) return undefined;
  if (!isRecord(pendingTool) || typeof pendingTool.id !== "string" || typeof pendingTool.name !== "string" || !isRecord(pendingTool.arguments)) return undefined;
  if (!Array.isArray(transcript) || transcript.length > MAX_RESUME_TRANSCRIPT_ENTRIES) return undefined;
  if (!transcript.every((entry) => isRecord(entry) && (entry.role === "assistant" || entry.role === "tool"))) return undefined;
  return {
    transcript: transcript as AiConversationMessage[],
    pendingTool: { id: pendingTool.id, name: pendingTool.name, arguments: pendingTool.arguments },
    userMessage,
    iterationsUsed,
    confirmed,
  };
}

// The paused state round-trips through the browser, so nothing in it is trusted: the tool must still
// be one this user's role may use, one that pauses for confirmation, with arguments that pass its
// schema -- the same checks stepLoop makes before pausing. A pause always follows at least one
// iteration; any other count ends the turn after this tool rather than buying extra model calls.
// Not covered here: the state is not stored server-side, so a repeated confirm runs again.
async function executeConfirmedPendingTool(resume: AgenticChatResumeInput, scope: AgentScope): Promise<LoopState> {
  const iterationsUsed = Number.isInteger(resume.iterationsUsed) && resume.iterationsUsed >= 1
    ? resume.iterationsUsed
    : MAX_AGENTIC_LOOP_ITERATIONS;
  const state: LoopState = { transcript: [...resume.transcript], iterationsUsed, steps: [], costUsd: 0 };
  const tool = getAgentTool(resume.pendingTool.name);

  if (!tool || tool.criticality !== "critical" || !agentScopeHasCapability(scope, tool.requiredCapability)) {
    if (tool) {
      await recordAgentToolAuditEvent(scope, { toolName: tool.name, success: false, errorMessage: "Confirmed action refused: not available to this user." });
    }
    state.transcript.push({ role: "tool", toolCallId: resume.pendingTool.id, name: resume.pendingTool.name, content: `That action isn't available: ${resume.pendingTool.name}.` });
    return state;
  }

  const validation = validateAgentToolArguments(tool, resume.pendingTool.arguments);
  if (!validation.ok) {
    await recordAgentToolAuditEvent(scope, { toolName: tool.name, success: false, errorMessage: `Confirmed action refused: ${validation.message}` });
    state.transcript.push({ role: "tool", toolCallId: resume.pendingTool.id, name: tool.name, content: `Invalid arguments: ${validation.message}` });
    return state;
  }

  try {
    const result = await runTool(tool, scope, validation.args);
    await recordAgentToolAuditEvent(scope, {
      toolName: tool.name,
      success: !result.isError,
      argsSummary: validation.args,
      errorMessage: result.isError ? resultText(result.content) : undefined,
    });
    state.transcript.push({ role: "tool", toolCallId: resume.pendingTool.id, name: tool.name, content: resultText(result.content) });
    if (!result.isError) state.steps.push({ toolName: tool.name, summary: summarizeStep(tool.name) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown tool execution error.";
    await recordAgentToolAuditEvent(scope, { toolName: tool.name, success: false, argsSummary: validation.args, errorMessage: message });
    state.transcript.push({ role: "tool", toolCallId: resume.pendingTool.id, name: tool.name, content: `Tool execution failed: ${message}` });
  }

  return state;
}

function describeTurn(result: AgenticChatLoopResult): Record<string, unknown> {
  if (result.status === "final") return { status: result.status, reply: result.reply, toolsUsed: result.steps.map((step) => step.toolName), costUsd: result.costUsd };
  if (result.status === "paused") return { status: result.status, summary: result.summary, pendingTool: result.pendingTool.name, costUsd: result.costUsd };
  return { status: result.status };
}

// Free-first (2026-10-05): Groq when configured, else OpenAI -- which only counts as configured
// with AXXESS_AI_PAID_PROVIDERS=enabled (model-routing-policy.ts). Both must be tool-calling
// capable and allowed by the tenant policy. undefined means no eligible provider at all.
function resolvePrimaryAdapter(
  env: NodeJS.ProcessEnv,
  isAllowed: (name: AiProviderAdapter["config"]["name"]) => boolean,
): AiProviderAdapter | undefined {
  const configs = getAiProviderConfigurations(env);
  const groq = configs.find((candidate) => candidate.name === "groq");
  if (groq?.configured && isAllowed("groq")) return createGroqProvider(groq, env);
  const openAi = configs.find((candidate) => candidate.name === "openai");
  if (openAi?.configured && isAllowed("openai")) return createOpenAiProvider(openAi, env);
  return undefined;
}

function resolveDeepSeekAdapter(env: NodeJS.ProcessEnv): AiProviderAdapter {
  const config = getAiProviderConfigurations(env).find((candidate) => candidate.name === "deepseek");
  if (!config) throw new Error("DeepSeek provider configuration is missing from getAiProviderConfigurations.");
  return createOpenRouterProvider(config, env);
}

// The eligibility gate reuses buildTenantModelPolicy() unmodified -- the loop bypasses normal
// tenant-policy provider *selection* (selectTenantModelRoute) for its own reasoning calls and uses
// Groq (else OpenAI, when paid providers are enabled) directly, but still refuses to start at all if
// the tenant's policy disallows that provider, or the prompt classifies as restricted-sensitivity without
// restrictedDataExternalProviders. This is a stated Sprint 1 compromise, not silently dropped.
export async function runAgenticChatTurn(input: AgenticChatLoopInput, deps: AgenticChatLoopDeps = {}): Promise<AgenticChatLoopResult> {
  const env = deps.env ?? process.env;
  const { tenantScope, role } = input;
  const context = buildRoutingContext(tenantScope, role);
  const promptForClassification = input.resume?.userMessage ?? input.userMessage;
  const classification = classifyAiPrompt({ prompt: promptForClassification, context });
  const policy = buildTenantModelPolicy(tenantScope.organizationId);

  const isAllowed = (name: AiProviderAdapter["config"]["name"]) =>
    policy.allowedProviders.includes(name) && !policy.blockedProviders.includes(name);
  const primary = deps.openAiAdapter ?? resolvePrimaryAdapter(env, isAllowed);
  if (!primary) {
    return { status: "unavailable", reason: "No tool-calling AI provider is configured and allowed for this tenant (set GROQ_API_KEY, or enable paid providers)." };
  }
  if (!isAllowed(primary.config.name)) {
    return { status: "unavailable", reason: `${primary.config.displayName} is not an allowed provider under this tenant's AI routing policy.` };
  }
  if (classification.sensitivity === "restricted" && !policy.restrictedDataExternalProviders) {
    return { status: "unavailable", reason: "Restricted-sensitivity content is held to local/tenant-approved providers until explicit policy approval." };
  }

  const scope = synthesizeChatbotAgentScope(tenantScope, role);
  const tools = buildToolDefinitions(scope);

  // Fallback is only ever constructed if the tenant's own policy actually allows deepseek -- a
  // policy-restricted tenant must never get silently routed to a provider its policy disallows,
  // even as a failure-mode fallback. The default policy (tenantModelPolicy.ts) already includes
  // "deepseek" in allowedProviders, so this is a no-op for tenants on the default policy.
  const deepSeekAllowed = policy.allowedProviders.includes("deepseek") && !policy.blockedProviders.includes("deepseek");
  const fallback = deepSeekAllowed ? (deps.openRouterAdapter ?? resolveDeepSeekAdapter(env)) : undefined;
  const pair: AdapterPair = { primary, fallback };

  const resume = input.resume;
  if (resume && !resume.confirmed) return { status: "cancelled" };

  return traceAi<AgenticChatLoopResult>(
    () => ({
      name: "axxess-copilot-turn",
      kind: "chain",
      inputs: { message: promptForClassification, resumed: Boolean(resume) },
      outputs: describeTurn,
      context: {
        organizationId: tenantScope.organizationId,
        role,
        task: classification.category,
        sensitivity: classification.sensitivity,
        // No conversation ID reaches the server. This joins a paused turn to its confirmation.
        threadKey: `${tenantScope.userId}:${promptForClassification}`,
      },
    }),
    async () => {
      const state = resume
        ? await executeConfirmedPendingTool(resume, scope)
        : { transcript: [], iterationsUsed: 0, steps: [], costUsd: 0 };
      return stepLoop(promptForClassification, state, scope, pair, tools, context, !policy.restrictedDataExternalProviders);
    },
  );
}
