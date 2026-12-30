'use client';
import {StudentAvatar} from '@/components/auth/StudentCustomization';

import {StudentGridHeader} from '@/components/dashboard/StudentGridHeader';
import studio from '@/components/dashboard/CompetitionStudio.module.css';
import { MathWorldLoading } from '@/components/ui/MathWorldLoading';
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { useSelector } from 'react-redux';
import { Link } from '@/i18n/routing';
import { pickLocaleText, pickLocalizedField } from '@/i18n/text';
import { AlertCircle, Medal, RefreshCw, Trophy, Users } from 'lucide-react';
import {Pagination} from '@/components/ui/Pagination';
import {motion,useReducedMotion} from 'framer-motion';
import {
  useGetLearningStageQuery,
  useGetStageLeaderboardQuery,
  type StageLeaderboardFilter,
} from '@/store/api/usersApi';

const PERIODS: StageLeaderboardFilter['period'][] = ['all', 'weekly', 'monthly'];

export default function StudentLeaderboardPage() {
  const locale = useLocale();
  const ar = locale === 'ar';
  const reduced=useReducedMotion();
  const isStudent = useSelector(
    (state: { auth: { isAuthenticated: boolean; user: { Role?: string } | null } }) =>
      state.auth.isAuthenticated && state.auth.user?.Role === 'Student'
  );
  const [period, setPeriod] = useState<StageLeaderboardFilter['period']>('all');
  const [page, setPage] = useState(1);
  const { data: stage, isLoading: loadingStage, isError: stageError, refetch: reloadStage } =
    useGetLearningStageQuery(undefined, { skip: !isStudent });
  const stageId = stage?.StageId;
  const { currentData: data, isLoading, isFetching, isError, refetch } = useGetStageLeaderboardQuery(
    { stageId: stageId ?? 0, period, page },
    { skip: !isStudent || !stageId, refetchOnMountOrArgChange: 45,
      refetchOnFocus: true, refetchOnReconnect: true }
  );

  const periodLabel = (value: StageLeaderboardFilter['period']) => {
    if (value === 'all') return pickLocaleText(locale, 'كل الوقت', 'All time', 'Altijd');
    if (value === 'weekly') return pickLocaleText(locale, 'آخر 7 أيام', 'Last 7 days', 'Laatste 7 dagen');
    return pickLocaleText(locale, 'آخر 30 يوماً', 'Last 30 days', 'Laatste 30 dagen');
  };
  const stageTitle = data
    ? pickLocalizedField(locale, { ar: data.NameAr, en: data.NameEn, nl: (data as { NameNl?: string | null }).NameNl })
    : pickLocalizedField(locale, { ar: stage?.NameAr, en: stage?.NameEn, nl: (stage as { NameNl?: string | null } | undefined)?.NameNl });
  const pages = data ? Math.max(1, Math.ceil(data.TotalLearners / Math.max(1, data.PageSize))) : 1;

  // A previously valid page can become empty after a period change or
  // updated ranking. Recover instead of telling the learner no one ranked.
  useEffect(() => {
    if (data && data.TotalLearners > 0 && page > pages) {
      setPage(1);
    }
  }, [data, page, pages]);

  return (
    <main data-competition-studio="leaderboard" className={studio.workspace} dir={ar ? 'rtl' : 'ltr'}>
      <StudentGridHeader tone="leaderboard" icon={Trophy} title={pickLocaleText(locale,'المتفوقون','Leaderboard','Ranglijst')} kicker={pickLocaleText(locale,'مجتمع التعلّم','LEARNING COMMUNITY','LEERGEMEENSCHAP')}/>

      {!isStudent ? (
        <section className="space-y-3 rounded-2xl border bg-card p-6">
          <p>{pickLocaleText(locale, 'سجّل الدخول كطالب لرؤية ترتيب مرحلتك.', 'Sign in as a student to see your stage ranking.', 'Log in als leerling om de ranglijst van je niveau te bekijken.')}</p>
          <Link href="/login" className="font-semibold text-primary underline">{pickLocaleText(locale, 'تسجيل الدخول', 'Sign in', 'Inloggen')}</Link>
        </section>
      ) : loadingStage ? (
        <MathWorldLoading compact />
      ) : stageError ? (
        <section role="alert" className="rounded-2xl border p-6">
          <AlertCircle className="mb-2 h-6 w-6 text-destructive" />
          <p>{pickLocaleText(locale, 'تعذّر تحميل المرحلة التعليمية.', 'Could not load your learning stage.', 'Kan je onderwijsniveau niet laden.')}</p>
          <button className="mt-3 font-semibold text-primary" onClick={() => void reloadStage()}>
            <RefreshCw className="me-2 inline h-4 w-4" />{pickLocaleText(locale, 'إعادة المحاولة', 'Retry', 'Opnieuw proberen')}
          </button>
        </section>
      ) : !stageId ? (
        <section className="space-y-3 rounded-2xl border p-6">
          <p>{pickLocaleText(locale,
            'اختَر مرحلتك التعليمية أولاً حتى يظهر ترتيب الطلاب بنفس المرحلة.',
            'Choose your learning stage first to see classmates in that stage.',
            'Kies eerst je onderwijsniveau om leerlingen op hetzelfde niveau te zien.')}</p>
          <Link href="/learning-stage" className="font-semibold text-primary underline">
            {pickLocaleText(locale, 'اختيار المرحلة', 'Choose a stage', 'Niveau kiezen')}
          </Link>
        </section>
      ) : (
        <>
          <section className={studio.field}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">{pickLocaleText(locale, 'مرحلتك الحالية', 'Your selected stage', 'Je geselecteerde niveau')}</p>
                <h2 className="mt-1 text-xl font-extrabold">{stageTitle}</h2>
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label={pickLocaleText(locale, 'فترة الترتيب', 'Ranking period', 'Ranglijstperiode')}>
                {PERIODS.map(value => (
                  <button key={value} type="button" aria-pressed={period === value}
                    onClick={() => { setPeriod(value); setPage(1); }}
                    className={`rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${period === value ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-muted'}`}>
                    {periodLabel(value)}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {isLoading || (isFetching && !data) ? (
            <MathWorldLoading compact />
          ) : isError || !data ? (
            <section role="alert" className="space-y-3 rounded-2xl border p-6">
              <p className="text-destructive">{pickLocaleText(locale, 'تعذّر جلب الترتيب.', 'Could not load rankings.', 'Kan de ranglijst niet laden.')}</p>
              <button onClick={() => void refetch()} className="font-semibold text-primary">{pickLocaleText(locale, 'إعادة المحاولة', 'Retry', 'Opnieuw proberen')}</button>
            </section>
          ) : (
            <section className="min-w-0 border-block border-border bg-card">
              <div className={studio.rankSummary}>
                <div className="flex items-center gap-2">
                  <Medal className="h-5 w-5 mw-reward-icon" aria-hidden="true" />
                  <h2 className="font-bold">{pickLocaleText(locale, 'ترتيب الطلاب', 'Learner rankings', 'Ranglijst leerlingen')}</h2>
                </div>
                <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                  <span><Users className="me-1 inline h-4 w-4" aria-hidden="true" />{pickLocaleText(locale, 'طلاب حلّوا:', 'Ranked solvers:', 'Gerangschikte oplossers:')} {data.TotalLearners}</span>
                  {data.StageParticipants != null && (
                    <span>{pickLocaleText(locale, 'طلاب المرحلة:', 'Stage learners:', 'Leerlingen op dit niveau:')} {data.StageParticipants}</span>
                  )}
                  <strong className="text-primary">{pickLocaleText(locale, 'ترتيبك:', 'Your rank:', 'Jouw plaats:')} {data.MyRank ?? '—'}</strong>

                </div>
              </div>
              {data.Entries.length === 0 ? (
                <div className="px-6 py-16 text-center text-muted-foreground">
                  <Trophy className="mx-auto mb-4 h-9 w-9 opacity-40" aria-hidden="true" />
                  <p>{data.StageParticipants != null && data.StageParticipants > 0
                    ? pickLocaleText(
                      locale,
                      `يوجد ${data.StageParticipants} طالب في مرحلتك، لكن لا توجد حلول مسجلة بهذه الفترة. حلّ مسألة لتظهر ضمن المتفوقين.`,
                      `${data.StageParticipants} learners have selected this stage, but nobody has a recorded solve in this period. Solve a question to join the rankings.`,
                      `${data.StageParticipants} leerlingen hebben dit niveau gekozen, maar er zijn nog geen opgeloste opgaven in deze periode. Los een opgave op om in de ranglijst te komen.`
                    )
                    : pickLocaleText(
                      locale,
                      'ما في نتائج لهذه الفترة. حلّ مسائل حتى تظهر بالقائمة.',
                      'No results for this period. Solve questions to appear here.',
                      'Geen resultaten voor deze periode. Los opgaven op om hier te verschijnen.'
                    )}</p>
                  <Link href="/dashboard/categories"
                    className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
                    {pickLocaleText(locale, 'انتقل لفئات مرحلتي', 'Browse my stage topics', 'Bekijk mijn onderwerpen')}
                  </Link>
                </div>
              ) : (
                <ol className={studio.rankList}>
                  {data.Entries.map((entry,index) => {
                    const podium =
                      entry.Rank === 1 ? {
                        badge: 'border-reward-gold/50 bg-reward-gold/20 mw-reward',
                        label: pickLocaleText(locale, 'المركز الأول', 'First place', 'Eerste plaats'),
                      } : entry.Rank === 2 ? {
                        badge: 'border-slate-400/40 bg-slate-200 text-slate-800 dark:bg-slate-300/25 dark:text-slate-100',
                        label: pickLocaleText(locale, 'المركز الثاني', 'Second place', 'Tweede plaats'),
                      } : entry.Rank === 3 ? {
                        badge: 'border-orange-600/40 bg-orange-200 text-orange-900 dark:bg-orange-500/25 dark:text-orange-200',
                        label: pickLocaleText(locale, 'المركز الثالث', 'Third place', 'Derde plaats'),
                      } : {
                        badge: 'border-border bg-muted/60 text-foreground',
                        label: pickLocaleText(locale, `المركز ${entry.Rank}`, `Rank ${entry.Rank}`, `Plaats ${entry.Rank}`),
                      };
                    return (
                      <motion.li key={entry.Rank} initial={reduced?false:{opacity:.8,y:5}} animate={{opacity:1,y:0}} transition={{duration:reduced?0:.2,delay:reduced?0:Math.min(index,7)*.035}}
                        aria-label={`${podium.label}${ar ? '، ' : ', '}${entry.IsCurrentUser ? pickLocaleText(locale, 'ترتيبك', 'Your ranking', 'Jouw plaats') : entry.DisplayName}`}
                        data-rank={entry.Rank} data-current={entry.IsCurrentUser} className={studio.rankRow}>
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="relative my-1 me-2 shrink-0">
                            <StudentAvatar avatarKey={entry.AvatarKey} className="h-12 w-12 sm:h-14 sm:w-14"/>
                            <span title={podium.label} aria-label={podium.label}
                              className={`absolute -bottom-1 -end-2 flex min-w-7 items-center justify-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums ring-2 ring-card ${podium.badge}`}>
                              {entry.Rank <= 3 && <Medal className="h-3.5 w-3.5" aria-hidden="true" />}
                              {entry.Rank}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <strong dir="auto" className="block break-words text-base font-bold">{entry.DisplayName}</strong>
                            {entry.IsCurrentUser && <span className="mt-0.5 block text-xs font-semibold text-primary">{pickLocaleText(locale, 'ترتيبك', 'Your ranking', 'Jouw plaats')}</span>}
                          </div>
                        </div>
                        <div className="grid grid-cols-3 divide-x divide-border/70 border-t pt-3 text-center sm:border-t-0 sm:pt-0 rtl:divide-x-reverse">
                          <div className="min-w-0 px-1">
                            <strong className="block text-base font-extrabold tabular-nums text-foreground">{entry.SolvedProblems}</strong>
                            <span className="block text-xs text-muted-foreground">{pickLocaleText(locale, 'مسائل محلولة', 'Solved', 'Opgelost')}</span>
                          </div>
                          <div className="min-w-0 px-1">
                            <strong className="block text-base font-extrabold tabular-nums mw-reward">{entry.Points}</strong>
                            <span className="block text-xs text-muted-foreground">{pickLocaleText(locale, 'النقاط', 'Points', 'Punten')}</span>
                          </div>
                          <div className="min-w-0 px-1">
                            <strong className="block text-base font-extrabold tabular-nums text-foreground">{entry.FirstTryCorrect}</strong>
                            <span className="block text-xs text-muted-foreground">{pickLocaleText(locale, 'من أول محاولة', 'First try', 'Eerste poging')}</span>
                          </div>
                        </div>
                      </motion.li>
                    );
                  })}
                </ol>
              )}
              <Pagination page={page} pageSize={data.PageSize} total={data.TotalLearners} onPageChange={setPage} disabled={isFetching}/>

            </section>
          )}
        </>
      )}
    </main>
  );
}
