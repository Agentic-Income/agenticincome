#!/usr/bin/env node
// Confirms every file matches MANIFEST.json (SHA-256). Maintainers: --write to regenerate.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyManifest, writeManifest } from '../lib/manifest.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if (process.argv.includes('--write')) {
  const name = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).name;
  writeManifest(root, name);
  console.log('wrote MANIFEST.json');
} else {
  const r = verifyManifest(root);
  if (r.ok) console.log('✓ every file matches MANIFEST.json');
  else { r.problems.forEach((p) => console.error('✗ ' + p)); process.exitCode = 1; }
}
