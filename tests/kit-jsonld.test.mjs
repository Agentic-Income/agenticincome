// Kit pages emit honest schema.org Product + Offer data built from the generated kit pages.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { KIT_PAGES } from '../lib/kit-pages.ts'
import { kitProductJsonLd, jsonLdScriptBody, KIT_BRAND } from '../lib/kit-jsonld.ts'

const SITE = 'https://www.agenticincome.ai'

test('every kit page yields a Product with a USD Offer', () => {
  assert.ok(KIT_PAGES.length >= 6)
  for (const kit of KIT_PAGES) {
    const ld = kitProductJsonLd(kit, SITE)
    assert.equal(ld['@context'], 'https://schema.org')
    assert.equal(ld['@type'], 'Product')
    assert.equal(ld.name, kit.name)
    assert.equal(ld.url, `${SITE}/kits/${kit.slug}`)
    assert.deepEqual(ld.brand, { '@type': 'Brand', name: KIT_BRAND })
    assert.equal(ld.offers['@type'], 'Offer')
    assert.equal(ld.offers.priceCurrency, 'USD')
    assert.equal(ld.offers.price, kit.priceUsd.toFixed(2))
    assert.match(ld.offers.url, /^https:\/\//)
  }
})

test('an unlisted kit never claims InStock', () => {
  for (const kit of KIT_PAGES.filter((k) => !k.whopListed)) {
    const ld = kitProductJsonLd(kit, SITE)
    assert.equal(ld.offers.availability, 'https://schema.org/OutOfStock', kit.slug)
    assert.equal(ld.offers.url, ld.url, `${kit.slug}: offer points at the product page until listed`)
  }
})

test('a listed kit points its Offer at the Whop listing', () => {
  const listed = { ...KIT_PAGES[0], whopListed: true, whopUrl: 'https://whop.com/agentic-income/x/', schemaAvailability: 'https://schema.org/InStock' }
  const ld = kitProductJsonLd(listed, SITE)
  assert.equal(ld.offers.url, 'https://whop.com/agentic-income/x/')
  assert.equal(ld.offers.availability, 'https://schema.org/InStock')
})

test('the script body cannot close its own tag, and the kit page renders it', () => {
  assert.ok(!jsonLdScriptBody({ x: '</script><b>' }).includes('</script'))
  const page = readFileSync('app/kits/[slug]/page.tsx', 'utf8')
  assert.match(page, /type="application\/ld\+json"/)
  assert.match(page, /kitProductJsonLd\(kit, site\.url\)/)
})
