#!/usr/bin/env node
// oas — Open Agent Stack Kit CLI. Zero dependencies, Node >= 20.
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { doctor, init, RUNTIMES, BACKENDS } from '../lib/stack.mjs';
import { scan, formatScan } from '../lib/scan.mjs';
import { evaluate, readBaseline, renderReport, emptyBaseline, writeBaseline } from '../lib/baseline.mjs';

const KIT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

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

const HELP = `oas <command>

  doctor                                   What is installed, what is missing
  init <${RUNTIMES.join('|')}> [--dir ./stack] [--backend ${BACKENDS.join('|')}] [--no-skills]
                                           Lay down a stack folder: inspect-first installers, config
                                           checklist, schedules, skills and baseline.json
  baseline [--root .] [--file baseline.json] [--out baseline-report.md] [--check]
                                           Score the twelve security controls (auto + your evidence)
  scan <path>                              Vet a third-party skill or folder before installing it
  kill                                     The stop-everything steps for this machine
  skills <skillpack command…>              validate | verify | install --target … | claims | drift | listing
`;

const [cmd, ...rest] = process.argv.slice(2);
const f = flags(rest);
let code = 0;

switch (cmd) {
  case 'doctor': {
    const r = doctor();
    for (const c of r.checks) console.log(`${c.ok ? '✓' : c.required ? '✗' : '·'} ${c.name}: ${c.detail}`);
    if (!r.ok) code = 1;
    else console.log('\nNext: node bin/oas.mjs init hermes --dir ./stack   (read docs/01-stack-decision-matrix.md first)');
    break;
  }
  case 'init': {
    const runtime = f._[0];
    if (!runtime) { console.error(`init needs a runtime: ${RUNTIMES.join(', ')}`); code = 2; break; }
    try {
      const dir = resolve(f.dir || `./stack-${runtime}`);
      const out = init({ runtime, dir, backend: f.backend || 'docker', withSkills: !f['no-skills'] });
      for (const w of out) console.log(`${w.action}: ${w.path}`);
      console.log(`\nNext: read ${join(dir, 'SETUP.md')}`);
    } catch (e) { console.error(`✗ ${e.message}`); code = 2; }
    break;
  }
  case 'baseline': {
    const root = resolve(f.root || '.');
    const file = resolve(f.file || join(root, 'baseline.json'));
    let b = readBaseline(file);
    if (!b) { b = emptyBaseline(); writeBaseline(file, b); console.log(`created ${file} — fill status and evidence for each manual control`); }
    const result = evaluate(root, b);
    const md = renderReport(result);
    if (f.out) writeFileSync(resolve(f.out), md);
    process.stdout.write(md);
    if (f.check && !result.ready) code = 1;
    break;
  }
  case 'scan': {
    const target = f._[0];
    if (!target) { console.error('scan needs a path'); code = 2; break; }
    const findings = scan(resolve(target));
    console.log(formatScan(findings));
    if (findings.some((x) => x.severity === 'fail')) code = 1;
    break;
  }
  case 'kill': {
    console.log(`Stop everything (full steps: docs/07-kill-and-rollback.md)

1. Stop processes
   ${process.platform === 'win32' ? 'Get-Process hermes,openclaw -ErrorAction SilentlyContinue | Stop-Process' : 'pkill -f hermes; pkill -f openclaw; docker ps --format "{{.Names}}" | xargs -r docker stop'}
2. Revoke channel tokens at the platform (Telegram @BotFather /revoke, Discord developer portal)
3. Rotate every API key the agent held — provider dashboard first, runtime config second
4. Sign the BrowserOS neo agent profile out of every account
5. Write three lines in your Decisions log: what happened, what changed, which control failed`);
    break;
  }
  case 'skills': {
    const r = spawnSync(process.execPath, [join(KIT, 'bin', 'skillpack.mjs'), ...rest], { stdio: 'inherit' });
    code = r.status ?? 1;
    break;
  }
  default:
    console.log(HELP);
    if (cmd && cmd !== 'help' && cmd !== '--help') code = 2;
}
process.exitCode = code;
