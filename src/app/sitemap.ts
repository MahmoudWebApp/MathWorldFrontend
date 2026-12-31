import type { MetadataRoute } from 'next';
import { getSitemapStages, SITE_URL } from '@/lib/publicCurriculum';

// Generate at request time instead of freezing a partial build-time result.
// The stage fetch explicitly caches for 120 seconds; the route itself is dynamic.
export const revalidate = 0;
export const maxDuration = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const stages = await getSitemapStages();
  const entries: MetadataRoute.Sitemap = [];
  const locales = ['ar', 'en'] as const;

  function add(path: string, priority: number, changeFrequency: 'weekly' | 'monthly') {
    const languages = { ar: `${SITE_URL}/ar${path}`, en: `${SITE_URL}/en${path}` };
    for (const locale of locales) {
      entries.push({ url: languages[locale], changeFrequency, priority, alternates: { languages } });
    }
  }

  for (const path of ['', '/stages', '/premium', '/about']) {
    add(path, path === '' ? 1 : 0.75, path === '' ? 'weekly' : 'monthly');
  }
  for (const stage of stages) add(`/stages/${stage.Id}`, 0.8, 'weekly');

  // Tracks are shown within their stage's public catalog. The old track detail
  // routes redirect to #track-* on the stage page; they are not indexable URLs.
  // Do not add redirect targets, fragments, authenticated routes or inactive NL.
  return entries;
}
