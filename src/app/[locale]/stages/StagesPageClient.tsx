'use client';

import { useLocale, useTranslations } from 'next-intl';
import {useEffect,useState} from 'react';
import {
  AlertCircle,
  BookOpenText,
} from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useSelector } from 'react-redux';
import type { RootState } from '@/store';

import { useGetStagesQuery } from '@/store/api/stagesApi';
import { sortStagesByOrder } from '@/lib/stageVisuals';
import { StagePremiumCard } from '@/components/stages/StagePremiumCard';
import { MathWorldSkeleton } from '@/components/ui/MathWorldLoading';
import styles from '@/components/home/MathematicalArchitecture.module.css';
import { AccentHeadingText } from '@/components/ui/AccentHeadingText';

export default function StagesPageClient() {
  const t = useTranslations();
  const locale = useLocale();
  const authLoading = useSelector((state: RootState) => state.auth.isLoading);
  const [hydrated,setHydrated]=useState(false);
  useEffect(()=>setHydrated(true),[]);
  const reduced = useReducedMotion();
  const animate = hydrated && reduced === false;
  const { currentData: stages, isLoading, isUninitialized, error, refetch } = useGetStagesQuery(locale, {
    skip:!hydrated, refetchOnMountOrArgChange: true,
  });

  if (hydrated && error) {
    return (
      <section className="relative flex min-h-[60vh] items-center justify-center overflow-hidden math-section-bg">
        <div className="math-grid-bg absolute inset-0 opacity-30" />
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass relative z-10 mx-4 max-w-md rounded-3xl p-10 text-center"
        >
          <div className="flex flex-col items-center gap-5 text-destructive">
            <div className="mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
              <AlertCircle className="h-8 w-8" />
            </div>
            <p className="text-xl font-bold">{t('common.errorLoadingData')}</p>
            <button
              type="button" onClick={() => void refetch()}
              className="mt-4 rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground transition-all hover:shadow-lg hover:shadow-primary/25 active:scale-95"
            >
              {t('common.retry')}
            </button>
          </div>
        </motion.div>
      </section>
    );
  }

  return (
    <section data-public-stage-atlas className={styles.stageSection}>
      <div className="relative">
        <motion.div
          initial={false}
          animate={animate ? { opacity: [.82, 1], y: [8, 0] } : { opacity: 1, y: 0 }}
          transition={{ duration: animate ? .32 : 0 }}
          className={styles.stageIntro}
        >
          <div>
            <p className={styles.stageKicker}>{t('stages.title')}</p>
            <h1 className={styles.stageHeading}><AccentHeadingText text={t('stages.heading')} /></h1>
          </div>
          <p>{t('stages.subtitle')}</p>
        </motion.div>

        {!hydrated || isUninitialized || isLoading || authLoading ? (
          <MathWorldSkeleton kind="stage" count={4}/>
        ) : !stages?.length ? (
          <div role="status" className="mx-auto max-w-xl rounded-3xl border border-primary/15 bg-card p-6 text-center shadow-sm sm:p-10">
            <BookOpenText className="mx-auto mb-4 h-10 w-10 text-primary" aria-hidden="true" />
            <h2 className="text-xl font-bold">
              {locale === 'ar' ? 'لا توجد مراحل تعليمية منشورة حالياً' : 'No learning stages are available yet'}
            </h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              {locale === 'ar' ? 'حاول تحديث القائمة لاحقاً أو أعد المحاولة الآن.' : 'Refresh the stage list or try again later.'}
            </p>
            <button type="button" onClick={() => void refetch()}
              className="mt-5 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground">
              {t('common.retry')}
            </button>
          </div>
        ) : (
          <div>
          <div className="grid grid-cols-1 divide-y divide-border min-[541px]:grid-cols-2 min-[541px]:divide-y-0 min-[1101px]:grid-cols-4">
            {sortStagesByOrder(stages ?? []).map((stage, index) => {
              return (
                <StagePremiumCard
                  key={stage.Id}
                  stage={stage}
                  index={index}
                  locale={locale}
                  locked={false}
                />
              );
            })}
          </div>
          </div>
        )}
      </div>
    </section>
  );
}
