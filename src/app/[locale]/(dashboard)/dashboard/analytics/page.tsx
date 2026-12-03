'use client';
import {JourneyMilestone} from '@/components/dashboard/JourneyMilestone';
import studio from './AnalyticsStudio.module.css';
import {useFileProgress} from '@/components/ui/useFileProgress';
import {StudentGridHeader} from '@/components/dashboard/StudentGridHeader';
import type {ReactNode} from 'react';
import {Dialog,DialogContent,DialogTitle,DialogDescription,DialogTrigger} from '@/components/ui/Dialog';
import {useLocale} from 'next-intl';
import {useEffect,useRef,useState} from 'react';
import {useSelector} from 'react-redux';
import type {RootState} from '@/store';
import {skipToken} from '@reduxjs/toolkit/query';
import {Route,FileDown,FileSpreadsheet,LockKeyhole,Printer,RefreshCw,Target,Star,Compass,Download} from 'lucide-react';
import {Link} from '@/i18n/routing';
import {LockedPremiumDialog} from '@/components/premium/LockedPremiumDialog';
import {MathWorldSkeleton} from '@/components/ui/MathWorldLoading';
import {useGetTrackSelectionQuery,useGetLearningJourneyQuery,useGetDailyChallengeQuery,type LearningJourney} from '@/store/api/stagesApi';
import {ProblemTitle} from '@/components/problems/ProblemTitle';
import {
  useGetStudentEntitlementQuery,useGetCurrentGradeReportQuery,useExportCurrentGradeReportMutation,
  useGetPremiumAnalyticsQuery,useExportPremiumAnalyticsXlsxMutation,useExportPremiumAnalyticsPdfMutation,
  type AnalyticsFilter,type CurrentGradeReport,type StudentPremiumAnalyticsReport
} from '@/store/api/usersApi';

type Topic={id:number;name:string;solved:number;total:number|undefined;attempts:number;locked?:boolean;mastered?:number};
type JourneyModel={name:string;solved:number;total:number|undefined;accuracy:number|null;points:number;topics:Topic[];shared:boolean;permanent:boolean};
const ratio=(solved:number,total:number|undefined)=>typeof total==='number'&&total>0?Math.max(0,Math.min(100,100*solved/total)):null;
const percent=(value:number|null|undefined)=>typeof value==='number'&&Number.isFinite(value)?value.toFixed(1)+'%':'—';
const gradeModel=(p:CurrentGradeReport,ar:boolean):JourneyModel=>({
  name:ar?p.Track.NameAr:p.Track.NameEn,solved:p.Solved,total:p.ProblemsCount,accuracy:p.AccuracyPercent??null,points:p.Points,
  shared:p.ProgressScope==='SharedStagePracticeCycle',permanent:false,
  topics:p.Categories.map(c=>({id:c.CategoryId,name:ar?c.NameAr:c.NameEn,solved:c.Solved,total:c.ProblemsCount,attempts:c.Attempts,mastered:c.Mastered}))
});
const legacyModel=(p:StudentPremiumAnalyticsReport,ar:boolean):JourneyModel=>({
  name:p.Categories[0]?(ar?p.Categories[0].StageNameAr:p.Categories[0].StageNameEn):(ar?'المرحلة الحالية':'Current stage'),
  solved:p.SolvedProblems,total:p.TotalProblems,accuracy:p.Attempts>0?100*p.CorrectAttempts/p.Attempts:null,points:p.AwardedPoints,
  shared:false,permanent:p.ScoreBasis==='PermanentAchievements',
  topics:p.Categories.map(c=>({id:c.CategoryId,name:ar?c.CategoryNameAr:c.CategoryNameEn,solved:c.SolvedProblems,total:c.TotalProblems,attempts:c.Attempts}))
});

export default function PremiumAnalyticsPage(){
  const ar=useLocale()==='ar';
  const actor=useSelector((s:RootState)=>s.auth.user);
  const isStudent=useSelector((s:RootState)=>s.auth.isAuthenticated&&s.auth.user?.Role==='Student');
  const entitlement=useGetStudentEntitlementQuery(undefined,{skip:!isStudent});
  const premium=entitlement.currentData?.IsPremium===true&&!entitlement.isError;
  const free=isStudent&&entitlement.currentData?.IsPremium===false&&!entitlement.isError;
  const basic=useGetLearningJourneyQuery(actor?.CurrentStageId??undefined,{skip:!free,refetchOnMountOrArgChange:30});
  const basicData=free&&!basic.isError&&basic.currentData?.StageId===actor?.CurrentStageId?basic.currentData:undefined;
  const selection=useGetTrackSelectionQuery(undefined,{skip:!isStudent||!premium,refetchOnMountOrArgChange:30});
  const j=selection.currentData;
  const scopeReady=Boolean(actor&&j&&!selection.isError&&j.StageId&&j.StageId===actor.CurrentStageId);
  const selectedGrade=scopeReady&&actor&&j?.StageId&&j.TrackId&&j.TrackId>0?{userId:actor.Id,stageId:j.StageId,trackId:j.TrackId}:null;
  const legacy=scopeReady&&j?.TrackId==null;
  const filters:AnalyticsFilter=legacy&&j?.StageId?{stageId:j.StageId}:{};
  const grade=useGetCurrentGradeReportQuery(isStudent&&premium&&selectedGrade?selectedGrade:skipToken,{refetchOnMountOrArgChange:30});
  const advanced=useGetPremiumAnalyticsQuery(filters,{skip:!isStudent||!premium||!legacy,refetchOnMountOrArgChange:30});
  const activeGrade=selectedGrade&&!grade.isError?grade.currentData:undefined;
  const report=legacy&&!advanced.isError?advanced.currentData:undefined;
  const model=activeGrade?gradeModel(activeGrade,ar):report?legacyModel(report,ar):null;
  const scopeKey=isStudent&&premium&&actor&&scopeReady&&model?[actor.Id,j?.StageId,j?.TrackId??'stage'].join(':'):null;
  const activeExportScope=useRef<string|null>(null);
  useEffect(()=>{activeExportScope.current=scopeKey;return()=>{activeExportScope.current=null;};},[scopeKey]);
  const [exportOpen,setExportOpen]=useState(false);
  useEffect(()=>{setExportOpen(false);},[scopeKey]);
  const exportLock=useRef(false);
  const fileProgress=useFileProgress();
  const [exportGrade,{isLoading:exportingGrade}]=useExportCurrentGradeReportMutation();
  const [exportXlsx,{isLoading:exportingXlsx}]=useExportPremiumAnalyticsXlsxMutation();
  const [exportPdf,{isLoading:exportingPdf}]=useExportPremiumAnalyticsPdfMutation();
  const [preparingExport,setPreparingExport]=useState(false);
  const saveReportFile = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    try {
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      // Firefox may need the object URL after the synthetic click returns.
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    }
  };

  const getExcelBlob = async (language: 'ar' | 'en'): Promise<Blob> => {
    const blob = selectedGrade
      ?await exportGrade({lang:language,stageId:selectedGrade.stageId,trackId:selectedGrade.trackId,format:'xlsx'}).unwrap()
      :await exportXlsx({lang:language,...filters}).unwrap();
    if (!(blob instanceof Blob) || blob.size < 100 || blob.size > 20_000_000 ||
      !blob.type.toLowerCase().includes('spreadsheetml.sheet')) {
      throw new Error('Invalid XLSX response');
    }
    const signature = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
    if (signature[0] !== 0x50 || signature[1] !== 0x4b ||
      signature[2] !== 0x03 || signature[3] !== 0x04) {
      throw new Error('Invalid XLSX ZIP signature');
    }
    return blob;
  };

  const getPdfBlob = async (language: 'ar' | 'en'): Promise<Blob> => {
    const blob = selectedGrade
      ?await exportGrade({lang:language,stageId:selectedGrade.stageId,trackId:selectedGrade.trackId,format:'pdf'}).unwrap()
      :await exportPdf({lang:language,...filters}).unwrap();
    if (!(blob instanceof Blob) || blob.size < 100 || blob.size > 20_000_000 ||
      !blob.type.toLowerCase().includes('application/pdf')) {
      throw new Error('Invalid PDF response');
    }
    const signature = new TextDecoder('ascii').decode(await blob.slice(0, 5).arrayBuffer());
    if (signature !== '%PDF-') throw new Error('Invalid PDF signature');
    return blob;
  };

  // Print the actual selected-language PDF, not the onscreen page.
  // This keeps the page language and RTL/LTR direction completely untouched.
  const printPdfBlob = (blob: Blob): Promise<void> => new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const frame = document.createElement('iframe');
    frame.title = 'MathWorld report print';
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;width:1px;height:1px;left:-9999px;top:0;border:0';
    let started = false;
    const cleanup = () => {
      frame.remove();
      URL.revokeObjectURL(url);
    };
    const timeout = window.setTimeout(() => {
      if (!started) { cleanup(); reject(new Error('Print preview timed out')); }
    }, 20000);
    frame.addEventListener('load', () => {
      if (started) return;
      started = true;
      window.clearTimeout(timeout);
      try {
        frame.contentWindow?.focus();
        if (!frame.contentWindow) throw new Error('Print frame unavailable');
        frame.contentWindow.print();
        // Keep the PDF alive while the native print dialog is open.
        window.setTimeout(cleanup, 90000);
        resolve();
      } catch (error) {
        cleanup();
        reject(error);
      }
    }, { once: true });
    frame.addEventListener('error', () => {
      window.clearTimeout(timeout);
      cleanup();
      reject(new Error('Could not load print preview'));
    }, { once: true });
    document.body.appendChild(frame);
    frame.src = url;
  });

  const openReportAction = async (action: 'excel' | 'pdf' | 'print') => {
    if (exportLock.current || !scopeKey || !model) return;
    const requestedScope=scopeKey;
    exportLock.current = true;
    const language = ar ? 'ar' : 'en';
    setPreparingExport(true);
    setExportOpen(false);
    await fileProgress.run(async () => {
      if(activeExportScope.current!==requestedScope)throw new Error('Report scope changed');
      if (action === 'excel') {
        const blob = await getExcelBlob(language);
        if(activeExportScope.current!==requestedScope)throw new Error('Report scope changed');
        saveReportFile(blob, selectedGrade?`mathsuper-grade-${selectedGrade?.trackId}-${language}.xlsx`:`mathsuper-premium-analytics-${language}.xlsx`);
      } else {
        const blob = await getPdfBlob(language);
        if(activeExportScope.current!==requestedScope)throw new Error('Report scope changed');
        if (action === 'print') await printPdfBlob(blob);
        else saveReportFile(blob, selectedGrade?`mathsuper-grade-${selectedGrade?.trackId}-${language}.pdf`:`mathsuper-premium-analytics-${language}.pdf`);
      }
    }, action === 'print');
    {
      exportLock.current = false;
      setPreparingExport(false);
    }
  };


  const busy=preparingExport||fileProgress.busy||exportingGrade||exportingXlsx||exportingPdf;
  const failure=selection.isError||(Boolean(selectedGrade)&&grade.isError)||(legacy&&advanced.isError);
  const waiting=selection.isLoading||selection.isFetching&&!j||Boolean(selectedGrade)&&grade.isLoading||legacy&&advanced.isLoading;
  const exportActions=model&&scopeKey&&<Dialog open={exportOpen} onOpenChange={setExportOpen}>
        <DialogTrigger asChild><button type="button" disabled={busy} className="inline-flex min-h-11 items-center gap-2 border border-white/40 bg-white/10 px-4 py-2 font-semibold text-white hover:bg-white/20" data-report-export-actions aria-label={ar?'تحميل تقدمي':'Download my progress'}><Download size={18}/>{ar?'تحميل تقدمي':'Download my progress'}</button></DialogTrigger>
        <DialogContent className="max-w-sm">
          <div className={studio.exportMark} aria-hidden="true"><Compass size={42}/></div>
          <DialogTitle className="text-center text-xl">{ar?'رحلتك تستحق التوثيق':'Your journey is worth keeping'}</DialogTitle>
          <DialogDescription className="text-center">{ar?'احتفظ بتقدمك أو شاركه مع عائلتك ومعلمك.':'Keep your progress or share it with your family and teacher.'}</DialogDescription>
          {([{id:'pdf',Icon:FileDown,label:'PDF',desc:ar?'تقرير رحلتك':'Your journey report'},{id:'excel',Icon:FileSpreadsheet,label:'Excel',desc:ar?'تفاصيل تقدمك':'Progress details'},{id:'print',Icon:Printer,label:ar?'طباعة':'Print',desc:ar?'نسخة للطباعة':'Print-ready copy'}] as const).map(({id,Icon,label,desc})=><button type="button" key={id} data-export-format={id} disabled={busy} className={studio.exportChoice} onClick={()=>void openReportAction(id)}><Icon size={24}/><span><strong>{label}</strong><small>{desc}</small></span></button>)}
        </DialogContent>
      </Dialog>;
  const readyJourney=isStudent&&!!entitlement.currentData&&!entitlement.isError&&!entitlement.isLoading&&(premium?!failure&&!waiting&&!!j&&!!model:!!basicData);
  return <main dir={ar?'rtl':'ltr'} data-analytics-studio className={studio.workspace}>{fileProgress.modal}
    {!readyJourney&&<StudentGridHeader tone="journey" data-report-header title={ar?'رحلتي التعليمية':'My Learning Journey'} icon={Route}/>}
    {!isStudent?<section className={studio.notice}>{ar?'سجّل الدخول بحساب طالب.':'Sign in with a student account.'} <Link href="/login" className="text-primary underline">{ar?'تسجيل الدخول':'Sign in'}</Link></section>:
    entitlement.isLoading||entitlement.isFetching&&!entitlement.currentData?<MathWorldSkeleton kind="report" count={3}/>:
    entitlement.isError||!entitlement.currentData?<section role="alert" className={studio.notice}><p>{ar?'تعذّر التحقق من اشتراكك.':'Could not verify your subscription.'}</p><button className="text-primary" onClick={()=>void entitlement.refetch()}>{ar?'إعادة المحاولة':'Retry'}</button></section>:
    !premium?<>{basic.isLoading||basic.isFetching&&!basicData?<MathWorldSkeleton kind="report" count={3}/>:basicData?<><JourneyBody ar={ar} basic trackId={basicData.TrackId} model={{name:(ar?basicData.NameAr:basicData.NameEn)||(ar?'المرحلة الحالية':'Current stage'),solved:basicData.SolvedProblems,total:basicData.TotalProblems,accuracy:null,points:basicData.TotalPoints,shared:false,permanent:false,topics:basicData.Categories.map(c=>({id:c.CategoryId,name:ar?c.NameAr:c.NameEn,solved:c.SolvedProblems,total:c.TotalProblems,attempts:c.AttemptedProblems,locked:c.IsLocked,mastered:c.MasteredProblems}))}}/><BasicJourneyActions data={basicData} ar={ar}/></>:<section className={studio.notice} role="alert"><p>{ar?'تعذّر تحميل تقدمك.':'Could not load your progress.'}</p><button onClick={()=>void basic.refetch()}>{ar?'إعادة المحاولة':'Retry'}</button></section>}<section className={studio.notice}><LockKeyhole className="text-primary"/><h2 className="font-bold">{ar?'التحليلات المتقدمة وتحميل التقدم من مزايا Premium':'Advanced analytics and progress downloads are Premium features'}</h2><LockedPremiumDialog><button type="button" className="mw-button-standard mw-button-secondary border px-4 py-2">{ar?'عرض مزايا Premium':'Explore Premium'}</button></LockedPremiumDialog></section></>:
    failure?<section role="alert" className={studio.notice}><p>{ar?'تعذّر تحميل رحلتك. تقدمك محفوظ.':'Could not load your journey. Your progress is saved.'}</p><button className="inline-flex items-center gap-2 font-semibold text-primary" onClick={()=>{void selection.refetch();if(selectedGrade)void grade.refetch();else if(legacy)void advanced.refetch();}}><RefreshCw size={16}/>{ar?'إعادة المحاولة':'Retry'}</button></section>:
    waiting||!j?<MathWorldSkeleton kind="report" count={3}/>:
    model?<JourneyBody model={model} ar={ar} actions={exportActions} trackId={selectedGrade?.trackId}/>:
    <section className={studio.notice}><p>{ar?'اختر صفك أو مستواك لبدء رحلتك.':'Choose your grade or level to start your journey.'}</p><Link className="text-primary underline" href="/dashboard/categories">{ar?'استكشف الرياضيات':'Explore mathematics'}</Link></section>}
  </main>;
}

function JourneyBody({model:m,ar,basic=false,actions,trackId}:{model:JourneyModel;ar:boolean;basic?:boolean;actions?:ReactNode;trackId?:number|null}){
  const progress=ratio(m.solved,m.total);
  const allDone=m.total!==undefined&&m.total>0&&m.solved>=m.total;
  // A recommendation is a practice continuation, not a curriculum/mastery claim.
  const available=m.topics.filter(t=>t.id>0&&(basic?t.locked===false:t.locked!==true)&&typeof t.total==='number'&&t.total>0&&t.solved<t.total);
  const completed=(t:Topic|undefined)=>!!t&&typeof t.total==='number'&&t.total>0&&t.solved>=t.total;
  // The API already orders categories by published Category.Order. Preserve it.
  const sequenceNext=available[0];
  const resumed=available.find(t=>t.attempts>0||t.solved>0);
  const next=resumed??sequenceNext;
  const topicHref=(id:number)=>trackId&&trackId>0&&id>0?`/dashboard/categories/${trackId}/${id}`:null;
  const nextHref=next?topicHref(next.id):null;
  return <div data-current-grade-report={basic?undefined:true} data-basic-journey={basic?true:undefined} className={studio.journey}>
    <StudentGridHeader tone="journey" data-report-header title={ar?'رحلتي التعليمية':'My Learning Journey'}
      kicker={m.name}
      subtitle={allDone?(ar?'أكملت رحلتك!':'Journey complete!'):(ar?'كل مسألة أفق جديد':'Every problem, a new horizon')}
      description={ar?'اكتشف الأفكار، وتقدم خطوة بخطوة.':'Explore new ideas, one step at a time.'}
      actions={actions}
      art={<svg viewBox="0 0 260 240" aria-hidden="true">
        <defs><linearGradient id="journey-orbit" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#5c24ff"/><stop offset="1" stopColor="#ff2399"/></linearGradient></defs>
        <circle cx="130" cy="120" r="95" fill="none" stroke="#fff" strokeOpacity=".13" strokeDasharray="2 7"/>
        <ellipse cx="130" cy="120" rx="117" ry="51" transform="rotate(-32 130 120)" stroke="#c7afff" strokeOpacity=".65" fill="none"/>
        <circle cx="130" cy="120" r="76" stroke="#fff" strokeOpacity=".13" strokeWidth="7" fill="none"/>
        {progress!==null&&<circle cx="130" cy="120" r="76" pathLength="100" stroke="#ff80ca" strokeWidth="7" strokeDasharray={progress+' 100'} transform="rotate(-90 130 120)" fill="none"/>}
        <path d="M130 57 184 88 184 152 130 183 76 152 76 88Z" fill="url(#journey-orbit)" stroke="#e9dcff"/>
        <path d="M76 88 130 120 184 88 M130 120V183 M130 57V120" stroke="#fff" opacity=".8" fill="none"/>
        <text x="105" y="146" fontSize="27" fill="white" textAnchor="middle">π</text><text x="155" y="146" fontSize="25" fill="white" textAnchor="middle">∑</text>
        <circle cx="227" cy="64" r="6" fill="#ff2399"/><circle cx="33" cy="172" r="5" fill="#f3cf82"/>
        <path d="M24 35h15m-7.5-7.5v15 M220 199h16m-8-8v16" stroke="#d7c2ff" strokeWidth="2"/>
      </svg>}>
        <div className={studio.progressCopy}><strong data-journey-solved><bdi dir="ltr" className={studio.ratio}>{m.total!==undefined?`${m.solved} / ${m.total}`:String(m.solved)}</bdi></strong><span>{ar?'مسألة أنجزتها':'problems solved'}</span>{progress!==null&&<span data-journey-percent><bdi dir="ltr">{progress.toFixed(1)}%</bdi></span>}</div>
        {progress!==null&&<div className={studio.progressTrack} role="progressbar" aria-label={ar?'تقدم الرحلة':'Journey progress'} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><span style={{width:progress+'%'}}/></div>}
    </StudentGridHeader>
    <JourneyMilestone kind="journey" ar={ar} scope={String(trackId??m.name)} complete={allDone}/>
    <section className={studio.atlas}>
      <div className={studio.atlasHeading}><Compass aria-hidden="true"/><div><h2>{ar?'محطات رحلتك':'Your discovery stations'}</h2><p>{ar?'تابع من محطتك المقترحة، أو استكشف أي محطة متاحة.':'Continue from your suggested station or explore any available topic.'}</p></div></div>
      {next&&<div className={studio.next} data-journey-recommendation><div><h2>{ar?'خطوتك التالية':'Your next step'}</h2><p>{next.name}</p><small className={studio.recommendationReason}>{resumed?(ar?'استكمل تدريباً بدأته ولم تنهَه بعد.':'Resume practice you have already started.'):(ar?'ابدأ أول محطة متاحة حسب ترتيب الفئات المنشورة.':'Start the first available station in the published topic order.')}</small></div>{nextHref?<Link href={nextHref} className="mw-button-standard mw-button-primary px-4 py-3 font-semibold">{ar?'تابع رحلتك':'Continue your journey'}</Link>:<a href="#journey-current" className="mw-button-standard mw-button-primary px-4 py-3 font-semibold">{ar?'عرض محطتك':'View your station'}</a>}</div>}
      {sequenceNext&&sequenceNext.id!==next?.id&&topicHref(sequenceNext.id)&&<div className={studio.sequenceHint} data-journey-sequence><div><h3>{ar?'حسب ترتيب التعلّم':'Follow the topic order'}</h3><p>{sequenceNext.name}</p><small>{ar?'يمكنك العودة إلى أول محطة غير مكتملة.':'You can return to the first unfinished available station.'}</small></div><Link href={topicHref(sequenceNext.id)!} className={studio.stationAction}>{ar?'استكشف المحطة':'Explore station'}</Link></div>}
      {m.topics.length===0?<p className="text-muted-foreground">{ar?'ستظهر المحطات عندما تتوفر المواضيع.':'Stations will appear when topics are available.'}</p>:
      <ul className={studio.stations}>{m.topics.map((t,i)=>{
        const p=ratio(t.solved,t.total);const done=t.total!==undefined&&t.total>0&&t.solved>=t.total;
        const started=t.attempts>0||t.solved>0;
        const current=t.id===next?.id;
        const accessible=(basic?t.locked===false:t.locked!==true)&&typeof t.total==='number'&&t.total>0;
        const href=accessible?topicHref(t.id):null;
        const previousComplete=done&&completed(m.topics[i-1]);
        const nextComplete=done&&completed(m.topics[i+1]);
        const x=i%2===0?25:75;
        const narrowX=i%2===0?26:50;
        return <li className={studio.station} data-journey-station key={t.id} data-complete={done} data-started={started} data-locked={t.locked||undefined} data-current={current||undefined} id={current?'journey-current':undefined}>
          <svg className={studio.stationPath} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            {i>0&&<path data-traversed={previousComplete} d={`M50 0 C50 24 ${x} 26 ${x} 50`} vectorEffect="non-scaling-stroke"/>}
            {i<m.topics.length-1&&<path data-traversed={nextComplete} d={`M${x} 50 C${x} 74 50 76 50 100`} vectorEffect="non-scaling-stroke"/>}
          </svg>
          <svg className={studio.stationPathNarrow} viewBox="0 0 76 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            {i>0&&<path data-traversed={previousComplete} d={`M38 0 C38 24 ${narrowX} 26 ${narrowX} 50`} vectorEffect="non-scaling-stroke"/>}
            {i<m.topics.length-1&&<path data-traversed={nextComplete} d={`M${narrowX} 50 C${narrowX} 74 38 76 38 100`} vectorEffect="non-scaling-stroke"/>}
          </svg>
          <div className={studio.stationMark}><svg viewBox="0 0 64 64" aria-hidden="true">
            <path className={studio.stationHex} d="M32 2 58 17 58 47 32 62 6 47 6 17Z" stroke="currentColor" strokeWidth="1.5"/>
            <circle cx="32" cy="32" r="23" fill="none" stroke="currentColor" opacity=".16" strokeWidth="2"/>
            {p!==null&&<circle cx="32" cy="32" r="23" pathLength="100" stroke="currentColor" strokeWidth="2.5" strokeDasharray={p+' 100'} transform="rotate(-90 32 32)" fill="none"/>}
            {t.locked===true?<><rect x="24" y="29" width="16" height="13" rx="2" stroke="currentColor" fill="none" strokeWidth="2"/><path d="M27 29v-5a5 5 0 0 1 10 0v5" stroke="currentColor" fill="none" strokeWidth="2"/></>:done?<path d="M21 32l8 8 15-17" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>:<><path d="M32 13 48 22 48 42 32 51 16 42 16 22Z" stroke="currentColor" fill="none" opacity=".45"/><text x="32" y="39" textAnchor="middle" fontSize="22" fontWeight="bold" fill="currentColor">{['π','ƒ','%','△','∑','±','≤','∞'][i%8]}</text></>}
          </svg></div>
          <div className={studio.stationText}><span className={studio.stationIndex}>{ar?'محطة':'Station'} <bdi dir="ltr">{String(i+1).padStart(2,'0')}</bdi></span><h3>{t.name}</h3><span>{t.locked===true?'Premium':basic&&t.locked===undefined?(ar?'الصلاحية غير مؤكدة':'Access unverified'):current?(ar?'أنت هنا · المحطة المقترحة':'You are here · Suggested station'):done?(ar?'محطة مكتملة':'Station complete'):started?(ar?'رحلتك مستمرة':'Exploration underway'):(ar?'بانتظار اكتشافك':'Ready to explore')}</span>
            <strong><bdi dir="ltr" className={studio.ratio}>{t.total!==undefined?`${t.solved} / ${t.total}`:String(t.solved)}</bdi> <small>{ar?'مسألة':'solved'}</small></strong>{typeof t.mastered==='number'&&Number.isFinite(t.mastered)&&t.mastered>=0&&t.total!==undefined&&t.mastered<=t.total&&<small data-recorded-mastery>{ar?'مسائل مسجلة كمتقنة':'Problems recorded as mastered'}: <bdi dir="ltr">{t.mastered}</bdi></small>}{href&&<Link href={href} className={studio.stationAction}>{current?(ar?'تابع التدريب':'Continue practising'):(ar?'استكشف المحطة':'Explore station')}</Link>}</div>
        </li>
      })}</ul>}
    </section>
    <div className={studio.highlights} data-grade-metrics={basic?undefined:true} style={basic?{gridTemplateColumns:"1fr"}:undefined}>
      {!basic&&<div><Target aria-hidden="true"/><strong><bdi dir="ltr">{percent(m.accuracy)}</bdi></strong><span>{ar?'دقة إجاباتك':'Answer accuracy'}</span></div>}
      <div className={studio.gold}><Star aria-hidden="true"/><strong><bdi dir="ltr">{m.points}</bdi></strong><span>{ar?'نقاطك المكتسبة':'Points earned'}</span></div>
    </div>

    {(!nextHref||allDone)&&<div className={studio.next}><div><h2>{ar?'استكشف المزيد':'Explore more'}</h2><p>{ar?'يمكنك تصفح الفئات المتاحة في صفك.':'Browse the available topics in your grade.'}</p></div><Link href="/dashboard/categories" className="mw-button-standard mw-button-primary px-4 py-3 font-semibold">{ar?'استكشف الفئات':'Explore topics'}</Link></div>}
    <details className={studio.info}><summary>{ar?'عن أرقام رحلتي':'About your progress'}</summary><p>{basic?(ar?'تقدمك الأساسي حسب الفئات في مرحلتك.':'Your basic progress across topics in your stage.'):m.permanent?(ar?'المسائل والنقاط إنجازات دائمة.':'Solved problems and points reflect permanent achievements.'):(ar?'الإنجاز يعكس دورة التدريب الحالية، والنقاط والدقة من سجل المحاولات.':'Completion reflects current practice; points and accuracy reflect recorded history.')}{m.shared&&(ar?' يتضمن التدريب المشترك للمرحلة ضمن مسائل صفك. المحاولات المشتركة لا تُنسب حصراً إلى الصف.':' Includes shared stage practice filtered to your grade. Shared attempts are not exclusively grade-attributed.')}</p><p>{ar?'ترتيب المحطات يتبع ترتيب الفئات المنشورة. إكمال مسائل المحطة لا يعني بالضرورة إتقان جميع مهاراتها.':'Stations follow the published topic order. Solving all station problems does not necessarily mean every skill is mastered.'}</p></details>
  </div>;
}

/** Existing basic journey functions, not a second report or a Premium challenge. */
function BasicJourneyActions({data,ar}:{data:LearningJourney;ar:boolean}){
  const available=data.Categories.filter(c=>!c.IsLocked&&c.TotalProblems>0);
  const next=available.filter(c=>c.SolvedProblems<c.TotalProblems).sort((a,b)=>Number(b.AttemptedProblems>0)-Number(a.AttemptedProblems>0)||a.CompletionPercent-b.CompletionPercent||a.CategoryId-b.CategoryId)[0];
  const review=available.some(c=>c.AttemptedProblems>c.SolvedProblems);
  const practice=useGetDailyChallengeQuery(data.StageId,{refetchOnMountOrArgChange:30,refetchOnFocus:true});
  // The endpoint remains authoritative for availability; no Premium access is bypassed.
  const optional=practice.currentData?.Problems.filter(p=>available.some(c=>c.CategoryId===p.CategoryId))??[];
  const topicHref=next&&data.TrackId?('/dashboard/categories/'+data.TrackId+'/'+next.CategoryId):'/dashboard/categories';
  return <section data-basic-journey-actions className={studio.notice}>
    {next&&<><h2 className="font-bold">{ar?'خطوتك التالية':'Your next step'}</h2><p>{ar?next.NameAr:next.NameEn}</p><Link className="font-semibold text-primary underline" href={topicHref}>{ar?'تابع التدريب':'Continue practising'}</Link></>}
    {review&&<Link href="/dashboard/error-notebook" className="font-semibold text-primary underline">{ar?'راجع دفتر الأخطاء':'Review your error notebook'}</Link>}
    {optional.length>0&&<><h2 className="font-bold">{ar?'اقتراحات للممارسة':'Optional practice suggestions'}</h2><p className="text-sm text-muted-foreground">{ar?'من فئاتك المفتوحة، وليست تحدي Premium.':'From your unlocked topics, separate from the Premium challenge.'}</p><ul className="space-y-2">{optional.map(p=><li key={p.Id}><Link href={'/dashboard/problems/'+p.Id} className="font-semibold text-primary underline"><ProblemTitle text={ar?p.TitleAr:p.TitleEn}/></Link>{p.IsSolved&&<span className="ms-2 text-sm text-muted-foreground">{ar?'تم الحل':'Solved'}</span>}</li>)}</ul></>}
  </section>;
}
