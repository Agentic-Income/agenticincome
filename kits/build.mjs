#!/usr/bin/env node
// Assembles the delivery repos under kits/ from one source of truth.
//
//   agentic-income-skill-pack   source of truth for skills/, lib/ (shared), bin/skillpack.mjs, shared tests
//   open-agent-stack-kit        gets copies of the shared skill tooling + all six skills
//   agentic-income-skills-sampler  generated: three skills + the same tooling, MIT, public
//
// Then rewrites each repo's MANIFEST.json. `node kits/build.mjs --check` fails if
// any generated file or manifest is stale (used by tests/kits.test.mjs).
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { mkdtempSync } from 'node:fs';
import { buildManifest } from './agentic-income-skill-pack/lib/manifest.mjs';

const KITS = dirname(fileURLToPath(import.meta.url));
const PACK = join(KITS, 'agentic-income-skill-pack');
const SHARED_LIB = ['skills.mjs', 'claims.mjs', 'registry.mjs', 'listing.mjs', 'manifest.mjs', 'install.mjs'];
const SHARED_TESTS = ['skills.test.mjs', 'checks.test.mjs'];
const SAMPLER_SKILLS = ['claims-gate', 'listing-qa', 'registry-drift'];
export const REPOS = [
  { dir: 'agentic-income-skill-pack', visibility: 'private' },
  { dir: 'open-agent-stack-kit', visibility: 'private' },
  { dir: 'agentic-income-skills-sampler', visibility: 'public' },
  { dir: 'notion-income-os', visibility: 'private' },
  { dir: 'income-stream-playbooks', visibility: 'private' },
];

function copyShared(destRoot, { skills }) {
  mkdirSync(join(destRoot, 'lib'), { recursive: true });
  mkdirSync(join(destRoot, 'bin'), { recursive: true });
  mkdirSync(join(destRoot, 'test'), { recursive: true });
  for (const f of SHARED_LIB) cpSync(join(PACK, 'lib', f), join(destRoot, 'lib', f));
  for (const f of SHARED_TESTS) cpSync(join(PACK, 'test', f), join(destRoot, 'test', f));
  cpSync(join(PACK, 'bin', 'skillpack.mjs'), join(destRoot, 'bin', 'skillpack.mjs'));
  rmSync(join(destRoot, 'skills'), { recursive: true, force: true });
  for (const s of skills) cpSync(join(PACK, 'skills', s), join(destRoot, 'skills', s), { recursive: true });
}

function buildSampler(root) {
  const dest = join(root, 'agentic-income-skills-sampler');
  const src = join(KITS, '_sampler'); // README, LICENSE, package.json, workflows specific to the free repo
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
  cpSync(join(PACK, '.gitattributes'), join(dest, '.gitattributes'));
  cpSync(join(PACK, '.gitignore'), join(dest, '.gitignore'));
  copyShared(dest, { skills: SAMPLER_SKILLS });
}

function writeManifests(root) {
  for (const { dir } of REPOS) {
    const p = join(root, dir);
    if (!existsSync(join(p, 'package.json'))) continue;
    const product = JSON.parse(readFileSync(join(p, 'package.json'), 'utf8')).name;
    writeFileSync(join(p, 'MANIFEST.json'), JSON.stringify(buildManifest(p, product), null, 2) + '\n');
  }
}

// Content kits get the manifest library and a verify command, nothing else.
const CONTENT_KITS = ['notion-income-os', 'income-stream-playbooks'];
const VERIFY_BIN = `#!/usr/bin/env node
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
`;

export function build(root = KITS) {
  for (const k of CONTENT_KITS) {
    const dest = join(root, k);
    if (!existsSync(dest)) continue;
    mkdirSync(join(dest, 'lib'), { recursive: true });
    mkdirSync(join(dest, 'bin'), { recursive: true });
    cpSync(join(PACK, 'lib', 'manifest.mjs'), join(dest, 'lib', 'manifest.mjs'));
    cpSync(join(PACK, 'lib', 'claims.mjs'), join(dest, 'lib', 'claims.mjs'));
    writeFileSync(join(dest, 'bin', 'verify.mjs'), VERIFY_BIN);
    cpSync(join(PACK, '.gitattributes'), join(dest, '.gitattributes'));
    cpSync(join(PACK, '.gitignore'), join(dest, '.gitignore'));
    cpSync(join(PACK, 'LICENSE.md'), join(dest, 'LICENSE.md'));
    cpSync(join(PACK, '.github', 'workflows', 'release.yml'), join(dest, '.github', 'workflows', 'release.yml'));
  }
  const allSkills = readdirSync(join(PACK, 'skills')).sort();
  copyShared(join(root, 'open-agent-stack-kit'), { skills: allSkills });
  buildSampler(root);
  writeManifests(root);
}

function snapshot(root) {
  const out = {};
  for (const { dir } of REPOS) {
    const p = join(root, dir);
    if (existsSync(p)) out[dir] = buildManifest(p, dir).files;
    if (existsSync(join(p, 'MANIFEST.json'))) out[`${dir}/MANIFEST.json`] = readFileSync(join(p, 'MANIFEST.json'), 'utf8');
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const before = snapshot(KITS);
    const tmp = mkdtempSync(join(tmpdir(), 'kits-'));
    cpSync(KITS, tmp, { recursive: true });
    build(tmp);
    const after = snapshot(tmp);
    rmSync(tmp, { recursive: true, force: true });
    const stale = Object.keys(after).filter((k) => JSON.stringify(after[k]) !== JSON.stringify(before[k]));
    if (stale.length) {
      console.error(`✗ kits out of date: ${stale.join(', ')} — run node kits/build.mjs`);
      process.exitCode = 1;
    } else console.log('✓ kits up to date');
  } else {
    build();
    console.log('built kits/');
  }
}
