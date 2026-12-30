/**
 * Small trilingual helpers (ar / en / nl) for inline UI text, API DTO fallback,
 * and Intl formatting without disturbing math formulas or existing AR/EN behavior.
 */

export interface LocalizedTextFields {
  ar?: string | null;
  en?: string | null;
  nl?: string | null;
}

export function pickLocaleText<T>(locale: string, ar: T, en: T, nl: T): T {
  if (locale === 'ar') return ar;
  if (locale === 'nl') return nl;
  return en;
}

/**
 * Picks the best localized API value:
 * - nl: nl -> en fallback -> ar
 * - en: en -> ar
 * - ar: ar -> en
 */
export function pickLocalizedField(
  locale: string,
  fields: LocalizedTextFields,
): string {
  const nl = fields.nl?.trim();
  const en = fields.en?.trim();
  const ar = fields.ar?.trim();

  if (locale === 'nl') return nl || en || ar || '';
  if (locale === 'en') return en || ar || '';
  return ar || en || '';
}

export function getIntlLocale(
  locale: string,
  options?: { arabic?: string; english?: string; dutch?: string },
): string {
  if (locale === 'ar') return options?.arabic ?? 'ar';
  if (locale === 'nl') return options?.dutch ?? 'nl-NL';
  return options?.english ?? 'en';
}

export function formatLocaleNumber(locale: string, value: number): string {
  return new Intl.NumberFormat(getIntlLocale(locale)).format(value);
}

export function formatLocaleDate(
  locale: string,
  value: string | number | Date,
  options?: Intl.DateTimeFormatOptions,
  localeOverrides?: { arabic?: string; english?: string; dutch?: string },
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  return new Intl.DateTimeFormat(getIntlLocale(locale, localeOverrides), options).format(date);
}
