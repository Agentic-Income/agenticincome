#!/usr/bin/env node
// skillpack — validate, verify, install and run the deterministic checks of the
// Agentic Income skills. Zero dependencies.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateAll, loadSkills } from '../lib/skills.mjs';
import { lintClaims, formatFindings } from '../lib/claims.mjs';
import { loadEntries, findDrift, driftReport } from '../lib/registry.mjs';
import { checkListing, listingTable } from '../lib/listing.mjs';
import { verifyManifest, writeManifest } from '../lib/manifest.mjs';
import { planInstall, runInstall } from '../lib/install.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS = join(ROOT, 'skills');
const PRODUCT = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).name;

function flags(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) out[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith('--')) out[k] = argv[++i];
      else out[k] = true;
    } else out._.push(a);
  }
  return out;
}

const HELP = `skillpack <command>

  list                              List the skills and what each may touch
  validate                          Check SKILL.md, permissions.json and eval.md of every skill
  verify                            Confirm every file matches MANIFEST.json (SHA-256)
  install --target <t> [--scope user|project] [--dir path] [--only a,b] [--force] [--dry-run]
                                    t = claude | codex | hermes | openclaw
  claims <file...>                  claims-gate first pass (exit 1 on a regulated claim)
  drift <registry.json|csv> [--window 60] [--out file]
                                    registry-drift first pass
  listing --manifest <m.json> --sku <id> --listing <file>
                                    listing-qa first pass (exit 1 on any fail)
  manifest                          Rewrite MANIFEST.json (maintainers)
`;

const [cmd, ...rest] = process.argv.slice(2);
const f = flags(rest);
let code = 0;

switch (cmd) {
  case 'list': {
    for (const s of loadSkills(SKILLS)) {
      const p = s.permissions || {};
      console.log(`${s.name}\n  ${s.frontmatter?.description ?? ''}\n  network: ${(p.network || []).join(', ')} · secrets: ${(p.secrets || []).length} · outbound: ${(p.outbound_actions || []).length}`);
    }
    break;
  }
  case 'validate': {
    const { skills, errors } = validateAll(SKILLS);
    if (errors.length) { errors.forEach((e) => console.error(`✗ ${e}`)); code = 1; }
    else console.log(`✓ ${skills.length} skills valid`);
    break;
  }
  case 'verify': {
    const r = verifyManifest(ROOT);
    if (r.ok) console.log('✓ every file matches MANIFEST.json');
    else { r.problems.forEach((p) => console.error(`✗ ${p}`)); code = 1; }
    break;
  }
  case 'manifest': {
    const m = writeManifest(ROOT, PRODUCT);
    console.log(`wrote MANIFEST.json (${Object.keys(m.files).length} files)`);
    break;
  }
  case 'install': {
    if (!f.target) { console.error('install needs --target claude|codex|hermes|openclaw'); code = 2; break; }
    const only = f.only ? String(f.only).split(',') : null;
    const skills = loadSkills(SKILLS).filter((s) => !only || only.includes(s.name));
    const plan = planInstall({ skills, target: f.target, scope: f.scope, dir: f.dir });
    for (const s of runInstall(plan, { force: !!f.force, dryRun: !!f['dry-run'] })) {
      console.log(s.command ? `run: ${s.command}` : `${s.action}: ${s.name} → ${s.to}`);
    }
    break;
  }
  case 'claims': {
    if (!f._.length) { console.error('claims needs at least one file'); code = 2; break; }
    for (const file of f._) {
      const r = lintClaims(readFileSync(file, 'utf8'));
      console.log(formatFindings(file, r));
      if (r.verdict === 'fail') code = 1;
    }
    break;
  }
  case 'drift': {
    const file = f._[0];
    if (!file) { console.error('drift needs a registry file'); code = 2; break; }
    const r = findDrift(loadEntries(readFileSync(file, 'utf8'), file), { windowDays: Number(f.window || 60) });
    const md = driftReport(r);
    if (f.out) { mkdirSync(dirname(resolve(f.out)), { recursive: true }); writeFileSync(f.out, md); console.log(`draft written: ${f.out}`); }
    else process.stdout.write(md);
    break;
  }
  case 'listing': {
    if (!f.manifest || !f.sku || !f.listing) { console.error('listing needs --manifest --sku --listing'); code = 2; break; }
    const r = checkListing({
      manifest: JSON.parse(readFileSync(f.manifest, 'utf8')),
      skuId: f.sku,
      listingText: readFileSync(f.listing, 'utf8'),
    });
    console.log(listingTable(r));
    if (r.verdict === 'fail') code = 1;
    break;
  }
  default:
    console.log(HELP);
    if (cmd && cmd !== 'help' && cmd !== '--help') code = 2;
}
process.exitCode = code;
