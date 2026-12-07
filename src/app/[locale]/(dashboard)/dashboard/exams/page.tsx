'use client';
import {JourneyMilestone} from '@/components/dashboard/JourneyMilestone';
import {useFileProgress} from '@/components/ui/useFileProgress';
import { useEffect,useRef,useState } from 'react';
import { useLocale } from 'next-intl';
import { useSelector } from 'react-redux';
import type { RootState } from '@/store';
import { Link } from '@/i18n/routing';
import { Check, FileDown, Printer, Trash2 } from 'lucide-react';
import {StudentGridHeader} from '@/components/dashboard/StudentGridHeader';
import {StudentMathScene} from '@/components/dashboard/StudentMathScene';
import studio from '@/components/dashboard/CompetitionStudio.module.css';
import { Pagination } from '@/components/ui/Pagination';
import { MathWorldLoading, MathWorldSkeleton } from '@/components/ui/MathWorldLoading';
import { PopoverConfirm } from '@/components/ui/PopoverConfirm';
import { Dialog,DialogContent,DialogHeader,DialogTitle } from '@/components/ui/Dialog';
import { LatexPreview } from '@/components/ui/LatexPreview';
import { RichText } from '@/components/ui/RichText';
import { OriginalProblemVisual } from '@/components/math/OriginalProblemVisual';
import { useGetLearningJourneyQuery,useGetStudentEntitlementQuery,useGetCustomExamSetupQuery,useGetCustomExamPageQuery,useLazyGetCustomExamQuery,useStartCustomExamMutation,useAnswerCustomExamMutation,useFinishCustomExamMutation,useAbandonCustomExamMutation,useDeleteCustomExamMutation,useDownloadExamCertificateMutation,type CustomExam } from '@/store/api/usersApi';

function MathText({value}:{value:string}) {
  const ar=useLocale()==='ar';
  return <RichText text={value} isArabic={ar} inline className="break-words"/>;
}
const certificateButton='inline-flex min-h-12 items-center justify-center gap-2 mw-button-standard mw-button-semantic border border-[#B91C1C] bg-[#B91C1C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#991B1B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:opacity-50';
const deleteButton='mw-button-standard mw-button-semantic inline-flex min-h-12 items-center justify-center gap-2 border border-destructive/40 px-4 py-2 text-sm font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50';
const btn='mw-button-standard mw-button-semantic min-h-11 border px-3 py-2 text-sm font-semibold disabled:opacity-50';
export default function ExamsPage(){
  const owner=useSelector((s:RootState)=>s.auth.user?.Id);
  const stage=useSelector((s:RootState)=>s.auth.user?.CurrentStageId);
  const ar=useLocale()==='ar';
  const journey=useGetLearningJourneyQuery(undefined,{skip:!owner,refetchOnMountOrArgChange:true});
  const j=journey.currentData;
  if(!owner)return null;
  if(journey.isError)return <button type="button" onClick={()=>void journey.refetch()}>{ar?'إعادة المحاولة':'Retry'}</button>;
  if(!j||(stage!=null&&j.StageId!==stage))return <MathWorldLoading compact/>;
  const scope=`${owner}:${j.StageId}:${j.TrackId??0}`;
  return <ExamWorkspace key={scope} scope={scope}/>;
}
function ExamWorkspace({scope}:{scope:string}){
  const ar=useLocale()==='ar';
  const tr=(a:string,e:string)=>ar?a:e;
  const entitlement=useGetStudentEntitlementQuery();
  const premium=entitlement.currentData?.IsPremium===true;
  const setup=useGetCustomExamSetupQuery(scope,{skip:!premium,refetchOnMountOrArgChange:true});
  const [historyPage,setHistoryPage]=useState(1);
  const history=useGetCustomExamPageQuery({page:historyPage,scope},{refetchOnMountOrArgChange:true});
  const lastHistoryPage=Math.max(1,Math.ceil((history.currentData?.Total??0)/5));
  useEffect(()=>{if(history.currentData&&historyPage>lastHistoryPage)setHistoryPage(lastHistoryPage);},[history.currentData,historyPage,lastHistoryPage]);
  const [load]=useLazyGetCustomExamQuery();
  const [start]=useStartCustomExamMutation();
  const [answer]=useAnswerCustomExamMutation();
  const [finish]=useFinishCustomExamMutation();
  const [abandon]=useAbandonCustomExamMutation();
  const [deleteExam]=useDeleteCustomExamMutation();
  const [pdf]=useDownloadExamCertificateMutation();
  const fileProgress=useFileProgress();
  const [certificate,setCertificate]=useState<{url:string;filename:string}|null>(null);
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;};},[]);
  useEffect(()=>()=>{if(certificate)URL.revokeObjectURL(certificate.url);},[certificate]);
  const [exam,setExam]=useState<CustomExam|null>(null);
  const [reviewPage,setReviewPage]=useState(1);
  const [showHistory,setShowHistory]=useState(false);
  const [category,setCategory]=useState<number|null>(null);
  const [count,setCount]=useState(10);
  const [difficulty,setDifficulty]=useState<number|null>(null);
  const [chosen,setChosen]=useState<number|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const lock=useRef(false),request=useRef<string|null>(null);
  async function run(action:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await action();}catch(e){
    const data=(e as {data?:{Message?:string;message?:string}})?.data;
    const code=data?.Message??data?.message;
    setError(code==='InsufficientExamProblems'?tr('لا توجد مسائل كافية لهذا العدد.','Not enough questions for this count.'):code==='ActiveExamExists'?tr('استأنف أو ألغِ الامتحان المفتوح أولاً.','Resume or abandon the active exam first.'):code==='ExamScopeChanged'?tr('هذا الامتحان من مسار آخر. ارجع إلى صفّه أو ألغِه لتبدأ امتحاناً جديداً.','This exam belongs to another learning scope. Return to its grade or abandon it to start a new exam.'):code==='ExamActive'?tr('لا يمكن حذف امتحان مفتوح.','An active exam cannot be deleted.'):tr('تعذر إكمال الطلب. حاول مجدداً.','Request failed. Please retry.'));
  }finally{lock.current=false;setBusy(false);}}
  function selectExam(e:CustomExam){setExam(e);setChosen(null);setReviewPage(1);setShowHistory(true);}
  async function completeIfReady(e:CustomExam){
    selectExam(e);
    if(e.FinishedAtUtc||e.AbandonedAtUtc||e.Total<=0||e.Answered!==e.Total)return;
    selectExam(await finish(e.Id).unwrap());
    await history.refetch();
  }
  async function resume(id:string){
    let value:CustomExam;
    try{value=await load(id,false).unwrap();}catch(e){
      if((e as {status?:number})?.status===409)throw {data:{Message:'ExamScopeChanged'}};
      throw e;
    }
    await completeIfReady(value);
  }
  const hasUnfinished=history.currentData?.HasUnfinished;
  const unfinishedRows=history.currentData?.Items.filter(e=>!e.FinishedAtUtc&&!e.AbandonedAtUtc)??[];
  const historyReady=!!history.currentData&&!history.isFetching&&!history.isError;
  const q=exam?.CurrentQuestion;
  const scoped=setup.currentData?.Categories.filter(c=>category===null||c.Id===category)??[];
  const max=scoped.reduce((sum,c)=>sum+(difficulty===null?c.Count:(c.DifficultyCounts?.find(d=>d.Level===difficulty)?.Count??0)),0);
  const download=(id:string)=>void fileProgress.run(async()=>{
    const blob=await pdf({id,lang:ar?'ar':'en'}).unwrap();
    if(blob.type!=='application/pdf'||(await blob.slice(0,5).text())!=='%PDF-')throw Error('Invalid PDF');
    if(mounted.current)setCertificate({url:URL.createObjectURL(blob),filename:'mathsuper-exam-'+id+'.pdf'});
  },true);
  const cancel=(id:string)=>run(async()=>{await abandon(id).unwrap();setExam(null);setChosen(null);request.current=null;await history.refetch();});
  const remove=(id:string)=>run(async()=>{
    await deleteExam(id).unwrap();
    setExam(null);setChosen(null);setCertificate(null);request.current=null;
    setShowHistory(true);await history.refetch();
  });
  const deleteControl=(id:string,issued:boolean)=><PopoverConfirm onConfirm={()=>remove(id)} title={tr('حذف الامتحان','Delete exam')} description={issued?tr('سيُزال الامتحان وشهادته من حسابك، ولن يبقى رابط التحقق صالحاً. لن تتأثر بقية إنجازاتك.','The exam and its certificate will be removed from your account and verification will become invalid. Other achievements are unchanged.'):tr('سيُزال هذا الامتحان من سجلك دون التأثير على بقية إنجازاتك.','This exam will be removed from your history without affecting other achievements.')} trigger={<button type="button" className={deleteButton} disabled={busy}><Trash2 className="h-4 w-4" aria-hidden="true"/>{tr('حذف','Delete')}</button>}/>;
  return <main data-competition-studio="exams" className={studio.workspace}>{fileProgress.modal}
    <StudentGridHeader tone="exam" data-exam-journey title={tr('الامتحانات المخصصة','Custom exams')}
      kicker={tr('رحلة اكتشاف قدراتك','DISCOVER YOUR ABILITIES')}
      description={exam?.FinishedAtUtc?tr('راجع رحلتك وتعلّم من إجاباتك.','Review your journey and learn from your answers.'):exam?tr('ركز على مسألة واحدة في كل خطوة.','Focus on one question at each step.'):tr('اختر ما تريد اختباره وانطلق نحو إنجاز جديد.','Choose what to explore and begin a new achievement.')}
      art={<svg viewBox="0 0 180 148" aria-hidden="true">
        <path d="M22 116 90 14 158 116Z" stroke="#d8c6ff" strokeOpacity=".4" fill="none" strokeDasharray="4 5"/>
        <path d="M44 106H72V83H100V60H128V35" fill="none" stroke="#ba96ff" strokeWidth="3" strokeLinejoin="round"/>
        <circle cx="44" cy="106" r="7" fill="#a78bfa"/><circle cx="100" cy="60" r="7" fill="#ff2399"/>
        <path d="M128 19 133 29 145 31 136 39 138 51 128 45 118 51 120 39 111 31 123 29Z" fill="#F5C518"/>
        <path d="M18 45h14m-7-7v14 M146 91h16m-8-8v16" stroke="#e9ddff" strokeWidth="1.5"/>
      </svg>}/>
    {exam&&premium&&!exam.AbandonedAtUtc&&<div className={studio.expeditionScene} data-expedition="exam"><ol className={studio.examPhases} aria-label={tr('رحلة الامتحان','Exam journey')}>
      {[tr('اختيار الامتحان','Choose'),tr('حل المسائل','Solve'),tr('النتيجة','Results')].map((label,i)=>{
        const phase=exam.FinishedAtUtc?2:1;
        return <li className={studio.examPhase} key={i} data-current={i===phase} data-completed={i<phase} aria-current={i===phase?'step':undefined}><span className={studio.phaseNumber} aria-hidden="true">{i<phase?<Check size={20}/>:i+1}</span><span>{label}</span>{i===phase&&exam&&!exam.FinishedAtUtc&&exam.Total>0&&<progress className={studio.phaseProgress} aria-label={tr('الأسئلة المجاب عنها','Answered questions')} max={exam.Total} value={exam.Answered}/>}{i<phase&&<span className="sr-only">{tr('مكتملة','Completed')}</span>}</li>;
      })}
    </ol></div>}
    <Dialog open={!!certificate} onOpenChange={open=>{if(!open)setCertificate(null);}}><DialogContent className="max-w-4xl max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{tr('معاينة شهادة الامتحان','Exam certificate preview')}</DialogTitle></DialogHeader>{certificate&&<><iframe title={tr('معاينة الشهادة PDF','PDF certificate preview')} src={certificate.url} className="h-[55dvh] w-full rounded-xl border bg-muted"/><div className="flex flex-wrap gap-2"><a className="inline-flex min-h-11 items-center justify-center gap-2 mw-button-standard mw-button-semantic bg-[#B91C1C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#991B1B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:opacity-50" href={certificate.url} download={certificate.filename}><FileDown className="h-4 w-4"/>{tr('تحميل PDF','Download PDF')}</a><a className="inline-flex min-h-11 items-center justify-center gap-2 mw-button-standard mw-button-semantic bg-[#475569] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#334155] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:opacity-50" href={certificate.url} target="_blank" rel="noopener noreferrer"><Printer className="h-4 w-4"/>{tr('فتح للطباعة','Open for printing')}</a></div><p className="text-xs text-muted-foreground">{tr('استخدم زر الطباعة في قارئ PDF. إذا لم تظهر المعاينة، افتح الملف أو نزّله.','Use the print control in your PDF viewer. If preview is unavailable, open or download the file.')}</p></>}</DialogContent></Dialog>
    {error&&<p role="alert" className="rounded-xl border border-destructive/30 p-3 text-destructive">{error}</p>}
    {!exam&&<div role="group" aria-label={tr('أقسام الامتحانات','Exam sections')} className={studio.examTabs}>
      <button type="button" aria-pressed={!showHistory} className={btn+(!showHistory?' bg-primary text-primary-foreground':'')} onClick={()=>setShowHistory(false)}>{tr('إنشاء امتحان','New exam')}</button>
      <button type="button" aria-pressed={showHistory} className={btn+(showHistory?' bg-primary text-primary-foreground':'')} onClick={()=>setShowHistory(true)}>{tr('امتحاناتي وشهاداتي','My exams and certificates')}</button>
    </div>}
    {entitlement.isLoading?<MathWorldLoading compact/>:!premium&&!showHistory&&!exam?<div className="rounded-2xl border bg-card p-5"><p>{tr('الامتحانات الجديدة متاحة لحساب Premium. تبقى شهاداتك السابقة متاحة.','New exams require Premium. Your previous certificates remain available.')}</p><Link href="/dashboard/upgrade" className="mt-3 inline-block font-bold text-primary">{tr('ترقية الحساب','Upgrade account')}</Link></div>:null}
    <JourneyMilestone kind="exam" ar={ar} scope={exam?.Id??''} complete={!!exam?.FinishedAtUtc&&!exam.AbandonedAtUtc} passed={exam?.Passed===true}/>
    {exam&&!exam.AbandonedAtUtc?<section className={`${studio.field} space-y-4`}>
      <div className={studio.sceneHeading}><h2 className="text-xl font-bold text-primary">{ar?exam.TitleAr:exam.TitleEn}</h2>{premium&&<div className={studio.sceneTile}><StudentMathScene scene="exam" progress={exam&&premium&&!exam.AbandonedAtUtc&&exam.Total>0?exam.Answered/exam.Total*100:null} fallback={<svg viewBox="0 0 180 148" aria-hidden="true">
        <path d="M22 116 90 14 158 116Z" stroke="#d8c6ff" strokeOpacity=".4" fill="none" strokeDasharray="4 5"/>
        <path d="M44 106H72V83H100V60H128V35" fill="none" stroke="#ba96ff" strokeWidth="3" strokeLinejoin="round"/>
        <circle cx="44" cy="106" r="7" fill="#a78bfa"/><circle cx="100" cy="60" r="7" fill="#ff2399"/>
        <path d="M128 19 133 29 145 31 136 39 138 51 128 45 118 51 120 39 111 31 123 29Z" fill="#F5C518"/>
        <path d="M18 45h14m-7-7v14 M146 91h16m-8-8v16" stroke="#e9ddff" strokeWidth="1.5"/>
      </svg>}/></div>}</div>
      {exam.FinishedAtUtc?<><div className={studio.examOutcome} data-passed={exam.Passed}><h3>{exam.Passed?tr('أحسنت! نجحت.','Well done!'):tr('أحسنت المحاولة! راجع إجاباتك.','Good effort! Review your answers.')}</h3><p className="text-xl font-bold">{exam.Score}/{exam.Total} — {exam.Passed?tr('ناجح','Passed'):tr('لم تجتز','Not passed')}</p><Link className="inline-flex min-h-11 items-center font-semibold text-primary underline" href="/dashboard/analytics">{tr('تابع رحلتك','Continue your journey')}</Link></div>
        {exam.CertificateIssued&&<button disabled={busy} className={certificateButton} onClick={()=>download(exam.Id)}><FileDown className="h-4 w-4"/>{tr('معاينة الشهادة','Preview certificate')}</button>}
        <h3 className="font-bold">{tr('مراجعة الإجابات','Review answers')}</h3>
        {exam.Review?.slice((reviewPage-1)*5,reviewPage*5).map((r,i)=><div key={r.Question.Id} className="rounded-xl border p-3"><p>{(reviewPage-1)*5+i+1}. <MathText value={ar?r.Question.QuestionTextAr:r.Question.QuestionTextEn}/></p><OriginalProblemVisual value={r.Question.QuestionVisual} problemId={r.Question.Id} scope="question" locale={ar?'ar':'en'}/>{r.Question.Options.map(o=><div key={o.Id} className={'my-1 rounded-lg p-2 '+(o.Id===r.CorrectOptionId?'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300':o.Id===r.SelectedOptionId?'bg-destructive/10 text-destructive':'')}><LatexPreview latex={o.LatexCode}/>{o.Id===r.SelectedOptionId&&<span className="ms-2 text-xs">{tr('إجابتك','Your answer')}</span>}</div>)}</div>)}
        {(exam.Review?.length??0)>5&&<Pagination page={reviewPage} pageSize={5} total={exam.Review?.length??0} onPageChange={setReviewPage}/>}
        <div className="flex flex-wrap gap-2"><button className={btn} disabled={busy} onClick={()=>setExam(null)}>{tr('العودة للامتحانات','Back to exams')}</button>{deleteControl(exam.Id,exam.CertificateIssued)}</div>
      </>:<><p className="text-sm text-muted-foreground">{exam.Answered}/{exam.Total} {tr('إجابة','answered')}</p>
        <progress className="block h-2 w-full accent-primary" value={exam.Answered} max={exam.Total}/>
        {q&&<><div className="mt-6 rounded-xl border p-4 text-lg font-semibold"><MathText value={ar?q.QuestionTextAr:q.QuestionTextEn}/></div><OriginalProblemVisual value={q.QuestionVisual} problemId={q.Id} scope="question" locale={ar?'ar':'en'}/><div className="grid gap-3 sm:grid-cols-2">{q.Options.map(o=><button key={o.Id} disabled={busy} aria-pressed={chosen===o.Id} className={btn+' '+studio.answerChoice+(chosen===o.Id?' border-primary bg-primary/10':'')} onClick={()=>setChosen(o.Id)}><span className={studio.answerMark} aria-hidden="true">{chosen===o.Id&&<Check size={16}/>}</span><LatexPreview latex={o.LatexCode}/></button>)}</div><button className={btn+' mw-button-primary text-white'} disabled={busy||chosen===null} onClick={()=>void run(async()=>completeIfReady(await answer({id:exam.Id,Position:exam.Answered,OptionId:chosen!}).unwrap()))}>{tr('إرسال الإجابة','Submit answer')}</button></>}
        {exam.Answered===exam.Total&&(busy?<p role="status">{tr('جاري تصحيح الامتحان…','Grading exam…')}</p>:error?<button className={btn} onClick={()=>void run(()=>completeIfReady(exam))}>{tr('إعادة محاولة الاتصال','Retry connection')}</button>:null)}
        <PopoverConfirm onConfirm={()=>cancel(exam.Id)} title={tr('إلغاء الامتحان','Abandon exam')} description={tr('لن تتمكن من استئناف هذا الامتحان.','This exam cannot be resumed.')} trigger={<button className={btn+' text-destructive'} disabled={busy}>{tr('إلغاء الامتحان','Abandon exam')}</button>}/>
      </>}
    </section>:!showHistory&&premium&&historyReady&&hasUnfinished?<section data-exam-resume className={studio.field+' space-y-3'}>
      <h2 className="text-xl font-bold">{tr('نكمل؟','Ready to continue?')}</h2>
      <button type="button" className={btn+' mw-button-primary text-white'} disabled={busy} onClick={()=>{if(unfinishedRows.length===1)void run(async()=>resume(unfinishedRows[0].Id));else{setHistoryPage(1);setShowHistory(true);}}}>{tr('استئناف الامتحان السابق','Resume previous exam')}</button>
      {unfinishedRows.length===1?<PopoverConfirm onConfirm={()=>cancel(unfinishedRows[0].Id)} title={tr('إلغاء الامتحان السابق','Abandon previous exam')} description={tr('لن تستطيع استئنافه بعد الإلغاء. يمكنك بعدها إنشاء امتحان جديد.','You cannot resume it after abandoning. You can then start a new exam.')} trigger={<button type="button" className={btn+' text-destructive'} disabled={busy}>{tr('إلغاء الامتحان السابق','Abandon previous exam')}</button>}/>:<button type="button" className={btn} disabled={busy} onClick={()=>{setHistoryPage(1);setShowHistory(true);}}>{tr('إدارة الامتحان السابق','Manage previous exam')}</button>}
    </section>:!showHistory&&premium&&(setup.isLoading?<MathWorldLoading compact/>:setup.isError?<p className="rounded-xl border p-4">{tr('الامتحانات غير متاحة حالياً أو لم يتم اختيار صف صالح.','Exams are currently unavailable or no eligible grade is selected.')}</p>:setup.currentData&&<section data-exam-setup className={`${studio.field} ${studio.examForm}`}>
      <header className={studio.examSetupHeading}> <h2 className="text-xl font-black">{ar?setup.currentData.Track.NameAr:setup.currentData.Track.NameEn}</h2><div className={studio.sceneTile}><StudentMathScene scene="exam" progress={exam&&premium&&!exam.AbandonedAtUtc&&exam.Total>0?exam.Answered/exam.Total*100:null} fallback={<svg viewBox="0 0 180 148" aria-hidden="true">
        <path d="M22 116 90 14 158 116Z" stroke="#d8c6ff" strokeOpacity=".4" fill="none" strokeDasharray="4 5"/>
        <path d="M44 106H72V83H100V60H128V35" fill="none" stroke="#ba96ff" strokeWidth="3" strokeLinejoin="round"/>
        <circle cx="44" cy="106" r="7" fill="#a78bfa"/><circle cx="100" cy="60" r="7" fill="#ff2399"/>
        <path d="M128 19 133 29 145 31 136 39 138 51 128 45 118 51 120 39 111 31 123 29Z" fill="#F5C518"/>
        <path d="M18 45h14m-7-7v14 M146 91h16m-8-8v16" stroke="#e9ddff" strokeWidth="1.5"/>
      </svg>}/></div></header>
      <div className={studio.examControls}>
      <label className="block">{tr('نطاق الامتحان','Exam scope')}<select className="mw-filter-field mt-1 block" value={category??''} disabled={busy} onChange={e=>{setCategory(e.target.value?Number(e.target.value):null);request.current=null;}}><option value="">{tr('الصف الكامل','Entire grade')}</option>{setup.currentData.Categories.map(c=><option key={c.Id} value={c.Id}>{ar?c.NameAr:c.NameEn} ({c.Count})</option>)}</select></label>
      <label className="block">{tr('عدد الأسئلة','Questions')}<select className="mw-filter-field mt-1 block" value={count} disabled={busy} onChange={e=>{setCount(Number(e.target.value));request.current=null;}}>{setup.currentData.Counts.map(c=><option key={c} value={c} disabled={c>max}>{c}</option>)}</select></label>
      </div>
      <details data-exam-options className={studio.examOptions}>
        <summary>{tr('خيارات إضافية','More options')}{difficulty!==null?' · '+tr('المستوى','Level')+' '+difficulty:''}</summary>
        <div className="space-y-3 pt-3">
      <label className="block">{tr('مستوى الصعوبة (اختياري)','Difficulty (optional)')}<select className="mw-filter-field mt-1 block" value={difficulty??''} disabled={busy} onChange={e=>{setDifficulty(e.target.value?Number(e.target.value):null);request.current=null;}}><option value="">{tr('جميع المستويات','All levels')}</option>{[1,2,3,4,5].map(level=><option key={level} value={level} disabled={!scoped.some(c=>c.DifficultyCounts?.some(d=>d.Level===level&&d.Count>0))}>{tr('المستوى','Level')} {level}</option>)}</select></label>

          <p className="text-xs leading-relaxed text-muted-foreground">{tr('مستويات الصعوبة مراجَعة.','Only reviewed levels are used.')}</p>
          <p className="text-sm font-bold text-foreground">{tr('حد النجاح','Pass threshold')}: {setup.currentData.PassPercent}%</p>
        </div>
      </details>
      <div className={studio.examActionRail}>
      {history.isError&&<p role="alert">{tr('تعذّر التحقق من الامتحانات السابقة.','Could not verify previous exams.')} <button type="button" className={btn} onClick={()=>void history.refetch()}>{tr('إعادة المحاولة','Retry')}</button></p>}
      <button className={btn+' mw-button-primary text-white'} disabled={busy||!historyReady||hasUnfinished===true||count>max} onClick={()=>void run(async()=>{request.current??=crypto.randomUUID();selectExam(await start({RequestId:request.current,CategoryId:category,Count:count,DifficultyLevel:difficulty}).unwrap());request.current=null;if(historyPage!==1)setHistoryPage(1);else await history.refetch();})}>{tr('ابدأ الامتحان','Start exam')}</button>
       </div>
    </section>)}
    {!exam&&showHistory&&<section className={`${studio.field} space-y-3`}><h2 className="font-bold">{tr('امتحاناتي وشهاداتي','My exams and certificates')}</h2>
      {history.isFetching&&!history.currentData?<MathWorldSkeleton kind="exam" count={5}/>:history.isError?<p>{tr('السجل غير متاح حالياً.','History is currently unavailable.')} <button className={btn} onClick={()=>void history.refetch()}>{tr('إعادة المحاولة','Retry')}</button></p>:history.currentData?.Items.map(e=><div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3" key={e.Id}><div><p className="font-semibold">{ar?e.TitleAr:e.TitleEn}</p><p className="text-sm text-muted-foreground">{e.FinishedAtUtc?e.Score+'/'+e.Total:e.AbandonedAtUtc?tr('ملغى','Abandoned'):tr('قيد التنفيذ','In progress')}</p></div><div className="flex flex-wrap gap-2">
      {!e.AbandonedAtUtc&&(premium||!!e.FinishedAtUtc)&&<button className={btn} disabled={busy} onClick={()=>void run(async()=>resume(e.Id))}>{e.FinishedAtUtc?tr('النتيجة','Result'):tr('استئناف','Resume')}</button>}
      {!e.FinishedAtUtc&&!e.AbandonedAtUtc&&<PopoverConfirm onConfirm={()=>cancel(e.Id)} trigger={<button disabled={busy} className={btn+' text-destructive'}>{tr('إلغاء','Abandon')}</button>}/>}
      {e.CertificateIssued&&<button className={certificateButton} disabled={busy} onClick={()=>download(e.Id)}><FileDown className="h-4 w-4"/>{tr('الشهادة','Certificate')}</button>}
      {(e.FinishedAtUtc||e.AbandonedAtUtc)&&deleteControl(e.Id,e.CertificateIssued)}
      </div></div>)}
      {history.currentData?.Total===0&&<p className="text-muted-foreground">{tr('لا توجد امتحانات سابقة.','No previous exams.')}</p>}
      {!!history.currentData&&history.currentData.Total>5&&<Pagination page={historyPage} pageSize={5} total={history.currentData.Total} onPageChange={setHistoryPage} disabled={busy||history.isFetching}/>}
    </section>}
  </main>;
}
