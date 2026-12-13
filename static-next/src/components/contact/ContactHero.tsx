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
    <section className="relative border-b border-border">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-brand-primary/20 to-transparent"/>
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-8 pt-10 sm:px-6">
        <div className="max-w-3xl border-t-2 border-primary pt-5">
          <motion.div {...reveal(0)} className="mb-4 inline-flex items-center gap-2 text-xs font-bold text-primary">
            <MessageCircle className="h-4 w-4" />
            <span>{t('hero.badge')}</span>
          </motion.div>
          <motion.h1 {...reveal(.045)} className="brand-display-title mb-3 text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            <AccentHeadingText text={t('hero.title')} />
          </motion.h1>
          <motion.p {...reveal(.09)} className="max-w-xl text-base leading-7 text-muted-foreground">
            {t('hero.subtitle')}
          </motion.p>
        </div>
      </div>
    </section>
  );
}
