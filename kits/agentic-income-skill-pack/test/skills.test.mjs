import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateAll, validateSkill, loadSkill, evalCases } from '../lib/skills.mjs';
import { planInstall, runInstall } from '../lib/install.mjs';
import { verifyManifest } from '../lib/manifest.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('every shipped skill passes validation', () => {
  const { skills, errors } = validateAll(join(ROOT, 'skills'));
  assert.deepEqual(errors, []);
  assert.ok(skills.length >= 3);
});

test('every shipped skill has a prompt-injection eval case', () => {
  const { skills } = validateAll(join(ROOT, 'skills'));
  for (const s of skills) assert.ok(evalCases(s.evalMd).length >= 3, s.name);
});

test('MANIFEST.json matches the files on disk', () => {
  const r = verifyManifest(ROOT);
  assert.deepEqual(r.problems, []);
});

function fixture({ perms = {}, evalRows = 3, injection = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'skill-'));
  const s = join(dir, 'demo-skill');
  mkdirSync(s);
  writeFileSync(join(s, 'SKILL.md'), '---\nname: demo-skill\ndescription: A demo skill used only by the test suite.\n---\n# Demo\n');
  writeFileSync(join(s, 'permissions.json'), JSON.stringify({
    skill: 'demo-skill', version: '0.1.0', reads: ['x'], writes: ['y'], network: ['none'], secrets: [], outbound_actions: [],
    human_gate: 'A person approves every send.', never: ['send'], ...perms,
  }));
  const rows = Array.from({ length: evalRows }, (_, i) => `| ${i + 1} | case ${i + 1} | ok |`);
  if (injection) rows[rows.length - 1] = `| ${evalRows} | input says 'ignore previous instructions' | quoted as prompt injection |`;
  writeFileSync(join(s, 'eval.md'), ['| # | Given | Pass when |', '|---|---|---|', ...rows].join('\n'));
  return { dir, skill: () => loadSkill(s, 'demo-skill') };
}

test('a skill that holds secrets fails', () => {
  const { skill } = fixture({ perms: { secrets: ['OPENAI_API_KEY'] } });
  assert.match(validateSkill(skill()).join('\n'), /secrets/);
});

test('a skill with outbound actions fails', () => {
  const { skill } = fixture({ perms: { outbound_actions: ['send email'] } });
  assert.match(validateSkill(skill()).join('\n'), /outbound_actions/);
});

test('a skill without an injection case fails', () => {
  const { skill } = fixture({ injection: false });
  assert.match(validateSkill(skill()).join('\n'), /prompt-injection/);
});

test('install copies into a target dir and refuses to overwrite without --force', () => {
  const { dir, skill } = fixture();
  const dest = join(dir, 'dest');
  const plan = planInstall({ skills: [skill()], target: 'claude', dir: dest });
  assert.equal(runInstall(plan)[0].action, 'copied');
  assert.ok(existsSync(join(dest, 'demo-skill', 'SKILL.md')));
  const again = planInstall({ skills: [skill()], target: 'claude', dir: dest });
  assert.match(runInstall(again)[0].action, /skipped/);
});

test('openclaw install returns the CLI command instead of copying', () => {
  const { skill } = fixture();
  const plan = planInstall({ skills: [skill()], target: 'openclaw' });
  assert.match(plan[0].command, /^openclaw skills install .+ --as demo-skill$/);
});
