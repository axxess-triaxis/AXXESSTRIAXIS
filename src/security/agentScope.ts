// Agentic Infrastructure Phase 1 (2026-07-30): a parallel scope for inbound MCP callers, deliberately
// not folded into RoleName/UserContext -- every existing RBAC gate assumes a human actor (see
// src/domain/entities.ts RoleName), and forcing agents into that enum would require new branches
// throughout the codebase for a caller type that isn't a human at all. AgentScope is used only by
// the inbound agent code path (src/app/api/agents/mcp/route.ts and src/services/agents/*).

// "axxess_copilot_inapp" (Sprint 1 agentic chatbot, 2026-08-16) identifies scopes synthesized by
// src/security/chatbotAgentScope.ts for the in-app chatbot's own agentic loop -- never a real
// agent_connections row, never persisted anywhere. Safe/additive: no migration or CHECK constraint
// touches this value since synthesized scopes are never written to agent_connections/
// agent_action_grants/agent_pending_tool_calls.
// "triaxis_stack" (2026-11-20) identifies scopes synthesized by src/services/stack/stackResults.ts when
// STILL files a Callismatic or Omnidamus result into the organization that started the job. Like
// "axxess_copilot_inapp" it is never written to agent_connections, and it is deliberately absent from
// agentProviderIds, so no connection can be created with it.
export type AgentProviderId = "openai" | "anthropic" | "microsoft_copilot" | "axxess_copilot_inapp" | "triaxis_stack";

export const agentProviderIds: AgentProviderId[] = ["openai", "anthropic", "microsoft_copilot", "axxess_copilot_inapp"];

export type AgentCapability =
  | "create_task"
  | "query_knowledge_hub"
  | "list_projects"
  // Phase 2 (2026-07-30):
  | "create_meeting"
  | "create_project"
  | "list_stakeholders"
  | "create_stakeholder"
  | "query_external_model"
  // MCP2 (2026-08-14):
  | "list_tasks"
  | "list_meetings"
  | "list_documents"
  | "get_dashboard_snapshot"
  | "update_task_status"
  | "add_stakeholder_note"
  | "search_audit_logs"
  // Agent call pipeline (2026-11-13):
  | "log_agent_call"
  // Automation plan Phase 1, lead context layer (2026-11-16):
  | "get_lead_context"
  | "search_leads"
  | "upsert_lead"
  | "log_conversation"
  // Lead sourcing (2026-11-17):
  | "source_leads"
  | "get_sourcing_run"
  | "approve_sourced_leads"
  // Ops worker (2026-11-25):
  | "get_pending_tool_call";

// Capability is distinct from criticality (McpToolDefinition.criticality, toolRegistry.ts):
// capability answers "can this connection call this tool at all," criticality answers "does
// calling it right now need a fresh or existing approval." MCP2 tools remain opt-in so older
// keys do not silently gain a broader surface when the registry grows.
export const mcp1AgentCapabilities: AgentCapability[] = [
  "create_task",
  "query_knowledge_hub",
  "list_projects",
  "create_meeting",
  "create_project",
  "list_stakeholders",
  "create_stakeholder",
  "query_external_model",
];

export const mcp2AgentCapabilities: AgentCapability[] = [
  "list_tasks",
  "list_meetings",
  "list_documents",
  "get_dashboard_snapshot",
  "update_task_status",
  "add_stakeholder_note",
  "search_audit_logs",
];

// Agent call pipeline (2026-11-13): only STILL's connection needs this, so it is opt-in like MCP2.
export const stackAgentCapabilities: AgentCapability[] = ["log_agent_call"];

// Automation plan Phase 1 (2026-11-16): the lead context tools. Opt-in like MCP2; STILL's connection
// and any external agent that should read or record leads get them through PATCH /api/agents/connections.
export const crmAgentCapabilities: AgentCapability[] = ["get_lead_context", "search_leads", "upsert_lead", "log_conversation"];
// Lead sourcing (2026-11-17): opt-in, granted per connection by the founder. None is a default.
export const leadSourcingAgentCapabilities: AgentCapability[] = ["source_leads", "get_sourcing_run", "approve_sourced_leads"];

// Ops worker (2026-11-25): reading the outcome of a call that needed approval. Opt-in, never a default.
export const opsWorkerAgentCapabilities: AgentCapability[] = ["get_pending_tool_call"];

export const allAgentCapabilities: AgentCapability[] = [
  ...mcp1AgentCapabilities,
  ...mcp2AgentCapabilities,
  ...stackAgentCapabilities,
  ...crmAgentCapabilities,
  ...leadSourcingAgentCapabilities,
  ...opsWorkerAgentCapabilities,
];

// New connections default to the already-reviewed MCP1 surface. MCP2 tools are deliberately
// opt-in through the connection capability list so old or newly-created keys do not silently gain
// a broader surface just because the registry grows.
export const defaultAgentCapabilities: AgentCapability[] = [...mcp1AgentCapabilities];

export type AgentScope = {
  organizationId: string;
  agentConnectionId: string;
  provider: AgentProviderId;
  capabilities: AgentCapability[];
  issuedByUserId?: string;
  issuedByRole?: string;
};

export function agentScopeHasCapability(scope: AgentScope, capability: AgentCapability): boolean {
  return scope.capabilities.includes(capability);
}

/**
 * Why a connection may not run a tool right now, or undefined if it may. The MCP route gets the same
 * answer from key resolution plus the capability check; this is for a call that was accepted earlier
 * and runs later (approval resume), by when the key may be revoked or the tool taken away.
 */
export function agentConnectionRefusal(
  connection: { status: "active" | "revoked"; capabilities: AgentCapability[] } | undefined,
  requiredCapability: AgentCapability | undefined,
): string | undefined {
  if (!connection) return "The agent connection that requested this call was not found.";
  if (connection.status !== "active") return "The agent connection that requested this call was revoked.";
  if (requiredCapability && !connection.capabilities.includes(requiredCapability)) {
    return `The agent connection that requested this call no longer has the ${requiredCapability} capability.`;
  }
  return undefined;
}

export function isAgentCapability(value: unknown): value is AgentCapability {
  return typeof value === "string" && allAgentCapabilities.includes(value as AgentCapability);
}

export function normalizeAgentCapabilities(values: unknown): AgentCapability[] {
  if (!Array.isArray(values)) return [];
  return Array.from(new Set(values.filter(isAgentCapability)));
}
