/**
 * The live paid storefront. Checkout for the education products runs on Whop
 * while on-site checkout stays closed (see lib/polar.ts and products/catalog.json).
 *
 * Every link carries UTM tags so a signup shows which surface sent it. The base
 * URL is the canonical store path; it answered 200 with no redirect on 2026-12-04.
 */
export const WHOP_STORE_URL = 'https://whop.com/agentic-income/'

export function whopStoreUrl(utm: { source: string; medium: string; campaign: string }): string {
  const url = new URL(WHOP_STORE_URL)
  url.searchParams.set('utm_source', utm.source)
  url.searchParams.set('utm_medium', utm.medium)
  url.searchParams.set('utm_campaign', utm.campaign)
  return url.toString()
}
