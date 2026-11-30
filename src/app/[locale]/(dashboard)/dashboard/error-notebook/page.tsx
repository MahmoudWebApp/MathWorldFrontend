'use client';
import {ProblemTitle} from '@/components/problems/ProblemTitle';

import { MathWorldSkeleton } from '@/components/ui/MathWorldLoading';
import { WorkspacePageHeader } from '@/components/ui/WorkspacePageHeader';
import { useEffect, useState } from 'react';
import { useGetTrackSelectionQuery } from '@/store/api/stagesApi';
import { Pagination } from '@/components/ui/Pagination';
import { useLocale, useTranslations } from 'next-intl';
import {
  BookOpen,
  CheckCircle2,
  CircleAlert,
  Clock3,
  NotebookTabs,
} from 'lucide-react';

import { Link } from '@/i18n/routing';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { StageIconBadge } from '@/components/stages/StageIconBadge';
import {
  type ErrorNotebookProblem,
  useGetErrorNotebookPageQuery,
  useGetLearningStageQuery,
} from '@/store/api/usersApi';


export default function ErrorNotebookPage() {
  const t = useTranslations();
  const locale = useLocale();
  const isArabic = locale === 'ar';
  const [dueOnly, setDueOnly] = useState(false);

  const { data: selectedStage, isLoading: stageLoading, isError: stageError, refetch: reloadStage } = useGetLearningStageQuery();
  const stageId = selectedStage?.StageId ?? 0;
  const selection = useGetTrackSelectionQuery();
  const trackId = selection.currentData?.StageId===stageId ? selection.currentData?.TrackId??0 : 0;
  const scopeReady = stageId>0 && !!selection.currentData && !selection.isError && (!selection.currentData.Enabled||selection.currentData.StageId===stageId);
  const [page,setPage]=useState(1);
  useEffect(()=>{setPage(1);},[stageId,trackId,locale]);
  const selected = useGetErrorNotebookPageQuery({archived:false,page,locale,stageId,trackId,dueOnly:dueOnly||undefined},{skip:!scopeReady});
  const visibleProblems = selected.currentData?.Items ?? [];
  const total = selected.currentData?.Total ?? 0;
  const scopeKey=stageId+':'+trackId+':'+locale;
  const [lastActive,setLastActive]=useState<{scope:string;count:number}|null>(null);
  useEffect(()=>{if(!dueOnly&&selected.currentData)setLastActive({scope:scopeKey,count:selected.currentData.Total});},[dueOnly,selected.currentData,scopeKey]);
  const activeCount=dueOnly?(lastActive?.scope===scopeKey?lastActive.count:undefined):selected.currentData?.Total;
  const dueCount=selected.currentData?.Due;
  const isLoading=selected.isLoading||(selected.isFetching&&!selected.currentData);
  const isError=selected.isError&&!selected.currentData;
  useEffect(()=>{if(selected.currentData&&page>Math.max(1,Math.ceil(total/5)))setPage(Math.max(1,Math.ceil(total/5)));},[selected.currentData,page,total]);
  function refetch(){if(scopeReady&&!selected.isUninitialized)void selected.refetch();}
  const filtersActive = dueOnly;

  function getMasteryLabel(status: ErrorNotebookProblem['MasteryStatus']) {
    return t(`problem.mastery.${status}`);
  }

  function formatReviewDate(value: string | null | undefined) {
    if (!value) {
      return t('errorNotebook.noReviewDate');
    }

    const parsed = new Date(value);
    if (!Number.isFinite(parsed.getTime())) return t('errorNotebook.noReviewDate');
    return new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(parsed);
  }

  return (
    <div className="container mx-auto px-4 py-8 md:px-16 lg:px-24">
      <WorkspacePageHeader title={t('errorNotebook.title')} icon={NotebookTabs} />

      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
        <span className="flex items-center gap-2 font-semibold"><CircleAlert className="h-5 w-5"/>{t('errorNotebook.active')} <Badge variant="secondary">{activeCount??'—'}</Badge></span>
        <button type="button" aria-pressed={dueOnly} onClick={() => {setDueOnly(value => !value);setPage(1);}}
          className={`min-h-10 rounded-lg border px-4 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${dueOnly ? 'border-primary bg-primary/10 text-primary' : 'bg-background hover:bg-muted/50'}`}>
          {isArabic ? `المراجعة المستحقة (${dueCount??'—'})` : `Due for review (${dueCount??'—'})`}
        </button>
        {filtersActive && <button type="button" onClick={() => {setDueOnly(false);setPage(1);}}
          className="min-h-10 rounded-lg px-3 text-sm font-semibold text-primary underline">
          {isArabic ? 'إلغاء التصفية' : 'Clear filters'}
        </button>}
      </div>
      {selected.isError&&selected.currentData&&<p role="alert" className="mb-4 text-sm text-destructive">{isArabic?'تعذّر تحديث القائمة.':'Could not refresh the list.'} <button className="underline" onClick={()=>void selected.refetch()}>{t('common.retry')}</button></p>}

      {isLoading || stageLoading || (stageId>0&&!scopeReady&&!selection.isError) ? (
        <MathWorldSkeleton kind="notebook" count={5}/>
      ) : isError || stageError || selection.isError ? (
        <Card className="border-destructive/30">
          <CardContent className="p-10 text-center">
            <CircleAlert className="mx-auto mb-3 h-10 w-10 text-destructive" />
            <p className="mb-4 text-muted-foreground">
              {t('common.errorLoadingData')}
            </p>
            <Button onClick={() => { void refetch(); void reloadStage(); if(!selection.isUninitialized)void selection.refetch(); }}>{t('common.retry')}</Button>
          </CardContent>
        </Card>
      ) : visibleProblems.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-12 text-center">
            <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-green-500" />
            <h2 className="mb-2 text-xl font-semibold">
              {filtersActive ? (isArabic ? 'لا توجد مسائل مطابقة للتصفية' : 'No matching problems') : t('errorNotebook.emptyActiveTitle')}
            </h2>
            <p className="mx-auto mb-5 max-w-lg text-muted-foreground">
              {filtersActive ? (isArabic ? 'ألغِ تصفية المراجعة المستحقة لعرض بقية أخطاء مرحلتك.' : 'Clear the due-review filter to see the other problems in your stage.') : t('errorNotebook.emptyActiveDescription')}
            </p>
            {filtersActive ? (
              <Button variant="outline" onClick={() => {setDueOnly(false);setPage(1);}}>
                {isArabic ? 'عرض كل المسائل' : 'Show all problems'}
              </Button>
            ) : (
              <Button asChild>
                <Link href="/dashboard/categories">{locale === 'ar' ? 'استكشف الفئات' : 'Explore categories'}</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleProblems.map((problem) => (
            <Card key={problem.Id} className="overflow-hidden">
              <CardContent className="p-0">
                <div className="p-5">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="gap-1.5">
                      <StageIconBadge
                        stage={{ Id: problem.StageId, Name: problem.StageName }}
                        size="xs"
                        className="border-0 bg-background/35 shadow-none"
                      />
                      {problem.StageName}
                    </Badge>
                    <Badge variant="outline">{problem.CategoryName}</Badge>
                    <Badge
                      className={
                        problem.MasteryStatus === 'Mastered'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                          : 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                      }
                    >
                      {getMasteryLabel(problem.MasteryStatus)}
                    </Badge>
                  </div>

                  <Link
                    href={`/dashboard/problems/${problem.Id}?review=1`}
                    className="block text-lg font-semibold transition-colors hover:text-primary"
                  >
                    <ProblemTitle text={problem.Title}/>
                  </Link>

                  <div className="mt-5 grid grid-cols-3 gap-2 text-center text-sm">
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="text-xl font-bold">{problem.AttemptCount}</p>
                      <p className="text-xs text-muted-foreground">
                        {t('errorNotebook.attempts')}
                      </p>
                    </div>
                    <div className="rounded-lg bg-red-50 p-3 dark:bg-red-900/10">
                      <p className="text-xl font-bold text-red-600">
                        {problem.IncorrectAttempts}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t('errorNotebook.incorrect')}
                      </p>
                    </div>
                    <div className="rounded-lg bg-green-50 p-3 dark:bg-green-900/10">
                      <p className="text-xl font-bold text-green-600">
                        {problem.CorrectAttempts}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t('errorNotebook.correct')}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-start gap-2 rounded-lg bg-muted/40 p-3 text-sm">
                    <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="font-medium">{t('errorNotebook.nextReview')}</p>
                      <p className="text-muted-foreground">
                        {formatReviewDate(problem.NextReviewAt)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/20 p-4">
                  <Button variant="outline" size="sm" className="border-rose-500/30 text-rose-700 hover:bg-rose-500/10 dark:text-rose-300" asChild>
                    <Link href={`/dashboard/problems/${problem.Id}?review=1`}>
                      <BookOpen className="me-2 h-4 w-4" />
                      {t('errorNotebook.practiceNow')}
                    </Link>
                  </Button>

                </div>
              </CardContent>
            </Card>
          ))}
          {total>5&&<div className="md:col-span-2"><Pagination page={page} pageSize={5} total={total} onPageChange={setPage} disabled={selected.isFetching}/></div>}
        </div>
      )}
    </div>
  );
}
