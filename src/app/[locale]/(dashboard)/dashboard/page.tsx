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
import { Link, useRouter } from '@/i18n/routing';
import { BookOpen, ChartNoAxesCombined, GraduationCap, Heart, LockKeyhole, NotebookTabs, Target, Trophy } from 'lucide-react';
import { useGetDashboardQuery, useGetLearningJourneyQuery, useGetCustomExamAvailabilityQuery } from '@/store/api/usersApi';
import { useGetStudentSubscriptionQuery } from '@/store/api/categoriesApi';
import { useGetTrackContinueQuery } from '@/store/api/stagesApi';
import { useSearchProblemsQuery } from '@/store/api/problemsApi';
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
  const {currentData:trackNext,isFetching:trackNextFetching,isError:trackNextError}=useGetTrackContinueQuery(undefined,{skip:!coreReady||!isPremium||!trackId,refetchOnMountOrArgChange:true});
  const { currentData: nextUnsolved, isError: nextUnsolvedError } = useSearchProblemsQuery(
    { StageId: stageId, HideSolved: true, Page: 1, PageSize: 1 },
    { skip: !coreReady || !isPremium || user?.Role !== 'Student' || stageId <= 0 || !journey || trackId!==null,
      refetchOnMountOrArgChange: 45 },
  );
  const nextTrackProblem = trackId && !trackNextFetching && !trackNextError && trackNext?.TrackId===trackId ? trackNext.Problem : null;
  const nextStageProblem = !trackId && !nextUnsolvedError ? nextUnsolved?.Results?.find(problem=>problem.StageId===stageId) : undefined;
  const nextProblemId = coreReady && isPremium ? (nextTrackProblem?.Id ?? nextStageProblem?.Id) : undefined;
  const nextProblemHref = nextProblemId ? `/dashboard/problems/${nextProblemId}${nextTrackProblem&&trackId?'?trackId='+trackId+'&categoryId='+nextTrackProblem.CategoryId:''}` : stageId>0?'/dashboard/categories':'/learning-stage';

  useEffect(() => {
    if (!isLoading && !isError && dashboard && user?.Role === 'Student' && !dashboard.CurrentStageId) {
      router.replace('/learning-stage');
    }
  }, [dashboard, isLoading, isError, router,user?.Role]);

  if (!isLoading && !isFetching && stageId<=0 && (isError || !dashboard)) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-3xl border bg-card p-6">
          <h1 className="text-xl font-extrabold">{ar ? 'تعذّر تحميل الرئيسية' : 'Dashboard unavailable'}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{ar ? 'تعذّر الاتصال بالخادم.' : 'Could not connect to the server.'}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/dashboard/categories" className="rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground">{ar ? 'ابدأ التعلم' : 'Start learning'}</Link>
            <button type="button" onClick={() => void refetch()} className="rounded-xl border px-4 py-3 font-semibold">{ar ? 'إعادة المحاولة' : 'Retry'}</button>
          </div>
        </div>
      </main>
    );
  }

  // Do not show placeholder statistics or a generic stage before the actual
  // learner stage, progress and entitlement requests have resolved.
  if (((isLoading||isFetching)&&!dashboard) || (user?.Role === 'Student' && stageId > 0 &&
      (journeyLoading || (journeyFetching&&!journey) || planLoading))) {
    return <main className={styles.workspace} aria-busy="true"><StudentGridHeader tone="home" icon={Home} title={ar?'الرئيسية':'Dashboard'} kicker={ar?'مساحة التعلّم':'LEARNING WORKSPACE'}/><MathWorldSkeleton kind="dashboard"/></main>;
  }

  // A failed/empty API response is unknown, not a zero-progress or Free user.
  if (user?.Role === 'Student' && stageId > 0 &&
      (progressError || !journey || planError || !subscription)) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <section role="alert" className="space-y-4 rounded-3xl border border-destructive/25 bg-card p-6">
          <h1 className="text-xl font-extrabold">
            {ar ? 'تعذّر التحقق من التقدم أو الاشتراك' : 'Could not verify your progress or subscription'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {ar ? 'ما رح نعرض إحصائيات أو صلاحيات افتراضية. حاول تحميل بياناتك مجدداً.'
              : 'No placeholder statistics or account permissions are shown. Retry loading your data.'}
          </p>
          <button type="button" onClick={() => {
              void reloadProgress(); void reloadPlan();
            }} className="rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">
            {ar ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </section>
      </main>
    );
  }

  const completion = Math.min(100, Math.max(0, journey?.CompletionPercent ?? 0));
  const stats = [
    { label: ar ? 'مسائل محلولة' : 'Solved', value: journey ? `${journey.SolvedProblems} ${ar ? 'من' : 'of'} ${journey.TotalProblems}` : '—', icon: Target },
    { label: ar ? 'نقاط مكتسبة' : 'Earned points', value: (journey?.LearningSessionsEnabled ? journey.PermanentPoints : journey?.TotalPoints) ?? '—', icon: Trophy },
    { label: ar ? 'مسائل مجرّبة' : 'Attempted', value: journey?.AttemptedProblems ?? '—', icon: BookOpen },
  ];

  return (
    <main className={styles.workspace} data-learning-atlas>
      <StudentGridHeader tone="home" icon={Home} title={ar?'الرئيسية':'Dashboard'}
        kicker={ar?'مساحة التعلّم':'LEARNING WORKSPACE'}
        description={ar ? `أهلاً بعودتك${user?.FullName ? `، ${user.FullName}` : ''}` : `Welcome back${user?.FullName ? `, ${user.FullName}` : ''}`}/>
      <section className={styles.atlas} aria-label={ar?'ملخص التقدم':'Progress summary'}>
        <div className={styles.map}>
          <div className={styles.mapHead} style={{borderBlockStartColor:accent}}><span>{ar?'تقدّمك في المرحلة':'Your stage progress'}</span><span aria-hidden="true" dir="ltr">01—100</span></div>
          <div className={styles.mapBody}>
            <div className={styles.orbit} role={journey?'progressbar':undefined}
              aria-label={ar?'إنجاز المرحلة':'Stage completion'} aria-valuemin={journey?0:undefined}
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
            <h2>{(ar?journey?.NameAr:journey?.NameEn)||'—'}</h2>
          </div>
          {progressError&&<button type="button" onClick={()=>void reloadProgress()} className={styles.reload}>{ar?'إعادة تحميل التقدم':'Reload progress'}</button>}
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
            <p className={styles.destinationKicker}>{ar?'مسار التعلّم':'YOUR LEARNING PATH'}</p>
            <h2>{ar?'كل خطوة تقرّبك من الإتقان':'Every step builds mastery'}</h2>
          </div>
          <Link href={nextProblemHref}
            className={`${styles.continue} mw-button-standard mw-button-primary`} data-atlas-continue>
            <span><span className={styles.continueLabel}>{ar?'خطوتك التالية':'NEXT STEP'}</span>
              <strong>{nextProblemId?(ar?'تابع التعلم':'Continue learning'):stageId>0?(ar?'ابدأ التعلم':'Start learning'):(ar?'اختيار المرحلة':'Choose stage')}</strong></span>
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

      {isPremium&&stageId>0&&journey?.LearningSessionsEnabled!==true&&<Link href="/dashboard/daily-challenge" data-atlas-action className={styles.actionRow+" "+styles.challengeRow}><div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-500/10 text-red-700 dark:text-red-300"><Target className="h-6 w-6"/></span><div className="min-w-0 break-words"><h2 className="font-bold">{ar?'تحدي اليوم':'Daily challenge'}</h2><p className="text-sm text-muted-foreground">{ar?'ابدأ تحدي اليوم أو تابع إنجازك':'Start or continue today’s challenge'}</p></div></div><span data-atlas-action-label className="flex min-h-11 items-center justify-between gap-2 bg-[#B91C1C] px-4 py-2 text-sm font-bold text-white sm:justify-self-end">{ar?'فتح التحدي':'Open challenge'}<Arrow className="h-4 w-4 shrink-0" aria-hidden="true"/></span></Link>}
      {journey?.LearningSessionsEnabled === true && stageId > 0 && <LearningSessionCards stageId={stageId} trackId={trackId} premium={isPremium}/>}
      {examAvailability?.Enabled===true&&<Link href="/dashboard/exams" data-atlas-action className={styles.actionRow+" "+styles.examRow}><div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><GraduationCap className="h-6 w-6"/></span><div className="min-w-0 break-words"><h2 className="font-bold">{ar?'الامتحانات المخصصة':'Custom exams'}</h2><p className="text-sm text-muted-foreground">{ar?'امتحن نفسك واحصل على شهادة اجتياز':'Test yourself and earn an exam certificate'}</p></div></div><span data-atlas-action-label className="mw-solid-action flex min-h-11 items-center justify-between gap-2 px-4 py-2 text-sm font-bold sm:justify-self-end">{isPremium?(ar?'فتح الامتحانات':'Open exams'):(ar?'ترقية الحساب':'Upgrade account')}<Arrow className="h-4 w-4 shrink-0" aria-hidden="true"/></span></Link>}
      {journey?.CertificatesEnabled===true&&<Link href="/dashboard/certificates" className="flex items-center justify-between rounded-2xl border bg-card p-4 font-semibold"><span>{ar?'شهاداتي التعليمية':'My learning certificates'}</span><span className="text-primary">{ar?'عرض':'View'}</span></Link>}
      <div className={styles.activityGrid}>
        <div className="space-y-4"><StudentAchievementsPanel compact />{journey?.LearningSessionsEnabled === true && <SessionBadges/>}</div>
        <section className={styles.recent}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">{ar ? 'آخر المسائل المحلولة' : 'Recently solved'}</h2>
            <Link href="/dashboard/solved" className="text-sm font-bold text-primary hover:underline">{ar ? 'عرض الكل' : 'View all'}</Link>
          </div>
          <div className="mt-4 space-y-3">
            {!dashboard&&(isLoading||isFetching)?<MathWorldLoading compact/>:!dashboard||isError?<div role="alert" className="rounded-2xl bg-muted/30 p-4 text-sm">{ar?'تعذّر تحميل آخر المسائل.':'Recent problems unavailable.'} <button className="text-primary underline" onClick={()=>void refetch()}>{ar?'إعادة المحاولة':'Retry'}</button></div>:dashboard.RecentSolved?.some(problem => problem.StageId === stageId) ? dashboard.RecentSolved.filter(problem => problem.StageId === stageId).slice(0, 2).map((problem, index) => (
              <ProblemCard key={problem.Id ?? index} problem={problem} compact />
            )) : <div className="rounded-2xl bg-muted/30 p-5 text-sm text-muted-foreground">
              {ar ? 'لم تحل مسائل بعد. ابدأ بأول فئة من مرحلتك.' : 'No solved problems yet. Start with a topic in your stage.'}
            </div>}
          </div>
        </section>
      </div>

      <section aria-label={ar ? 'اختصارات' : 'Quick links'} className={styles.shortcuts}>
        {[
          { href: '/dashboard/favorites', label: ar ? 'المفضلة' : 'Favorites', icon: Heart, premium: false, tint:'bg-rose-500/10 text-rose-600 dark:text-rose-300', description:ar?'مسائلك المحفوظة':'Saved problems' },
          { href: '/dashboard/error-notebook', label: ar ? 'دفتر الأخطاء' : 'Error notebook', icon: NotebookTabs, premium: false, tint:'bg-orange-500/10 text-orange-700 dark:text-orange-300', description:ar?'راجع أخطاءك':'Review your mistakes' },
          { href: '/dashboard/leaderboard', label: ar ? 'المتفوقون' : 'Leaderboard', icon: Trophy, premium: false, tint:'bg-reward-gold/10 mw-reward', description:ar?'تقدّمك بين الطلاب':'Your standing among students' },
          { href: '/dashboard/analytics', label: ar ? 'تقدم رحلتك' : 'Your journey progress', icon: ChartNoAxesCombined, premium: false, tint:'bg-teal-500/10 text-teal-700 dark:text-teal-300', description:ar?'تابع إنجازك':'Track your progress' },
        ].map(item => {
          const cardClass = styles.shortcut;
          const content = <>
            <span className={styles.shortcutIcon+" "+item.tint}><item.icon className="h-6 w-6" aria-hidden="true" /></span>
            <span className="flex items-center gap-2 text-sm font-bold">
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
          <p className="text-sm font-semibold">{ar ? 'مميزات Premium' : 'Premium benefits'}</p>
          <Link href="/dashboard/upgrade" className="rounded-xl border border-primary/25 px-4 py-2 text-sm font-bold text-primary">
            {ar ? 'مميزات الحساب' : 'Account benefits'}
          </Link>
        </div>
      )}
    </main>
  );
}
