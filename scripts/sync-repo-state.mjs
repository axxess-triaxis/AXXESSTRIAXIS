#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { assertSafeGitRef, runGit, safeLogText } from './lib/script-safety.mjs';

const repoRoot = process.cwd();
const gitDir = path.join(repoRoot, '.git');
if (!fs.existsSync(gitDir)) {
  console.log('[mobile] No .git directory found; skipping repository sync.');
  process.exit(0);
}

// git runs with an argument array (no shell), and the branch name from the CI environment is
// checked before it is used, so it can be neither a shell fragment nor a git option.
const git = (args) => runGit(args, { cwd: repoRoot, stdio: 'inherit' });

try {
  git(['fetch', 'origin', '--prune']);
  const rawBranch = process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME || process.env.BRANCH_NAME || '';
  if (rawBranch) {
    const branch = assertSafeGitRef(rawBranch, 'branch');
    try {
      git(['checkout', '-B', branch, `origin/${branch}`]);
    } catch {
      git(['checkout', '-B', branch]);
    }
    git(['pull', '--ff-only', 'origin', branch]);
  }
  console.log('[mobile] Repository state refreshed.');
} catch (error) {
  console.warn('[mobile] Repository sync skipped due to Git environment constraints:', safeLogText(error.message));
}
