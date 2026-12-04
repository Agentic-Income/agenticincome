import type { MetadataRoute } from 'next'
import { site } from '@/lib/site'
import { posts } from '@/lib/posts'
import { offers } from '@/lib/offers'
import { KIT_PAGES } from '@/lib/kit-pages'

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ['', '/workbench', '/workbench/offer-brief', '/workbench/quote-review', '/mcp', '/blog', '/tools', '/offers', '/trust', '/challenge', '/disclosure', '/design', '/start', '/privacy', '/build', '/operate', '/proof', '/pack', '/kits'].map((path) => ({
    url: `${site.url}${path}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: path === '' ? 1 : 0.8,
  }))
  const postRoutes = posts.map((p) => ({
    url: `${site.url}/blog/${p.slug}`,
    lastModified: new Date(p.date),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }))
  const offerRoutes = offers.map((offer) => ({
    url: `${site.url}/offers/${offer.slug}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.75,
  }))
  const kitRoutes = KIT_PAGES.map((kit) => ({
    url: `${site.url}/kits/${kit.slug}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.75,
  }))
  return [...routes, ...postRoutes, ...offerRoutes, ...kitRoutes]
}
