'use client';
import {motion,useReducedMotion} from 'framer-motion';

import {StudentGridHeader} from '@/components/dashboard/StudentGridHeader';
import {Home} from 'lucide-react';
import styles from './LearningAtlas.module.css';
import { ArrowUpLeft, ArrowUpRight } from 'lucide-react';
import { MathWorldLoading, MathWorldSkeleton } from '@/components/ui/MathWorldLoading';
import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '@/store';
import { useLocale } from 'next-intl';
import { pickLocaleText, pickLocalizedField } from '@/i18n/text';
import { Link, useRouter } from '@/i18n/routing';
import { BookOpen, ChartNoAxesCombined, GraduationCap, Heart, LockKeyhole, NotebookTabs, Target, Trophy } from 'lucide-react';
import { useGetDashboardQuery, useGetLearningJourneyQuery, useGetCustomExamAvailabilityQuery } from '@/store/api/usersApi';
import { useGetStudentSubscriptionQuery } from '@/store/api/categoriesApi';
import { LearningSessionCards, SessionBadges } from '@/components/dashboard/LearningSessionCards';
import { StudentAchievementsPanel } from '@/components/dashboard/StudentAchievementsPanel';
import { LockedPremiumDialog } from '@/components/premium/LockedPremiumDialog';
import { ProblemCard } from '@/components/problems/ProblemCard';
import { getStageAccent } from '@/lib/stageVisuals';

export default function UserDashboardPage() {
  const locale = useLocale();
  const ar = locale === 'ar';
  const reduced=useReducedMotion();
  const Arrow=ar?ArrowUpLeft:ArrowUpRight;
  const router = useRouter();
  const user=useSelector((state:RootState)=>state.auth.user);
  const { currentData: dashboardData, isLoading, isFetching, isError, refetch } = useGetDashboardQuery(locale, {
    skip:user?.Role!=='Student',
    refetchOnMountOrArgChange: 45,
    refetchOnReconnect:true,
  });
  const dashboard=dashboardData?.Id===user?.Id?dashboardData:undefined;
  // Start independent learning/entitlement requests immediately, using the
  // authenticated profile until the dashboard confirms the active stage.
  const stageId = dashboard ? (dashboard.CurrentStageId??0) : (user?.CurrentStageId??0);
  const { currentData: journey, isLoading: journeyLoading, isFetching: journeyFetching, isError: progressError, refetch: reloadProgress } = useGetLearningJourneyQuery(stageId, {
    skip: stageId <= 0,
  });
  const { data: subscription, isLoading: planLoading, isError: planError, refetch: reloadPlan } = useGetStudentSubscriptionQuery(undefined, {
    skip: user?.Role !== 'Student',
  });
  const accent = getStageAccent({ Id: stageId, NameAr: journey?.NameAr, NameEn: journey?.NameEn });
  const isPremium = subscription?.IsPremium === true;
  const trackId=journey?.TrackId??null;
  // Secondary actions must not compete with the first dashboard load.
  const coreReady=!!journey && !!subscription && (!!dashboard || (!isLoading && !isFetching));
  const {currentData:examAvailability}=useGetCustomExamAvailabilityQuery(undefined,{skip:user?.Role!=='Student'||!coreReady,refetchOnMountOrArgChange:true});
  const journeyStarted=!!journey&&(journey.AttemptedProblems>0||journey.SolvedProblems>0);
  const nextProblemHref = stageId>0?'/dashboard/analytics':'/learning-stage';

  useEffect(() => {
    if (!isLoading && !isError && dashboard && user?.Role === 'Student' && !dashboard.CurrentStageId) {
      router.replace('/learning-stage');
    }
  }, [dashboard, isLoading, isError, router,user?.Role]);

  if (!isLoading && !isFetching && stageId<=0 && (isError || !dashboard)) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-3xl border bg-card p-6">
          <h1 className="text-xl font-extrabold">{pickLocaleText(locale, 'تعذّر تحميل الرئيسية', 'Dashboard unavailable', 'Dashboard niet beschikbaar')}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{pickLocaleText(locale, 'تعذّر الاتصال بالخادم.', 'Could not connect to the server.', 'Kan geen verbinding maken met de server.')}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/learning-stage" className="rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground">{pickLocaleText(locale, 'اختيار المرحلة', 'Choose stage', 'Niveau kiezen')}</Link>
            <button type="button" onClick={() => void refetch()} className="rounded-xl border px-4 py-3 font-semibold">{pickLocaleText(locale, 'إعادة المحاولة', 'Retry', 'Opnieuw proberen')}</button>
          </div>
        </div>
      </main>
    );
  }

  // Do not show placeholder statistics or a generic stage before the actual
  // learner stage, progress and entitlement requests have resolved.
  if (((isLoading||isFetching)&&!dashboard) || (user?.Role === 'Student' && stageId > 0 &&
      (journeyLoading || (journeyFetching&&!journey) || planLoading))) {
    return <main className={styles.workspace} aria-busy="true"><StudentGridHeader tone="home" icon={Home} title={pickLocaleText(locale,'الرئيسية','Dashboard','Dashboard')} kicker={pickLocaleText(locale,'مساحة التعلّم','LEARNING WORKSPACE','LEEROMGEVING')}/><MathWorldSkeleton kind="dashboard"/></main>;
  }

  // A failed/empty API response is unknown, not a zero-progress or Free user.
  if (user?.Role === 'Student' && stageId > 0 &&
      (progressError || !journey || planError || !subscription)) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <section role="alert" className="space-y-4 rounded-3xl border border-destructive/25 bg-card p-6">
          <h1 className="text-xl font-extrabold">
            {pickLocaleText(locale, 'تعذّر التحقق من التقدم أو الاشتراك', 'Could not verify your progress or subscription', 'Kan je voortgang of abonnement niet verifiëren')}
          </h1>
          <p className="text-sm text-muted-foreground">
            {pickLocaleText(
              locale,
              'ما رح نعرض إحصائيات أو صلاحيات افتراضية. حاول تحميل بياناتك مجدداً.',
              'No placeholder statistics or account permissions are shown. Retry loading your data.',
              'Er worden geen voorlopige statistieken of rechten getoond. Laad je gegevens opnieuw.',
            )}
          </p>
          <button type="button" onClick={() => {
              void reloadProgress(); void reloadPlan();
            }} className="rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">
            {pickLocaleText(locale, 'إعادة المحاولة', 'Retry', 'Opnieuw proberen')}
          </button>
        </section>
      </main>
    );
  }

  const completion = Math.min(100, Math.max(0, journey?.CompletionPercent ?? 0));
  const stats = [
    { label: pickLocaleText(locale, 'المحلولة في التدريب الحالي', 'Current practice solves', 'Opgelost in huidige oefening'), value: journey ? `${journey.SolvedProblems} ${pickLocaleText(locale, 'من', 'of', 'van')} ${journey.TotalProblems}` : '—', icon: Target },
    { label: pickLocaleText(locale, 'نقاط مكتسبة', 'Earned points', 'Verdiende punten'), value: (journey?.LearningSessionsEnabled ? journey.PermanentPoints : journey?.TotalPoints) ?? '—', icon: Trophy },
    { label: pickLocaleText(locale, 'مسائل مجرّبة', 'Attempted', 'Geprobeerd'), value: journey?.AttemptedProblems ?? '—', icon: BookOpen },
  ];

  return (
    <main className={styles.workspace} data-learning-atlas>
      <StudentGridHeader tone="home" icon={Home} title={pickLocaleText(locale,'الرئيسية','Dashboard','Dashboard')}
        kicker={pickLocaleText(locale,'مساحة التعلّم','LEARNING WORKSPACE','LEEROMGEVING')}
        description={pickLocaleText(
          locale,
          `أهلاً بعودتك${user?.FullName ? `، ${user.FullName}` : ''}`,
          `Welcome back${user?.FullName ? `, ${user.FullName}` : ''}`,
          `Welkom terug${user?.FullName ? `, ${user.FullName}` : ''}`,
        )}/>
      <section className={styles.atlas} aria-label={pickLocaleText(locale,'ملخص التقدم','Progress summary','Voortgangsoverzicht')}>
        <div className={styles.map}>
          <div className={styles.mapHead} style={{borderBlockStartColor:accent}}><span>{pickLocaleText(locale,'تقدّمك في المرحلة','Your stage progress','Jouw voortgang in dit niveau')}</span><span aria-hidden="true" dir="ltr">01—100</span></div>
          <div className={styles.mapBody}>
            <div className={styles.orbit} role={journey?'progressbar':undefined}
              aria-label={pickLocaleText(locale,'إنجاز المرحلة','Stage completion','Niveauvoortgang')} aria-valuemin={journey?0:undefined}
              aria-valuemax={journey?100:undefined} aria-valuenow={journey?completion:undefined}>
              <svg viewBox="0 0 300 300" aria-hidden="true">
                <g stroke="currentColor" strokeOpacity=".20" fill="none">
                  <ellipse cx="150" cy="150" rx="145" ry="66" transform="rotate(-32 150 150)"/>
                  <ellipse cx="150" cy="150" rx="145" ry="66" transform="rotate(32 150 150)"/>
                  <circle cx="150" cy="150" r="141" strokeDasharray="1 7"/>
                  <circle cx="150" cy="150" r="100"/>
                  <path d="M150 0V300M0 150H300"/>
                  {Array.from({length:40},(_,i)=><line key={i} x1="150" y1="13" x2="150" y2={i%5===0?25:19} transform={`rotate(${i*9} 150 150)`}/>)}
                </g>
                <circle cx="150" cy="150" r="119" stroke="currentColor" strokeOpacity=".15" strokeWidth="13" fill="none"/>
                <motion.circle cx="150" cy="150" r="119" stroke={completion===100?'var(--atlas-progress-green)':'var(--atlas-progress-gold)'}
                  strokeWidth="13" strokeLinecap="butt" fill="none" transform="rotate(-90 150 150)"
                  strokeDasharray={String(2*Math.PI*119)} initial={false}
                  animate={{strokeDashoffset:2*Math.PI*119*(1-completion/100)}} transition={{duration:reduced?0:.65}}/>
              </svg>
              <strong dir="ltr">{journey?`${completion}%`:'—'}</strong>
            </div>
            <h2>{pickLocalizedField(locale,{ar:journey?.NameAr,en:journey?.NameEn,nl:(journey as {NameNl?:string|null}|undefined)?.NameNl})||'—'}</h2>
          </div>
          {progressError&&<button type="button" onClick={()=>void reloadProgress()} className={styles.reload}>{pickLocaleText(locale,'إعادة تحميل التقدم','Reload progress','Voortgang opnieuw laden')}</button>}
        </div>
        <div className={styles.atlasRight}>
          <div className={styles.destination}>
            <svg viewBox="0 0 360 200" className={styles.destinationGeometry} aria-hidden="true" focusable="false">
              <g fill="none" stroke="currentColor">
                {Array.from({length:10},(_,i)=><path key={i} d={`M${12+i*11} 188 V${112-i*5} A${168-i*11} ${100-i*5} 0 0 1 ${348-i*11} ${112-i*5} V188`} opacity={.12+i*.045}/>)}
                <path d="M12 188H348M180 12V188" strokeDasharray="3 7" opacity=".35"/>
                <path d="M12 188H348" strokeWidth="2"/>
              </g>
            </svg>
            <p className={styles.destinationKicker}>{pickLocaleText(locale,'مسار التعلّم','YOUR LEARNING PATH','JOUW LEERPAD')}</p>
            <h2>{pickLocaleText(locale,'كل خطوة تقرّبك من الإتقان','Every step builds mastery','Elke stap brengt je dichter bij beheersing')}</h2>
          </div>
          <Link href={nextProblemHref}
            className={`${styles.continue} mw-button-standard mw-button-primary`} data-atlas-continue>
            <span><span className={styles.continueLabel}>{pickLocaleText(locale,'خطوتك التالية','NEXT STEP','VOLGENDE STAP')}</span>
              <strong>{journeyStarted?pickLocaleText(locale,'تابع رحلتك','Continue your journey','Ga verder met je traject'):stageId>0?pickLocaleText(locale,'ابدأ رحلتك','Start your journey','Start je traject'):pickLocaleText(locale,'اختيار المرحلة','Choose stage','Niveau kiezen')}</strong></span>
            <span className={styles.continueArrow}><Arrow aria-hidden="true"/></span>
          </Link>
        </div>
          <div className={styles.metrics} data-atlas-metrics>
            {stats.map((item,index)=><motion.div key={item.label} className={styles.metric}
              initial={false} animate={{opacity:1}} transition={{duration:reduced?0:.2,delay:reduced?0:index*.05}}>
              <span aria-hidden="true" dir="ltr" className={styles.metricIndex}>0{index+1}</span><span className={styles.metricLabel}><item.icon className={item.icon===Trophy?'mw-reward-icon':''} aria-hidden="true"/>{item.label}</span>
              <strong className={item.icon===Trophy?'mw-reward':''}>{item.value}</strong>
            </motion.div>)}
          </div>
      </section>

      {isPremium&&stageId>0&&journey?.LearningSessionsEnabled!==true&&<Link href="/dashboard/daily-challenge" data-atlas-action className={styles.actionRow+" "+styles.challengeRow}><div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-500/10 text-red-700 dark:text-red-300"><Target className="h-6 w-6"/></span><div className="min-w-0 break-words"><h2 className="font-bold">{pickLocaleText(locale,'تحدي اليوم','Daily challenge','Dagelijkse uitdaging')}</h2><p className="text-sm text-muted-foreground">{pickLocaleText(locale,'ابدأ تحدي اليوم أو تابع إنجازك','Start or continue today’s challenge','Start of hervat de uitdaging van vandaag')}</p></div></div><span data-atlas-action-label className="flex min-h-11 items-center justify-between gap-2 bg-[#B91C1C] px-4 py-2 text-sm font-bold text-white sm:justify-self-end">{pickLocaleText(locale,'فتح التحدي','Open challenge','Uitdaging openen')}<Arrow className="h-4 w-4 shrink-0" aria-hidden="true"/></span></Link>}
      {journey?.LearningSessionsEnabled === true && stageId > 0 && <LearningSessionCards stageId={stageId} trackId={trackId} premium={isPremium}/>}
      {examAvailability?.Enabled===true&&<Link href="/dashboard/exams" data-atlas-action className={styles.actionRow+" "+styles.examRow}><div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><GraduationCap className="h-6 w-6"/></span><div className="min-w-0 break-words"><h2 className="font-bold">{pickLocaleText(locale,'الامتحانات المخصصة','Custom exams','Aangepaste toetsen')}</h2><p className="text-sm text-muted-foreground">{pickLocaleText(locale,'امتحن نفسك واحصل على شهادة اجتياز','Test yourself and earn an exam certificate','Test jezelf en verdien een certificaat')}</p></div></div><span data-atlas-action-label className="mw-solid-action flex min-h-11 items-center justify-between gap-2 px-4 py-2 text-sm font-bold sm:justify-self-end">{isPremium?pickLocaleText(locale,'فتح الامتحانات','Open exams','Toetsen openen'):pickLocaleText(locale,'ترقية الحساب','Upgrade account','Account upgraden')}<Arrow className="h-4 w-4 shrink-0" aria-hidden="true"/></span></Link>}
      {journey?.CertificatesEnabled===true&&<Link href="/dashboard/certificates" className="flex items-center justify-between rounded-2xl border bg-card p-4 font-semibold"><span>{pickLocaleText(locale,'شهاداتي التعليمية','My learning certificates','Mijn certificaten')}</span><span className="text-primary">{pickLocaleText(locale,'عرض','View','Bekijken')}</span></Link>}
      <div className={styles.activityGrid}>
        <div className="space-y-4"><StudentAchievementsPanel compact />{journey?.LearningSessionsEnabled === true && <SessionBadges/>}</div>
        <section className={styles.recent}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">{pickLocaleText(locale, 'آخر المسائل المحلولة', 'Recently solved', 'Recent opgelost')}</h2>
            <Link href="/dashboard/solved" className="text-sm font-bold text-primary hover:underline">{pickLocaleText(locale, 'عرض الكل', 'View all', 'Alles bekijken')}</Link>
          </div>
          <div className="mt-4 space-y-3">
            {!dashboard&&(isLoading||isFetching)?<MathWorldLoading compact/>:!dashboard||isError?<div role="alert" className="rounded-2xl bg-muted/30 p-4 text-sm">{pickLocaleText(locale,'تعذّر تحميل آخر المسائل.','Recent problems unavailable.','Recente opgaven niet beschikbaar.')} <button className="text-primary underline" onClick={()=>void refetch()}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button></div>:dashboard.RecentSolved?.some(problem => problem.StageId === stageId) ? dashboard.RecentSolved.filter(problem => problem.StageId === stageId).slice(0, 2).map((problem, index) => (
              <ProblemCard key={problem.Id ?? index} problem={problem} compact />
            )) : <div className="rounded-2xl bg-muted/30 p-5 text-sm text-muted-foreground">
              {pickLocaleText(locale, 'لم تحل مسائل بعد. ابدأ بأول فئة من مرحلتك.', 'No solved problems yet. Start with a topic in your stage.', 'Nog geen opgeloste opgaven. Begin met een onderwerp in jouw niveau.')}
            </div>}
          </div>
        </section>
      </div>

      <section aria-label={pickLocaleText(locale, 'اختصارات', 'Quick links', 'Snelkoppelingen')} className={styles.shortcuts} data-student-shortcuts>
        {[
          { href: '/dashboard/favorites', label: pickLocaleText(locale, 'المفضلة', 'Favorites', 'Favorieten'), icon: Heart, premium: false, tint:'bg-rose-500/10 text-rose-600 dark:text-rose-300', description:pickLocaleText(locale,'مسائلك المحفوظة','Saved problems','Opgeslagen opgaven') },
          { href: '/dashboard/error-notebook', label: pickLocaleText(locale, 'دفتر الأخطاء', 'Error notebook', 'Foutenboek'), icon: NotebookTabs, premium: false, tint:'bg-orange-500/10 text-orange-700 dark:text-orange-300', description:pickLocaleText(locale,'راجع أخطاءك','Review your mistakes','Bekijk je fouten') },
          { href: '/dashboard/leaderboard', label: pickLocaleText(locale, 'المتفوقون', 'Leaderboard', 'Ranglijst'), icon: Trophy, premium: false, tint:'bg-reward-gold/10 mw-reward', description:pickLocaleText(locale,'تقدّمك بين الطلاب','Your standing among students','Jouw positie onder leerlingen') },
          { href: '/dashboard/analytics', label: pickLocaleText(locale, 'رحلتي', 'My journey', 'Mijn traject'), icon: ChartNoAxesCombined, premium: false, tint:'bg-teal-500/10 text-teal-700 dark:text-teal-300', description:pickLocaleText(locale,'تابع إنجازك','Track your progress','Volg je voortgang') },
        ].map(item => {
          const cardClass = styles.shortcut;
          const content = <>
            <span className={styles.shortcutIcon+" "+item.tint}><item.icon className="h-6 w-6" aria-hidden="true" /></span>
            <span data-shortcut-label className="flex items-center gap-2 text-sm font-bold">
              {item.label}
              {item.premium && !isPremium && <LockKeyhole className="h-4 w-4 text-muted-foreground" aria-hidden="true" />}
            </span>
            <span className="text-xs text-muted-foreground">{item.description}</span><Arrow className={styles.shortcutArrow} aria-hidden="true"/>
          </>;
          return item.premium && !isPremium
            ? <LockedPremiumDialog key={item.href} featureName={item.label}>
                <button type="button" className={cardClass} aria-label={item.label}>{content}</button>
              </LockedPremiumDialog>
            : <Link key={item.href} href={item.href} className={cardClass}>{content}</Link>;
        })}
      </section>

      {!isPremium && user?.Role === 'Student' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/15 bg-primary/5 p-4">
          <p className="text-sm font-semibold">{pickLocaleText(locale, 'مميزات Premium', 'Premium benefits', 'Premium-voordelen')}</p>
          <Link href="/dashboard/upgrade" className="rounded-xl border border-primary/25 px-4 py-2 text-sm font-bold text-primary">
            {pickLocaleText(locale, 'مميزات الحساب', 'Account benefits', 'Accountvoordelen')}
          </Link>
        </div>
      )}
    </main>
  );
}
