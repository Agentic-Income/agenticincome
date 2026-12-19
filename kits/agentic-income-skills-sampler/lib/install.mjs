// Install skills into the folder each agent runtime scans.
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

// Sources (verified 2026-12-04):
// - Claude Code: ~/.claude/skills/<name>/SKILL.md (project: .claude/skills)
// - Codex: $HOME/.agents/skills (repo: .agents/skills) — https://developers.openai.com/codex/skills
// - Hermes Agent: ~/.hermes/skills — https://hermes-agent.nousresearch.com/docs/user-guide/features/skills
// - OpenClaw: installed through its own CLI so it registers the skill — `openclaw skills install <path> --as <name>`
export const TARGETS = {
  claude: { user: () => join(homedir(), '.claude', 'skills'), project: (cwd) => join(cwd, '.claude', 'skills') },
  codex: { user: () => join(homedir(), '.agents', 'skills'), project: (cwd) => join(cwd, '.agents', 'skills') },
  hermes: { user: () => join(process.env.HERMES_HOME || join(homedir(), '.hermes'), 'skills'), project: null },
  openclaw: { command: (skillDir, name) => `openclaw skills install ${skillDir} --as ${name}` },
};

export function planInstall({ skills, target, scope = 'user', dir, cwd = process.cwd() }) {
  const t = TARGETS[target];
  if (!t) throw new Error(`unknown target "${target}" (use: ${Object.keys(TARGETS).join(', ')})`);
  if (t.command) return skills.map((s) => ({ name: s.name, command: t.command(s.dir, s.name) }));
  const base = dir ? resolve(dir) : scope === 'project' ? t.project?.(cwd) : t.user();
  if (!base) throw new Error(`target "${target}" has no ${scope} scope; pass --dir`);
  return skills.map((s) => ({ name: s.name, from: s.dir, to: join(base, s.name), exists: existsSync(join(base, s.name)) }));
}

export function runInstall(plan, { force = false, dryRun = false } = {}) {
  const done = [];
  for (const step of plan) {
    if (step.command) { done.push({ ...step, action: 'run-this' }); continue; }
    if (step.exists && !force) { done.push({ ...step, action: 'skipped (exists; pass --force)' }); continue; }
    if (!dryRun) {
      mkdirSync(step.to, { recursive: true });
      cpSync(step.from, step.to, { recursive: true });
    }
    done.push({ ...step, action: dryRun ? 'would copy' : 'copied' });
  }
  return done;
}
