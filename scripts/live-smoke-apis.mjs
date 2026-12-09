// Live smoke test of the external APIs this app integrates. Every check calls the real service with the
// credentials CI holds (.github/workflows/live-smoke-apis.yml). A check whose credentials are missing is
// reported as skipped, never as passed; any failed check fails the run.
//
//   node scripts/live-smoke-apis.mjs
//
// Read-only: no check writes, sends or deploys anything. Output names hosts and statuses only, never values.
import { execFileSync } from "node:child_process";
import { createSign } from "node:crypto";

const env = process.env;
const results = [];

async function check(name, needs, run) {
  const missing = needs.filter((key) => !env[key]);
  if (missing.length) {
    results.push({ name, status: "skipped", detail: `missing ${missing.join(", ")}` });
    return;
  }
  try {
    results.push({ name, status: "pass", detail: await run() });
  } catch (error) {
    results.push({ name, status: "fail", detail: String(error?.message ?? error).slice(0, 200) });
  }
}

async function getJson(url, init = {}) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
  const text = await response.text();
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${new URL(url).host}`);
  return text ? JSON.parse(text) : {};
}

// Supabase: the project's auth service answers with the public anon key.
await check("Supabase", ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"], async () => {
  const base = env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/+$/, "");
  if (!new URL(base).host.endsWith(".supabase.co")) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not a supabase.co project");
  const health = await getJson(`${base}/auth/v1/health`, { headers: { apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY } });
  return `auth health ${health.name ?? "ok"} ${health.version ?? ""}`.trim();
});

// Vercel API: the deploy token can read the landing project.
await check("Vercel API", ["VERCEL_TOKEN", "VERCEL_ORG_ID", "VERCEL_PROJECT_ID_LANDING"], async () => {
  const team = env.VERCEL_ORG_ID.startsWith("team_") ? `?teamId=${encodeURIComponent(env.VERCEL_ORG_ID)}` : "";
  const project = await getJson(`https://api.vercel.com/v9/projects/${encodeURIComponent(env.VERCEL_PROJECT_ID_LANDING)}${team}`, {
    headers: { authorization: `Bearer ${env.VERCEL_TOKEN}` },
  });
  if (!project.id) throw new Error("no project in the Vercel response");
  return "landing project readable";
});

// Google Cloud: the Play release service account gets an OAuth token from oauth2.googleapis.com.
await check("Google OAuth (Play service account)", ["GOOGLE_PLAY_SERVICE_ACCOUNT_JSON"], async () => {
  const account = JSON.parse(env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON);
  const now = Math.floor(Date.now() / 1000);
  const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${part({ alg: "RS256", typ: "JWT" })}.${part({
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/androidpublisher",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 600,
  })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(account.private_key, "base64url");
  const token = await getJson("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }),
  });
  if (!token.access_token) throw new Error("no access token issued");
  return "service-account token issued";
});

// Hugging Face Hub: the pinned model revision the NLP classifier downloads still has its ONNX file
// (workers/nlp-classifier/src/nlp_classifier/model/paths.py).
await check("Hugging Face Hub", [], async () => {
  const model = await getJson(
    "https://huggingface.co/api/models/intfloat/multilingual-e5-small/revision/614241f622f53c4eeff9890bdc4f31cfecc418b3",
  );
  if (!model.siblings?.some((file) => file.rfilename === "onnx/model.onnx")) throw new Error("onnx/model.onnx missing at the pinned revision");
  return "pinned revision has onnx/model.onnx";
});

// AWS: the stack OIDC role is assumed (AWS_REGION is set by configure-aws-credentials) and STS answers.
await check("AWS (STS)", ["AWS_REGION"], async () => {
  const identity = JSON.parse(execFileSync("aws", ["sts", "get-caller-identity", "--output", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));
  if (!identity.Arn?.includes(":assumed-role/")) throw new Error("not running as an assumed role");
  return "OIDC role assumed";
});

// OpenAI: the key reads the chat model the AI provider uses (src/services/ai/providers/openAiProvider.ts).
await check("OpenAI", ["OPENAI_API_KEY"], async () => {
  const model = await getJson("https://api.openai.com/v1/models/gpt-4o-mini", { headers: { authorization: `Bearer ${env.OPENAI_API_KEY}` } });
  if (model.id !== "gpt-4o-mini") throw new Error("gpt-4o-mini not returned");
  return "key reads gpt-4o-mini";
});

// Resend: the key the invitation and feedback emails use is accepted. Reading domains sends nothing; a
// send-only key answers 401 restricted_api_key, which Resend returns only for a valid key.
await check("Resend", ["RESEND_API_KEY"], async () => {
  const response = await fetch("https://api.resend.com/domains", {
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}` },
    signal: AbortSignal.timeout(20_000),
  });
  if (response.ok) return "full-access key accepted";
  const body = await response.json().catch(() => ({}));
  if (response.status === 401 && body.name === "restricted_api_key") return "send-only key accepted";
  throw new Error(`HTTP ${response.status} ${body.name ?? ""} from api.resend.com`.trim());
});
// Amazon Bedrock: the lead-sourcing discovery model answers through bedrock-runtime Converse as the stack role
// (workers/lead-sourcing/handler.ts, DISCOVERY_MODEL_ID default). At most 8 output tokens.
await check("Amazon Bedrock (Converse)", ["AWS_REGION"], async () => {
  let out;
  try {
    out = execFileSync(
      "aws",
      [
        "bedrock-runtime", "converse",
        "--model-id", "openai.gpt-oss-20b-1:0",
        "--messages", JSON.stringify([{ role: "user", content: [{ text: "Reply with the word ok." }] }]),
        "--inference-config", JSON.stringify({ maxTokens: 8 }),
        "--output", "json",
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
  } catch (error) {
    // The AWS CLI error line (an error code and message, no secrets) says why.
    throw new Error(String(error.stderr ?? error.message).trim().split(String.fromCharCode(10)).pop());
  }
  const reply = JSON.parse(out);
  if (!reply.output?.message) throw new Error("no message in the Converse response");
  return `discovery model answered (${reply.usage?.totalTokens ?? "?"} tokens)`;
});
for (const { name, status, detail } of results) console.log(`${status.padEnd(7)} ${name}: ${detail}`);
const failed = results.filter((result) => result.status === "fail");
console.log(`\n${results.filter((r) => r.status === "pass").length} passed, ${failed.length} failed, ${results.filter((r) => r.status === "skipped").length} skipped`);
if (failed.length) process.exit(1);
