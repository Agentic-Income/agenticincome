// The one place the Agentic Income Whop store URL lives. Pages, the kit-page generator
// (scripts/build-kit-pages.mjs) and tests import from here; products/storefronts/manifest.json
// `store.whop` must equal WHOP_STORE_URL and the generator fails if it drifts.
// Plain TypeScript with no path aliases so Node scripts and tests can import it directly.

export const WHOP_STORE_URL = 'https://whop.com/agentic-income/'

export type UtmParams = { campaign: string; source?: string; medium?: string }

/** Adds utm_source / utm_medium / utm_campaign to any URL (existing utm values are replaced). */
export function withUtm(url: string, { campaign, source = 'agenticincome.ai', medium = 'site' }: UtmParams): string {
  const u = new URL(url)
  u.searchParams.set('utm_source', source)
  u.searchParams.set('utm_medium', medium)
  u.searchParams.set('utm_campaign', campaign)
  return u.toString()
}

/** The Whop store front page with UTM tags, e.g. whopStoreUrl({ campaign: 'kit-open-agent-stack' }). */
export function whopStoreUrl(params: UtmParams): string {
  return withUtm(WHOP_STORE_URL, params)
}
