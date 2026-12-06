import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { baseOpenGraph } from '@/lib/open-graph'
import { EmailCapture } from '@/components/EmailCapture'
import { PackInspector } from '@/components/PackInspector'
import { KIT_PAGES, WHOP_STORE_URL, getKitPage } from '@/lib/kit-pages'
import { jsonLdScriptBody, kitProductJsonLd } from '@/lib/kit-jsonld'
import { site } from '@/lib/site'

type KitPageProps = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return KIT_PAGES.map((kit) => ({ slug: kit.slug }))
}

export async function generateMetadata({ params }: KitPageProps): Promise<Metadata> {
  const { slug } = await params
  const kit = getKitPage(slug)
  if (!kit) return { title: 'Kit not found' }
  return {
    title: kit.name,
    description: kit.buyerJob,
    alternates: { canonical: `/kits/${kit.slug}` },
    openGraph: { ...baseOpenGraph, title: kit.name, description: kit.buyerJob, url: `/kits/${kit.slug}` },
  }
}

function withUtm(url: string, slug: string) {
  const u = new URL(url)
  u.searchParams.set('utm_source', 'agenticincome.ai')
  u.searchParams.set('utm_medium', 'site')
  u.searchParams.set('utm_campaign', `kit-${slug}`)
  return u.toString()
}

export default async function KitDetail({ params }: KitPageProps) {
  const { slug } = await params
  const kit = getKitPage(slug)
  if (!kit) notFound()

  const isFree = kit.priceUsd === 0
  const repoUrl = kit.repos.length === 1 ? `https://github.com/${kit.repos[0]}` : null
  const canClone = isFree && kit.visibility === 'public' && kit.repoLive && repoUrl
  const canBuy = kit.whopListed && kit.whopUrl
  const bundleKits = kit.includes.map((s) => getKitPage(s)).filter((k): k is NonNullable<typeof k> => Boolean(k))
  const isBundle = bundleKits.length > 0
  const countWord = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][bundleKits.length] ?? String(bundleKits.length)
  const title = kit.name
  const subtitle = kit.fullName.includes(' — ') ? kit.fullName.split(' — ').slice(1).join(' — ') : null

  return (
    <div className="py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScriptBody(kitProductJsonLd(kit, site.url)) }} />
      <nav aria-label="Breadcrumb" className="font-mono text-xs text-muted">
        <Link href="/kits" className="kit-inline-link">Kits</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{title}</span>
      </nav>

      <section className="mt-6 grid gap-8 lg:grid-cols-[1fr_24rem] lg:items-start">
        <div>
          <h1 className="max-w-4xl text-balance text-4xl font-semibold leading-[1.05] text-ink sm:text-5xl">{title}</h1>
          {subtitle ? <p className="mt-3 font-mono text-sm text-accent">{subtitle}</p> : null}
          <p className="mt-5 max-w-3xl text-xl leading-8 text-muted">{kit.buyerJob}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            {canBuy ? (
              <a href={withUtm(kit.whopUrl!, kit.slug)} className="cta">Get it on Whop</a>
            ) : canClone ? (
              <a href={repoUrl!} className="cta">Clone on GitHub</a>
            ) : kit.inspector ? (
              <a href="#inspect-files" className="cta">Inspect the files</a>
            ) : isBundle ? (
              <a href="#included" className="cta">See what is included</a>
            ) : null}
            {(canBuy || canClone) && kit.inspector ? <a href="#inspect-files" className="cta-secondary">Inspect the files</a> : null}
            <Link href="/kits" className="cta-secondary">All kits</Link>
          </div>
        </div>

        <aside className="rounded-2xl border border-border bg-surface/80 p-5" aria-label="Price and access">
          <div className="text-sm font-semibold text-gold">Access</div>
          <div className="mt-3 font-mono text-3xl font-semibold tabular-nums text-ink">{isFree ? 'Free' : `$${kit.priceUsd}`}</div>
          {kit.standaloneTotalUsd ? (
            <p className="mt-1 font-mono text-xs tabular-nums text-muted">
              The {bundleKits.length} kits cost ${kit.standaloneTotalUsd} bought separately.
            </p>
          ) : null}
          <p className="mt-1 text-xs text-muted">{isFree ? (kit.visibility === 'public' ? 'MIT licensed, public repository' : 'Free download') : 'One-time. Personal commercial license.'}</p>
          <p className="mt-4 text-sm leading-6 text-muted">
            {canBuy
              ? 'Checkout runs on Whop. You get read access to the private repository and the release zip.'
              : canClone
                ? 'Clone it from GitHub. No signup.'
                : `Not on sale yet. The ${kit.visibility === 'public' ? 'public' : 'private'} repository and the Whop listing open together; until then everything below is inspectable.`}
          </p>
          <dl className="mt-5 grid grid-cols-3 gap-3 rounded-xl border border-border bg-bg/60 p-4 text-center">
            <div><dt className="text-[11px] text-muted">{isBundle ? 'Kits' : 'Files'}</dt><dd className="mt-1 font-mono text-lg tabular-nums text-ink">{isBundle ? bundleKits.length : (kit.fileCount ?? kit.repos.length)}</dd></div>
            <div><dt className="text-[11px] text-muted">Tests</dt><dd className="mt-1 font-mono text-lg tabular-nums text-ink">{kit.tests}</dd></div>
            <div><dt className="text-[11px] text-muted">Repos</dt><dd className="mt-1 font-mono text-lg tabular-nums text-ink">{kit.repos.length}</dd></div>
          </dl>
          <a href={withUtm(WHOP_STORE_URL, kit.slug)} className="mt-4 inline-flex text-xs font-semibold text-accent kit-inline-link">
            Visit the Agentic Income store on Whop
          </a>
        </aside>
      </section>

      {kit.quickstart.length ? (
        <section className="section-band" aria-labelledby="first-commands">
          <div className="section-heading">
            <div className="kicker">First ten minutes</div>
            <h2 id="first-commands">What you run after you get access.</h2>
            <p>Node 20 or newer. Nothing else to install.</p>
          </div>
          <pre translate="no" className="mt-6 overflow-x-auto rounded-2xl border border-border bg-bg/80 p-5 font-mono text-sm leading-7 text-ink" tabIndex={0} aria-label="Quickstart commands">
            {kit.quickstart.map((c) => `$ ${c}`).join('\n')}
          </pre>
        </section>
      ) : null}

      <section className="section-band">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <div className="kicker">Inside</div>
            <h2 className="mt-3 text-3xl font-semibold text-ink">What you get</h2>
            <ul className="mt-6 grid gap-3">
              {kit.valueStack.map((item) => (
                <li key={item} className="rounded-xl border border-border bg-surface/70 p-4 text-sm leading-6 text-ink">{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="kicker">Boundaries</div>
            <h2 className="mt-3 text-3xl font-semibold text-ink">Who should skip this</h2>
            <ul className="mt-6 grid gap-3">
              {kit.honestLimits.map((item) => (
                <li key={item} className="rounded-xl border border-border bg-bg/50 p-4 text-sm leading-6 text-muted">{item}</li>
              ))}
              <li className="rounded-xl border border-border bg-bg/50 p-4 text-sm leading-6 text-muted">
                No income or results are promised. The kit is tooling and method; what you build with it is yours.
              </li>
            </ul>
            {kit.freeAlternative ? (
              <div className="mt-6 rounded-xl border border-border bg-surface/60 p-4">
                <div className="text-sm font-semibold text-ink">Free alternative</div>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {kit.freeAlternative.href ? (
                    kit.freeAlternative.href.startsWith('/') ? (
                      <Link href={kit.freeAlternative.href} className="kit-inline-link text-accent">{kit.freeAlternative.label}</Link>
                    ) : (
                      <a href={kit.freeAlternative.href} className="kit-inline-link text-accent" rel="noopener">{kit.freeAlternative.label}</a>
                    )
                  ) : (
                    <span className="text-ink">{kit.freeAlternative.label}</span>
                  )}
                  {'. '}
                  {kit.freeAlternative.note}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {kit.inspector ? (
        <section id="inspect-files" className="section-band scroll-mt-24">
          <div className="section-heading">
            <div className="kicker">Package inspection</div>
            <h2>Read the delivered files before you decide.</h2>
            <p>Excerpts are read from the repository at build time, with real byte and line counts. The full files ship in the repository.</p>
          </div>
          <div className="mt-8">
            <PackInspector manifest={kit.inspector} />
          </div>
        </section>
      ) : (
        <section id="included" className="section-band scroll-mt-24">
          <div className="section-heading">
            <div className="kicker">Included</div>
            <h2>{countWord} repositories, one purchase.</h2>
            <p>Each kit below has its own page where you can read the delivered files. The bundle contains the same files; only the price differs.</p>
          </div>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {bundleKits.map((k) => (
              <li key={k.slug} className="card">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="min-w-0 text-lg font-semibold text-ink"><Link href={`/kits/${k.slug}`} className="kit-card-link">{k.name}</Link></h3>
                  <span className="font-mono text-sm text-muted">${k.priceUsd} alone</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-muted">{k.buyerJob}</p>
              </li>
            ))}
          </ul>
          {kit.standaloneTotalUsd ? (
            <p className="mt-4 font-mono text-sm tabular-nums text-muted">
              Separately ${kit.standaloneTotalUsd}. Bundle ${kit.priceUsd}.
            </p>
          ) : null}
        </section>
      )}

      <section className="section-band">
        <div className="section-heading">
          <div className="kicker">Delivery</div>
          <h2>What happens after checkout.</h2>
        </div>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            ['01', 'Access', kit.visibility === 'public' ? 'Clone the public repository. No account needed.' : isBundle ? `You get read access to all ${kit.repos.length} private GitHub repositories and each one's latest release zip.` : 'You get read access to the private GitHub repository and the latest release zip.'],
            ['02', 'Verify', 'Run the first command. It checks your setup and confirms every file against MANIFEST.json.'],
            ['03', 'Update', 'Pull from the repository for fixes and upstream changes. Questions go to hello@agenticincome.ai.'],
          ].map(([n, title, body]) => (
            <li key={n} className="card">
              <div className="font-mono text-sm font-semibold text-accent">{n}</div>
              <h3 className="mt-3 text-xl font-semibold text-ink">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      {!canBuy && !canClone ? (
        <section id="request-access" className="section-band scroll-mt-24">
          <EmailCapture
            headline={`Hear when ${title} opens`}
            sub="Leave your email for one message when the repository and listing open. If online requests are not connected, this box says so instead of taking your address."
            source={`kit-${kit.slug}`}
            buttonLabel="Notify me"
            successMessage="You are on the list for this kit."
          />
        </section>
      ) : null}
    </div>
  )
}
