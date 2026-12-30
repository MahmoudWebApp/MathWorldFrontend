'use client';

import {StudentGridHeader} from './StudentGridHeader';
import gallery from './AchievementGallery.module.css';
import { useLocale } from 'next-intl';
import { pickLocaleText, pickLocalizedField } from '@/i18n/text';
import { CheckCircle2, LockKeyhole, Medal, RefreshCw, Sparkles, GraduationCap, Trophy, Crown, Puzzle, Gem, Target, Flame, Zap, Globe } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useGetAchievementsQuery } from '@/store/api/usersApi';
import { LockedPremiumDialog } from '@/components/premium/LockedPremiumDialog';
import { AtlasEmblem } from '@/components/ui/AtlasEmblem';
import { Link } from '@/i18n/routing';

const icons = { medal: Medal, graduation: GraduationCap, trophy: Trophy, crown: Crown, puzzle: Puzzle, gem: Gem, target: Target, flame: Flame, bolt: Zap, globe: Globe };
function unitLabel(unit: string | undefined, locale: string) {
  switch (unit) {
    case 'days': return pickLocaleText(locale, 'أيام متتالية', 'consecutive days', 'opeenvolgende dagen');
    case 'categories': return pickLocaleText(locale, 'فئات مكتملة', 'completed categories', 'voltooide onderwerpen');
    case 'mastered': return pickLocaleText(locale, 'مسائل متقنة', 'mastered problems', 'beheerste opgaven');
    case 'stages': return pickLocaleText(locale, 'مراحل', 'stages', 'niveaus');
    default: return pickLocaleText(locale, 'مسائل', 'problems', 'opgaven');
  }
}

export function StudentAchievementsPanel({ compact = false }: { compact?: boolean }) {
  const locale = useLocale();
  const reduced = useReducedMotion();
  const { data, isLoading, isError, refetch } = useGetAchievementsQuery(undefined, {
    // Match the short revisit window; mutations and auth resets still invalidate.
    refetchOnMountOrArgChange: 30,
  });
  // The API sends all badges. Availability is an entitlement, not visibility:
  // Free learners must still see Premium milestones, but cannot earn them.
  const available = data?.Badges.filter(badge => badge.IsAvailable) ?? [];
  const premiumLocked = data?.Badges.filter(badge => !badge.IsAvailable) ?? [];
  const ordered = [...available.filter(b=>b.Earned), ...available.filter(b=>!b.Earned), ...premiumLocked];
  const displayed = compact ? ordered.slice(0,4) : ordered;

  return (
    <section data-achievement-gallery={compact?"compact":"full"} className={`${gallery.gallery} space-y-4 ${compact?gallery.compact:""}`}>
      {compact?<header className={gallery.header}><div className="min-w-0"><p className={gallery.kicker}>{pickLocaleText(locale,"معرض الإنجاز","MILESTONE GALLERY","PRESTATIEGALERIJ")}</p>
        <h2 className={gallery.title}>{pickLocaleText(locale,'الشارات والإنجازات','Badges & achievements','Badges & prestaties')}</h2></div>
        <span className={`${gallery.count} mw-reward`}>
          {data&&<strong dir="ltr" className="tabular-nums" aria-label={pickLocaleText(locale,'الشارات المكتسبة من المتاحة','Earned out of available badges','Verdiende van beschikbare badges')}>{data.EarnedCount} / {available.length}</strong>}
          <Medal className="h-6 w-6 mw-reward-icon" aria-hidden="true"/>
        </span>
      </header>:<StudentGridHeader tone="achievement" icon={Medal} title={pickLocaleText(locale,'الشارات والإنجازات','Badges & achievements','Badges & prestaties')} kicker={pickLocaleText(locale,'معرض الإنجاز','MILESTONE GALLERY','PRESTATIEGALERIJ')} meta={data&&<strong dir="ltr" className="tabular-nums" aria-label={pickLocaleText(locale,'الشارات المكتسبة من المتاحة','Earned out of available badges','Verdiende van beschikbare badges')}>{data.EarnedCount} / {available.length}</strong>}/>} 

      {isLoading ? (
        <div role="status" aria-busy="true" aria-label={pickLocaleText(locale,'جارٍ تحميل الشارات','Loading badges','Badges laden')} className="grid grid-cols-2 gap-3 sm:grid-cols-4 motion-safe:animate-pulse">
          {Array.from({length:4},(_,i)=><div key={i} aria-hidden="true" className="flex min-h-40 flex-col items-center rounded-2xl border bg-card p-3"><div className="mb-3 h-14 w-14 rounded-2xl bg-muted"/><div className="h-4 w-3/4 rounded bg-muted"/><div className="mt-auto h-3 w-12 rounded bg-muted"/><div className="mt-2 h-1.5 w-full rounded-full bg-muted"/></div>)}
        </div>
      ) : isError || !data ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm">
          {pickLocaleText(locale, 'تعذّر تحميل الشارات.', 'Could not load badges.', 'Kan badges niet laden.')}
          <button type="button" className="font-semibold text-primary" onClick={() => void refetch()}>
            <RefreshCw className="me-2 inline h-4 w-4" />{pickLocaleText(locale, 'إعادة المحاولة', 'Retry', 'Opnieuw proberen')}
          </button>
        </div>
      ) : (
        <>
          {!compact && data.NextMilestone !== null && <p className={gallery.milestone}>
            <Sparkles className="me-2 inline h-4 w-4 text-primary" aria-hidden="true" />
            {pickLocaleText(
              locale,
              `الشارة القادمة عند حل ${data.NextMilestone} مسألة مختلفة.`,
              `Your next badge unlocks at ${data.NextMilestone} unique solved problems.`,
              `Je volgende badge wordt ontgrendeld bij ${data.NextMilestone} unieke opgeloste opgaven.`,
            )}
          </p>}
          <div className={gallery.grid}>
            {displayed.map(badge => {
              const name = pickLocalizedField(locale, {
                ar: badge.TitleAr,
                en: badge.TitleEn,
                nl: (badge as { TitleNl?: string | null }).TitleNl,
              });
              const locked = !badge.IsAvailable;
              const Emblem = icons[badge.Icon as keyof typeof icons] ?? Medal;
              const description = pickLocalizedField(locale, {
                ar: badge.DescriptionAr,
                en: badge.DescriptionEn,
                nl: (badge as { DescriptionNl?: string | null }).DescriptionNl,
              });
              const card = (
                <motion.div whileHover={reduced ? undefined : { y: -3 }} transition={{duration:0.18}} data-badge-state={locked?"locked":badge.Earned?"earned":"pending"} className={gallery.card}>
                  <div className={gallery.medalFrame}><AtlasEmblem className="h-16 w-16" earned={badge.Earned} locked={locked}>
                    <Emblem className="h-8 w-8" aria-hidden="true" />
                    {locked ? <LockKeyhole className="absolute -bottom-1 -end-1 h-5 w-5 rounded-full border bg-card p-0.5 text-muted-foreground" aria-hidden="true"/> : badge.Earned ? <CheckCircle2 className="absolute -bottom-1 -end-1 h-5 w-5 rounded-full bg-card text-emerald-600 dark:text-emerald-400" aria-hidden="true"/> : null}
                  </AtlasEmblem></div>
                  <strong className="text-sm">{name}</strong>
                  {description && !compact && <span className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</span>}
                  {locked ? (
                    <span className="mt-auto pt-2 text-xs font-semibold text-primary">
                      {pickLocaleText(locale, 'Premium · مقفولة', 'Premium · Locked', 'Premium · Vergrendeld')}
                    </span>
                  ) : (
                    <>
                      <span dir="ltr" className="mt-auto pt-2 text-xs tabular-nums">{badge.CurrentProgress} / {badge.RequiredSolved}</span>
                      <span className="text-[11px] text-muted-foreground">{unitLabel(badge.Unit,locale)}</span>
                      <div role="progressbar" aria-label={name}
                        aria-valuemin={0} aria-valuemax={badge.RequiredSolved}
                        aria-valuenow={Math.max(0,Math.min(badge.RequiredSolved,badge.CurrentProgress))}
                        className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div className={'h-full rounded-full '+(badge.Earned?'bg-emerald-500':'bg-reward-gold')}
                          style={{ width: `${badge.RequiredSolved > 0 ? Math.min(100, 100 * badge.CurrentProgress / badge.RequiredSolved) : 0}%` }} />
                      </div>
                    </>
                  )}
                </motion.div>
              );
              return locked ? (
                <LockedPremiumDialog key={badge.Key} featureName={name}>
                  <button type="button" className="block h-full w-full min-w-0 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    aria-label={pickLocaleText(locale, `${name} — شارة Premium مقفولة`, `${name} — locked Premium badge`, `${name} — vergrendelde Premium-badge`)}>
                    {card}
                  </button>
                </LockedPremiumDialog>
              ) : <article key={badge.Key}>{card}</article>;
            })}
          </div>
          {compact && <Link href="/dashboard/achievements" className="inline-flex min-h-10 items-center text-sm font-bold text-primary hover:underline">
            {pickLocaleText(locale, 'عرض جميع الشارات', 'View all badges', 'Alle badges bekijken')}
          </Link>}
          {!compact && premiumLocked.length > 0 && <p className="text-xs text-muted-foreground">
            {pickLocaleText(
              locale,
              'يمكنك رؤية شارات Premium قبل الترقية، لكنها لا تُحتسب ضمن إنجازاتك المتاحة.',
              'Premium badges stay visible before upgrading but do not count as available achievements.',
              'Premium-badges blijven zichtbaar vóór een upgrade, maar tellen niet mee als beschikbare prestaties.',
            )}
          </p>}
        </>
      )}
    </section>
  );
}
