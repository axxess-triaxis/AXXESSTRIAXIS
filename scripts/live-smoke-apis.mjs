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
// The AWS CLI v2 install path on GitHub-hosted Ubuntu runners: a fixed path, not a PATH lookup.
const AWS_CLI = "/usr/local/bin/aws";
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
  const identity = JSON.parse(execFileSync(AWS_CLI, ["sts", "get-caller-identity", "--output", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));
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
      AWS_CLI,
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
// Other AWS services the products call, each read-only on one staging resource the stack e2e role is scoped to
// (infra/stack-e2e-github-role.yaml). Details print no resource names: Actions logs are public.
function awsJson(region, args) {
  try {
    return JSON.parse(execFileSync(AWS_CLI, [...args, "--region", region, "--output", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));
  } catch (error) {
    // The AWS CLI error line (an error code and message, no secrets) says why.
    throw new Error(String(error.stderr ?? error.message).trim().split(String.fromCharCode(10)).pop());
  }
}
const STAGING = "ap-southeast-2";

await check("AWS Lambda", ["AWS_REGION"], async () => {
  const url = awsJson("us-east-1", ["lambda", "get-function-url-config", "--function-name", "callismatic-staging-AppFunction-PtzRmGhxmEE2"]);
  if (!url.FunctionUrl) throw new Error("no function URL");
  return `callismatic staging function URL readable (auth ${url.AuthType})`;
});

await check("AWS Secrets Manager", ["AWS_REGION"], async () => {
  // DescribeSecret returns metadata only; the value is never read.
  const secret = awsJson(STAGING, ["secretsmanager", "describe-secret", "--secret-id", "axxess-staging-stack-results"]);
  if (!secret.ARN) throw new Error("no secret metadata");
  return "staging secret metadata readable";
});

await check("Amazon DynamoDB", ["AWS_REGION"], async () => {
  const { Table } = awsJson(STAGING, ["dynamodb", "describe-table", "--table-name", "omnidamus-staging-ConversationsTable-39E8RE62B3WH"]);
  if (Table?.TableStatus !== "ACTIVE") throw new Error(`table status ${Table?.TableStatus}`);
  return "omnidamus staging table ACTIVE";
});

await check("Amazon SQS", ["AWS_REGION"], async () => {
  const { QueueUrl } = awsJson(STAGING, ["sqs", "get-queue-url", "--queue-name", "still-staging-AdapterFailureQueue-uyEH1xLwIzsH"]);
  const { Attributes } = awsJson(STAGING, ["sqs", "get-queue-attributes", "--queue-url", QueueUrl, "--attribute-names", "ApproximateNumberOfMessages"]);
  return `still staging failure queue readable (${Attributes.ApproximateNumberOfMessages} waiting)`;
});

await check("Amazon EventBridge", ["AWS_REGION"], async () => {
  const bus = awsJson(STAGING, ["events", "describe-event-bus", "--name", "still-staging"]);
  if (!bus.Arn) throw new Error("no event bus");
  return "still staging event bus readable";
});

await check("Amazon SES", ["AWS_REGION"], async () => {
  const account = awsJson(STAGING, ["sesv2", "get-account"]);
  return `account readable (sending ${account.SendingEnabled ? "enabled" : "disabled"})`;
});

await check("AWS End User Messaging Social (WhatsApp)", ["AWS_REGION"], async () => {
  const { linkedAccounts = [] } = awsJson(STAGING, ["socialmessaging", "list-linked-whatsapp-business-accounts"]);
  if (!linkedAccounts.length) throw new Error("no linked WhatsApp Business Account");
  return `${linkedAccounts.length} linked WhatsApp Business Account(s)`;
});

// Keys the apps keep in their Vercel projects (axxesstriaxis first, then the team's other projects), read at run
// time with VERCEL_TOKEN. Only "encrypted" variables can be read back; a "sensitive" one is reported as skipped.
// Every value is masked in the log before use.
const VERCEL_PROJECT = "axxesstriaxis";
let vercelProjects;
async function vercelApi(path) {
  const team = env.VERCEL_ORG_ID ? `${path.includes("?") ? "&" : "?"}teamId=${env.VERCEL_ORG_ID}` : "";
  return getJson(`https://api.vercel.com${path}${team}`, { headers: { Authorization: `Bearer ${env.VERCEL_TOKEN}` } });
}
async function loadVercelProjects() {
  const { projects = [] } = await vercelApi("/v9/projects?limit=100");
  projects.sort((a, b) => (b.name === VERCEL_PROJECT) - (a.name === VERCEL_PROJECT));
  return Promise.all(projects.map(async (p) => ({ id: p.id, envs: (await vercelApi(`/v10/projects/${p.id}/env?decrypt=false`)).envs ?? [] })));
}
async function vercelKey(name) {
  if (env[name]) return env[name];
  vercelProjects ??= await loadVercelProjects();
  let sensitive = false;
  for (const project of vercelProjects) {
    const matches = project.envs.filter((e) => e.key === name);
    for (const entry of [...matches.filter((e) => e.target?.includes("production")), ...matches]) {
      if (entry.type === "sensitive") { sensitive = true; continue; }
      const { value } = await vercelApi(`/v1/projects/${project.id}/env/${entry.id}`);
      if (!value) continue;
      console.log(`::add-mask::${value}`);
      return value;
    }
  }
  return sensitive ? { sensitive: name } : { missing: name };
}
async function checkVercel(name, names, run) {
  if (!env.VERCEL_TOKEN) return results.push({ name, status: "skipped", detail: "missing VERCEL_TOKEN" });
  let keys;
  try {
    keys = await Promise.all(names.map(vercelKey));
  } catch (error) {
    return results.push({ name, status: "fail", detail: `Vercel read: ${String(error?.message ?? error).slice(0, 150)}` });
  }
  const gaps = keys.filter((k) => typeof k !== "string");
  if (gaps.length) {
    const why = gaps.map((k) => (k.sensitive ? `${k.sensitive} is sensitive on Vercel` : `missing ${k.missing}`)).join(", ");
    return results.push({ name, status: "skipped", detail: why });
  }
  await check(name, [], () => run(...keys));
}
// An OAuth token endpoint given a made-up code: a rejected code with an accepted client proves the client secret.
async function oauthClientAccepted(url, body, init = {}) {
  const response = await fetch(url, { method: "POST", body: new URLSearchParams(body), signal: AbortSignal.timeout(20_000), ...init });
  const text = await response.text();
  return { status: response.status, text };
}

await checkVercel("OpenRouter", ["OPENROUTER_API_KEY"], async (key) => {
  const { data } = await getJson("https://openrouter.ai/api/v1/key", { headers: { Authorization: `Bearer ${key}` } });
  if (!data) throw new Error("no key info");
  return "key info readable";
});

await checkVercel("Zoom OAuth", ["ZOOM_CLIENT_ID", "ZOOM_CLIENT_SECRET"], async (id, secret) => {
  const { status, text } = await oauthClientAccepted(
    "https://zoom.us/oauth/token",
    { grant_type: "authorization_code", code: "live-smoke-invalid-code", redirect_uri: "https://example.com" },
    { headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}` } },
  );
  if (/invalid_client/.test(text)) throw new Error(`client rejected (HTTP ${status})`);
  if (!/invalid_request|invalid_grant|authorization code/i.test(text)) throw new Error(`unexpected HTTP ${status}`);
  return "client accepted, made-up code rejected";
});

await checkVercel("Microsoft identity platform", ["MICROSOFT_CLIENT_ID", "MICROSOFT_CLIENT_SECRET"], async (id, secret) => {
  const { status, text } = await oauthClientAccepted("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
    client_id: id, client_secret: secret, grant_type: "authorization_code", code: "live-smoke-invalid-code",
    redirect_uri: "https://example.com", scope: "https://graph.microsoft.com/User.Read",
  });
  const codes = text.match(/AADSTS\d+/g) ?? [];
  // 7000215 / 7000222: bad or expired secret; 700016: unknown app.
  if (codes.some((c) => ["AADSTS7000215", "AADSTS7000222", "AADSTS700016"].includes(c))) throw new Error(`client rejected (${codes.join(", ")})`);
  if (!codes.length) throw new Error(`unexpected HTTP ${status}`);
  return `client accepted, made-up code rejected (${codes[0]})`;
});

// Google Workspace APIs, read-only, as CI's service account (no customer OAuth tokens). Sheets, Docs and Slides read
// Google's public quickstart samples, since a service account owns no documents. Gmail needs a mailbox: not checked.
async function googleToken(scope) {
  const account = JSON.parse(env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON);
  const now = Math.floor(Date.now() / 1000);
  const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${part({ alg: "RS256", typ: "JWT" })}.${part({ iss: account.client_email, scope, aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 600 })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(account.private_key, "base64url");
  const token = await getJson("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }),
  });
  return token.access_token;
}
// Google errors name the reason (API disabled, permission) and never echo the token.
async function googleGet(url, scope) {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${await googleToken(scope)}` }, signal: AbortSignal.timeout(20_000) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${new URL(url).host}: ${String(body.error?.message ?? "no message").slice(0, 140)}`);
  return body;
}
const GOOGLE_SA = ["GOOGLE_PLAY_SERVICE_ACCOUNT_JSON"];

await check("Google Drive", GOOGLE_SA, async () => {
  const { files = [] } = await googleGet("https://www.googleapis.com/drive/v3/files?pageSize=1&fields=files(id)", "https://www.googleapis.com/auth/drive.metadata.readonly");
  return `file list readable (${files.length} visible)`;
});

await check("Google Calendar", GOOGLE_SA, async () => {
  const { items = [] } = await googleGet("https://www.googleapis.com/calendar/v3/users/me/calendarList?maxResults=1", "https://www.googleapis.com/auth/calendar.readonly");
  return `calendar list readable (${items.length} visible)`;
});

await check("Google Sheets", GOOGLE_SA, async () => {
  const sheet = await googleGet("https://sheets.googleapis.com/v4/spreadsheets/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms?fields=properties.title", "https://www.googleapis.com/auth/spreadsheets.readonly");
  if (!sheet.properties?.title) throw new Error("no title");
  return "public sample spreadsheet readable";
});

await check("Google Docs", GOOGLE_SA, async () => {
  const doc = await googleGet("https://docs.googleapis.com/v1/documents/195j9eDD3ccgjQRttHhJPymLJUCOUjs-jmwTrekvdjFE?fields=title", "https://www.googleapis.com/auth/documents.readonly");
  if (!doc.title) throw new Error("no title");
  return "public sample document readable";
});

await check("Google Slides", GOOGLE_SA, async () => {
  const deck = await googleGet("https://slides.googleapis.com/v1/presentations/1EAYk18WDjIG-zp_0vLm3CsfQh_i8eXc67Jo2O9C6Vuc?fields=title", "https://www.googleapis.com/auth/presentations.readonly");
  if (!deck.title) throw new Error("no title");
  return "public sample presentation readable";
});

// Callismatic's own keys, read at run time from its AWS secret (callismatic/prod) and masked in the log.
// Read-only calls: no message sent, no search or transcription credit used.
let callismaticKeys;
function callismaticKey(name) {
  if (!callismaticKeys) {
    const { SecretString } = awsJson("us-east-1", ["secretsmanager", "get-secret-value", "--secret-id", "callismatic/prod", "--query", "{SecretString:SecretString}"]);
    callismaticKeys = JSON.parse(SecretString);
  }
  const value = callismaticKeys[name];
  if (typeof value !== "string" || !value) throw new Error(`${name} not in the Callismatic secret`);
  // Mask only the values these checks use. ::add-mask:: covers one line and would print any further line of a
  // multi-line value in clear, so multi-line values are refused unmasked and unprinted. Other fields are never touched.
  if (value.includes(String.fromCharCode(10))) throw new Error(`${name} is multi-line; refusing to use it`);
  console.log(`::add-mask::${value}`);
  return value;
}

await check("Twilio", ["AWS_REGION"], async () => {
  const sid = callismaticKey("TWILIO_ACCOUNT_SID");
  const auth = Buffer.from(`${sid}:${callismaticKey("TWILIO_AUTH_TOKEN")}`).toString("base64");
  const account = await getJson(`https://api.twilio.com/2010-04-01/Accounts/${sid}.json`, { headers: { Authorization: `Basic ${auth}` } });
  return `account readable (status ${account.status})`;
});

await check("SerpApi", ["AWS_REGION"], async () => {
  const account = await getJson(`https://serpapi.com/account.json?api_key=${encodeURIComponent(callismaticKey("SERPAPI_API_KEY"))}`);
  if (account.error) throw new Error(String(account.error).slice(0, 120));
  return "account info readable (no search credit used)";
});

await check("AssemblyAI", ["AWS_REGION"], async () => {
  await getJson("https://api.assemblyai.com/v2/transcript?limit=1", { headers: { Authorization: callismaticKey("ASSEMBLYAI_API_KEY") } });
  return "transcript list readable";
});

await check("WhatsApp Cloud API (Meta Graph)", ["AWS_REGION"], async () => {
  const id = callismaticKey("WHATSAPP_PHONE_NUMBER_ID");
  const phone = await getJson(`https://graph.facebook.com/v21.0/${encodeURIComponent(id)}?fields=code_verification_status`, {
    headers: { Authorization: `Bearer ${callismaticKey("WHATSAPP_ACCESS_TOKEN")}` },
  });
  return `business phone number readable (verification ${phone.code_verification_status ?? "unknown"})`;
});

for (const { name, status, detail } of results) console.log(`${status.padEnd(7)} ${name}: ${detail}`);
const failed = results.filter((result) => result.status === "fail");
console.log(`\n${results.filter((r) => r.status === "pass").length} passed, ${failed.length} failed, ${results.filter((r) => r.status === "skipped").length} skipped`);
if (failed.length) process.exit(1);
