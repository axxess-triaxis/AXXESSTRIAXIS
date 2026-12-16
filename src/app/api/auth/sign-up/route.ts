import { NextResponse } from "next/server";
import { callSupabaseAuth, isSupabaseAuthApiConfigured } from "../../../../auth/authApi";
import { SupabaseAuthError } from "../../../../auth/supabaseAuthError";
import { getPostHogClient } from "../../../../lib/posthog-server";

/** The new user's id from a Supabase signup response: top-level with email confirmation on, under `user` with it off. */
function supabaseUserId(response: Record<string, unknown> | undefined): string | null {
  const user = response?.user;
  const id = user && typeof user === "object" ? (user as Record<string, unknown>).id : response?.id;
  return typeof id === "string" && id.length > 0 ? id : null;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { email?: string; password?: string; displayName?: string } | null;
  const email = body?.email?.trim().toLowerCase();
  const password = body?.password;

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }

  if (!isSupabaseAuthApiConfigured()) {
    return NextResponse.json({ error: "Sign-up requires Supabase Auth configuration." }, { status: 503 });
  }

  try {
    const signup = await callSupabaseAuth("signup", {
      email,
      password,
      data: { display_name: body?.displayName },
    });

    // The distinct id is the Supabase user id, never the email address: no personal data goes to
    // PostHog (gap 6, 2026-12-16). With no id there is no server event; the client sends its own.
    const userId = supabaseUserId(signup);
    const posthog = userId ? getPostHogClient() : null;
    if (posthog && userId) {
      posthog.capture({
        distinctId: userId,
        event: "sign_up_completed",
        properties: { auth_method: "email_password" },
      });
      await posthog.flush();
    }

    return NextResponse.json({ ok: true, message: "Check your email to verify the account before onboarding." });
  } catch (error) {
    if (error instanceof SupabaseAuthError) {
      console.error(`[auth/sign-up] Supabase sign-up failed (status=${error.status}, code=${error.code ?? "unknown"}): ${error.message}`);
      if (error.code === "user_already_exists") {
        return NextResponse.json({
          error: "An account already exists for this email. Sign in instead.",
          code: "user_already_exists",
        }, { status: 409 });
      }
    } else {
      console.error("[auth/sign-up] Unexpected sign-up failure:", error);
    }
    return NextResponse.json({ error: "Unable to create account. Check Supabase Auth settings and email confirmation configuration." }, { status: 400 });
  }
}
