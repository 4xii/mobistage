#!/usr/bin/env node
/**
 * Syncs single-source-of-truth root docs (LICENSE, llms.txt) into the
 * publishable package and GitHub Pages public directory so they never drift.
 */

import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');

const COPIES = [
  ['LICENSE', 'packages/phone-3d/LICENSE'],
  ['llms.txt', 'packages/phone-3d/llms.txt'],
  ['llms.txt', 'apps/studio/public/llms.txt'],
];

for (const [src, dst] of COPIES) {
  const from = resolve(ROOT, src);
  const to = resolve(ROOT, dst);
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
}

console.log(`Synced ${COPIES.length} shared assets from repo root.`);
