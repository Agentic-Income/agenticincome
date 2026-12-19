// SHA-256 manifest so a buyer can confirm the files they run are the files shipped.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const SKIP = new Set(['.git', 'node_modules', 'MANIFEST.json', '.DS_Store', 'dist']);

export function listFiles(root, dir = root) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...listFiles(root, p));
    else out.push(relative(root, p).split(sep).join('/'));
  }
  return out;
}

export function sha256(path) {
  // Normalise line endings so Windows checkouts verify the same hashes.
  const buf = readFileSync(path);
  const text = buf.toString('utf8');
  const normalised = text.includes('�') ? buf : Buffer.from(text.replace(/\r\n/g, '\n'));
  return createHash('sha256').update(normalised).digest('hex');
}

export function buildManifest(root, product) {
  const files = Object.fromEntries(listFiles(root).map((f) => [f, sha256(join(root, f))]));
  return { product, algorithm: 'sha256', files };
}

export function writeManifest(root, product) {
  const m = buildManifest(root, product);
  writeFileSync(join(root, 'MANIFEST.json'), JSON.stringify(m, null, 2) + '\n');
  return m;
}

export function verifyManifest(root) {
  const path = join(root, 'MANIFEST.json');
  if (!existsSync(path)) return { ok: false, problems: ['MANIFEST.json missing'] };
  const want = JSON.parse(readFileSync(path, 'utf8'));
  const have = buildManifest(root, want.product).files;
  const problems = [];
  for (const [f, h] of Object.entries(want.files)) {
    if (!(f in have)) problems.push(`missing: ${f}`);
    else if (have[f] !== h) problems.push(`changed: ${f}`);
  }
  for (const f of Object.keys(have)) if (!(f in want.files)) problems.push(`unlisted: ${f}`);
  return { ok: problems.length === 0, problems };
}
