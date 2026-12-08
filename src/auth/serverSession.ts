import { cookies } from "next/headers";
import type { UserContext } from "../security/rbac";
import { AccountSuspendedError, userContextFromAuthUser, userContextFromSupabaseRow, type SupabaseUserRow } from "./supabaseUser";
import { parseSupabaseAuthErrorResponse, SupabaseAuthError } from "./supabaseAuthError";
import { supabaseAuthUrl, supabaseDataApiUrl } from "../lib/supabaseEndpoints";

export const accessTokenCookieName = "axxess-access-token";
export const refreshTokenCookieName = "axxess-refresh-token";
// Independent of the sliding refresh-token window below: set once, at original sign-in, and never
// renewed on refresh. Its own maxAge IS the hard cap -- once it expires (or for any session that
// existed before this was introduced, since it was simply never set), getServerAuthSession treats
// the session as expired even if the refresh token itself is still technically valid. This is what
// makes "sign in once, stay signed in forever via monthly sliding refresh" impossible.
export const sessionAnchorCookieName = "axxess-session-anchor-token";
export const absoluteSessionMaxAgeSeconds = 60 * 60 * 24;

type SupabasePasswordResponse = {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
  user: {
    id: string;
    email?: string;
    // Populated once a phone number has been linked to this identity (see
    // linkPhoneStartServerSide/linkPhoneVerifyServerSide) -- absent otherwise.
    phone?: string;
    user_metadata?: Record<string, unknown>;
    app_metadata?: Record<string, unknown>;
  };
};

type ServerSession = {
  accessToken: string;
  refreshToken?: string;
  user: UserContext;
};

// Auth calls (GoTrue) and the user-token REST reads can move separately (supabaseEndpoints).
function getSupabaseUrl() {
  return supabaseAuthUrl();
}

function getSupabaseAnonKey() {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

export function isSupabaseServerConfigured() {
  return Boolean(getSupabaseUrl() && getSupabaseAnonKey());
}

function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

// A-86 (2026-08-03): scheduling heuristic only -- no signature verification, since this never makes
// an authorization decision (Supabase re-validates the token on every real use). Returns null on any
// parse failure so callers fail safe (unknown remaining lifetime means "don't force a refresh").
export function decodeAccessTokenExpiry(accessToken: string): number | null {
  const [, payload] = accessToken.split(".");
  if (!payload) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: number };
    return typeof decoded.exp === "number" ? decoded.exp : null;
  } catch {
    return null;
  }
}

// A-86: previously trusted Supabase's reported expires_in blindly for the cookie's maxAge, which can
// silently diverge from the token's own real exp claim. Deriving maxAge from the JWT itself guarantees
// the browser-side cookie lifetime and Supabase's real token validity never disagree.
function accessTokenMaxAgeSeconds(accessToken: string, expiresInFallback: number) {
  const exp = decodeAccessTokenExpiry(accessToken);
  if (exp !== null) {
    const remaining = exp - Math.floor(Date.now() / 1000);
    if (remaining > 0) return Math.max(remaining, 60);
  }
  return expiresInFallback;
}

export async function setServerAuthCookies(accessToken: string, refreshToken?: string, expiresInFallback = 60 * 60) {
  const cookieStore = await cookies();
  cookieStore.set(accessTokenCookieName, accessToken, cookieOptions(accessTokenMaxAgeSeconds(accessToken, expiresInFallback)));
  if (refreshToken) cookieStore.set(refreshTokenCookieName, refreshToken, cookieOptions(60 * 60 * 24 * 30));
}

// Call only when a session is first established (password/OAuth/OTP sign-in) -- never on refresh.
// See sessionAnchorCookieName's own comment for why this is what enforces the absolute session cap.
export async function establishSessionAnchor() {
  const cookieStore = await cookies();
  cookieStore.set(sessionAnchorCookieName, String(Date.now()), cookieOptions(absoluteSessionMaxAgeSeconds));
}

export async function clearServerAuthCookies() {
  const cookieStore = await cookies();
  cookieStore.set(accessTokenCookieName, "", cookieOptions(0));
  cookieStore.set(refreshTokenCookieName, "", cookieOptions(0));
  cookieStore.set(sessionAnchorCookieName, "", cookieOptions(0));
}

async function supabaseAuthRequest<TResponse>(path: string, init: RequestInit = {}, accessToken?: string) {
  const supabaseUrl = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();
  if (!supabaseUrl || !anonKey) throw new Error("Supabase is not configured.");

  const response = await fetch(`${supabaseUrl}/auth/v1/${path.replace(/^\//, "")}`, {
    ...init,
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken ?? anonKey}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw await parseSupabaseAuthErrorResponse(response);
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as TResponse;
}

async function supabaseRestRequest<TResponse>(path: string, accessToken: string) {
  const supabaseUrl = supabaseDataApiUrl();
  const anonKey = getSupabaseAnonKey();
  if (!supabaseUrl || !anonKey) throw new Error("Supabase is not configured.");

  const response = await fetch(`${supabaseUrl}/rest/v1/${path.replace(/^\//, "")}`, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) return undefined;
  return await response.json() as TResponse;
}

async function resolveUser(accessToken: string, authUser: SupabasePasswordResponse["user"]) {
  const rows = await supabaseRestRequest<SupabaseUserRow[]>(
    `users?id=eq.${encodeURIComponent(authUser.id)}&select=id,organization_id,email,display_name,avatar_initials,role,status,department_name,title,timezone&limit=1`,
    accessToken,
  );

  if (rows?.[0]?.status === "suspended") throw new AccountSuspendedError();

  // A-84 (2026-08-02): a linked phone number lives only on the Supabase Auth user object (no
  // public.users.phone column -- Supabase's own auth.users.phone is the single source of truth,
  // see linkPhoneStartServerSide/linkPhoneVerifyServerSide's header comment), so it must be
  // merged in here regardless of which branch resolved the rest of the UserContext.
  const user = rows?.[0] ? userContextFromSupabaseRow(rows[0]) : userContextFromAuthUser(authUser);
  return authUser.phone ? { ...user, phone: authUser.phone } : user;
}

export async function signInServerSide(email: string, password: string): Promise<ServerSession> {
  const payload = await supabaseAuthRequest<SupabasePasswordResponse>("token?grant_type=password", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  const user = await resolveUser(payload.access_token, payload.user);
  await setServerAuthCookies(payload.access_token, payload.refresh_token, payload.expires_in);
  await establishSessionAnchor();
  return { accessToken: payload.access_token, refreshToken: payload.refresh_token, user };
}

// Google/Microsoft OAuth sign-in (see /api/auth/oauth/start) redirects the browser to Supabase's
// own authorize endpoint, which redirects back to /auth/login with access/refresh tokens in the URL
// fragment -- Supabase never calls our server directly. This establishes the same httpOnly-cookie
// session signInServerSide creates for password login, but starting from tokens the client already
// has instead of an email/password pair.
export async function establishServerSessionFromOAuthTokens(accessToken: string, refreshToken?: string): Promise<ServerSession> {
  const authUser = await supabaseAuthRequest<SupabasePasswordResponse["user"]>("user", {}, accessToken);
  const user = await resolveUser(accessToken, authUser);
  await setServerAuthCookies(accessToken, refreshToken);
  await establishSessionAnchor();
  return { accessToken, refreshToken, user };
}

// Phone sign-in's "request OTP" step (POST /auth/v1/otp with { phone }) needs no session -- it
// just tells Supabase to ask the configured SMS provider (e.g. Twilio) to text a code. See
// callSupabaseAuth in authApi.ts for that half. This is the second half: once the user has the
// code, POST /auth/v1/verify with { type: "sms", phone, token } returns the same
// access_token/refresh_token/user shape as password sign-in, so it can reuse resolveUser and
// setServerAuthCookies exactly like signInServerSide does.
export async function verifyPhoneOtpServerSide(phone: string, token: string): Promise<ServerSession> {
  const payload = await supabaseAuthRequest<SupabasePasswordResponse>("verify", {
    method: "POST",
    body: JSON.stringify({ type: "sms", phone, token }),
  });
  const user = await resolveUser(payload.access_token, payload.user);
  await setServerAuthCookies(payload.access_token, payload.refresh_token, payload.expires_in);
  await establishSessionAnchor();
  return { accessToken: payload.access_token, refreshToken: payload.refresh_token, user };
}

// A-84 (2026-08-02): the missing "authenticated link" half of phone auth. The existing
// verifyPhoneOtpServerSide above is Supabase's unauthenticated *sign-in* OTP flow
// (POST /auth/v1/verify {type:"sms"}), which always resolves/creates a phone-keyed auth.users
// identity distinct from any existing email/OAuth one for the same human -- that's the root cause
// of A-84 (see ACTIONABLES_READINESS_MATRIX.md). Supabase's documented, correct mechanism for
// attaching a phone number to an ALREADY-authenticated user's EXISTING identity is
// updateUser({phone}) followed by verifyOtp({type:"phone_change"}) -- both calls carry the
// caller's own access token (same pattern as establishServerSessionFromOAuthTokens's
// authenticated GET /auth/v1/user call), and Supabase writes the phone directly onto that same
// auth.users row rather than creating a new one. Once linked this way, resolveUser()'s existing
// id-based lookup already works correctly for a later phone sign-in with zero further changes.
export async function linkPhoneStartServerSide(accessToken: string, phone: string): Promise<void> {
  await supabaseAuthRequest("user", {
    method: "PUT",
    body: JSON.stringify({ phone }),
  }, accessToken);
}

// Supabase enforces phone uniqueness on this call and throws a real, specific error (surfaced to
// the caller, never swallowed) if the phone number already belongs to a different Supabase user --
// e.g. a stray identity from an earlier unauthenticated phone sign-in attempt with the same
// number, which must be cleaned up (Supabase Dashboard) before it can be linked here.
export async function linkPhoneVerifyServerSide(accessToken: string, phone: string, token: string): Promise<UserContext> {
  const payload = await supabaseAuthRequest<SupabasePasswordResponse>("verify", {
    method: "POST",
    body: JSON.stringify({ type: "phone_change", phone, token }),
  }, accessToken);
  return resolveUser(accessToken, payload.user);
}

async function refreshServerSession(refreshToken: string) {
  const payload = await supabaseAuthRequest<SupabasePasswordResponse>("token?grant_type=refresh_token", {
    method: "POST",
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  const user = await resolveUser(payload.access_token, payload.user);
  await setServerAuthCookies(payload.access_token, payload.refresh_token, payload.expires_in);
  return { accessToken: payload.access_token, refreshToken: payload.refresh_token, user };
}

async function endSuspendedSession() {
  // Cookies cannot be written while a server component renders. Refusing the session is what matters.
  await clearServerAuthCookies().catch(() => undefined);
  return null;
}

export async function getServerAuthSession(
  allowRefresh = true,
  options?: { refreshIfExpiringWithinSeconds?: number },
): Promise<ServerSession | null> {
  if (!isSupabaseServerConfigured()) return null;

  const cookieStore = await cookies();
  const accessToken = cookieStore.get(accessTokenCookieName)?.value;
  const refreshToken = cookieStore.get(refreshTokenCookieName)?.value;

  // Absent anchor cookie means either the 24h absolute cap has genuinely elapsed, or (for every
  // session that existed before this cap was introduced) it was simply never set -- both cases are
  // treated identically as "this session must not continue," which is what forces every
  // pre-existing real session to require fresh sign-in the moment this ships.
  if (accessToken || refreshToken) {
    const hasAnchor = Boolean(cookieStore.get(sessionAnchorCookieName)?.value);
    if (!hasAnchor) {
      await clearServerAuthCookies();
      return null;
    }
  }

  if (!accessToken && (!allowRefresh || !refreshToken)) return null;

  // A-86 (2026-08-03): only invoked by the one call site that gates dashboard mount
  // (GET /api/auth/session, awaited by AuthProvider before any protected content renders) --
  // proactively renewing the access token here, before the dashboard's own burst of ~20 parallel
  // data-fetch calls fires, means none of those 20 concurrent serverless invocations will find an
  // expiring token and attempt their own refresh, which is what was racing on Supabase's single-use
  // refresh token and permanently killing sessions (see A-86 in the readiness matrix). Every other
  // call site (all ~84 of them) passes no options and is byte-for-byte unaffected. Best-effort: on
  // failure, falls through to validating the still-technically-unexpired original access token below
  // rather than failing a request that would otherwise have succeeded.
  if (options?.refreshIfExpiringWithinSeconds && accessToken && refreshToken) {
    const exp = decodeAccessTokenExpiry(accessToken);
    const remaining = exp !== null ? exp - Math.floor(Date.now() / 1000) : null;
    if (remaining !== null && remaining < options.refreshIfExpiringWithinSeconds) {
      try {
        return await refreshServerSession(refreshToken);
      } catch {
        // Fall through -- the original access token may still be valid for a little longer.
      }
    }
  }

  try {
    if (!accessToken) {
      try {
        return await refreshServerSession(refreshToken ?? "");
      } catch (error) {
        if (error instanceof AccountSuspendedError) return await endSuspendedSession();
        throw error;
      }
    }
    const payload = await supabaseAuthRequest<SupabasePasswordResponse["user"] | { user: SupabasePasswordResponse["user"] }>("user", {}, accessToken);
    const authUser = "user" in payload ? payload.user : payload;
    const user = await resolveUser(accessToken, authUser);
    return { accessToken, refreshToken, user };
  } catch (error) {
    if (error instanceof AccountSuspendedError) return await endSuspendedSession();
    if (allowRefresh && refreshToken) {
      try {
        return await refreshServerSession(refreshToken);
      } catch (refreshError) {
        if (refreshError instanceof AccountSuspendedError) return await endSuspendedSession();
        // 2026-08-01 incident: this used to call clearServerAuthCookies() here, which is wrong
        // under concurrency -- Supabase refresh tokens are single-use, so when a burst of parallel
        // requests (a page's own concurrent data-fetch calls) all try to refresh a near-expiry
        // access token at once, exactly one wins and rotates the token; every losing request's
        // refresh attempt then fails with an already-invalidated token and landed here, wiping
        // cookies for the whole browser -- including the ones the winning request had just
        // legitimately refreshed. Falling through to a plain null instead: this request reports
        // "not authenticated" for itself without destroying a sibling request's valid session. A
        // genuinely dead refresh token (revoked, truly expired) simply keeps failing this same way
        // on every subsequent request until its own cookie maxAge lapses, which is a safe failure
        // mode -- not a silent, incorrect logout of a session that was actually fine.
        // A-86: log the real Supabase error code (e.g. refresh_token_already_used) instead of
        // discarding it silently -- this is what makes a future race confirmable from live logs
        // instead of inferred indirectly. Costs nothing, changes no behavior.
        console.warn(
          "[serverSession] concurrent refresh attempt failed",
          refreshError instanceof SupabaseAuthError ? refreshError.code ?? refreshError.message : refreshError,
        );
      }
    }
  }

  return null;
}

// Founder decision 2026-11-16: Sign out ends only this device's session. Supabase's logout
// defaults to scope=global, which also signed the user out of every other device.
export const SIGN_OUT_SCOPE = "local";

export async function signOutServerSide(accessToken?: string) {
  if (isSupabaseServerConfigured() && accessToken) {
    await supabaseAuthRequest(`logout?scope=${SIGN_OUT_SCOPE}`, { method: "POST" }, accessToken).catch(() => undefined);
  }
  await clearServerAuthCookies();
}
