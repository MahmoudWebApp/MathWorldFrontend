'use client';
import { useEffect } from 'react';
import {JourneyMilestone} from '@/components/dashboard/JourneyMilestone';
import {StudentGridHeader} from '@/components/dashboard/StudentGridHeader';
import studio from '@/components/dashboard/CompetitionStudio.module.css';

import { MathWorldLoading } from '@/components/ui/MathWorldLoading';
import { useLocale } from 'next-intl';
import { useSelector } from 'react-redux';
import { Link } from '@/i18n/routing';
import { CheckCircle2, CircleAlert, Circle, Crown, LockKeyhole, Play, XCircle } from 'lucide-react';
import { LockedPremiumDialog } from '@/components/premium/LockedPremiumDialog';
import { useGetDailyChallengeQuery } from '@/store/api/stagesApi';
import { useGetStudentSubscriptionQuery } from '@/store/api/categoriesApi';
import { useGetLearningStageQuery } from '@/store/api/usersApi';

/** A stable guided five-question session. Only the next unanswered question opens. */
export default function DailyChallengePage() {
  const ar = useLocale() === 'ar';
  const student = useSelector((state: { auth: { isAuthenticated: boolean; user: { Role?: string } | null } }) =>
    state.auth.isAuthenticated && state.auth.user?.Role === 'Student');
  const { data: membership, isLoading: checking, isError: membershipError, refetch: retryMembership } =
    useGetStudentSubscriptionQuery(undefined, { skip: !student, refetchOnMountOrArgChange: 45 });
  const isPremium = membership?.IsPremium === true;
  const { data: selectedStage, isLoading: stageLoading, isError: stageError, refetch: retryStage } =
    useGetLearningStageQuery(undefined, { skip: !student || !isPremium });
  const stageId = selectedStage?.StageId ?? 0;
  const { currentData: response, isLoading, isFetching, isError, refetch } = useGetDailyChallengeQuery(stageId, {
    skip: !student || !isPremium || stageId <= 0,
    refetchOnMountOrArgChange: true,
  });
  useEffect(() => {
    if (!student || !isPremium || stageId <= 0) return;
    const now = new Date();
    const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
    const timer = window.setTimeout(() => void refetch(), midnight - now.getTime() + 250);
    const resume = () => {
      if (!document.hidden) void refetch();
    };
    document.addEventListener('visibilitychange', resume);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [student, isPremium, stageId, response?.DateUtc, refetch]);
  // A stale or inconsistent response must not offer a playable destination.
  const invalidResponse=!!response&&(response.StageId!==stageId||!/^\d{4}-\d{2}-\d{2}$/.test(response.DateUtc)||!Array.isArray(response.Problems)||response.Problems.some(p=>!Number.isSafeInteger(p.Id)||p.Id<=0)||new Set(response.Problems.map(p=>p.Id)).size!==response.Problems.length);
  const data=!invalidResponse&&!membershipError&&!stageError&&response
    ? {...response,Problems:response.Problems.map(problem=>({...problem,IsAnswered:problem.IsAnswered||problem.IsSolved}))}
    : undefined;
  // Only reorder the trail. The URL step must still point into the server response.
  const stations = data ? [
    ...data.Problems.filter(problem => problem.IsAnswered),
    ...data.Problems.filter(problem => !problem.IsAnswered),
  ] : [];
  const nextIndex = data?.Problems.findIndex(problem => !problem.IsAnswered) ?? -1;
  const next = nextIndex >= 0 ? data?.Problems[nextIndex] : undefined;
  // Match Flutter: counts reflect the actual server-authorized question inventory.
  const total = data?.Problems.length ?? 0;
  const completed = data?.Problems.filter(p=>p.IsAnswered||p.IsSolved).length ?? 0;
  const correct = data?.Problems.filter(p=>p.IsSolved).length ?? 0;
  const challengeDate = data?.DateUtc
    ? new Date(data.DateUtc + 'T12:00:00Z').toLocaleDateString(ar ? 'ar-SY-u-nu-latn' : 'en-GB', {
      day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
    }) : '';
  const questionUrl = next
    ? '/dashboard/problems/' + next.Id + '?daily=' + encodeURIComponent(data?.DateUtc ?? '') +
      '&stageId=' + stageId + '&step=' + nextIndex
    : '/dashboard/daily-challenge';
  const loading = student && (checking || (isPremium && (stageLoading || (stageId > 0 && (isLoading || (isFetching && data === undefined))))));

  return (
    <main data-competition-studio="challenge" className={`${studio.workspace} ${studio.challenge}`} dir={ar ? 'rtl' : 'ltr'}>
      <StudentGridHeader tone="challenge" data-daily-mission title={ar?'تحدي اليوم':'Daily challenge'}
        kicker={<><Crown className="h-4 w-4 mw-reward-icon" aria-hidden="true"/> Premium</>}
        subtitle={ar?'مغامرة جديدة كل يوم':'A new adventure every day'}
        meta={isPremium&&data&&!loading&&!isError?challengeDate:undefined}
        art={<svg viewBox="0 0 180 148" aria-hidden="true">
          <circle cx="90" cy="74" r="61" fill="none" stroke="#fff" strokeOpacity=".2" strokeDasharray="3 5"/>
          <circle cx="90" cy="74" r="43" fill="none" stroke="#fca5a5" strokeWidth="1.5"/>
          <circle cx="90" cy="74" r="28" fill="none" stroke="#fca5a5" strokeWidth="1.5"/>
          <path d="M90 13 143 44 143 104 90 135 37 104 37 44Z" fill="none" stroke="#fecaca" strokeOpacity=".5"/>
          <path d="M64 96 114 46 M97 46H114V63" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
          <circle cx="90" cy="74" r="6" fill="#fff"/><circle cx="151" cy="31" r="4" fill="#F5C518"/>
        </svg>}/>

      {!student && <div className="rounded-2xl border bg-card p-6 text-sm">
        {ar ? 'سجّل الدخول بحساب طالب لتبدأ التحدي.' : 'Sign in as a learner to start the challenge.'}
      </div>}

      {loading && <div role="status" aria-busy="true" aria-label={ar ? 'تحميل تحدي اليوم' : 'Loading daily challenge'}
        className="animate-pulse space-y-4">
        <MathWorldLoading compact />
        <div className="h-32 rounded-2xl bg-muted/70" />
        <div className="grid grid-cols-5 gap-2">{Array.from({ length: 5 }, (_, i) =>
          <div key={i} className="h-16 rounded-xl bg-muted/60" />)}</div>
        <div className="h-52 rounded-2xl bg-muted/70" />
      </div>}

      {student && !checking && membershipError && <div role="alert" className="space-y-3 rounded-2xl border border-destructive/30 p-5">
        <p>{ar ? 'تعذّر التحقق من اشتراكك.' : 'Could not verify your subscription.'}</p>
        <button type="button" onClick={() => void retryMembership()} className="mw-button-standard mw-button-secondary border px-4 py-2 font-bold text-primary">
          {ar ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>}

      {student && membership && !isPremium && <section className="space-y-4 rounded-2xl border border-primary/20 bg-card p-6">
        <LockKeyhole className="h-7 w-7 text-primary" aria-hidden="true" />
        <h2 className="text-xl font-extrabold">{ar ? 'التحدي من مزايا Premium' : 'A Premium challenge'}</h2>
        <p className="text-sm leading-7 text-muted-foreground">{ar
          ? 'يمكنك التدريب مجاناً في فئاتك المفتوحة.'
          : 'Keep practising in your free topics.'}</p>
        <LockedPremiumDialog featureName={ar ? 'تحدي اليوم' : 'Daily challenge'}>
          <button type="button" className="min-h-11 mw-button-standard mw-button-primary px-5 py-2.5 font-bold text-primary-foreground">
            {ar ? 'عرض مميزات Premium' : 'Explore Premium benefits'}
          </button>
        </LockedPremiumDialog>
      </section>}

      {isPremium && !stageLoading && stageError && <div role="alert" className="rounded-2xl border p-5">
        <p>{ar ? 'تعذّر تحميل مرحلتك.' : 'Could not load your stage.'}</p>
        <button type="button" onClick={() => void retryStage()} className="mt-3 text-sm font-bold text-primary underline">
          {ar ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>}
      {isPremium && !stageLoading && !stageError && stageId <= 0 &&
        <Link href="/learning-stage" className="inline-flex mw-button-standard mw-button-primary px-5 py-3 font-bold text-primary-foreground">
          {ar ? 'اختيار مرحلتي' : 'Choose my stage'}
        </Link>}

      {isPremium && stageId > 0 && (isError||invalidResponse) && !loading && <div role="alert" className="rounded-2xl border border-destructive/30 p-5">
        <p>{ar ? 'تعذر تحميل تحدي اليوم.' : 'Daily challenge could not load.'}</p>
        <button type="button" onClick={() => void refetch()} className="mt-3 mw-button-standard mw-button-secondary border px-4 py-2 font-bold text-primary">
          {ar ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>}

      {isPremium && data && !loading && !isError && !invalidResponse && <>
        {total>0&&<section data-challenge-progress className={`${studio.field} ${studio.expedition}`}>
          <div className={studio.dailyProgressHeading}>
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold">{ar ? 'تقدمك اليوم' : 'Today’s progress'}</h2>
              <p className="text-sm text-muted-foreground">{completed===total?(ar?'أحسنت!':'Well done!'):completed===0?(ar?'جاهز للمغامرة؟':'Ready for an adventure?'):(ar?'خطوة أقرب إلى الهدف!':'One step closer!')}</p>
            </div>
            <strong className={studio.dailyProgressCount} dir="ltr">{completed} / {total}</strong>
          </div>
          <progress className={studio.dailyProgressBar} value={completed} max={total} aria-label={ar?'تقدمك اليوم':'Today’s progress'}/>
          <div className={studio.expeditionScene} data-expedition="daily"><div className={studio.dailyTrail}>
          <svg className={studio.dailyTrailLine} viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={data.Problems.map((_,i)=>((i+.5)*1000/total)+','+(i%2===0?36:64)).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round"/>
          </svg><ol className={studio.missionSteps} style={{gridTemplateColumns:`repeat(${Math.max(1,data.Problems.length)},minmax(0,1fr))`}} aria-label={ar?'محطات تحديك':'Your challenge stations'}>
            {stations.map((item, index) => (
              <li key={item.Id} aria-label={(ar ? 'المسألة ' : 'Question ') + (index + 1) + ': ' +
                ((item.IsAnswered||item.IsSolved) ? (item.IsSolved ? (ar ? 'صحيحة' : 'Correct') : (ar ? 'تحتاج مراجعة' : 'Review'))
                  : item.Id === next?.Id ? (ar ? 'الحالية' : 'Current') : (ar ? 'قادم' : 'Upcoming'))}
                data-current={item.Id === next?.Id} aria-current={item.Id === next?.Id?'step':undefined} data-state={(item.IsAnswered||item.IsSolved)?(item.IsSolved?'correct':'review'):item.Id === next?.Id?'current':'upcoming'} className={studio.missionStep+' ' +
                  ((item.IsAnswered||item.IsSolved) ? item.IsSolved
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    : item.Id === next?.Id ? 'border-red-700/60 bg-red-700/10 text-red-700 dark:text-red-300' : 'border-border bg-muted/20 text-muted-foreground')}>
                {item.Id === next?.Id&&!(item.IsAnswered||item.IsSolved)?<Link href={questionUrl} className={studio.missionNode} data-current-question-link aria-label={ar?'متابعة المسألة '+(index+1):'Continue question '+(index+1)}>
                  <span className={studio.stepNumber}>{index+1}</span><Play data-portal-current-indicator className="h-4 w-4 fill-current" aria-hidden="true"/>
                </Link>:<span className={studio.missionNode} aria-hidden="true"><span className={studio.stepNumber}>{index+1}</span>
                  {(item.IsAnswered||item.IsSolved)?item.IsSolved?<CheckCircle2 size={16}/>:<XCircle size={16}/>:<Circle size={14}/>}
                </span>}
              </li>
            ))}
          </ol></div></div>
          {next&&<div data-challenge-next className="pt-2"><Link data-challenge-primary href={questionUrl} className={studio.dailyStart}>
            <Play className="h-5 w-5 shrink-0 fill-current" aria-hidden="true" />
            {completed ? (ar ? 'تابع التحدي' : 'Continue challenge') : (ar ? 'ابدأ التحدي' : 'Start challenge')}
          </Link></div>}
          {isFetching && <span role="status" className="mt-2 block text-xs text-muted-foreground">
            {ar ? 'تحديث النتائج…' : 'Refreshing progress…'}
          </span>}
        </section>}

        {total>0&&<JourneyMilestone kind="challenge" ar={ar} scope={data.DateUtc+':'+stageId+':'+(data.TrackId??0)} complete={total>0&&completed===total&&data.Problems.length===total&&data.Problems.every(p=>p.IsAnswered||p.IsSolved)}/>}
        {total === 0 ? <section data-challenge-empty className="space-y-4 rounded-2xl border bg-card p-6">
          <CircleAlert className="h-8 w-8 text-primary" aria-hidden="true" />
          <h2 className="text-xl font-extrabold">{ar ? 'لا توجد مسائل جديدة لتحدي اليوم.' : 'No new eligible questions'}</h2>
          <p className="text-sm text-muted-foreground">{ar
            ? 'تابع التدريب في رحلتك.'
            : 'Keep practising in your journey.'}</p>
          <Link href="/dashboard/analytics" className="inline-flex mw-button-standard mw-button-primary px-5 py-2.5 font-bold text-primary-foreground">
            {ar ? 'تابع رحلتك' : 'Continue your journey'}
          </Link>
        </section> : next ? null : <section className="space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6">
          <CheckCircle2 className="h-10 w-10 text-emerald-600" aria-hidden="true" />
          <h2 className="text-2xl font-extrabold">{ar ? 'أنهيت تحدي اليوم!' : 'Challenge complete!'}</h2>
          <p className="font-bold">{ar
            ? correct + ' إجابات صحيحة · ' + (completed - correct) + ' تحتاج مراجعة'
            : correct + ' correct · ' + (completed - correct) + ' to review'}</p>
          <p className="text-sm text-muted-foreground">{ar ? 'أحسنت! تحدٍ جديد غداً.' : 'Well done! A new challenge tomorrow.'}</p>
          <div className="flex flex-wrap gap-2">
            {completed>correct&&<Link href="/dashboard/error-notebook" className="inline-flex min-h-11 items-center rounded-xl border px-4 py-2 font-bold">
              {ar ? 'دفتر الأخطاء' : 'Error notebook'}
            </Link>}
            <Link href="/dashboard/analytics" className="inline-flex min-h-11 items-center mw-button-standard mw-button-primary px-4 py-2 font-bold text-primary-foreground">
              {ar ? 'تابع التدريب' : 'Keep practising'}
            </Link>
          </div>
        </section>}
      </>}
    </main>
  );
}
