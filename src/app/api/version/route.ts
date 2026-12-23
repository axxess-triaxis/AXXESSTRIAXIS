import { NextResponse } from "next/server";
import { deployEnv } from "../../../lib/deployEnv";

// Read at request time, never prerendered: the answer must come from the running server.
export const dynamic = "force-dynamic";

/**
 * Which commit is live here. Public on purpose: .github/workflows/deploy-render.yml polls it after a
 * deploy, and the same commit is already in the client bundle (NEXT_PUBLIC_DEPLOY_COMMIT_SHA).
 * Return nothing here that is not already public.
 */
export function GET() {
  const { platform, environment, commitSha } = deployEnv();
  return NextResponse.json(
    { commit: commitSha ?? null, environment, platform },
    { headers: { "Cache-Control": "no-store" } },
  );
}
