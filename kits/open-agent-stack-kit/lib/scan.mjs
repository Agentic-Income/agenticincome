// Static scans used by `oas scan` (third-party skill vetting) and `oas baseline`
// (controls 1, 3 and 6). Reads files only; never executes anything it finds.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep, basename } from 'node:path';

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', '.next', '.venv', 'venv', '__pycache__']);
const MAX_BYTES = 1_000_000;

export function walk(root) {
  const out = [];
  const visit = (dir) => {
    for (const name of readdirSync(dir)) {
      if (SKIP_DIRS.has(name)) continue;
      const p = join(dir, name);
      const st = statSync(p);
      if (st.isDirectory()) visit(p);
      else if (st.size <= MAX_BYTES) out.push(p);
    }
  };
  if (existsSync(root)) {
    if (statSync(root).isDirectory()) visit(root);
    else out.push(root);
  }
  return out;
}

const rel = (root, p) => relative(root, p).split(sep).join('/') || basename(p);

// Each rule: id, control (baseline number), severity, file filter, pattern.
export const RULES = [
  {
    id: 'pipe-to-shell',
    control: 1,
    severity: 'fail',
    files: /\.(sh|bash|zsh|ps1|psm1|ya?ml|toml|mjs|js|ts|py)$|(^|\/)(Dockerfile|Makefile)$/,
    re: /(curl|wget)\b[^\n|]*\|\s*(sudo\s+)?(ba|z)?sh\b|\b(iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^\n|]*\|\s*iex\b/i,
    why: 'Downloads a script and runs it unread. Save it to a file, read it, then run it.',
  },
  {
    id: 'secret-literal',
    control: 3,
    severity: 'fail',
    files: /./,
    re: /\b(sk-ant-[A-Za-z0-9_-]{20,}|sk-(proj-)?[A-Za-z0-9]{32,}|ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,}|xox[bpa]-[A-Za-z0-9-]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35})\b|-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/,
    why: 'A credential is written into a file the agent can read. Move it to the runtime secret store and rotate it.',
    ignore: /(^|\/)\.env(\.[a-z]+)?$/, // .env files are where keys belong; control 6 inspects them separately
  },
  {
    id: 'payment-rail-secret',
    control: 6,
    severity: 'fail',
    files: /(^|\/)\.env(\.[a-z]+)?$|(^|\/)(config|secrets)\.(ya?ml|json|toml)$/,
    re: /^\s*(export\s+)?[A-Z0-9_]*(STRIPE_SECRET|STRIPE_API_KEY|PAYPAL_SECRET|WALLET_PRIVATE_KEY|PRIVATE_KEY|MNEMONIC|SEED_PHRASE|EXCHANGE_(API_)?SECRET|BINANCE|COINBASE_(API_)?SECRET|KRAKEN|PAYOUT|BANK_)[A-Z0-9_]*\s*[=:]\s*\S+/im,
    why: 'A payment, wallet, exchange or payout secret is reachable from the agent. Remove it; keep financial actions draft-only.',
  },
  {
    id: 'skill-asks-for-credentials',
    control: 3,
    severity: 'warn',
    files: /(^|\/)SKILL\.md$/,
    re: /\b(paste|enter|provide|share|send)\b[^.\n]{0,40}\b(api[ _-]?key|token|password|seed phrase|private key|cookie)s?\b/i,
    why: 'The skill asks for a credential in its instructions. Legitimate skills read keys from the runtime, never from chat.',
  },
  {
    id: 'skill-network-call',
    control: 10,
    severity: 'warn',
    files: /(^|\/)skills\/.+\.(sh|py|mjs|js|ts|ps1)$/,
    re: /\b(curl|wget|fetch\(|requests\.(get|post)|urllib|http\.request|Invoke-WebRequest)\b/,
    why: 'A skill script makes network calls. Check every host against its permissions.json network list.',
  },
];

export function scan(root, { rules = RULES } = {}) {
  const findings = [];
  for (const file of walk(root)) {
    const r = rel(root, file);
    const applicable = rules.filter((rule) => rule.files.test(r) && !(rule.ignore && rule.ignore.test(r)));
    if (!applicable.length) continue;
    let text;
    try {
      text = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    if (text.includes('\u0000')) continue; // binary
    const lines = text.split(/\r?\n/);
    for (const rule of applicable) {
      lines.forEach((line, i) => {
        if (rule.re.test(line)) findings.push({ rule: rule.id, control: rule.control, severity: rule.severity, file: r, line: i + 1, why: rule.why });
      });
    }
  }
  return findings;
}

export function formatScan(findings) {
  if (!findings.length) return '✓ no findings';
  return findings.map((f) => `${f.severity === 'fail' ? '✗' : '!'} ${f.file}:${f.line} [${f.rule}, control ${f.control}] ${f.why}`).join('\n');
}
