// schema.org Product + Offer for a /kits/<slug> page, built only from lib/kit-pages.ts
// (generated from the storefront manifest). No ratings, reviews or stock claims are added:
// availability comes from the generator and stays OutOfStock until the Whop listing is live.
import type { KitPage } from './kit-pages'

export const KIT_BRAND = 'Agentic Income'

export function kitProductJsonLd(kit: KitPage, siteUrl: string) {
  const pageUrl = new URL(`/kits/${kit.slug}`, siteUrl).toString()
  const offerUrl = kit.whopListed && kit.whopUrl ? kit.whopUrl : pageUrl
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: kit.name,
    description: kit.buyerJob,
    sku: kit.skuId,
    url: pageUrl,
    brand: { '@type': 'Brand', name: KIT_BRAND },
    offers: {
      '@type': 'Offer',
      price: kit.priceUsd.toFixed(2),
      priceCurrency: 'USD',
      availability: kit.schemaAvailability,
      url: offerUrl,
    },
  }
}

/** Serialise for a <script type="application/ld+json"> body without allowing a closing tag. */
export function jsonLdScriptBody(data: unknown) {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
