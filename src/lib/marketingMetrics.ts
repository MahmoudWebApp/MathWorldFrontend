export const CONSENT_KEY = 'mathsuper-marketing-metrics-v1';
const publicPaths = new Set(['/ar', '/ar/about', '/ar/contact', '/ar/stages', '/en', '/en/about', '/en/contact', '/en/stages']);

export function approvedPublicPath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const path = value.replace(/\/$/, '');
  return publicPaths.has(path) ? path : null;
}

export function acceptsMarketingMeasurement(value: unknown): boolean {
  return value === 'adult-opt-in';
}

export function privacySignal(dnt: string | null | undefined, gpc: boolean | undefined): boolean {
  return dnt === '1' || dnt === 'yes' || gpc === true;
}

// The request contract deliberately excludes identifiers, query strings, referrers and arbitrary events.
export function readMarketingMeasurement(value: unknown): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  if (Object.keys(body).length !== 2 || !acceptsMarketingMeasurement(body.consent)) return null;
  return approvedPublicPath(body.path);
}
