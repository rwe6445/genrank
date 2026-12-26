import type { MetadataRoute } from 'next'
import { ALL_BOOKS, QUESTIONS, SITE, WEEK } from '@/lib/data'

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(`${WEEK}T00:00:00+09:00`)
  return [
    { url: SITE.url, lastModified, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE.url}/2027`, lastModified, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE.url}/findings`, lastModified, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE.url}/about`, lastModified, changeFrequency: 'monthly', priority: 0.5 },
    ...QUESTIONS.map((q) => ({ url: `${SITE.url}/q/${q.slug}`, lastModified, changeFrequency: 'weekly' as const, priority: 0.9 })),
    ...ALL_BOOKS.map((b) => ({ url: `${SITE.url}/b/${encodeURIComponent(b.slug)}`, lastModified, changeFrequency: 'weekly' as const, priority: b.best >= 2 ? 0.7 : 0.4 })),
  ]
}
