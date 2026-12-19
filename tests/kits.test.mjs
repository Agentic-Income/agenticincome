// Product delivery repos under kits/: generated files are current, every kit's own
// test suite passes, and each kit maps to a SKU in the storefront manifest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { REPOS } from '../kits/build.mjs';

const KITS = join(process.cwd(), 'kits');

test('kits/ generated files and manifests are up to date', () => {
  const r = spawnSync(process.execPath, [join(KITS, 'build.mjs'), '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr || r.stdout);
});

for (const { dir } of REPOS) {
  test(`kits/${dir}: its own test suite passes`, () => {
    const r = spawnSync(process.execPath, ['--test'], { cwd: join(KITS, dir), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout.split('\n').filter((l) => /^not ok/.test(l)).join('\n'));
  });
}

test('every kit is the delivery repo of a SKU, and its product page is declared', () => {
  const manifest = JSON.parse(readFileSync('products/storefronts/manifest.json', 'utf8'));
  for (const { dir } of REPOS) {
    const sku = manifest.skus.find((s) => s.delivery?.repo === `Agentic-Income/${dir}`);
    assert.ok(sku, `no SKU declares delivery.repo Agentic-Income/${dir}`);
    assert.match(sku.delivery.productPage, /^\/kits\/[a-z0-9-]+$/);
    assert.ok(existsSync(join(KITS, dir, 'README.md')));
  }
});

test('lib/kit-pages.ts and listing delivery blocks match the manifest and kits', () => {
  for (const script of ['scripts/build-kit-pages.mjs', 'scripts/sync-listing-links.mjs']) {
    const r = spawnSync(process.execPath, [script, '--check'], { encoding: 'utf8' });
    assert.equal(r.status, 0, `${script}: ${r.stderr || r.stdout}`);
  }
});
