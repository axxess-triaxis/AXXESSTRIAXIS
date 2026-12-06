// Which host built and serves this app, and from which commit (Render + Firebase migration
// plan 2026-12-01, item V7). The app moves from Vercel to Render; both are read during the move.
//
// NEXT_PUBLIC_* names must be read as literal `process.env.NEXT_PUBLIC_X` so Next inlines them
// into client bundles. render.yaml sets NEXT_PUBLIC_DEPLOY_ENV per service and copies Render's
// RENDER_GIT_COMMIT into NEXT_PUBLIC_DEPLOY_COMMIT_SHA at build time.

export type DeployPlatform = "render" | "vercel" | "local";

export interface DeployEnv {
  platform: DeployPlatform;
  /** "production", "staging", "preview" or "development". */
  environment: string;
  /** Full git SHA of the deployed commit, when the host tells us. */
  commitSha?: string;
}

const nonEmpty = (value: string | undefined) => (value && value.trim() ? value.trim() : undefined);

/** Server-side view; pass an env object in tests. */
export function deployEnv(env: NodeJS.ProcessEnv = process.env): DeployEnv {
  if (nonEmpty(env.RENDER)) {
    return {
      platform: "render",
      environment:
        nonEmpty(env.NEXT_PUBLIC_DEPLOY_ENV) ?? (env.IS_PULL_REQUEST === "true" ? "preview" : "production"),
      commitSha: nonEmpty(env.RENDER_GIT_COMMIT) ?? nonEmpty(env.NEXT_PUBLIC_DEPLOY_COMMIT_SHA),
    };
  }
  if (nonEmpty(env.VERCEL)) {
    return {
      platform: "vercel",
      environment: nonEmpty(env.VERCEL_ENV) ?? nonEmpty(env.NEXT_PUBLIC_VERCEL_ENV) ?? "production",
      commitSha: nonEmpty(env.VERCEL_GIT_COMMIT_SHA) ?? nonEmpty(env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA),
    };
  }
  return {
    platform: "local",
    environment: nonEmpty(env.NEXT_PUBLIC_DEPLOY_ENV) ?? nonEmpty(env.NODE_ENV) ?? "development",
    commitSha: nonEmpty(env.NEXT_PUBLIC_DEPLOY_COMMIT_SHA),
  };
}

/** Works in the browser too: only build-time NEXT_PUBLIC_* values, read literally. */
export function publicDeployEnvironment(): string {
  return (
    nonEmpty(process.env.NEXT_PUBLIC_DEPLOY_ENV) ??
    nonEmpty(process.env.NEXT_PUBLIC_VERCEL_ENV) ??
    nonEmpty(process.env.NODE_ENV) ??
    "development"
  );
}

/** Works in the browser too. */
export function publicDeployCommitSha(): string | undefined {
  return nonEmpty(process.env.NEXT_PUBLIC_DEPLOY_COMMIT_SHA) ?? nonEmpty(process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA);
}

/** Vercel-only scripts (Web Analytics, Speed Insights) post to /_vercel/* and 404 elsewhere. */
export function isOnVercel(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(nonEmpty(env.VERCEL));
}
