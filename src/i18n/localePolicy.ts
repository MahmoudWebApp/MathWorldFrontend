// Dutch is deliberately limited to an explicitly configured local QA backend,
// or to an explicit production opt-in flag (NL-v056) that the owner sets on the
// deployment environment. Both paths default to closed.
export function isDutchQaEnabled(flag: string | undefined, environment: string | undefined, api: string | undefined): boolean {
  if (flag !== 'true' || environment !== 'development' || !api?.trim()) return false;
  try {
    const url = new URL(api.trim());
    return (url.protocol === 'http:' || url.protocol === 'https:') &&
      (url.hostname === 'localhost' || url.hostname === '127.0.0.1') &&
      (url.pathname === '/api' || url.pathname === '/api/') &&
      !url.username && !url.password && !url.search && !url.hash;
  } catch {
    return false;
  }
}

// NL-v056 production opt-in: NEXT_PUBLIC_LOCALE_NL_ENABLED=true opens the Dutch locale
// in a production build too (any API origin, including the deployed backend). The flag
// is absent by default, so a build without it keeps /nl closed exactly as before.
export function isDutchProductionEnabled(flag: string | undefined): boolean {
  return flag === 'true';
}

export const dutchQaEnabled = isDutchQaEnabled(
  process.env.NEXT_PUBLIC_DUTCH_QA_ENABLED,
  process.env.NODE_ENV,
  process.env.NEXT_PUBLIC_API_BASE_URL,
);

export const dutchProductionEnabled = isDutchProductionEnabled(
  process.env.NEXT_PUBLIC_LOCALE_NL_ENABLED,
);

export type AppLocale = 'ar' | 'en' | 'nl';
export const appLocales: readonly AppLocale[] = (dutchQaEnabled || dutchProductionEnabled) ? ['ar', 'en', 'nl'] : ['ar', 'en'];

export function isSupportedLocale(value: unknown): value is AppLocale {
  return appLocales.some(locale => locale === value);
}

export function resolveApiLocale(...candidates: unknown[]): AppLocale {
  return candidates.find(isSupportedLocale) ?? 'ar';
}
