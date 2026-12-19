import type { Metadata } from 'next'
import Link from 'next/link'
import { baseOpenGraph } from '@/lib/open-graph'
import { KIT_PAGES } from '@/lib/kit-pages'

export const metadata: Metadata = {
  title: 'Kits',
  description: 'Agent kits delivered as real repositories: installable skills, an agent stack with a checkable security baseline, a Notion workspace provisioner and playbooks with working tools.',
  alternates: { canonical: '/kits' },
  openGraph: {
    ...baseOpenGraph,
    title: 'Kits',
    description: 'Agent kits delivered as real repositories, each with a CLI, tests and CI.',
    url: '/kits',
  },
}

const priceLabel = (usd: number) => (usd === 0 ? 'Free' : `$${usd}`)

export default function KitsIndex() {
  const singles = KIT_PAGES.filter((k) => k.inspector && k.includes.length === 0)
  const bundle = KIT_PAGES.find((k) => k.includes.length > 0)

  return (
    <div className="py-16">
      <section className="max-w-4xl">
        <div className="kicker">Kits</div>
        <h1 className="mt-3 text-balance text-5xl font-semibold leading-[1.02] text-ink">Each kit is a repository you can run.</h1>
        <p className="mt-5 max-w-3xl text-xl leading-8 text-muted">
          A command line tool, tests, CI and a SHA-256 manifest in every kit. Clone it, run the first command, and inspect every file listed below before you decide.
        </p>
      </section>

      <section className="section-band" aria-labelledby="kits-list">
        <h2 id="kits-list" className="sr-only">All kits</h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {singles.map((kit) => (
            <li key={kit.slug} className="card flex flex-col">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="min-w-0 text-xl font-semibold text-ink">
                  <Link href={`/kits/${kit.slug}`} className="kit-card-link">
                    {kit.name}
                  </Link>
                </h3>
                <span className="font-mono text-lg font-semibold tabular-nums text-ink">{priceLabel(kit.priceUsd)}</span>
              </div>
              <p className="mt-3 text-sm leading-6 text-muted">{kit.buyerJob}</p>
              <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-bg/70 px-4 py-3">
                <code translate="no" className="whitespace-nowrap font-mono text-xs text-ink">
                  <span className="text-muted" aria-hidden="true">$ </span>
                  {kit.quickstart[0]}
                </code>
              </div>
              <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs tabular-nums text-muted">
                <div><dt className="sr-only">Files</dt><dd>{kit.fileCount} files</dd></div>
                <div><dt className="sr-only">Tests</dt><dd>{kit.tests} tests</dd></div>
                <div><dt className="sr-only">License</dt><dd>{kit.visibility === 'public' ? 'MIT' : 'private repo'}</dd></div>
              </dl>
            </li>
          ))}
        </ul>
      </section>

      {bundle ? (
        <section className="section-band">
          <div className="card flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="text-sm font-semibold text-gold">Bundle</div>
              <h2 className="mt-2 text-2xl font-semibold text-ink">
                <Link href={`/kits/${bundle.slug}`} className="kit-card-link">{bundle.name}</Link>
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{bundle.buyerJob}</p>
              <p className="mt-2 text-sm leading-6 text-muted">
                {bundle.includes.map((slug) => KIT_PAGES.find((k) => k.slug === slug)?.name).filter(Boolean).join(', ')}.
              </p>
            </div>
            <div className="shrink-0 md:text-right">
              <span className="font-mono text-2xl font-semibold tabular-nums text-ink">{priceLabel(bundle.priceUsd)}</span>
              {bundle.standaloneTotalUsd ? (
                <p className="mt-1 font-mono text-xs tabular-nums text-muted">${bundle.standaloneTotalUsd} if bought separately</p>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section-band">
        <div className="section-heading">
          <div className="kicker">What every kit has</div>
          <h2>The same delivery contract, five times.</h2>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            ['Runs on Node 20', 'No dependencies to install. Linux, macOS and Windows.'],
            ['Tested in CI', 'Every push runs the kit’s own test suite. Tagged releases attach a download zip.'],
            ['Verifiable files', 'MANIFEST.json holds the SHA-256 of every file, so you can confirm what you run is what shipped.'],
          ].map(([title, body]) => (
            <div key={title} className="card">
              <h3 className="text-lg font-semibold text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
