'use client';

import { MathWorldSkeleton } from '@/components/ui/MathWorldLoading';
import { WorkspacePageHeader } from '@/components/ui/WorkspacePageHeader';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useGetUserProblemPageQuery, useGetLearningStageQuery, useResetPracticeMutation } from '@/store/api/usersApi';
import { Pagination } from '@/components/ui/Pagination';
import { ProblemCard } from '@/components/problems/ProblemCard';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { AlertCircle, Target, RotateCcw } from 'lucide-react';
import { AnimatedCounter } from '@/components/home/AnimatedCounter';
import { DirectionalArrow } from '@/components/ui/DirectionalNavigation';
import { useState, useEffect, useRef } from 'react';
import {useGetTrackSelectionQuery} from '@/store/api/stagesApi';
import {useConfirmDialog} from '@/components/ui/useConfirmDialog';

export function SolvedProblemsPage() {
  const t = useTranslations();
  const locale = useLocale();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const {data:stage,isLoading:stageLoading,isError:stageError,refetch:reloadStage}=useGetLearningStageQuery();
  const stageId=stage?.StageId??0;
  const [page,setPage]=useState(1);
  const selection=useGetTrackSelectionQuery(undefined,{skip:stageId<=0});
  const [resetPractice]=useResetPracticeMutation();
  const confirm=useConfirmDialog();
  const busyRef=useRef(false);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState<{error:boolean;text:string}|null>(null);
  const ar=locale==='ar';
  useEffect(()=>setPage(1),[stageId,locale]);
  const {currentData:result,isLoading,isFetching,error,refetch}=useGetUserProblemPageQuery({kind:'solved',page,locale,stageId},{skip:stageId<=0,refetchOnMountOrArgChange:45});
  const solvedProblems=result?.Items??[];
  const totalCount=result?.Total??0;
  useEffect(()=>{if(result&&page>Math.max(1,Math.ceil(result.Total/5)))setPage(Math.max(1,Math.ceil(result.Total/5)));},[result,page]);

  const scopeReady=!!selection.data&&!selection.isError&&!selection.isFetching&&selection.data.StageId===stageId&&(!selection.data.Enabled||!!selection.data.TrackId);
  async function restart(problemId?:number){
    if(busyRef.current||!scopeReady||!selection.data)return;
    const trackId=selection.data.TrackId??undefined;
    busyRef.current=true;setBusy(true);setNotice(null);
    try{
      const accepted=await confirm.ask((problemId!=null?(ar?'إعادة تدريب هذه المسألة؟':'Restart this question?'):(ar?'إعادة تدريب جميع المسائل المحلولة في صفك الحالي؟':'Restart all solved questions in your current grade?'))+'\n'+(ar?'تعود المسائل إلى غير محلولة. النقاط الدائمة والمفضلة والشهادات محفوظة.':'Questions become unsolved. Lifetime points, favorites and certificates are preserved.'));
      if(!accepted)return;
      const latest=await selection.refetch().unwrap();
      if(latest.StageId!==stageId||(latest.TrackId??undefined)!==trackId)throw Error('Scope changed');
      await resetPractice({StageId:stageId,TrackId:trackId,SolvedOnly:true,ProblemId:problemId}).unwrap();
      setPage(1);setNotice({error:false,text:ar?'تمت إعادة التدريب.':'Practice restarted.'});
    }catch{setNotice({error:true,text:ar?'تعذّرت إعادة التدريب. حدّث الصفحة وحاول مجدداً.':'Could not restart practice. Refresh and retry.'});}
    finally{busyRef.current=false;setBusy(false);}
  }
  if ((error || stageError) && !result) {
    return (
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col items-center gap-4 text-red-500 dark:text-red-400 py-20">
          <AlertCircle className="h-12 w-12" />
          <p className="text-lg font-medium">{t('common.errorLoadingData')}</p>
          <Button onClick={() => {void reloadStage();if(stageId>0)void refetch();}} variant="outline">
            {t('common.retry')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <WorkspacePageHeader title={t('solved.title')} icon={Target}  />

      {confirm.dialog}
      {notice&&<p role={notice.error?"alert":"status"} className={notice.error?"mb-3 text-sm text-destructive":"mb-3 text-sm text-foreground"}>{notice.text}</p>}
      {result && <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-medium text-muted-foreground" role="status">{locale === 'ar' ? 'إجمالي المسائل المحلولة:' : 'Total solved questions:'} <strong className="text-foreground tabular-nums">{mounted ? <AnimatedCounter end={totalCount} duration={700}/> : totalCount}</strong></p>{totalCount>0&&<Button variant="outline" disabled={!scopeReady||busy||isFetching} onClick={()=>void restart()}><RotateCcw className="h-4 w-4" aria-hidden="true"/>{ar?"إعادة تدريب جميع المحلولة":"Restart all solved"}</Button>}</div>}
      {stageLoading || isLoading || (isFetching&&!result) ? (
        <MathWorldSkeleton kind="problem" count={5}/>
      ) : solvedProblems && solvedProblems.length > 0 ? (
        <div className="space-y-2.5">
          {solvedProblems.map((problem) => (
            <ProblemCard key={problem.Id}
              problem={{ ...problem, IsSolved: true, HasAttempted: true }} onReset={()=>void restart(problem.Id)} resetDisabled={!scopeReady||busy||isFetching} />
          ))}
          {totalCount>5&&<Pagination page={page} pageSize={5} total={totalCount} onPageChange={setPage} disabled={isFetching}/>}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="p-12 text-center">
            <Target className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
            <h3 className="text-xl font-semibold mb-2">{t('solved.empty.title')}</h3>
            <p className="text-muted-foreground mb-6">{t('solved.empty.description')}</p>
            <Button asChild>
                <Link href="/dashboard/categories">
                  {locale === "ar" ? "استكشف الفئات" : "Explore categories"}
                <DirectionalArrow direction="forward" className="h-4 w-4 ms-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}