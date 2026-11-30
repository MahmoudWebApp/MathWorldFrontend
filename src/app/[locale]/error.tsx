'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { CloudOff } from 'lucide-react';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('common');

  useEffect(() => {
    console.error('Route error', error);
  }, [error]);

  return (
    <div className="container mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center px-6 text-center">
      <section role="alert" className="atlas-surface w-full border bg-card p-6 sm:p-8">
        <div className="atlas-topic-glyph mx-auto mb-4 grid h-16 w-16 place-items-center border border-destructive/20 bg-destructive/10 text-destructive"><CloudOff size={30} aria-hidden="true"/></div>
        <h1 className="mb-3 text-2xl font-extrabold text-foreground">{t('error')}</h1>
        <p className="mb-5 text-muted-foreground">{t('errorLoadingData')}</p>
        <Button onClick={reset} className="px-7">{t('retry')}</Button>
      </section>
    </div>
  );
}
