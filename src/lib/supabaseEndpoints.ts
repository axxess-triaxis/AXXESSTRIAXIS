// Base URLs for the three Supabase APIs the app calls: data (PostgREST, /rest/v1), auth (GoTrue,
// /auth/v1) and storage (/storage/v1). Render + Firebase migration plan 2026-12-01, step 1: each can
// move on its own (data to self-hosted PostgREST at step 6, auth to Firebase at step 7, storage at
// step 8), so each has its own setting. Unset, each falls back to NEXT_PUBLIC_SUPABASE_URL, which
// keeps today's behaviour exactly. A moved API must serve the same paths under its base URL.
//
// All are NEXT_PUBLIC_ because some callers run in the browser (buildPublicAvatarUrl), and they are
// read as literal `process.env.NEXT_PUBLIC_X` so Next inlines them. They are URLs, not secrets.

const clean = (value: string | undefined) => {
  const trimmed = value?.trim().replace(/\/+$/, "");
  return trimmed ? trimmed : undefined;
};

/** The Supabase project URL. Still the base for Edge Functions (/functions/v1). */
export function supabaseBaseUrl(): string | undefined {
  return clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
}

/** PostgREST: `${supabaseDataApiUrl()}/rest/v1/...`. */
export function supabaseDataApiUrl(): string | undefined {
  return clean(process.env.NEXT_PUBLIC_AXXESS_DATA_API_URL) ?? supabaseBaseUrl();
}

/** GoTrue: `${supabaseAuthUrl()}/auth/v1/...`. */
export function supabaseAuthUrl(): string | undefined {
  return clean(process.env.NEXT_PUBLIC_AXXESS_AUTH_URL) ?? supabaseBaseUrl();
}

/** Storage: `${supabaseStorageUrl()}/storage/v1/...`. */
export function supabaseStorageUrl(): string | undefined {
  return clean(process.env.NEXT_PUBLIC_AXXESS_STORAGE_URL) ?? supabaseBaseUrl();
}
