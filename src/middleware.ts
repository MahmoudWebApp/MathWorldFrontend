import createMiddleware from 'next-intl/middleware';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { routing } from './i18n/routing';

const intlMiddleware = createMiddleware(routing);

const ADMIN_PATHS = ['/admin'];
const AUTH_PATHS = ['/login', '/register'];
const AUTH_REQUIRED_PATHS = ['/dashboard', '/profile', '/learning-stage', '/social-accounts', '/notifications', '/journey', '/daily-challenge', '/premium/report'];

interface JwtPayload {
  exp?: number;
  role?: string;
  Role?: string;
  [key: string]: unknown;
}

function decodeJwtPayload(token: string): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  try {
    const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padding = '='.repeat((4 - (normalized.length % 4)) % 4);
    const decoded = atob(`${normalized}${padding}`);
    return JSON.parse(decoded) as JwtPayload;
  } catch {
    return null;
  }
}

function getTokenState(token: string | undefined) {
  if (!token || token === 'undefined' || token === 'null') {
    return { authenticated: false, role: null as string | null };
  }

  const payload = decodeJwtPayload(token);
  if (!payload) {
    return { authenticated: false, role: null as string | null };
  }

  if (typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now()) {
    return { authenticated: false, role: null as string | null };
  }

  const roleClaim =
    payload.role ??
    payload.Role ??
    payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];

  return {
    authenticated: true,
    role: typeof roleClaim === 'string' ? roleClaim : null,
  };
}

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

  // Signed-in learners must never leave the workspace for a private problem.
  // Keep the entire query (track, category, daily challenge step, etc.).
  if (authenticated && role === 'Student' && detail) {
    // A relative Location keeps the browser's original origin and session cookie,
    // even behind a proxy or a local Next.js server with an internal hostname.
    return new NextResponse(null,{status:307,headers:{Location:`/${locale}/dashboard${pathWithoutLocale}${request.nextUrl.search}`}});
  }
  return intlMiddleware(request);
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|favicon.ico|.*\\..*).*)'],
};
