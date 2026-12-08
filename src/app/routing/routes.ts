import type { NavSection } from "../navigation";
import type { RoleName } from "../../domain";
import { trimCharBoth } from "../../utils/string";

export type AppRoute = {
  id: string;
  section: NavSection;
  path: string;
  label: string;
  module: string;
  description: string;
  access: "guest" | "authenticated" | "role-protected" | "organization-protected";
  requiresAuth: boolean;
  requiredRoles?: RoleName[];
};

// Route metadata is intentionally framework-light for Sprint 3. It gives us the
// same routing contract React Router would consume, while preserving static-file
// deployment and leaving the door open for a router swap later.
export const appRoutes: AppRoute[] = [
  { id: "app", section: "dashboard", path: "app", label: "Executive Dashboard", module: "dashboard", description: "Authenticated workspace entry", access: "authenticated", requiresAuth: true },
  { id: "dashboard", section: "dashboard", path: "dashboard", label: "Executive Dashboard", module: "dashboard", description: "Executive portfolio overview", access: "organization-protected", requiresAuth: true },
  { id: "ai-workspace", section: "ai-workspace", path: "ai-workspace", label: "AI Workspace", module: "ai-workspace", description: "Human-in-the-loop institutional workspace", access: "organization-protected", requiresAuth: true },
  { id: "ai-review-inbox", section: "ai-workspace", path: "ai-workspace/review-inbox", label: "AI Review Inbox", module: "ai-review-inbox", description: "Tenant-facing review queue for cited AI outputs before consequential action", access: "organization-protected", requiresAuth: true },
  { id: "projects", section: "projects", path: "projects", label: "Projects & Programs", module: "projects", description: "Program and project execution", access: "organization-protected", requiresAuth: true },
  { id: "programs", section: "projects", path: "programs", label: "Programs", module: "projects", description: "Program portfolio route mapped to projects module", access: "organization-protected", requiresAuth: true },
  { id: "tasks", section: "tasks", path: "tasks", label: "Tasks & Workflow", module: "tasks", description: "Task execution and workflow", access: "organization-protected", requiresAuth: true },
  { id: "workflow-records", section: "tasks", path: "workflow-records", label: "Workflow Records", module: "workflow-records", description: "Approval requests, stakeholder notes, and project updates created from governed AI decisions", access: "organization-protected", requiresAuth: true },
  { id: "approvals", section: "approvals", path: "approvals", label: "Approvals & Governance", module: "approvals", description: "Human-in-the-loop review and approval queue for high-trust institutional actions", access: "organization-protected", requiresAuth: true },
  { id: "crm", section: "stakeholders", path: "crm", label: "CRM", module: "stakeholders", description: "CRM route mapped to stakeholder intelligence", access: "organization-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin", "Executive", "Manager", "Employee"] },
  { id: "leads", section: "leads", path: "crm/leads", label: "Leads & Calls", module: "leads", description: "Leads page and the daily human call queue, gated by contactability", access: "organization-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin", "Executive", "Manager", "Employee"] },
  { id: "lead-sourcing", section: "lead-sourcing", path: "crm/lead-sourcing", label: "Lead sourcing", module: "lead-sourcing", description: "Scheduled discovery of new companies, auto-imported as open leads, with review and exclusions", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin", "Executive", "Manager"] },
  { id: "stakeholders", section: "stakeholders", path: "stakeholders", label: "Stakeholders & CRM", module: "stakeholders", description: "Stakeholder relationship intelligence", access: "organization-protected", requiresAuth: true },
  { id: "knowledge", section: "knowledge", path: "knowledge", label: "Knowledge Hub", module: "knowledge", description: "Enterprise documents, articles, and knowledge discovery", access: "organization-protected", requiresAuth: true },
  { id: "documents", section: "documents", path: "documents", label: "Documents & Files", module: "documents", description: "Enterprise document registry and storage", access: "organization-protected", requiresAuth: true },
  { id: "meetings", section: "meetings", path: "meetings", label: "Meetings & Decisions", module: "meetings", description: "Meetings, summaries, and decisions", access: "organization-protected", requiresAuth: true },
  { id: "alerts", section: "alerts", path: "alerts", label: "Social Alerts", module: "alerts", description: "Provider-gated social, RSS, manual, and demo signal ingestion", access: "organization-protected", requiresAuth: true },
  { id: "analytics", section: "analytics", path: "analytics", label: "Analytics & Reports", module: "analytics", description: "Executive reporting and insights", access: "organization-protected", requiresAuth: true },
  { id: "integrations", section: "integrations", path: "integrations", label: "Integrations", module: "integrations", description: "Selected-message email import, OAuth connector setup, and plugin health", access: "organization-protected", requiresAuth: true },
  { id: "audit-logs", section: "audit-logs", path: "admin/audit-logs", label: "Audit Logs", module: "audit-logs", description: "Tenant audit trail, export readiness, and integrity review", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin"] },
  { id: "product-analytics", section: "product-analytics", path: "admin/product-analytics", label: "Product Analytics", module: "product-analytics", description: "Internal product usage and activation dashboard", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin"] },
  { id: "pilot-conversion", section: "pilot-conversion", path: "admin/pilot-conversion", label: "Pilot Conversion", module: "pilot-conversion", description: "Pilot readiness events, health score, and conversion controls", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin"] },
  { id: "stack-status", section: "stack-status", path: "admin/stack", label: "Stack", module: "stack-status", description: "How the four products connect, with stats and workflow runs", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin"] },
  { id: "pilot-command-center", section: "organization-admin", path: "admin/pilot-command-center", label: "Pilot Command Center", module: "pilot-command-center", description: "Unified pilot operations command center for connectors, AI review, sandbox policy, RAG evaluation, and audit evidence", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin"] },
  { id: "organization-admin", section: "organization-admin", path: "admin/organization", label: "Organization Admin", module: "organization-admin", description: "Tenant profile, users, roles, departments, and pilot setup", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin"] },
  { id: "plugin-runtime", section: "integrations", path: "admin/plugin-runtime", label: "Plugin Runtime", module: "plugin-runtime", description: "Tenant-owned connector runtime, scopes, sync, webhook, and revocation controls", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin"] },
  { id: "model-policy", section: "ai-workspace", path: "admin/model-policy", label: "Model Policy", module: "model-policy", description: "Provider-neutral model routing, fallback, budget, and human-review controls", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin"] },
  { id: "execution-runs", section: "organization-admin", path: "admin/execution-runs", label: "Execution Runs", module: "execution-runs", description: "Sandbox, Kubernetes-ready, and dry-run workflow execution controls", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin"] },
  { id: "usage-limits", section: "organization-admin", path: "admin/usage-limits", label: "Usage Limits", module: "usage-limits", description: "Tenant usage limits for AI, RAG, plugins, sandbox runs, and audit exports", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin"] },
  { id: "support-ops", section: "organization-admin", path: "admin/support-ops", label: "Support Operations", module: "support-ops", description: "Incident, readiness, and operations review surface for live pilots", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin"] },
  { id: "mobile-release", section: "organization-admin", path: "admin/mobile-release", label: "Mobile Release", module: "mobile-release", description: "Mobile store launch console for listing packs, reviewer accounts, screenshots, release health, and staged rollout controls", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin"] },
  { id: "settings", section: "settings", path: "settings", label: "Settings", module: "settings", description: "Organization and security configuration", access: "organization-protected", requiresAuth: true },
  { id: "admin", section: "settings", path: "admin", label: "Admin", module: "settings", description: "Administrative route guard architecture", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin"] },
  { id: "beta-readiness", section: "beta-readiness", path: "admin/beta-readiness", label: "Beta Readiness", module: "beta-readiness", description: "Internal beta readiness and pilot launch checks", access: "role-protected", requiresAuth: true, requiredRoles: ["Super Admin", "Organization Admin"] },
  { id: "auth", section: "dashboard", path: "auth", label: "Authentication", module: "auth", description: "Guest authentication and investor preview entry", access: "guest", requiresAuth: false },
];

export function routeForSection(section: NavSection) {
  return appRoutes.find((route) => route.section === section && route.id === section) ?? appRoutes.find((route) => route.section === section) ?? appRoutes[1];
}

export function routeForPath(pathname: string) {
  const normalized = trimCharBoth(pathname, "/") || "dashboard";
  const firstSegment = normalized.split("/")[0];
  return appRoutes.find((route) => route.path === normalized) ?? appRoutes.find((route) => route.path === firstSegment) ?? appRoutes[1];
}

export function sectionFromPath(pathname: string): NavSection {
  return routeForPath(pathname).section;
}

export function sectionFromHash(hash: string): NavSection {
  const normalized = hash.replace(/^#\/?/, "");
  return appRoutes.find((route) => route.path === normalized)?.section ?? "dashboard";
}

// Employees land on a mostly-locked Executive Dashboard by default (most golden-path dashboard
// actions require Executive/Manager/Admin roles). Route them to a section they can immediately
// act on instead. Other roles keep the existing dashboard default.
export function defaultSectionForRole(role: RoleName): NavSection {
  if (role === "Employee") return "tasks";
  return "dashboard";
}
