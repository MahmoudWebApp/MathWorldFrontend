'use client';

import { useTranslations } from 'next-intl';
import { MessageCircle } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { AccentHeadingText } from '@/components/ui/AccentHeadingText';

export function ContactHero() {
  const t = useTranslations('contact');
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const animate = mounted && reduced === false;
  const reveal = (delay:number) => ({
    initial: false as const,
    animate: animate ? { y:[7,0], opacity:[.82,1] } : {y:0,opacity:1},
    transition:{duration:.32,delay:animate?delay:0},
  });
  return (
    <section className="relative flex min-h-[200px] items-center justify-center overflow-hidden border-b border-border/40">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-brand-primary/20 to-transparent"/>
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-8 pt-10 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <motion.div {...reveal(0)} className="mb-4 inline-flex items-center gap-2 rounded-md border border-primary/20 bg-background/80 px-3 py-1.5 text-sm font-medium text-primary">
            <MessageCircle className="h-4 w-4" />
            <span>{t('hero.badge')}</span>
          </motion.div>
          <motion.h1 {...reveal(.045)} className="brand-display-title mb-3 text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            <AccentHeadingText text={t('hero.title')} />
          </motion.h1>
          <motion.p {...reveal(.09)} className="mx-auto max-w-xl text-lg text-muted-foreground">
            {t('hero.subtitle')}
          </motion.p>
        </div>
      </div>
    </section>
  );
}
