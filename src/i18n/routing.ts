import { defineRouting } from 'next-intl/routing';
import { createNavigation } from 'next-intl/navigation';

import { appLocales, isSupportedLocale, type AppLocale } from './localePolicy';

export const routing = defineRouting({
  locales: appLocales,
  defaultLocale: 'ar',
});

export type { AppLocale } from './localePolicy';

export function isAppLocale(value: string): value is AppLocale {
  return isSupportedLocale(value);
}

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);