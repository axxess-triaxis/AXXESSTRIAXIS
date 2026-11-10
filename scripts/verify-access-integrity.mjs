#!/usr/bin/env node
// Proves the database half of the access and audit integrity fixes against a real Supabase, using real
// user tokens so real RLS and triggers decide each result. Findings L1, L2, M10, L16, L17, M20:
// docs/readiness/STACK_PERSONA_ORCHESTRATION_AUDIT_2026_11_05.md
// Programs and document files: docs/readiness/PROGRAMS_AND_DOCUMENT_FILES_CLOSEOUT_2026_11_06.md
//
// LOCAL ONLY. It creates and deletes organizations and users, so it refuses any host but localhost.
//   pnpm exec supabase start
//   pnpm run supabase:db:reset
//   export NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY
//   node scripts/verify-access-integrity.mjs
// Exit code 0 and "status": "passed" only if every check passes. Prints no keys or tokens.

import { randomUUID } from "node:crypto";

const URL_ = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(URL_)) throw new Error("Local Supabase only.");
if (!ANON || !SERVICE) throw new Error("Set NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY.");
const APP_URL = (process.env.AXXESS_APP_URL ?? "").replace(/\/$/, "");
if (APP_URL && !/^http:\/\/(127\.0\.0\.1|localhost):/.test(APP_URL)) throw new Error("Local app only.");

const run = randomUUID().slice(0, 8);
const password = `Local-${randomUUID()}`;
const checks = [];
const notes = [];
const check = (name, pass, detail) => {
  checks.push({ name, pass: Boolean(pass), ...(pass ? {} : { detail }) });
};

async function call(path, { method = "GET", token, key = ANON, body, prefer = "return=representation" } = {}) {
  const response = await fetch(`${URL_}${path}`, {
    method,
    headers: { apikey: key, authorization: `Bearer ${token ?? key}`, "content-type": "application/json", prefer },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  return { status: response.status, ok: response.ok, json, code: json?.code, rows: Array.isArray(json) ? json : [] };
}
const admin = (path, options = {}) => call(path, { ...options, key: SERVICE });
const refused = (r) => r.status === 403 && r.code === "42501";

async function createOrg(label) {
  const r = await admin("/rest/v1/organizations", { method: "POST", body: { name: `Integrity ${label} ${run}`, slug: `integrity-${label}-${run}`, sector: "government" } });
  if (!r.ok) throw new Error(`organization ${r.status} ${JSON.stringify(r.json)}`);
  return r.rows[0].id;
}

async function createUser(label, organizationId, role) {
  const email = `integrity.${label}.${run}@axxess.test`;
  const a = await admin("/auth/v1/admin/users", { method: "POST", body: { email, password, email_confirm: true } });
  if (!a.ok) throw new Error(`auth ${a.status}`);
  const id = a.json.id;
  await admin("/rest/v1/profiles?on_conflict=id", { method: "POST", prefer: "resolution=merge-duplicates", body: { id, email, display_name: label, avatar_initials: "IT" } });
  const m = await admin("/rest/v1/organization_members", { method: "POST", body: { organization_id: organizationId, user_id: id, status: "active" } });
  if (!m.ok) throw new Error(`member ${m.status} ${JSON.stringify(m.json)}`);
  const u = await admin("/rest/v1/users", { method: "POST", body: { id, organization_id: organizationId, email, display_name: label, avatar_initials: "IT", role, status: "active" } });
  if (!u.ok) throw new Error(`user ${u.status} ${JSON.stringify(u.json)}`);
  const t = await call("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } });
  if (!t.ok) throw new Error(`sign-in ${t.status}`);
  return { id, email, token: t.json.access_token, organizationId };
}

const rolesOf = async (user) =>
  (await admin(`/rest/v1/user_roles?user_id=eq.${user.id}&organization_id=eq.${user.organizationId}&select=role:roles(name)`)).rows.map((row) => row.role.name).sort();
const memberStatus = async (user) =>
  (await admin(`/rest/v1/organization_members?user_id=eq.${user.id}&organization_id=eq.${user.organizationId}&select=status`)).rows[0]?.status;
const roleOf = async (user) => (await admin(`/rest/v1/users?id=eq.${user.id}&select=role`)).rows[0]?.role;

// Real Storage calls with real tokens, so the same policy the app relies on decides each result.
const BUCKET = "axxess-documents";
const storagePath = (path) => path.split("/").map(encodeURIComponent).join("/");
const uploaded = [];
async function putFile(path, content, { token, key = SERVICE } = {}) {
  const response = await fetch(`${URL_}/storage/v1/object/${BUCKET}/${storagePath(path)}`, {
    method: "POST",
    headers: { apikey: token ? ANON : key, authorization: `Bearer ${token ?? key}`, "content-type": "text/plain", "x-upsert": "true" },
    body: content,
  });
  if (response.ok) uploaded.push(path);
  return { ok: response.ok, status: response.status, text: await response.text() };
}
async function getFile(path, user) {
  const response = await fetch(`${URL_}/storage/v1/object/${BUCKET}/${storagePath(path)}`, { headers: { apikey: ANON, authorization: `Bearer ${user.token}` } });
  return { ok: response.ok, status: response.status, text: await response.text() };
}
async function signedFile(path, user) {
  const signed = await call(`/storage/v1/object/sign/${BUCKET}/${storagePath(path)}`, { method: "POST", token: user.token, body: { expiresIn: 60 } });
  const url = signed.json?.signedURL ?? signed.json?.signedUrl;
  if (!signed.ok || !url) return { ok: false, status: signed.status };
  const response = await fetch(`${URL_}/storage/v1${url.startsWith("/") ? "" : "/"}${url}`);
  return { ok: response.ok, status: response.status, text: await response.text() };
}
async function listedFile(path, user) {
  const parts = path.split("/");
  const name = parts.pop();
  const listed = await call(`/storage/v1/object/list/${BUCKET}`, { method: "POST", token: user.token, body: { prefix: parts.join("/"), limit: 100 } });
  return listed.rows.some((row) => row.name === name);
}
// Every way in: direct download, a signed link, and a folder listing. All three must agree.
async function fileAccess(path, user, content) {
  const [direct, signed, listed] = [await getFile(path, user), await signedFile(path, user), await listedFile(path, user)];
  return {
    canRead: direct.ok && direct.text === content && signed.ok && signed.text === content && listed,
    isRefused: !direct.ok && !signed.ok && !listed,
    detail: { direct: direct.status, signed: signed.status, listed },
  };
}

const orgs = [];
const users = [];
let exitCode = 1;
try {
  const orgA = await createOrg("a"); orgs.push(orgA);
  const orgB = await createOrg("b"); orgs.push(orgB);
  const superA = await createUser("super", orgA, "Super Admin"); users.push(superA);
  const adminA = await createUser("admin", orgA, "Organization Admin"); users.push(adminA);
  const employee = await createUser("employee", orgA, "Employee"); users.push(employee);
  const colleague = await createUser("colleague", orgA, "Employee"); users.push(colleague);
  const manager = await createUser("manager", orgA, "Manager"); users.push(manager);
  const guest = await createUser("guest", orgA, "Guest"); users.push(guest);
  const consultant = await createUser("consultant", orgA, "Consultant"); users.push(consultant);
  const adminB = await createUser("adminb", orgB, "Organization Admin"); users.push(adminB);

  // Sync on insert
  check("new user gets exactly one matching user_roles row", JSON.stringify(await rolesOf(employee)) === '["Employee"]', await rolesOf(employee));

  // Regression: audit triggers run as definer now, so ordinary writes must still work and be logged
  const project = await call("/rest/v1/projects", { method: "POST", token: manager.token, body: { organization_id: orgA, name: `Integrity ${run}`, owner_id: manager.id, status: "planning", priority: "medium", risk_level: "medium" } });
  check("Manager can still create a project", project.ok, project.json);
  const task = await call("/rest/v1/tasks", { method: "POST", token: employee.token, body: { organization_id: orgA, title: `Integrity ${run}`, status: "pending", priority: "medium", assignee_id: employee.id } });
  check("Employee can still create a task", task.ok, task.json);
  const taskId = task.rows[0]?.id;
  const taskAudit = (await admin(`/rest/v1/audit_logs?action=eq.task.created&resource_id=eq.${taskId}&select=actor_user_id,actor_role`)).rows[0];
  check("task trigger still logs the real actor", taskAudit?.actor_user_id === employee.id && taskAudit?.actor_role === "Employee", taskAudit);
  const managerRead = await call("/rest/v1/tasks?select=id&limit=1", { token: manager.token });
  check("Manager can still read tasks through RLS", managerRead.ok && managerRead.rows.length > 0, managerRead.status);

  // L1: suspend
  const sus = await call(`/rest/v1/users?id=eq.${employee.id}`, { method: "PATCH", token: adminA.token, body: { status: "suspended" } });
  check("admin can suspend an employee", sus.ok && sus.rows.length === 1, sus.json);
  check("L1 suspend sets organization_members to suspended", (await memberStatus(employee)) === "suspended");
  check("L1 suspend removes user_roles", (await rolesOf(employee)).length === 0);
  const susRead = await call("/rest/v1/tasks?select=id", { token: employee.token });
  check("L1 suspended user reads 0 tasks through REST", susRead.rows.length === 0, susRead.rows.length);
  const susWrite = await call("/rest/v1/tasks", { method: "POST", token: employee.token, body: { organization_id: orgA, title: "suspended", status: "pending", priority: "low" } });
  check("L1 suspended user cannot write a task through REST", refused(susWrite), susWrite.status);
  const susRpc = await call("/rest/v1/rpc/record_audit_event", { method: "POST", token: employee.token, body: { p_organization_id: orgA, p_action: "x.y", p_resource_type: "x" } });
  check("L1 suspended user cannot write an audit row", refused(susRpc), susRpc.status);
  const own = await call(`/rest/v1/users?id=eq.${employee.id}&select=status`, { token: employee.token });
  check("suspended user can still read their own status, so the app can refuse them", own.rows[0]?.status === "suspended", own.json);
  await call(`/rest/v1/users?id=eq.${employee.id}`, { method: "PATCH", token: adminA.token, body: { status: "active" } });
  check("reactivate restores organization_members", (await memberStatus(employee)) === "active");
  check("reactivate restores user_roles", JSON.stringify(await rolesOf(employee)) === '["Employee"]', await rolesOf(employee));
  const backRead = await call("/rest/v1/tasks?select=id", { token: employee.token });
  check("reactivated user can read again", backRead.rows.length > 0, backRead.rows.length);

  // L2, M10: demote
  await call(`/rest/v1/users?id=eq.${manager.id}`, { method: "PATCH", token: adminA.token, body: { role: "Guest" } });
  check("L2 demotion replaces user_roles", JSON.stringify(await rolesOf(manager)) === '["Guest"]', await rolesOf(manager));
  const demotedUsers = await call("/rest/v1/users?select=id", { token: manager.token });
  check("L2 demoted head can no longer list users through REST", demotedUsers.rows.length === 1, demotedUsers.rows.length);
  const demotedProject = await call("/rest/v1/projects", { method: "POST", token: manager.token, body: { organization_id: orgA, name: "demoted", owner_id: manager.id, status: "planning", priority: "medium", risk_level: "medium" } });
  check("L2 demoted head cannot write a project through REST", refused(demotedProject), demotedProject.status);
  await call(`/rest/v1/users?id=eq.${manager.id}`, { method: "PATCH", token: adminA.token, body: { role: "Manager" } });
  check("M10 promotion reaches user_roles", JSON.stringify(await rolesOf(manager)) === '["Manager"]', await rolesOf(manager));

  // L16: Super Admin
  const superRole = (await admin(`/rest/v1/roles?organization_id=eq.${orgA}&name=eq.Super%20Admin&select=id`)).rows[0];
  const adminRole = (await admin(`/rest/v1/roles?organization_id=eq.${orgA}&name=eq.Organization%20Admin&select=id`)).rows[0];
  const selfUp = await call(`/rest/v1/users?id=eq.${adminA.id}`, { method: "PATCH", token: adminA.token, body: { role: "Super Admin" } });
  check("L16 Organization Admin cannot promote self", refused(selfUp) && (await roleOf(adminA)) === "Organization Admin", selfUp.status);
  const otherUp = await call(`/rest/v1/users?id=eq.${employee.id}`, { method: "PATCH", token: adminA.token, body: { role: "Super Admin" } });
  check("L16 Organization Admin cannot promote another user", refused(otherUp) && (await roleOf(employee)) === "Employee", otherUp.status);
  const urIns = await call("/rest/v1/user_roles", { method: "POST", token: adminA.token, body: { organization_id: orgA, user_id: adminA.id, role_id: superRole.id } });
  check("L16 Organization Admin cannot insert a Super Admin user_roles row", refused(urIns), urIns.status);
  const urDel = await call(`/rest/v1/user_roles?user_id=eq.${superA.id}&role_id=eq.${superRole.id}`, { method: "DELETE", token: adminA.token });
  check("L16 Organization Admin cannot remove a Super Admin's row", refused(urDel) && (await rolesOf(superA)).includes("Super Admin"), urDel.status);
  const invite = await call("/rest/v1/invitations", { method: "POST", token: adminA.token, body: { organization_id: orgA, email: `integrity.inv.${run}@example.invalid`, role: "Super Admin", invited_by_user_id: adminA.id, token_hash: `hash-${run}`, expires_at: new Date(Date.now() + 86_400_000).toISOString() } });
  check("L16 Organization Admin cannot invite a Super Admin", refused(invite), invite.status);
  const rename = await call(`/rest/v1/roles?id=eq.${adminRole.id}`, { method: "PATCH", token: adminA.token, body: { name: "Super Admin" } });
  check("L16 Organization Admin cannot rename a role to Super Admin", !rename.ok, rename.status);
  const unrename = await call(`/rest/v1/roles?id=eq.${superRole.id}`, { method: "PATCH", token: adminA.token, body: { name: "Guest" } });
  check("L16 Organization Admin cannot rename the Super Admin role", !unrename.ok, unrename.status);
  const demoteSuper = await call(`/rest/v1/users?id=eq.${superA.id}`, { method: "PATCH", token: adminA.token, body: { role: "Guest" } });
  check("L16 Organization Admin cannot demote a Super Admin", refused(demoteSuper) && (await roleOf(superA)) === "Super Admin", demoteSuper.status);
  const suspendSuper = await call(`/rest/v1/users?id=eq.${superA.id}`, { method: "PATCH", token: adminA.token, body: { status: "suspended" } });
  check("L16 Organization Admin cannot suspend a Super Admin", refused(suspendSuper), suspendSuper.status);
  const superGrant = await call(`/rest/v1/users?id=eq.${adminA.id}`, { method: "PATCH", token: superA.token, body: { role: "Super Admin" } });
  check("a Super Admin can grant Super Admin", superGrant.ok && superGrant.rows.length === 1 && (await rolesOf(adminA)).includes("Super Admin"), superGrant.json);
  const superRevoke = await call(`/rest/v1/users?id=eq.${adminA.id}`, { method: "PATCH", token: superA.token, body: { role: "Organization Admin" } });
  check("a Super Admin can remove Super Admin", superRevoke.ok && JSON.stringify(await rolesOf(adminA)) === '["Organization Admin"]', superRevoke.json);
  const serviceGrant = await admin(`/rest/v1/users?id=eq.${guest.id}`, { method: "PATCH", body: { role: "Super Admin" } });
  check("service role, used by provisioning, is not blocked", serviceGrant.ok, serviceGrant.json);
  await admin(`/rest/v1/users?id=eq.${guest.id}`, { method: "PATCH", body: { role: "Guest" } });
  const guestToAdmin = await call(`/rest/v1/users?id=eq.${guest.id}`, { method: "PATCH", token: guest.token, body: { role: "Organization Admin" } });
  check("Guest cannot promote self", guestToAdmin.rows.length === 0 && (await roleOf(guest)) === "Guest", guestToAdmin.status);
  const globalRole = await call("/rest/v1/roles", { method: "POST", token: guest.token, body: { organization_id: null, name: "Guest", description: "synthetic" } });
  check("a member cannot write a role with no organization", !globalRole.ok, globalRole.status);

  // L17, M20: audit
  const direct = await call("/rest/v1/audit_logs", { method: "POST", token: guest.token, prefer: "return=minimal", body: { organization_id: orgA, actor_user_id: adminA.id, actor_role: "Organization Admin", action: "integrity.forged", resource_type: "users" } });
  check("L17 member cannot insert a spoofed audit row", refused(direct), direct.status);
  const directAdmin = await call("/rest/v1/audit_logs", { method: "POST", token: adminA.token, prefer: "return=minimal", body: { organization_id: orgA, actor_user_id: superA.id, action: "integrity.forged", resource_type: "users" } });
  check("L17 admin cannot insert a spoofed audit row", refused(directAdmin), directAdmin.status);
  check("L17 no forged row was stored", (await admin("/rest/v1/audit_logs?action=eq.integrity.forged&select=id")).rows.length === 0);
  const rpc = await call("/rest/v1/rpc/record_audit_event", { method: "POST", token: guest.token, body: { p_organization_id: orgA, p_action: "integrity.member", p_resource_type: "test", p_metadata: { actor_user_id: adminA.id } } });
  check("M20 non-admin audit write succeeds", rpc.ok && rpc.rows.length === 1, rpc.json);
  const stored = (await admin("/rest/v1/audit_logs?action=eq.integrity.member&select=actor_user_id,actor_role,organization_id")).rows[0];
  check("M20 stored row names the real actor and role", stored?.actor_user_id === guest.id && stored?.actor_role === "Guest" && stored?.organization_id === orgA, stored);
  const reserved = await call("/rest/v1/rpc/record_audit_event", { method: "POST", token: guest.token, body: { p_organization_id: orgA, p_action: "user.access_updated", p_resource_type: "users" } });
  check("L17 member cannot write a reserved admin action", refused(reserved), reserved.status);
  const reservedAdmin = await call("/rest/v1/rpc/record_audit_event", { method: "POST", token: adminA.token, body: { p_organization_id: orgA, p_action: "user.access_updated", p_resource_type: "users" } });
  check("admin can write a reserved action", reservedAdmin.ok, reservedAdmin.json);
  const cross = await call("/rest/v1/rpc/record_audit_event", { method: "POST", token: adminB.token, body: { p_organization_id: orgA, p_action: "integrity.cross", p_resource_type: "test" } });
  check("another tenant's admin cannot write into this tenant", refused(cross), cross.status);
  const anon = await call("/rest/v1/rpc/record_audit_event", { method: "POST", body: { p_organization_id: orgA, p_action: "integrity.anon", p_resource_type: "test" } });
  check("signed-out caller cannot write an audit row", !anon.ok, anon.status);
  const aid = (await admin(`/rest/v1/audit_logs?organization_id=eq.${orgA}&select=id&limit=1`)).rows[0]?.id;
  const tamper = await call(`/rest/v1/audit_logs?id=eq.${aid}`, { method: "PATCH", token: adminA.token, body: { action: "integrity.tampered" } });
  const erase = await call(`/rest/v1/audit_logs?id=eq.${aid}`, { method: "DELETE", token: adminA.token });
  check("admin cannot change or delete an audit row", tamper.rows.length === 0 && erase.rows.length === 0);

  // API role checks: direct database calls follow the same table as the routes (L3, L6, L8, L9, L10, L13, L18)
  const employee2 = await createUser("employee2", orgA, "Employee"); users.push(employee2);
  const rows = async (path, user) => (await call(path, { token: user.token })).rows;
  const ids = (list) => list.map((row) => row.id).sort();

  const mineLead = await call("/rest/v1/crm_leads", { method: "POST", token: employee.token, body: { organization_id: orgA, title: `Mine ${run}`, owner_user_id: employee.id, created_by: employee.id, estimated_value: 100 } });
  check("L18 Employee can create their own lead", mineLead.ok, mineLead.json);
  const otherLead = await call("/rest/v1/crm_leads", { method: "POST", token: employee2.token, body: { organization_id: orgA, title: `Other ${run}`, owner_user_id: employee2.id, created_by: employee2.id, estimated_value: 200 } });
  check("L18 a second Employee can create their own lead", otherLead.ok, otherLead.json);
  const mineId = mineLead.rows[0]?.id;
  const otherId = otherLead.rows[0]?.id;
  check("L18 Employee sees exactly their own leads", JSON.stringify(ids(await rows("/rest/v1/crm_leads?select=id", employee))) === JSON.stringify([mineId]));
  check("L18 Manager sees both leads", JSON.stringify(ids(await rows("/rest/v1/crm_leads?select=id", manager))) === JSON.stringify([mineId, otherId].sort()));
  const assignedAway = await call("/rest/v1/crm_leads", { method: "POST", token: employee.token, body: { organization_id: orgA, title: `Away ${run}`, owner_user_id: employee2.id, created_by: employee.id } });
  check("L18 Employee cannot create a lead owned by someone else", refused(assignedAway), assignedAway.status);
  for (const [label, user] of [["Guest", guest], ["Consultant", consultant]]) {
    check(`L3 ${label} reads 0 leads through REST`, (await rows("/rest/v1/crm_leads?select=id", user)).length === 0);
    const lead = await call("/rest/v1/crm_leads", { method: "POST", token: user.token, body: { organization_id: orgA, title: "refused", created_by: user.id, owner_user_id: user.id } });
    check(`L13 ${label} cannot create a lead through REST`, refused(lead), lead.status);
  }

  const watch = await call("/rest/v1/financial_watch_items", { method: "POST", token: manager.token, body: { organization_id: orgA, title: `Watch ${run}`, category: "accounts_actionable", threshold_type: "above", threshold_amount: 1, created_by: manager.id } });
  check("L6 Manager can create a watch item", watch.ok, watch.json);
  for (const [label, user] of [["Employee", employee], ["Consultant", consultant], ["Guest", guest]]) {
    check(`L6 ${label} reads 0 watch items through REST`, (await rows("/rest/v1/financial_watch_items?select=id", user)).length === 0);
    const item = await call("/rest/v1/financial_watch_items", { method: "POST", token: user.token, body: { organization_id: orgA, title: "refused", category: "accounts_actionable", threshold_type: "above", threshold_amount: 1, created_by: user.id } });
    check(`L6 ${label} cannot create a watch item through REST`, refused(item), item.status);
  }

  const contact = await call("/rest/v1/stakeholders", { method: "POST", token: manager.token, body: { organization_id: orgA, name: `Contact ${run}` } });
  check("L8 Manager can create a stakeholder", contact.ok, contact.json);
  check("L8 Employee reads stakeholders", (await rows("/rest/v1/stakeholders?select=id", employee)).length > 0);
  await admin("/rest/v1/workflow_timeline_events", { method: "POST", body: { organization_id: orgA, resource_type: "project", event_type: "workflow_action_created", title: `Timeline ${run}`, actor_user_id: manager.id } });
  const ownEvent = await admin("/rest/v1/workflow_timeline_events", { method: "POST", body: { organization_id: orgA, resource_type: "task", event_type: "workflow_action_created", title: `Own timeline ${run}`, actor_user_id: employee.id } });
  check("Employee reads exactly the timeline events they performed", JSON.stringify(ids(await rows("/rest/v1/workflow_timeline_events?select=id", employee))) === JSON.stringify([ownEvent.rows[0]?.id]), ownEvent.json);
  check("Manager reads the whole workflow timeline", (await rows("/rest/v1/workflow_timeline_events?select=id", manager)).length >= 2);
  for (const [label, user] of [["Guest", guest], ["Consultant", consultant]]) {
    check(`L8 ${label} reads 0 stakeholders through REST`, (await rows("/rest/v1/stakeholders?select=id", user)).length === 0);
    const note = await call("/rest/v1/stakeholder_notes", { method: "POST", token: user.token, body: { organization_id: orgA, title: "refused", body: "refused", created_by_user_id: user.id } });
    check(`L8 ${label} cannot create a stakeholder note through REST`, refused(note), note.status);
    check(`L9 ${label} reads 0 timeline events through REST`, (await rows("/rest/v1/workflow_timeline_events?select=id", user)).length === 0);
  }

  // Outside roles see exactly what is theirs, and staff still see the tenant
  const outsideProject = await call("/rest/v1/projects", { method: "POST", token: manager.token, body: { organization_id: orgA, name: `Outside ${run}`, owner_id: manager.id, status: "planning", priority: "medium", risk_level: "medium" } });
  const outsideProjectId = outsideProject.rows[0]?.id;
  const assigned = await call("/rest/v1/tasks", { method: "POST", token: manager.token, body: { organization_id: orgA, project_id: outsideProjectId, title: `Assigned ${run}`, status: "pending", priority: "medium", assignee_id: guest.id } });
  check("Manager can assign a task to a Guest", assigned.ok, assigned.json);
  const assignedId = assigned.rows[0]?.id;
  check("L9 Guest sees exactly their assigned task", JSON.stringify(ids(await rows("/rest/v1/tasks?select=id", guest))) === JSON.stringify([assignedId]));
  check("L9 Guest sees only the project holding that task", JSON.stringify(ids(await rows("/rest/v1/projects?select=id", guest))) === JSON.stringify([outsideProjectId]));
  check("L9 Consultant with no assignment sees 0 tasks", (await rows("/rest/v1/tasks?select=id", consultant)).length === 0);
  check("L9 Consultant with no assignment sees 0 projects", (await rows("/rest/v1/projects?select=id", consultant)).length === 0);

  // An Employee sees their own work and not a colleague's, and cannot change a colleague's
  const newProject = (name) => call("/rest/v1/projects", { method: "POST", token: manager.token, body: { organization_id: orgA, name: `${name} ${run}`, owner_id: manager.id, status: "planning", priority: "medium", risk_level: "medium" } });
  const newTask = (token, title, fields) => call("/rest/v1/tasks", { method: "POST", token, body: { organization_id: orgA, title: `${title} ${run}`, status: "pending", priority: "medium", ...fields } });
  const handedProject = (await newProject("Handed")).rows[0]?.id;
  const colleagueProject = (await newProject("Colleague")).rows[0]?.id;
  const linkedProject = (await newProject("Linked")).rows[0]?.id;
  const handedTask = (await newTask(manager.token, "Handed", { assignee_id: employee.id, project_id: handedProject })).rows[0]?.id;
  const colleagueTask = (await newTask(manager.token, "Colleague", { assignee_id: colleague.id, project_id: colleagueProject })).rows[0]?.id;
  const createdForOther = (await newTask(employee.token, "Created", { assignee_id: colleague.id, project_id: linkedProject, created_by_user_id: employee.id })).rows[0]?.id;
  check("Employee can create a task and assign it to a colleague", Boolean(createdForOther));
  const employeeTasks = ids(await rows("/rest/v1/tasks?select=id", employee));
  check("Employee sees a task assigned to them", employeeTasks.includes(handedTask));
  check("Employee sees a task they created for someone else", employeeTasks.includes(createdForOther));
  check("Employee does not see a colleague's task", !employeeTasks.includes(colleagueTask));
  check("Employee does not see a Guest's task", !employeeTasks.includes(assignedId));
  const taskTitle = async (id) => (await admin(`/rest/v1/tasks?id=eq.${id}&select=title`)).rows[0]?.title;
  const changed = await call(`/rest/v1/tasks?id=eq.${colleagueTask}`, { method: "PATCH", token: employee.token, body: { title: "changed by a colleague" } });
  check("Employee changes 0 rows on a colleague's task", changed.rows.length === 0 && (await taskTitle(colleagueTask)) === `Colleague ${run}`, changed.json);
  const deleted = await call(`/rest/v1/tasks?id=eq.${colleagueTask}`, { method: "DELETE", token: employee.token });
  check("Employee deletes 0 rows on a colleague's task", deleted.rows.length === 0 && (await taskTitle(colleagueTask)) === `Colleague ${run}`, deleted.json);
  const ownUpdate = await call(`/rest/v1/tasks?id=eq.${handedTask}`, { method: "PATCH", token: employee.token, body: { status: "in-progress" } });
  check("Employee can update a task assigned to them", ownUpdate.rows.length === 1, ownUpdate.json);
  const managerUpdate = await call(`/rest/v1/tasks?id=eq.${colleagueTask}`, { method: "PATCH", token: manager.token, body: { status: "in-progress" } });
  check("Manager can still change anyone's task", managerUpdate.rows.length === 1, managerUpdate.json);
  check("Manager still sees a colleague's task", ids(await rows("/rest/v1/tasks?select=id", manager)).includes(colleagueTask));
  const employeeProjects = ids(await rows("/rest/v1/projects?select=id", employee));
  check("Employee sees a project holding their assigned task", employeeProjects.includes(handedProject));
  check("Employee sees a project holding a task they created", employeeProjects.includes(linkedProject));
  check("Employee does not see a project they have no part in", !employeeProjects.includes(colleagueProject));
  check("Employee colleague sees their own project", ids(await rows("/rest/v1/projects?select=id", colleague)).includes(colleagueProject));
  check("Manager still sees every project", ids(await rows("/rest/v1/projects?select=id", manager)).includes(colleagueProject));

  const meeting = await call("/rest/v1/meetings", { method: "POST", token: manager.token, body: { organization_id: orgA, title: `Meeting ${run}`, starts_at: new Date().toISOString() } });
  check("Manager can create a meeting", meeting.ok, meeting.json);
  const meetingId = meeting.rows[0]?.id;
  const otherMeeting = await call("/rest/v1/meetings", { method: "POST", token: manager.token, body: { organization_id: orgA, title: `Other meeting ${run}`, starts_at: new Date().toISOString() } });
  check("L9 Guest sees 0 meetings before being invited", (await rows("/rest/v1/meetings?select=id", guest)).length === 0);
  await admin("/rest/v1/meeting_attendees", { method: "POST", body: { meeting_id: meetingId, user_id: guest.id } });
  check("L9 Guest sees exactly the meeting they attend", JSON.stringify(ids(await rows("/rest/v1/meetings?select=id", guest))) === JSON.stringify([meetingId]));

  // The app saves participants in meetings.attendee_ids, not in meeting_attendees
  const listed = await call("/rest/v1/meetings", { method: "POST", token: manager.token, body: { organization_id: orgA, title: `Listed ${run}`, starts_at: new Date().toISOString(), attendee_ids: [employee.id, consultant.id] } });
  const listedId = listed.rows[0]?.id;
  check("Manager can create a meeting with participants", listed.ok, listed.json);
  const employeeMeetings = ids(await rows("/rest/v1/meetings?select=id", employee));
  check("Employee participant sees the meeting", employeeMeetings.includes(listedId));
  check("Consultant participant sees the meeting", ids(await rows("/rest/v1/meetings?select=id", consultant)).includes(listedId));
  check("Employee does not see a meeting they are not part of", !employeeMeetings.includes(otherMeeting.rows[0]?.id));
  check("Colleague not listed does not see the meeting", !ids(await rows("/rest/v1/meetings?select=id", colleague)).includes(listedId));
  check("Manager still sees every meeting", ids(await rows("/rest/v1/meetings?select=id", manager)).includes(otherMeeting.rows[0]?.id));

  const orgDoc = await admin("/rest/v1/documents", { method: "POST", body: { organization_id: orgA, name: `Org doc ${run}`, storage_path: `organizations/${orgA}/org-${run}.txt`, mime_type: "text/plain", tenant_id: orgA, visibility: "organization", owner_user_id: manager.id, created_by_user_id: manager.id } });
  check("a tenant-wide document exists", orgDoc.ok, orgDoc.json);
  check("L10 Consultant cannot read a tenant-wide document", (await rows(`/rest/v1/documents?id=eq.${orgDoc.rows[0]?.id}&select=id`, consultant)).length === 0);
  check("L10 Employee can read a tenant-wide document", (await rows(`/rest/v1/documents?id=eq.${orgDoc.rows[0]?.id}&select=id`, employee)).length === 1);
  const ownDoc = await admin("/rest/v1/documents", { method: "POST", body: { organization_id: orgA, name: `Own doc ${run}`, storage_path: `organizations/${orgA}/own-${run}.txt`, mime_type: "text/plain", tenant_id: orgA, visibility: "private", owner_user_id: consultant.id, created_by_user_id: consultant.id } });
  check("L10 Consultant keeps their own document", (await rows(`/rest/v1/documents?id=eq.${ownDoc.rows[0]?.id}&select=id`, consultant)).length === 1, ownDoc.json);

  // Programs. Staff see all. Outside roles see only a program holding a project they can already see.
  const guestNoWork = await createUser("guest2", orgA, "Guest"); users.push(guestNoWork);
  const consultantNoWork = await createUser("consultant2", orgA, "Consultant"); users.push(consultantNoWork);
  const newProgram = async (label) => (await admin("/rest/v1/programs", { method: "POST", body: { organization_id: orgA, name: `${label} ${run}`, status: "planning" } })).rows[0]?.id;
  const guestProgramId = await newProgram("Guest program");
  const consultantProgramId = await newProgram("Consultant program");
  const emptyProgramId = await newProgram("Unrelated program");
  await admin(`/rest/v1/projects?id=eq.${outsideProjectId}`, { method: "PATCH", body: { program_id: guestProgramId } });
  const consultantProject = await call("/rest/v1/projects", { method: "POST", token: manager.token, body: { organization_id: orgA, program_id: consultantProgramId, name: `Consultant ${run}`, owner_id: manager.id, status: "planning", priority: "medium", risk_level: "medium" } });
  const consultantTask = await call("/rest/v1/tasks", { method: "POST", token: manager.token, body: { organization_id: orgA, project_id: consultantProject.rows[0]?.id, title: `Consultant ${run}`, status: "pending", priority: "medium", assignee_id: consultant.id } });
  check("Manager can assign a task to a Consultant", consultantTask.ok, consultantTask.json);
  const allPrograms = [guestProgramId, consultantProgramId, emptyProgramId];
  for (const [label, user] of [["Manager", manager], ["Employee", employee]]) {
    const seen = ids(await rows("/rest/v1/programs?select=id", user));
    check(`programs: ${label} reads every program through REST`, allPrograms.every((id) => seen.includes(id)), seen);
  }
  for (const [label, user] of [["Guest with no work", guestNoWork], ["Consultant with no work", consultantNoWork]]) {
    const seen = await rows("/rest/v1/programs?select=id", user);
    check(`programs: ${label} reads 0 programs through REST`, seen.length === 0, seen.length);
  }
  check("programs: Guest with a task reads only that project's program", JSON.stringify(ids(await rows("/rest/v1/programs?select=id", guest))) === JSON.stringify([guestProgramId]));
  check("programs: Consultant with a task reads only that project's program", JSON.stringify(ids(await rows("/rest/v1/programs?select=id", consultant))) === JSON.stringify([consultantProgramId]));
  check("programs: another tenant's admin reads none of these programs", !ids(await rows("/rest/v1/programs?select=id", adminB)).some((id) => allPrograms.includes(id)));
  const guestProgramWrite = await call("/rest/v1/programs", { method: "POST", token: guest.token, body: { organization_id: orgA, name: `Refused ${run}`, status: "planning" } });
  check("programs: Guest cannot create a program through REST", refused(guestProgramWrite), guestProgramWrite.status);
  check("programs: Manager can still create a program", (await call("/rest/v1/programs", { method: "POST", token: manager.token, body: { organization_id: orgA, name: `Allowed ${run}`, status: "planning" } })).ok);

  // Document files follow documents_sprint9_select, through every way of reaching a file.
  const docPath = (documentId, versionId, name) => `organizations/${orgA}/documents/${documentId}/versions/${versionId}/${name}`;
  const newDocument = async (label, visibility, owner) => {
    const id = randomUUID();
    const path = docPath(id, randomUUID(), `${label}.txt`);
    const content = `${label} ${run}`;
    const put = await putFile(path, content);
    if (!put.ok) throw new Error(`upload ${put.status} ${put.text}`);
    const doc = await admin("/rest/v1/documents", { method: "POST", body: { id, organization_id: orgA, tenant_id: orgA, name: `${label} ${run}`, storage_path: path, mime_type: "text/plain", visibility, owner_user_id: owner.id, created_by_user_id: owner.id } });
    if (!doc.ok) throw new Error(`document ${doc.status} ${JSON.stringify(doc.json)}`);
    return { id, path, content };
  };
  const share = (documentId, principalType, principalId, expiresAt) =>
    admin("/rest/v1/document_permissions", { method: "POST", body: { organization_id: orgA, document_id: documentId, principal_type: principalType, principal_id: principalId, access_level: "viewer", expires_at: expiresAt ?? null, created_by_user_id: manager.id } });
  const expectRead = async (name, file, user) => {
    const access = await fileAccess(file.path, user, file.content);
    check(`files: ${name}`, access.canRead, access.detail);
  };
  const expectRefused = async (name, file, user) => {
    const access = await fileAccess(file.path, user, file.content);
    check(`files: ${name}`, access.isRefused, access.detail);
  };

  const hidden = await newDocument("hidden", "private", manager);
  const hiddenVersion = { path: docPath(hidden.id, randomUUID(), "hidden-v2.txt"), content: `hidden v2 ${run}` };
  await putFile(hiddenVersion.path, hiddenVersion.content);
  await admin("/rest/v1/document_versions", { method: "POST", body: { organization_id: orgA, document_id: hidden.id, version_number: 2, file_name: "hidden-v2.txt", mime_type: "text/plain", storage_path: hiddenVersion.path } });
  for (const [label, user] of [["Guest", guest], ["Consultant", consultant]]) {
    check(`files: ${label} cannot see the hidden document's row`, (await rows(`/rest/v1/documents?id=eq.${hidden.id}&select=id`, user)).length === 0);
    await expectRefused(`${label} is refused the hidden document's file`, hidden, user);
    await expectRefused(`${label} is refused the hidden document's version file`, hiddenVersion, user);
  }
  await expectRefused("Employee is refused a private document's file they cannot see", hidden, employee);
  await expectRead("the owner still fetches their private file", hidden, manager);
  await expectRead("the owner still fetches their version file", hiddenVersion, manager);
  await expectRead("Organization Admin still fetches any file", hidden, adminA);
  await expectRead("Super Admin still fetches any file", hidden, superA);
  await expectRefused("another tenant's admin is refused", hidden, adminB);

  const tenantWide = await newDocument("tenantwide", "organization", manager);
  await expectRead("Employee fetches an organization-wide file", tenantWide, employee);
  await expectRefused("Guest is refused an organization-wide file", tenantWide, guest);
  await expectRefused("Consultant is refused an organization-wide file", tenantWide, consultant);

  const ownByConsultant = await newDocument("consultantown", "private", consultant);
  await expectRead("Consultant fetches the file of a document they own", ownByConsultant, consultant);
  await expectRefused("another Consultant is refused it", ownByConsultant, consultantNoWork);

  const sharedDoc = await newDocument("shared", "shared", manager);
  const shareGuest = await share(sharedDoc.id, "user", guest.id);
  const shareConsultant = await share(sharedDoc.id, "user", consultant.id);
  check("a document can be shared with a Guest and a Consultant", shareGuest.ok && shareConsultant.ok, [shareGuest.json, shareConsultant.json]);
  await expectRead("Guest it is shared with fetches the file", sharedDoc, guest);
  await expectRead("Consultant it is shared with fetches the file", sharedDoc, consultant);
  await expectRefused("Guest it is not shared with is refused", sharedDoc, guestNoWork);
  await expectRefused("Consultant it is not shared with is refused", sharedDoc, consultantNoWork);

  const expiredDoc = await newDocument("expired", "shared", manager);
  await share(expiredDoc.id, "user", guest.id, "2020-01-01T00:00:00Z");
  await expectRefused("Guest with an expired share is refused", expiredDoc, guest);

  await admin(`/rest/v1/users?id=eq.${guest.id}`, { method: "PATCH", body: { status: "suspended" } });
  await expectRefused("a suspended Guest loses a file shared with them", sharedDoc, guest);
  await admin(`/rest/v1/users?id=eq.${guest.id}`, { method: "PATCH", body: { status: "active" } });
  await expectRead("a reactivated Guest gets it back", sharedDoc, guest);

  // A file never differs from its row, including share types the document rule may not honour.
  for (const principal of ["role", "organization"]) {
    const doc = await newDocument(`share-${principal}`, "shared", manager);
    const guestRole = (await admin(`/rest/v1/user_roles?user_id=eq.${guest.id}&organization_id=eq.${orgA}&select=role_id`)).rows[0]?.role_id;
    await share(doc.id, principal, principal === "role" ? guestRole : orgA);
    const rowVisible = (await rows(`/rest/v1/documents?id=eq.${doc.id}&select=id`, guest)).length === 1;
    const access = await fileAccess(doc.path, guest, doc.content);
    check(`files: a ${principal} share gives a Guest the file only if it gives them the row`, rowVisible ? access.canRead : access.isRefused, { rowVisible, ...access.detail });
    notes.push(`A share by ${principal} ${rowVisible ? "reaches" : "does not reach"} a Guest's documents row.`);
  }

  // Upload order in the app: the file first, then its row. Without a row the uploader must still get through.
  const newId = randomUUID();
  const uploadFile = { path: docPath(newId, randomUUID(), "upload.txt"), content: `upload ${run}` };
  const firstPut = await putFile(uploadFile.path, uploadFile.content, { token: employee.token });
  check("files: Employee uploads with upsert before any row exists", firstPut.ok, firstPut);
  check("files: Employee can upload the same path again", (await putFile(uploadFile.path, uploadFile.content, { token: employee.token })).ok);
  await expectRead("the uploader reads their file before its row exists", uploadFile, employee);
  await expectRefused("another Employee cannot read a file with no row", uploadFile, employee2);
  await expectRefused("a Manager cannot read a file with no row", uploadFile, manager);
  await expectRead("an Organization Admin can read a file with no row", uploadFile, adminA);
  const uploadRow = await call("/rest/v1/documents", { method: "POST", token: employee.token, body: { id: newId, organization_id: orgA, tenant_id: orgA, name: `upload ${run}`, storage_path: uploadFile.path, mime_type: "text/plain", visibility: "organization", owner_user_id: employee.id, created_by_user_id: employee.id } });
  check("files: Employee creates the row after uploading", uploadRow.ok, uploadRow.json);
  await expectRead("another Employee reads it once it is organization-wide", uploadFile, employee2);
  await expectRefused("Guest stays refused after the row exists", uploadFile, guest);

  const uploadId = randomUUID();
  const chunk = { path: `organizations/${orgA}/_upload-chunks/${uploadId}/0`, content: `chunk ${run}` };
  check("files: Employee stages an upload chunk", (await putFile(chunk.path, chunk.content, { token: employee.token })).ok);
  check("files: the uploader reads their own chunk", (await getFile(chunk.path, employee)).text === chunk.content);
  check("files: another Employee cannot read the chunk", !(await getFile(chunk.path, employee2)).ok);
  check("files: a Manager cannot read the chunk", !(await getFile(chunk.path, manager)).ok);
  const guestPut = await putFile(`organizations/${orgA}/_upload-chunks/${randomUUID()}/0`, "x", { token: guest.token });
  check("files: Guest still cannot upload", !guestPut.ok, guestPut.status);

  // Adding a row that names someone's hidden file must not unlock it.
  const claim = await call("/rest/v1/documents", { method: "POST", token: employee2.token, body: { organization_id: orgA, tenant_id: orgA, name: `claim ${run}`, storage_path: hidden.path, mime_type: "text/plain", visibility: "private", owner_user_id: employee2.id, created_by_user_id: employee2.id } });
  check("files: an Employee can add a row that names a hidden path", claim.ok, claim.json);
  await expectRefused("that row does not unlock the hidden file", hidden, employee2);

  // Paths not built from a document id (text-only documents) match on the row's exact storage_path.
  const textFile = { path: `organizations/${orgA}/knowledge/text-${run}.txt`, content: `text ${run}` };
  await putFile(textFile.path, textFile.content);
  await admin("/rest/v1/documents", { method: "POST", body: { organization_id: orgA, tenant_id: orgA, name: `text ${run}`, storage_path: textFile.path, mime_type: "text/plain", visibility: "organization", owner_user_id: manager.id, created_by_user_id: manager.id } });
  await expectRead("Employee fetches a non-standard path through its row", textFile, employee);
  await expectRefused("Guest is refused a non-standard path", textFile, guest);
  const looseFile = { path: `organizations/${orgA}/knowledge/loose-${run}.txt`, content: `loose ${run}` };
  await putFile(looseFile.path, looseFile.content);
  await expectRefused("Employee is refused a non-standard path with no row", looseFile, employee);
  await expectRead("Organization Admin reads a non-standard path with no row", looseFile, adminA);
  const versionOnly = { path: `organizations/${orgA}/knowledge/version-${run}.txt`, content: `version ${run}` };
  await putFile(versionOnly.path, versionOnly.content);
  await admin("/rest/v1/document_versions", { method: "POST", body: { organization_id: orgA, document_id: tenantWide.id, version_number: 7, file_name: "version.txt", mime_type: "text/plain", storage_path: versionOnly.path } });
  await expectRead("Employee fetches a non-standard version file of a document they can see", versionOnly, employee);
  await expectRefused("Guest is refused that version file", versionOnly, guest);

  // The same rules through the running app, when one is pointed at this Supabase (AXXESS_APP_URL).
  if (APP_URL) {
    const signIn = async (user) => {
      const response = await fetch(`${APP_URL}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: user.email, password }) });
      if (!response.ok) throw new Error(`app sign-in ${response.status}`);
      return (response.headers.getSetCookie() ?? []).map((cookie) => cookie.split(";")[0]).join("; ");
    };
    const appCall = async (cookie, path, body) => {
      const response = await fetch(`${APP_URL}${path}`, { method: body ? "POST" : "GET", headers: { cookie, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined, redirect: "manual" });
      const text = await response.text();
      let json = null;
      try { json = JSON.parse(text); } catch { /* not JSON */ }
      return { status: response.status, json, rows: Array.isArray(json) ? json : [] };
    };
    const download = (cookie, file) => appCall(cookie, "/api/documents/storage-url", { action: "download", path: file.path });
    const extract = (cookie, file) => appCall(cookie, "/api/documents/extract", { path: file.path, mimeType: "text/plain" });

    const programIds = (r) => r.rows.map((row) => row.id).sort();
    const cookies = { guest: await signIn(guest), consultant: await signIn(consultant), guestNoWork: await signIn(guestNoWork), consultantNoWork: await signIn(consultantNoWork), manager: await signIn(manager), employee: await signIn(employee) };

    for (const [label, cookie] of [["Guest with no work", cookies.guestNoWork], ["Consultant with no work", cookies.consultantNoWork]]) {
      const r = await appCall(cookie, "/api/repositories/programs");
      check(`API: ${label} gets 200 and 0 programs`, r.status === 200 && r.rows.length === 0, { status: r.status, rows: r.rows.length });
      const byId = await appCall(cookie, `/api/repositories/programs?id=${emptyProgramId}`);
      check(`API: ${label} cannot read a program by id`, byId.rows.length === 0, byId.rows.length);
    }
    const guestPrograms = await appCall(cookies.guest, "/api/repositories/programs");
    check("API: Guest with a task gets only that project's program", guestPrograms.status === 200 && JSON.stringify(programIds(guestPrograms)) === JSON.stringify([guestProgramId]), programIds(guestPrograms));
    const consultantPrograms = await appCall(cookies.consultant, "/api/repositories/programs");
    check("API: Consultant with a task gets only that project's program", consultantPrograms.status === 200 && JSON.stringify(programIds(consultantPrograms)) === JSON.stringify([consultantProgramId]), programIds(consultantPrograms));
    const employeePrograms = await appCall(cookies.employee, "/api/repositories/programs?pageSize=200");
    check("API: Employee gets every program", allPrograms.every((id) => programIds(employeePrograms).includes(id)), employeePrograms.status);

    for (const [label, cookie] of [["Guest", cookies.guest], ["Consultant", cookies.consultant]]) {
      const link = await download(cookie, hidden);
      check(`API: ${label} gets 404 and no link for a hidden file`, link.status === 404 && !link.json?.signedUrl, link.status);
      const text = await extract(cookie, hidden);
      check(`API: ${label} gets 404 and no text extracting a hidden file`, text.status === 404 && !text.json?.extraction, text.status);
      const orgLink = await download(cookie, tenantWide);
      check(`API: ${label} gets 404 for an organization-wide file`, orgLink.status === 404, orgLink.status);
      const shared = await download(cookie, sharedDoc);
      const sharedBytes = shared.json?.signedUrl ? await (await fetch(shared.json.signedUrl)).text() : undefined;
      check(`API: ${label} gets a working link for a file shared with them`, shared.status === 200 && sharedBytes === sharedDoc.content, shared.status);
      const sharedText = await extract(cookie, sharedDoc);
      check(`API: ${label} can extract a file shared with them`, sharedText.status === 200 && sharedText.json?.extraction?.text?.includes(sharedDoc.content), sharedText.status);
    }
    const ownerLink = await download(cookies.manager, hidden);
    const ownerBytes = ownerLink.json?.signedUrl ? await (await fetch(ownerLink.json.signedUrl)).text() : undefined;
    check("API: the owner gets a working link for their private file", ownerLink.status === 200 && ownerBytes === hidden.content, ownerLink.status);
    const consultantOwn = await download(cookies.consultant, ownByConsultant);
    check("API: Consultant gets a link for a document they own", consultantOwn.status === 200, consultantOwn.status);
    const employeeHidden = await download(cookies.employee, hidden);
    check("API: Employee gets 404 for a private file they cannot see", employeeHidden.status === 404, employeeHidden.status);
  } else {
    notes.push("API checks skipped: set AXXESS_APP_URL to a running local build to include them.");
  }

  // Suspending still removes an outside role's assigned work
  await admin(`/rest/v1/users?id=eq.${guest.id}`, { method: "PATCH", body: { status: "suspended" } });
  check("L1 a suspended Guest loses their assigned task", (await rows("/rest/v1/tasks?select=id", guest)).length === 0);
  await admin(`/rest/v1/users?id=eq.${guest.id}`, { method: "PATCH", body: { status: "active" } });

  const crossLeads = await rows("/rest/v1/crm_leads?select=id", adminB);
  check("another tenant's admin sees none of these leads", crossLeads.length === 0, crossLeads.length);

  // Cross-tenant
  const crossRole = await call(`/rest/v1/users?id=eq.${employee.id}`, { method: "PATCH", token: adminB.token, body: { role: "Guest" } });
  check("another tenant's admin cannot change a user", crossRole.rows.length === 0 && (await roleOf(employee)) === "Employee", crossRole.status);

  exitCode = checks.every((c) => c.pass) ? 0 : 1;
} catch (error) {
  checks.push({ name: "script completed", pass: false, detail: String(error?.message ?? error) });
} finally {
  if (uploaded.length) await admin(`/storage/v1/object/${BUCKET}`, { method: "DELETE", body: { prefixes: uploaded } }).catch(() => undefined);
  for (const id of orgs) await admin(`/rest/v1/organizations?id=eq.${id}`, { method: "DELETE" }).catch(() => undefined);
  for (const user of users) {
    await admin(`/auth/v1/admin/users/${user.id}`, { method: "DELETE" }).catch(() => undefined);
    await admin(`/rest/v1/profiles?id=eq.${user.id}`, { method: "DELETE" }).catch(() => undefined);
  }
}

const failed = checks.filter((c) => !c.pass);
console.log(JSON.stringify({ status: exitCode === 0 ? "passed" : "failed", total: checks.length, passed: checks.length - failed.length, failed, notes }, null, 2));
process.exit(exitCode);
