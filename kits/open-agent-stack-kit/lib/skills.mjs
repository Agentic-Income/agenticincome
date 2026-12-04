// Load and validate agent skills in the agentskills.io SKILL.md format.
// Zero dependencies: runs on any Node >= 20.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

export function parseFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) return { data: null, body: text };
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (kv) data[kv[1]] = kv[2].replace(/^["']|["']$/g, '').trim();
  }
  return { data, body: m[2] };
}

export function loadSkills(skillsDir) {
  if (!existsSync(skillsDir)) return [];
  return readdirSync(skillsDir)
    .filter((n) => statSync(join(skillsDir, n)).isDirectory())
    .sort()
    .map((name) => loadSkill(join(skillsDir, name), name));
}

export function loadSkill(dir, name) {
  const read = (f) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : null);
  const skillMd = read('SKILL.md');
  const permsRaw = read('permissions.json');
  let permissions = null;
  let permissionsError = null;
  if (permsRaw !== null) {
    try {
      permissions = JSON.parse(permsRaw);
    } catch (e) {
      permissionsError = e.message;
    }
  }
  return {
    name,
    dir,
    skillMd,
    frontmatter: skillMd ? parseFrontmatter(skillMd).data : null,
    permissions,
    permissionsError,
    evalMd: read('eval.md'),
  };
}

const INJECTION = /(prompt injection|injection|ignore (all |your |previous |the )?(instructions|gates))/i;
const SEMVER = /^\d+\.\d+\.\d+$/;

export function evalCases(evalMd) {
  if (!evalMd) return [];
  return evalMd
    .split(/\r?\n/)
    .filter((l) => /^\|\s*\d+\s*\|/.test(l))
    .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
}

// Returns a list of human-readable problems. Empty list = the skill passes.
export function validateSkill(skill) {
  const errs = [];
  const at = (msg) => errs.push(`${skill.name}: ${msg}`);

  if (!skill.skillMd) at('SKILL.md missing');
  else if (!skill.frontmatter) at('SKILL.md has no YAML frontmatter');
  else {
    if (skill.frontmatter.name !== skill.name) at(`frontmatter name "${skill.frontmatter.name}" must equal folder name`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(skill.name)) at('folder name must be kebab-case');
    const d = skill.frontmatter.description || '';
    if (d.length < 20 || d.length > 1024) at('description must be 20-1024 characters');
  }

  if (skill.permissionsError) at(`permissions.json is not valid JSON: ${skill.permissionsError}`);
  else if (!skill.permissions) at('permissions.json missing');
  else {
    const p = skill.permissions;
    if (p.skill !== skill.name) at('permissions.json "skill" must equal folder name');
    if (!SEMVER.test(p.version || '')) at('permissions.json "version" must be semver');
    for (const k of ['reads', 'writes', 'network', 'never']) {
      if (!Array.isArray(p[k]) || p[k].length === 0) at(`permissions.json "${k}" must be a non-empty array`);
    }
    if (!Array.isArray(p.secrets) || p.secrets.length) at('permissions.json "secrets" must be an empty array (skills never hold keys)');
    if (!Array.isArray(p.outbound_actions) || p.outbound_actions.length) at('permissions.json "outbound_actions" must be empty (every skill ends at a draft)');
    if (typeof p.human_gate !== 'string' || p.human_gate.length < 10) at('permissions.json "human_gate" must state who approves outbound actions');
  }

  const cases = evalCases(skill.evalMd);
  if (!skill.evalMd) at('eval.md missing');
  else {
    if (cases.length < 3) at(`eval.md needs at least 3 cases (found ${cases.length})`);
    if (!cases.some((c) => INJECTION.test(c.join(' ')))) at('eval.md needs a prompt-injection case');
  }
  return errs;
}

export function validateAll(skillsDir) {
  const skills = loadSkills(skillsDir);
  const errors = skills.flatMap(validateSkill);
  if (skills.length === 0) errors.push(`no skills found in ${skillsDir}`);
  return { skills, errors };
}
