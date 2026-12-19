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

test('the All Kits Bundle has a kit page that lists exactly the paid kits it delivers', async () => {
  const { KIT_PAGES, getKitPage } = await import('../lib/kit-pages.ts');
  const manifest = JSON.parse(readFileSync('products/storefronts/manifest.json', 'utf8'));
  const sku = manifest.skus.find((s) => s.id === 'all-kits-bundle');
  const page = getKitPage('all-kits-bundle');
  assert.ok(page, 'no /kits/all-kits-bundle page');
  assert.equal(page.priceUsd, sku.priceProposal.usd);
  assert.equal(page.whopListed, false);
  assert.ok(page.honestLimits.length > 0);
  const paid = KIT_PAGES.filter((k) => k.priceUsd > 0 && k.includes.length === 0).map((k) => k.slug).sort();
  assert.deepEqual([...page.includes].sort(), paid);
  assert.equal(page.includes.length, 4);
  assert.equal(page.standaloneTotalUsd, page.includes.reduce((n, s) => n + getKitPage(s).priceUsd, 0));
  for (const s of page.includes) assert.ok(page.repos.includes(manifest.skus.find((x) => x.delivery?.productPage === `/kits/${s}`).delivery.repo));
});

test('products/open-agent-stack/skills matches the kit skills (pnpm kits:check guards drift)', async () => {
  const { skillDrift, SKILLS_SOURCE, PRODUCT_PAYLOAD } = await import('../scripts/sync-product-skills.mjs');
  assert.deepEqual(skillDrift(SKILLS_SOURCE, join(PRODUCT_PAYLOAD, 'skills')), []);
  assert.deepEqual(skillDrift(SKILLS_SOURCE, join(KITS, 'open-agent-stack-kit', 'skills')), []);
  const r = spawnSync(process.execPath, ['scripts/sync-product-skills.mjs', '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr || r.stdout);
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.match(pkg.scripts['kits:check'], /sync-product-skills\.mjs --check/);
  assert.match(pkg.scripts['kits:build'], /sync-product-skills\.mjs(?! --check)/);
});

test('skillDrift reports an edited, missing or extra skill file', async () => {
  const { skillDrift } = await import('../scripts/sync-product-skills.mjs');
  const { mkdtempSync, cpSync, writeFileSync, rmSync, appendFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const tmp = mkdtempSync(join(tmpdir(), 'skill-drift-'));
  try {
    cpSync('kits/agentic-income-skill-pack/skills', join(tmp, 'skills'), { recursive: true });
    assert.deepEqual(skillDrift('kits/agentic-income-skill-pack/skills', join(tmp, 'skills')), []);
    appendFileSync(join(tmp, 'skills', 'claims-gate', 'eval.md'), '\nlocal edit\n');
    rmSync(join(tmp, 'skills', 'listing-qa', 'permissions.json'));
    writeFileSync(join(tmp, 'skills', 'stray.md'), 'x');
    assert.deepEqual(skillDrift('kits/agentic-income-skill-pack/skills', join(tmp, 'skills')), [
      'claims-gate/eval.md: differs',
      'listing-qa/permissions.json: missing from copy',
      'stray.md: not in source',
    ]);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
