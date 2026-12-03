'use client';
import {ExpeditionBackdrop,ExpeditionGate,expeditionPosition} from '@/components/dashboard/ExpeditionArt';
import {JourneyMilestone} from '@/components/dashboard/JourneyMilestone';
import {StudentGridHeader} from '@/components/dashboard/StudentGridHeader';
import studio from '@/components/dashboard/CompetitionStudio.module.css';
import {ProblemTitle} from '@/components/problems/ProblemTitle';

import { MathWorldLoading } from '@/components/ui/MathWorldLoading';
import { useLocale } from 'next-intl';
import { useSelector } from 'react-redux';
import { Link } from '@/i18n/routing';
import { BookOpen, CheckCircle2, CircleAlert, Circle, Crown, LockKeyhole, Play, Target, XCircle } from 'lucide-react';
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
  const { currentData: data, isLoading, isFetching, isError, refetch } = useGetDailyChallengeQuery(stageId, {
    skip: !student || !isPremium || stageId <= 0,
    refetchOnMountOrArgChange: 30,
  });
  const nextIndex = data?.Problems.findIndex(problem => !problem.IsAnswered) ?? -1;
  const next = nextIndex >= 0 ? data?.Problems[nextIndex] : undefined;
  const total = data?.Total ?? 0;
  const completed = data?.Completed ?? 0;
  const correct = data?.Correct ?? 0;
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
        description={ar?'خطوة واحدة في كل مرة. اكتشف الحل بعد كل إجابة.':'One step at a time. Discover the solution after each answer.'}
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
          ? 'التدريب في فئات Free المفتوحة بيضل متاح، والتحدي المتسلسل ميزة للحساب المدفوع.'
          : 'You can still practise freely in your unlocked topics. The guided daily challenge is a Premium feature.'}</p>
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

      {isPremium && stageId > 0 && isError && !loading && <div role="alert" className="rounded-2xl border border-destructive/30 p-5">
        <p>{ar ? 'تعذر تحميل تحدي اليوم.' : 'Daily challenge could not load.'}</p>
        <button type="button" onClick={() => void refetch()} className="mt-3 mw-button-standard mw-button-secondary border px-4 py-2 font-bold text-primary">
          {ar ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>}

      {isPremium && data && !loading && !isError && <>
        <section data-challenge-progress className={`${studio.field} ${studio.expedition}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              
              <h2 className="mt-1 text-lg font-extrabold">{ar ? 'محطات تحديك' : 'Your challenge stations'}</h2>
            </div>
            <strong className={`text-3xl font-extrabold tabular-nums ${studio.challengeTitle}`} dir="ltr">{completed} / {total}</strong>
          </div>
          <div className={studio.expeditionScene} data-expedition="daily"><ExpeditionBackdrop count={data.Problems.length}/><ol className={studio.missionSteps} style={{gridTemplateColumns:`repeat(${Math.max(1,data.Problems.length)},minmax(0,1fr))`}} aria-label={ar?'محطات تحديك':'Your challenge stations'}>
            {data.Problems.map((item, index) => (
              <li key={item.Id} aria-label={(ar ? 'المسألة ' : 'Question ') + (index + 1) + ': ' +
                (item.IsAnswered ? (item.IsSolved ? (ar ? 'صحيحة' : 'Correct') : (ar ? 'تحتاج مراجعة' : 'Review'))
                  : index === nextIndex ? (ar ? 'الحالية' : 'Current') : (ar ? 'قادم' : 'Upcoming'))}
                style={expeditionPosition(index)} data-current={index===nextIndex} aria-current={index===nextIndex?'step':undefined} data-state={item.IsAnswered?(item.IsSolved?'correct':'review'):index===nextIndex?'current':'upcoming'} className={studio.missionStep+' ' +
                  (item.IsAnswered ? item.IsSolved
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    : index === nextIndex ? 'border-red-700/60 bg-red-700/10 text-red-700 dark:text-red-300' : 'border-border bg-muted/20 text-muted-foreground')}>
                <ExpeditionGate index={index}/><span className={studio.stepNumber}>{index + 1}</span>
                {item.IsAnswered ? item.IsSolved
                  ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  : <XCircle className="h-4 w-4" aria-hidden="true" />
                  : index===nextIndex ? <Play data-portal-current-indicator className="h-4 w-4 fill-current" aria-hidden="true"/> : <Circle className="h-3.5 w-3.5" aria-hidden="true" />}
              </li>
            ))}
          </ol></div>
          {isFetching && <span role="status" className="mt-2 block text-xs text-muted-foreground">
            {ar ? 'تحديث النتائج…' : 'Refreshing progress…'}
          </span>}
        </section>

        <JourneyMilestone kind="challenge" ar={ar} scope={data.DateUtc+':'+stageId+':'+(data.TrackId??0)} complete={total>0&&completed===total&&data.Problems.length===total&&data.Problems.every(p=>p.IsAnswered)}/>
        {total === 0 ? <section className="space-y-4 rounded-2xl border bg-card p-6">
          <CircleAlert className="h-8 w-8 text-primary" aria-hidden="true" />
          <h2 className="text-xl font-extrabold">{ar ? 'ما في مسائل جديدة للتحدي' : 'No new eligible questions'}</h2>
          <p className="text-sm text-muted-foreground">{ar
            ? 'يمكنك متابعة التدريب في رحلتك التعليمية.'
            : 'You can continue practising in your learning journey.'}</p>
          <Link href="/dashboard/analytics" className="inline-flex mw-button-standard mw-button-primary px-5 py-2.5 font-bold text-primary-foreground">
            {ar ? 'تابع رحلتك' : 'Continue your journey'}
          </Link>
        </section> : next ? <section data-challenge-next className={`${studio.field} ${studio.missionNext} space-y-4`}>
          <span className="inline-flex items-center gap-2 text-sm font-bold text-primary">
            <Target className="h-4 w-4" aria-hidden="true" />
            {ar ? 'المسألة ' + (nextIndex + 1) + ' من ' + total : 'Question ' + (nextIndex + 1) + ' of ' + total}
          </span>
          <h2 className="text-xl font-extrabold leading-8"><ProblemTitle text={ar ? next.TitleAr : next.TitleEn}/></h2>
          <p className="text-sm leading-7 text-muted-foreground">{ar
            ? 'جاهز؟ اكتشف المسألة التالية وأكمل مغامرتك.'
            : 'Ready? Discover your next question and continue the adventure.'}</p>
          <div className="flex flex-wrap gap-3">
            <Link href={questionUrl} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#b91c1c] px-6 py-3 font-bold text-white hover:bg-[#991b1b]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
              {completed ? (ar ? 'متابعة التحدي' : 'Continue challenge') : (ar ? 'ابدأ التحدي' : 'Start challenge')}
            </Link>
            <Link href="/dashboard/analytics" className="inline-flex min-h-12 items-center gap-2 rounded-xl border px-5 py-3 text-sm font-bold">
              {ar ? 'رحلتي التعليمية' : 'My Learning Journey'}
            </Link>
          </div>
        </section> : <section className="space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6">
          <CheckCircle2 className="h-10 w-10 text-emerald-600" aria-hidden="true" />
          <h2 className="text-2xl font-extrabold">{ar ? 'أنهيت تحدي اليوم!' : 'Challenge complete!'}</h2>
          <p className="font-bold">{ar
            ? correct + ' إجابات صحيحة · ' + (completed - correct) + ' تحتاج مراجعة'
            : correct + ' correct · ' + (completed - correct) + ' to review'}</p>
          <p className="text-sm text-muted-foreground">{ar
            ? 'المسائل اللي أخطأت فيها بتلاقيها بدفتر الأخطاء. تحدي جديد باليوم التالي بتوقيت UTC.'
            : 'Review incorrect questions in your error notebook. A new challenge arrives the next UTC day.'}</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/error-notebook" className="inline-flex min-h-11 items-center rounded-xl border px-4 py-2 font-bold">
              {ar ? 'دفتر الأخطاء' : 'Error notebook'}
            </Link>
            <Link href="/dashboard/analytics" className="inline-flex min-h-11 items-center mw-button-standard mw-button-primary px-4 py-2 font-bold text-primary-foreground">
              {ar ? 'تابع التدريب' : 'Keep practising'}
            </Link>
          </div>
        </section>}
      </>}
    </main>
  );
}
