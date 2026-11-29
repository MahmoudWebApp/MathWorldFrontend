'use client';

import { ReactNode, useEffect } from 'react';
import { Provider as ReduxProvider } from 'react-redux';
import { ThemeProvider } from 'next-themes';
import { NextIntlClientProvider, type AbstractIntlMessages } from 'next-intl';
import { store, hydrationState } from '@/store';
import { AuthProvider } from './AuthProvider';
import { AuthHydrationGate } from './AuthHydrationGate';
import { useLocale } from 'next-intl';
import { setLocale } from '@/store/slices/localeSlice';
import { TooltipProvider } from '@/components/ui/Tooltip';
import { ToastProvider } from '@/components/ui/Toast';
import { MotionConfig } from 'framer-motion';

interface ProvidersProps {
  children: ReactNode;
  locale: string;
  messages: AbstractIntlMessages;
  timeZone: string;
}

// Inner component to sync Next.js locale with Redux store
function LocaleSync({ children }: { children: ReactNode }) {
  const locale = useLocale();

  useEffect(() => {
    store.dispatch(setLocale(locale));
  }, [locale]);

  return <>{children}</>;
}

export function Providers({ children, locale, messages, timeZone }: ProvidersProps) {
  return (
    <ReduxProvider store={store} serverState={hydrationState}>
      <AuthProvider>
        <NextIntlClientProvider locale={locale} messages={messages} timeZone={timeZone}>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            enableColorScheme
            storageKey="mathworld-theme-v2"
            disableTransitionOnChange
          >
            <TooltipProvider delayDuration={200} skipDelayDuration={0}>
              <LocaleSync>
                <div className="w-full">
                  <MotionConfig reducedMotion="user"><ToastProvider><AuthHydrationGate>{children}</AuthHydrationGate></ToastProvider></MotionConfig>
                </div>
              </LocaleSync>
            </TooltipProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </AuthProvider>
    </ReduxProvider>
  );
}