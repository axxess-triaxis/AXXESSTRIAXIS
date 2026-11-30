// Headers for every worker call to AXXESS (2026-11-26). The bypass value is Vercel's "Protection
// Bypass for Automation" secret for a protected deployment (staging). It is read from Secrets
// Manager by ARN at run time and never logged. Production sets none, so it sends no extra header.
export type WorkerAuth = { token: string; bypass?: string };

export function workerHeaders(auth: WorkerAuth): Record<string, string> {
  const headers: Record<string, string> = { Authorization: `Bearer ${auth.token}`, "Content-Type": "application/json" };
  if (auth.bypass) headers["x-vercel-protection-bypass"] = auth.bypass;
  return headers;
}
