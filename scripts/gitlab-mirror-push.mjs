#!/usr/bin/env node
// Mirrors local branches/tags to the GitLab `origin` remote, safely.
//
// Why this exists: the original GitHub remote (now named `github` in this repo, see
// docs/GITLAB_MIRROR.md) got its account suspended mid-project, breaking any workflow that
// depended on GitHub being reachable. GitLab (`origin`) is now the writable remote.
//
// Safety model: never force-pushes. For each branch, only pushes when the push would be a
// fast-forward on the remote (or the branch doesn't exist there yet). If a branch has diverged --
// e.g. because a second agent (Codex) pushed commits to GitLab that aren't in the local/github
// history -- this script skips it and reports the conflict instead of overwriting anything.
// Resolving a genuine divergence is a decision for a human, not a default script behavior.
//
// Remote and branch names come from argv and from git itself. Each one is checked with
// assertSafeGitRef before use, and git always runs with an argument array (no shell), so none of
// them can inject a command or a git option (CodeQL js/indirect-command-line-injection).
import { assertSafeGitRef, runGit, safeLogText } from "./lib/script-safety.mjs";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const sourceRemote = assertSafeGitRef(argValue("--source", "github"), "remote");
const targetRemote = assertSafeGitRef(argValue("--target", "origin"), "remote");
const rawOnlyBranch = argValue("--branch", undefined);
const onlyBranch = rawOnlyBranch === undefined ? undefined : assertSafeGitRef(rawOnlyBranch, "branch");

function argValue(name, fallback) {
  const prefix = `${name}=`;
  const hit = args.find((arg) => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

function gitLines(gitArgs) {
  const out = runGit(gitArgs);
  return out ? out.split("\n") : [];
}

function remoteExists(name) {
  return gitLines(["remote"]).includes(name);
}

function isAncestor(ancestor, descendant) {
  try {
    runGit(["merge-base", "--is-ancestor", ancestor, descendant], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function refExists(ref) {
  try {
    runGit(["rev-parse", "--verify", "--end-of-options", ref], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function main() {
  if (!remoteExists(sourceRemote)) throw new Error(`Source remote '${sourceRemote}' does not exist. See docs/GITLAB_MIRROR.md.`);
  if (!remoteExists(targetRemote)) throw new Error(`Target remote '${targetRemote}' does not exist. See docs/GITLAB_MIRROR.md.`);

  console.log(`[gitlab-mirror] Fetching ${sourceRemote} and ${targetRemote}...`);
  runGit(["fetch", sourceRemote, "--prune"]);
  runGit(["fetch", targetRemote, "--prune"]);

  const localBranches = onlyBranch ? [onlyBranch] : gitLines(["for-each-ref", "--format=%(refname:short)", "refs/heads/"]);
  const pushed = [];
  const skippedUpToDate = [];
  const skippedDiverged = [];
  const created = [];
  const skippedUnsafe = [];

  for (const rawBranch of localBranches) {
    let branch;
    try {
      branch = assertSafeGitRef(rawBranch, "branch");
    } catch {
      // One odd branch name must not stop the rest of the mirror (or the tag push).
      skippedUnsafe.push(safeLogText(rawBranch, 120));
      continue;
    }
    const sourceRef = `${sourceRemote}/${branch}`;
    const targetRef = `${targetRemote}/${branch}`;
    // Prefer the source remote's view of the branch if it has one (the canonical upstream);
    // otherwise fall back to whatever the local branch itself points at.
    const effectiveSource = refExists(sourceRef) ? sourceRef : branch;

    if (!refExists(targetRef)) {
      created.push(branch);
      if (!dryRun) runGit(["push", targetRemote, `${effectiveSource}:refs/heads/${branch}`]);
      continue;
    }

    if (isAncestor(targetRef, effectiveSource)) {
      if (runGit(["rev-parse", "--end-of-options", targetRef]) === runGit(["rev-parse", "--end-of-options", effectiveSource])) {
        skippedUpToDate.push(branch);
        continue;
      }
      pushed.push(branch);
      if (!dryRun) runGit(["push", targetRemote, `${effectiveSource}:refs/heads/${branch}`]);
      continue;
    }

    skippedDiverged.push(branch);
  }

  console.log("");
  console.log(`[gitlab-mirror] ${dryRun ? "(dry run) " : ""}Summary:`);
  if (created.length) console.log(`  Created on ${targetRemote}: ${created.join(", ")}`);
  if (pushed.length) console.log(`  Fast-forwarded on ${targetRemote}: ${pushed.join(", ")}`);
  if (skippedUpToDate.length) console.log(`  Already up to date: ${skippedUpToDate.join(", ")}`);
  if (skippedUnsafe.length) console.log(`  SKIPPED (name not accepted by assertSafeGitRef, mirror by hand): ${skippedUnsafe.join(", ")}`);
  if (skippedDiverged.length) {
    console.log(`  SKIPPED (diverged, needs manual reconciliation): ${skippedDiverged.join(", ")}`);
    console.log(`  For each: compare 'git log ${targetRemote}/<branch>..${sourceRemote}/<branch>' and`);
    console.log(`  'git log ${sourceRemote}/<branch>..${targetRemote}/<branch>' before deciding how to merge them.`);
  }

  console.log("");
  console.log(`[gitlab-mirror] ${dryRun ? "Would push" : "Pushing"} tags...`);
  if (!dryRun) {
    try {
      runGit(["push", targetRemote, "--tags"]);
    } catch (error) {
      console.log(`[gitlab-mirror] Tag push reported an issue (often just "already up to date" for some tags): ${safeLogText(error.message.split("\n")[0])}`);
    }
  }

  if (skippedDiverged.length > 0) {
    console.log("");
    console.log("[gitlab-mirror] Exiting with a non-zero code because one or more branches diverged and were skipped -- this is a signal to look, not a crash.");
    process.exit(2);
  }
}

try {
  main();
} catch (error) {
  console.error(`[gitlab-mirror] Failed: ${safeLogText(error.message)}`);
  process.exit(1);
}
