import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { randomInt } from 'node:crypto';
import { readMarketingMeasurement } from '@/lib/marketingMetrics';

export const runtime = 'nodejs';
const empty = (status: number) => new NextResponse(null, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: NextRequest) {
  // Both independent settings must be enabled after a privacy review. No credentials in client bundles.
  if (process.env.NEXT_PUBLIC_MARKETING_ANALYTICS_ENABLED !== 'true' ||
      process.env.MATHSUPER_GA4_APPROVED !== 'true') return empty(404);
  const id = process.env.MATHSUPER_GA4_MEASUREMENT_ID;
  const secret = process.env.MATHSUPER_GA4_API_SECRET;
  const origin = process.env.MATHSUPER_METRICS_ORIGIN;
  if (!id || !/^G-[A-Z0-9]+$/.test(id) || !secret || !origin) return empty(404);
  let configuredOrigin: URL;
  try { configuredOrigin = new URL(origin); } catch { return empty(404); }
  if (configuredOrigin.protocol !== 'https:' || configuredOrigin.origin !== origin ||
      configuredOrigin.username || configuredOrigin.password) return empty(404);
  if (request.headers.get('origin') !== origin || request.headers.get('sec-fetch-site') !== 'same-origin' ||
      request.cookies.has('token') || request.headers.get('sec-gpc') === '1' ||
      ['1', 'yes'].includes(request.headers.get('dnt') ?? '')) return empty(403);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return empty(415);
  const declaredLength = Number(request.headers.get('content-length') ?? '0');
  if (!Number.isFinite(declaredLength) || declaredLength > 512) return empty(413);
  let value: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) return empty(400);
    let bytes = 0;
    const decoder = new TextDecoder();
    let raw = '';
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > 512) { await reader.cancel(); return empty(413); }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    value = JSON.parse(raw + decoder.decode());
  } catch { return empty(400); }
  const path = readMarketingMeasurement(value);
  if (!path) return empty(400);

  // A fresh random client_id per pageview; never use account IDs, device IDs or cookies.
  // This pilot measures view counts, NOT reliable unique users, sessions or attribution.
  const endpoint = new URL('https://www.google-analytics.com/mp/collect');
  endpoint.searchParams.set('measurement_id', id);
  endpoint.searchParams.set('api_secret', secret);
  try {
    const response = await fetch(endpoint, {
      method: 'POST', cache: 'no-store', redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: randomInt(1, 2147483647) + '.' + randomInt(1, 2147483647),
        consent: { ad_user_data: 'DENIED', ad_personalization: 'DENIED' },
        events: [{ name: 'page_view', params: { page_location: origin + path } }],
      }),
      signal: AbortSignal.timeout(3000),
    });
    return empty(response.ok ? 204 : 502);
  } catch { return empty(502); }
}
