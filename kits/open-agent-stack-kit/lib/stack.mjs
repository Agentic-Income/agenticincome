// `oas doctor` and `oas init`: detect what is installed, then lay down a stack
// folder for one runtime with inspect-first install scripts and a baseline file.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, cpSync, readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { emptyBaseline, writeBaseline } from './baseline.mjs';

const KIT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const RUNTIMES = ['hermes', 'openclaw', 'browseros'];
export const BACKENDS = ['docker', 'modal', 'daytona', 'ssh', 'local'];

function version(cmd, args = ['--version']) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', shell: process.platform === 'win32', timeout: 5000 });
  if (r.error || r.status !== 0) return null;
  return (r.stdout || r.stderr).trim().split(/\r?\n/)[0];
}

export function doctor({ probe = version, home = homedir() } = {}) {
  const major = Number(process.versions.node.split('.')[0]);
  const checks = [
    { name: 'node >= 20', ok: major >= 20, detail: process.versions.node, required: true },
    { name: 'git', ok: !!probe('git'), detail: probe('git') || 'not found', required: true },
    { name: 'docker (recommended backend)', ok: !!probe('docker'), detail: probe('docker') || 'not found — use modal/daytona/ssh, or install Docker', required: false },
    { name: 'hermes', ok: !!probe('hermes'), detail: probe('hermes') || (existsSync(join(home, '.hermes')) ? '~/.hermes exists but hermes is not on PATH' : 'not installed'), required: false },
    { name: 'openclaw', ok: !!probe('openclaw'), detail: probe('openclaw') || 'not installed', required: false },
  ];
  return { checks, ok: checks.filter((c) => c.required).every((c) => c.ok) };
}

function fill(text, vars) {
  return text.replace(/\{\{(\w+)\}\}/g, (_, k) => (k in vars ? String(vars[k]) : `{{${k}}}`));
}

function copyTemplated(src, dest, vars, written) {
  mkdirSync(dest, { recursive: true });
  for (const name of readdirSync(src)) {
    const s = join(src, name);
    const outName = name === 'env.example' ? '.env.example' : name;
    const d = join(dest, outName);
    if (statSync(s).isDirectory()) copyTemplated(s, d, vars, written);
    else {
      if (existsSync(d)) { written.push({ path: d, action: 'kept (exists)' }); continue; }
      writeFileSync(d, fill(readFileSync(s, 'utf8'), vars));
      written.push({ path: d, action: 'created' });
    }
  }
}

export function init({ runtime, dir, backend = 'docker', withSkills = true, date = new Date().toISOString().slice(0, 10) }) {
  if (!RUNTIMES.includes(runtime)) throw new Error(`runtime must be one of: ${RUNTIMES.join(', ')}`);
  if (!BACKENDS.includes(backend)) throw new Error(`backend must be one of: ${BACKENDS.join(', ')}`);
  if (runtime === 'hermes' && backend === 'local') {
    throw new Error('hermes with a local backend gives the agent your own shell. Use docker, modal, daytona or ssh (control 2).');
  }
  const written = [];
  copyTemplated(join(KIT, 'templates', runtime), dir, { runtime, backend, date }, written);
  if (withSkills && runtime !== 'browseros') {
    const skillsDest = join(dir, 'skills');
    if (!existsSync(skillsDest)) {
      cpSync(join(KIT, 'skills'), skillsDest, { recursive: true });
      written.push({ path: skillsDest, action: 'created' });
    }
  }
  const baselinePath = join(dir, 'baseline.json');
  if (!existsSync(baselinePath)) {
    const b = emptyBaseline();
    if (backend !== 'local') b.controls['dedicated-runtime'] = { status: 'todo', evidence: `planned backend: ${backend} — mark pass once the agent shell runs there` };
    writeBaseline(baselinePath, b);
    written.push({ path: baselinePath, action: 'created' });
  }
  return written;
}
