#!/usr/bin/env node
/**
 * One-command release script for MobiStage (mobistage).
 *
 * Usage:
 *   node scripts/release.mjs patch           # 0.1.0 -> 0.1.1
 *   node scripts/release.mjs minor           # 0.1.0 -> 0.2.0
 *   node scripts/release.mjs major           # 0.1.0 -> 1.0.0
 *   node scripts/release.mjs 0.2.0-beta.1    # exact semver
 *   node scripts/release.mjs patch --dry-run # simulate without modifying git/files
 *   node scripts/release.mjs patch --no-push # commit & tag locally without pushing
 */

import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const PACKAGE_FILES = [
  'package.json',
  'packages/phone-3d/package.json',
  'apps/studio/package.json',
];

const args = process.argv.slice(2);
const bumpArg = args.find((a) => !a.startsWith('--'));
const dryRun = args.includes('--dry-run');
const noPush = args.includes('--no-push');

if (!bumpArg) {
  console.error('Usage: node scripts/release.mjs <patch|minor|major|x.y.z> [--dry-run] [--no-push]');
  process.exit(1);
}

function run(cmd, opts = {}) {
  console.log(`\n$ ${cmd}`);
  return execSync(cmd, { cwd: ROOT, stdio: 'inherit', ...opts });
}

function capture(cmd) {
  return execSync(cmd, { cwd: ROOT, encoding: 'utf8' }).trim();
}

function computeNextVersion(current, bump) {
  const m = current.match(/^(\d+)\.(\d+)\.(\d+)(?:-[0-9A-Za-z.-]+)?$/);
  if (!m) throw new Error(`Invalid current semver: ${current}`);
  const major = Number(m[1]);
  const minor = Number(m[2]);
  const patch = Number(m[3]);

  if (bump === 'patch') return `${major}.${minor}.${patch + 1}`;
  if (bump === 'minor') return `${major}.${minor + 1}.0`;
  if (bump === 'major') return `${major + 1}.0.0`;
  if (/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(bump)) return bump;
  throw new Error(`Invalid version bump argument: "${bump}". Use patch, minor, major, or x.y.z.`);
}

const pkgJson = JSON.parse(readFileSync(resolve(ROOT, 'packages/phone-3d/package.json'), 'utf8'));
const currentVersion = pkgJson.version;
const nextVersion = computeNextVersion(currentVersion, bumpArg);
const tag = `v${nextVersion}`;

console.log(`MobiStage Release: ${currentVersion} -> ${nextVersion} (${tag})${dryRun ? ' [DRY RUN]' : ''}`);

// 1. Git safety checks
if (!dryRun) {
  const branch = capture('git rev-parse --abbrev-ref HEAD');
  if (branch !== 'main') {
    console.error(`Error: releases must be created from "main" (currently on "${branch}").`);
    process.exit(1);
  }
  const status = capture('git status --porcelain');
  if (status) {
    console.error('Error: working tree is not clean. Commit or stash your changes first.');
    console.error(status);
    process.exit(1);
  }
}

// 2. Verify tag does not already exist
const existingTag = capture(`git tag -l ${tag}`);
if (existingTag) {
  console.error(`Error: git tag ${tag} already exists.`);
  process.exit(1);
}

// 3. Verify typecheck, build, and npm pack
run('pnpm build:lib');
run('pnpm typecheck');
run('pnpm test');
run('pnpm build:studio');
run('npm pack --dry-run', { cwd: resolve(ROOT, 'packages/phone-3d') });

if (dryRun) {
  console.log(`\nDry run complete. Would bump packages to ${nextVersion}, commit, tag ${tag}${noPush ? '' : ', and push to origin'}.`);
  process.exit(0);
}

// 4. Bump version across workspace package.json files
for (const rel of PACKAGE_FILES) {
  const fullPath = resolve(ROOT, rel);
  const content = JSON.parse(readFileSync(fullPath, 'utf8'));
  content.version = nextVersion;
  writeFileSync(fullPath, `${JSON.stringify(content, null, 2)}\n`, 'utf8');
  console.log(`Updated ${rel} -> ${nextVersion}`);
}

// 4b. Auto-prepend new section to CHANGELOG.md from commits since last tag
const changelogPath = resolve(ROOT, 'CHANGELOG.md');
const changelog = readFileSync(changelogPath, 'utf8');
if (!changelog.includes(`## [${nextVersion}]`)) {
  const date = new Date().toISOString().slice(0, 10);
  let lastTag = '';
  try {
    lastTag = capture('git describe --tags --abbrev=0');
  } catch {
    lastTag = '';
  }
  const range = lastTag ? `${lastTag}..HEAD` : 'HEAD';
  const rawLog = capture(`git log ${range} --pretty=format:"- %s"`);
  const lines = rawLog
    ? rawLog
        .split('\n')
        .filter((l) => l && !l.startsWith('- chore(release):'))
        .join('\n')
    : '- Maintenance release.';
  const section = `## [${nextVersion}] - ${date}\n\n### Changes\n${lines}\n\n`;
  const marker = '## [';
  const idx = changelog.indexOf(marker);
  const nextChangelog =
    idx >= 0
      ? changelog.slice(0, idx) + section + changelog.slice(idx)
      : `${changelog.trimEnd()}\n\n${section}`;
  writeFileSync(changelogPath, nextChangelog, 'utf8');
  console.log(`Updated CHANGELOG.md -> [${nextVersion}]`);
}

// 5. Commit, tag, and push
run(`git add ${PACKAGE_FILES.join(' ')} CHANGELOG.md`);
run(`git commit -m "chore(release): ${tag}"`);
run(`git tag -a ${tag} -m "Release ${tag}"`);

if (!noPush) {
  run('git push origin main --follow-tags');
  console.log(`\nPushed ${tag} to GitHub!`);
  console.log('GitHub Actions will now:');
  console.log('  1. Verify typecheck & build');
  console.log(`  2. Publish mobistage@${nextVersion} to npm with provenance`);
  console.log(`  3. Create GitHub Release ${tag}`);
  console.log('Watch progress: https://github.com/4xii/mobistage/actions');
} else {
  console.log(`\nCreated local commit and tag ${tag}. Run "git push origin main --follow-tags" when ready.`);
}
