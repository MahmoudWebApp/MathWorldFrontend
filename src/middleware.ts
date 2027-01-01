import createMiddleware from 'next-intl/middleware';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { routing } from './i18n/routing';
import { getTokenState } from './lib/sessionTokenState';

const intlMiddleware = createMiddleware(routing);

const ADMIN_PATHS = ['/admin'];
const AUTH_PATHS = ['/login', '/register'];
const AUTH_REQUIRED_PATHS = ['/dashboard', '/profile', '/learning-stage', '/social-accounts', '/notifications', '/journey', '/daily-challenge', '/premium/report'];

function startsWithAny(pathname: string, paths: string[]) {
  return paths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === '/captcha-challenge') return NextResponse.next();
  const segments = pathname.split('/');
  const requestedLocale = segments[1];
  if (requestedLocale === 'nl' && !routing.locales.includes('nl')) {
    return new NextResponse(null, { status: 404 });
  }
  const locale = routing.locales.includes(
    requestedLocale as (typeof routing.locales)[number],
  )
    ? requestedLocale
    : routing.defaultLocale;

  const localePrefix = `/${locale}`;
  const pathWithoutLocale = pathname.startsWith(localePrefix)
    ? pathname.slice(localePrefix.length) || '/'
    : pathname;

  const token = request.cookies.get('token')?.value;
  const { authenticated, role } = getTokenState(token);

  if (authenticated && AUTH_PATHS.includes(pathWithoutLocale)) {
    const destination = role === 'Admin' ? 'admin' : role === 'Supervisor' ? 'supervisor' : 'dashboard';
    return NextResponse.redirect(
      new URL(`/${locale}/${destination}`, request.url),
    );
  }

  const supervisorArea = startsWithAny(pathWithoutLocale, ['/supervisor']);
  if (supervisorArea && (!authenticated || role !== 'Supervisor')) {
    const target = !authenticated ? 'login' : role === 'Admin' ? 'admin' : 'dashboard';
    return NextResponse.redirect(new URL(`/${locale}/${target}`, request.url));
  }
  if (authenticated && role === 'Supervisor' && !supervisorArea &&
      !['/forgot-password','/reset-password','/verify-email'].includes(pathWithoutLocale)) {
    return NextResponse.redirect(new URL(`/${locale}/supervisor`, request.url));
  }

  if (startsWithAny(pathWithoutLocale, ADMIN_PATHS)) {
    if (!authenticated) {
      return NextResponse.redirect(
        new URL(`/${locale}/login`, request.url),
      );
    }

    if (role !== 'Admin') {
      return NextResponse.redirect(
        new URL(`/${locale}/dashboard`, request.url),
      );
    }
  }

  const detail = /^\/problems\/[^/]+$/.test(pathWithoutLocale);
  const learner = startsWithAny(pathWithoutLocale, AUTH_REQUIRED_PATHS.filter(p=>p!=='/notifications'));
  if (authenticated && learner && role !== 'Student') {
    return NextResponse.redirect(new URL(`/${locale}/${role==='Admin'?'admin':role==='Supervisor'?'supervisor':'login'}`,request.url));
  }
  if ((learner || detail || pathWithoutLocale==='/notifications') && !authenticated) {
    return NextResponse.redirect(
      new URL(`/${locale}/login`, request.url),
    );
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|favicon.ico|.*\\..*).*)'],
};
