// Deterministic first pass of the claims-gate skill. It catches the mechanical
// failures (regulated promises, unsourced numbers, filler) so the model-run
// gates can spend their attention on voice and structure.

const REGULATED = [
  [/\bpassive income\b/i, 'Describe what the system does, not the income it produces.'],
  [/\bon autopilot\b|\bautopilot income\b/i, 'Say which steps are automated and which a person approves.'],
  [/\bguarantee[ds]?\b/i, 'Remove the guarantee; state what is included instead.'],
  [/\brisk[- ]free\b/i, 'State the refund terms instead.'],
  [/\bget rich\b|\bfinancial freedom\b/i, 'Remove the outcome promise.'],
  [/\breplace your (salary|income|job)\b/i, 'Remove the outcome promise.'],
  [/\b(make|earn|making|earning)\s+\$\s?\d[\d,.]*\s?k?\b/i, 'Remove the earnings figure.'],
  [/\$\s?\d[\d,.]*\s?k?\s*(\/|per|a)\s*(month|mo|week|day|year)\b/i, 'Remove the income-rate figure unless it is a sourced price.', 'price-aware'],
  [/\b\d+(\.\d+)?\s?%\s*(returns?|roi|yield|apy)\b/i, 'Remove the return figure (investment claims are regulated).'],
  [/\bdouble your (money|income)\b/i, 'Remove the outcome promise.'],
];

const SLOP = [
  /in today'?s fast-paced world/i,
  /\bunlock\b/i,
  /\bgame[- ]changer\b/i,
  /\bdelve\b/i,
  /\brevolutioni[sz]e\b/i,
  /\bsupercharge\b/i,
  /\bseamless(ly)?\b/i,
];

const NUMBER = /(\$\s?\d|\d+(\.\d+)?\s?%)/;
const PRICE_CONTEXT = /\b(price[ds]?|costs?|pay|USD|one-time|per month|\/mo|\/yr|refund|pack|kit|bundle|template|membership|plan|tier|listing)\b/i;

function stripFences(text) {
  let inFence = false;
  return text.split(/\r?\n/).map((line) => {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      return '';
    }
    return inFence ? '' : line;
  });
}

// Returns { verdict: 'pass'|'warn'|'fail', findings: [{gate, severity, line, text, match, fix}] }
export function lintClaims(text, { allowOwnPrices = true } = {}) {
  const findings = [];
  stripFences(text).forEach((line, i) => {
    if (!line.trim()) return;
    // Lines that quote a banned phrase as an example ("never say 'guaranteed'") are allowed.
    const quotesBanned = /\b(never|do not|don't|no)\b[^.]*["'`‘“]/i.test(line);
    for (const [re, fix, mode] of REGULATED) {
      const m = re.exec(line);
      if (m && mode === 'price-aware' && PRICE_CONTEXT.test(line) && !/\b(earn|make|income|revenue|profit)\b/i.test(line)) continue;
      const before = m ? line.slice(Math.max(0, m.index - 40), m.index) : '';
      const negated = /\b(no|not|never|without|zero)\b[^.;]*$/i.test(before);
      if (m && !quotesBanned && !negated) {
        findings.push({ gate: 1, severity: 'fail', line: i + 1, text: line.trim(), match: m[0], fix });
      }
    }
    if (NUMBER.test(line) && !/https:\/\//.test(line) && !/assum(e|ption)/i.test(line)) {
      const ownPrice = allowOwnPrices && PRICE_CONTEXT.test(line);
      if (!ownPrice) {
        findings.push({
          gate: 2,
          severity: 'warn',
          line: i + 1,
          text: line.trim(),
          match: NUMBER.exec(line)[0],
          fix: 'Add an https source and a date, or label the figure as an assumption.',
        });
      }
    }
    for (const re of SLOP) {
      const m = re.exec(line);
      if (m) findings.push({ gate: 4, severity: 'warn', line: i + 1, text: line.trim(), match: m[0], fix: 'Delete the filler word; use a specific noun.' });
    }
  });
  const verdict = findings.some((f) => f.severity === 'fail') ? 'fail' : findings.length ? 'warn' : 'pass';
  return { verdict, findings };
}

export function formatFindings(file, result) {
  if (result.verdict === 'pass') return `${file}: pass`;
  const rows = result.findings.map((f) => `  L${f.line} gate ${f.gate} ${f.severity}: "${f.match}" — ${f.fix}`);
  return [`${file}: ${result.verdict}`, ...rows].join('\n');
}
