'use client';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { useSelector } from 'react-redux';
import { usePathname } from '@/i18n/routing';
import type { RootState } from '@/store';
import { acceptsMarketingMeasurement, approvedPublicPath, CONSENT_KEY, privacySignal } from '@/lib/marketingMetrics';

function blocked() {
  return privacySignal(navigator.doNotTrack, (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl);
}

export function MarketingPrivacyPreference() {
  const locale = useLocale();
  const pathname = usePathname();
  const ar = locale === 'ar';
  const { isAuthenticated, isLoading, sessionUnavailable } = useSelector((s: RootState) => s.auth);
  const [hydrated, setHydrated] = useState(false);
  const [choice, setChoice] = useState('unset');
  const sent = useRef<string | null>(null);
  const enabled = process.env.NEXT_PUBLIC_MARKETING_ANALYTICS_ENABLED === 'true';
  const path = approvedPublicPath('/' + locale + (pathname === '/' ? '' : pathname));
  const privateSession = isAuthenticated || isLoading || sessionUnavailable;

  useEffect(() => {
    if (!enabled) return;
    try { setChoice(sessionStorage.getItem(CONSENT_KEY) || 'unset'); } catch { /* fail closed */ }
    setHydrated(true);
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !isAuthenticated) return;
    try { sessionStorage.removeItem(CONSENT_KEY); } catch { /* fail closed */ }
    setChoice('unset');
  }, [enabled, isAuthenticated]);

  useEffect(() => {
    if (!enabled || !hydrated || privateSession || !path) { sent.current = null; return; }
    if (!acceptsMarketingMeasurement(choice) || blocked() || window.location.search || window.location.hash) return;
    if (sent.current === path) return;
    sent.current = path;
    void fetch('/api/marketing-metrics', {
      method: 'POST', credentials: 'same-origin', cache: 'no-store', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path, consent: 'adult-opt-in' }),
    }).catch(() => { /* telemetry must not affect education or navigation */ });
  }, [enabled, hydrated, privateSession, path, choice]);

  function choose(value: 'adult-opt-in' | 'denied') {
    if (value === 'adult-opt-in' && blocked()) return;
    try { sessionStorage.setItem(CONSENT_KEY, value); } catch { setChoice('denied'); return; }
    setChoice(value);
  }

  if (!enabled || !hydrated || privateSession || (!path && pathname !== '/privacy')) return null;
  return (
    <section aria-label={ar ? 'خيارات قياس الزيارات' : 'Audience measurement preferences'} className="relative z-10 border-t border-border bg-background px-4 py-4">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 text-sm">
        <p className="max-w-2xl text-muted-foreground">
          {acceptsMarketingMeasurement(choice)
            ? (ar ? 'سمحت بقياس زيارات الصفحات العامة في هذه الجلسة. يمكنك إيقافه.' : 'You allowed measurement of public pages for this session. You can turn it off.')
            : (ar ? 'قياس اختياري لزيارات الصفحات العامة عبر Google Analytics. لا تستخدمه إن كان عمرك أقل من 18 سنة. الرفض لا يؤثر على الخدمة.' : 'Optional public-page measurement through Google Analytics. Do not opt in if you are under 18. Declining does not affect the service.')}
        </p>
        <div className="flex flex-wrap gap-2">
          {!acceptsMarketingMeasurement(choice) && !blocked() && <button type="button" className="mw-button-standard min-h-11 border border-border px-3" onClick={() => choose('adult-opt-in')}>{ar ? 'عمري 18+ وأوافق' : 'I am 18+ and agree'}</button>}
          <button type="button" className="mw-button-standard min-h-11 border border-border px-3" onClick={() => choose('denied')}>{ar ? 'إيقاف القياس' : 'Keep measurement off'}</button>
        </div>
      </div>
    </section>
  );
}
