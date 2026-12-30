'use client';
import {JourneyMilestone} from '@/components/dashboard/JourneyMilestone';
import {journeyPresentation,type StudentPresentation} from '@/lib/studentPresentation';
import {JourneyMapLight} from '@/components/dashboard/JourneyMapLight';
import {JourneyWorld} from '@/components/dashboard/JourneyWorld';
import studio from './AnalyticsStudio.module.css';
import {useFileProgress} from '@/components/ui/useFileProgress';
import {StudentGridHeader} from '@/components/dashboard/StudentGridHeader';
import {StudentMathScene} from '@/components/dashboard/StudentMathScene';
import type {ReactNode} from 'react';
import {Dialog,DialogContent,DialogTitle,DialogDescription,DialogTrigger} from '@/components/ui/Dialog';
import {useLocale} from 'next-intl';
import {useEffect,useRef,useState} from 'react';
import {useSelector} from 'react-redux';
import type {RootState} from '@/store';
import {skipToken} from '@reduxjs/toolkit/query';
import {Route,Flag,FileDown,FileSpreadsheet,LockKeyhole,Printer,RefreshCw,Target,Star,Compass,Download,Play} from 'lucide-react';
import {Link} from '@/i18n/routing';
import {pickLocaleText, pickLocalizedField} from '@/i18n/text';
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
const gradeModel=(p:CurrentGradeReport,locale:string):JourneyModel=>({
  name:pickLocalizedField(locale,{ar:p.Track.NameAr,en:p.Track.NameEn,nl:(p.Track as {NameNl?:string|null}).NameNl}),solved:p.Solved,total:p.ProblemsCount,accuracy:p.AccuracyPercent??null,points:p.Points,
  shared:p.ProgressScope==='SharedStagePracticeCycle',permanent:false,
  topics:p.Categories.map(c=>({id:c.CategoryId,name:pickLocalizedField(locale,{ar:c.NameAr,en:c.NameEn,nl:(c as {NameNl?:string|null}).NameNl}),solved:c.Solved,total:c.ProblemsCount,attempts:c.Attempts,mastered:c.Mastered}))
});
const legacyModel=(p:StudentPremiumAnalyticsReport,locale:string):JourneyModel=>({
  name:p.Categories[0]?pickLocalizedField(locale,{ar:p.Categories[0].StageNameAr,en:p.Categories[0].StageNameEn,nl:(p.Categories[0] as {StageNameNl?:string|null}).StageNameNl}):pickLocaleText(locale,'المرحلة الحالية','Current stage','Huidig niveau'),
  solved:p.SolvedProblems,total:p.TotalProblems,accuracy:p.Attempts>0?100*p.CorrectAttempts/p.Attempts:null,points:p.AwardedPoints,
  shared:false,permanent:p.ScoreBasis==='PermanentAchievements',
  topics:p.Categories.map(c=>({id:c.CategoryId,name:pickLocalizedField(locale,{ar:c.CategoryNameAr,en:c.CategoryNameEn,nl:(c as {CategoryNameNl?:string|null}).CategoryNameNl}),solved:c.SolvedProblems,total:c.TotalProblems,attempts:c.Attempts}))
});

export default function PremiumAnalyticsPage(){
  const locale=useLocale();
  const ar=locale==='ar';
  const actor=useSelector((s:RootState)=>s.auth.user);
  const isStudent=useSelector((s:RootState)=>s.auth.isAuthenticated&&s.auth.user?.Role==='Student');
  const entitlement=useGetStudentEntitlementQuery(undefined,{skip:!isStudent});
  const premium=entitlement.currentData?.IsPremium===true&&!entitlement.isError;
  const free=isStudent&&entitlement.currentData?.IsPremium===false&&!entitlement.isError;
  const basic=useGetLearningJourneyQuery(actor?.CurrentStageId??undefined,{skip:!free,refetchOnMountOrArgChange:30});
  const basicData=free&&!basic.isError&&basic.currentData?.StageId===actor?.CurrentStageId?basic.currentData:undefined;
  const selection=useGetTrackSelectionQuery(undefined,{skip:!isStudent||(!premium&&!free),refetchOnMountOrArgChange:30});
  const j=selection.currentData;
  const scopeReady=Boolean(actor&&j&&!selection.isError&&j.StageId&&j.StageId===actor.CurrentStageId);
  const selectedGrade=scopeReady&&actor&&j?.StageId&&j.TrackId&&j.TrackId>0?{userId:actor.Id,stageId:j.StageId,trackId:j.TrackId}:null;
  const legacy=scopeReady&&j?.TrackId==null;
  const filters:AnalyticsFilter=legacy&&j?.StageId?{stageId:j.StageId}:{};
  const grade=useGetCurrentGradeReportQuery(isStudent&&premium&&selectedGrade?selectedGrade:skipToken,{refetchOnMountOrArgChange:30});
  const advanced=useGetPremiumAnalyticsQuery(filters,{skip:!isStudent||!premium||!legacy,refetchOnMountOrArgChange:30});
  const activeGrade=selectedGrade&&!grade.isError?grade.currentData:undefined;
  const report=legacy&&!advanced.isError?advanced.currentData:undefined;
  const model=activeGrade?gradeModel(activeGrade,locale):report?legacyModel(report,locale):null;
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
        <DialogTrigger asChild><button type="button" disabled={busy} className={studio.reportDownload} data-report-export-actions aria-label={pickLocaleText(locale,'تحميل تقدمي','Download my progress','Mijn voortgang downloaden')}><Download size={18}/>{pickLocaleText(locale,'تحميل تقدمي','Download my progress','Mijn voortgang downloaden')}</button></DialogTrigger>
        <DialogContent className="max-w-sm">
          <div className={studio.exportMark} aria-hidden="true"><Compass size={42}/></div>
          <DialogTitle className="text-center text-xl">{pickLocaleText(locale,'تحميل تقدمي','Download my progress','Mijn voortgang downloaden')}</DialogTitle>
          <DialogDescription className="text-center">{pickLocaleText(locale,'اختر صيغة الملف.','Choose a file format.','Kies een bestandsformaat.')}</DialogDescription>
          {([{id:'pdf',Icon:FileDown,label:'PDF',desc:pickLocaleText(locale,'تقرير رحلتك','Your journey report','Jouw voortgangsrapport')},{id:'excel',Icon:FileSpreadsheet,label:'Excel',desc:pickLocaleText(locale,'تفاصيل تقدمك','Progress details','Voortgangsdetails')},{id:'print',Icon:Printer,label:pickLocaleText(locale,'طباعة','Print','Afdrukken'),desc:pickLocaleText(locale,'نسخة للطباعة','Print-ready copy','Afdrukbare versie')}] as const).map(({id,Icon,label,desc})=><button type="button" key={id} data-export-format={id} disabled={busy} className={studio.exportChoice} onClick={()=>void openReportAction(id)}><Icon size={24}/><span><strong>{label}</strong><small>{desc}</small></span></button>)}
        </DialogContent>
      </Dialog>;
  return <main dir={ar?'rtl':'ltr'} data-analytics-studio className={studio.workspace}>{fileProgress.modal}
    <StudentGridHeader tone="journey" data-report-header title={pickLocaleText(locale,'رحلتي التعليمية','My Learning Journey','Mijn leertraject')} icon={Route}/>
    {!isStudent?<section className={studio.notice}>{pickLocaleText(locale,'سجّل الدخول بحساب طالب.','Sign in with a student account.','Log in met een leerlingaccount.')} <Link href="/login" className="text-primary underline">{pickLocaleText(locale,'تسجيل الدخول','Sign in','Inloggen')}</Link></section>:
    entitlement.isLoading||entitlement.isFetching&&!entitlement.currentData?<MathWorldSkeleton kind="report" count={3}/>:
    entitlement.isError||!entitlement.currentData?<section role="alert" className={studio.notice}><p>{pickLocaleText(locale,'تعذّر التحقق من اشتراكك.','Could not verify your subscription.','Kan je abonnement niet verifiëren.')}</p><button className="text-primary" onClick={()=>void entitlement.refetch()}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button></section>:
    !premium?<>{basic.isLoading||basic.isFetching&&!basicData?<MathWorldSkeleton kind="report" count={3}/>:basicData?<><JourneyBody locale={locale} basic trackId={basicData.TrackId} stageId={basicData.StageId} presentation={!selection.isError?journeyPresentation(j,basicData.StageId,basicData.TrackId??undefined):'standard'} model={{name:pickLocalizedField(locale,{ar:basicData.NameAr,en:basicData.NameEn,nl:basicData.NameNl})||pickLocaleText(locale,'المرحلة الحالية','Current stage','Huidig niveau'),solved:basicData.SolvedProblems,total:basicData.TotalProblems,accuracy:null,points:basicData.TotalPoints,shared:false,permanent:false,topics:basicData.Categories.map(c=>({id:c.CategoryId,name:pickLocalizedField(locale,{ar:c.NameAr,en:c.NameEn,nl:c.NameNl}),solved:c.SolvedProblems,total:c.TotalProblems,attempts:c.AttemptedProblems,locked:c.IsLocked,mastered:c.MasteredProblems}))}}/><BasicJourneyActions data={basicData} locale={locale}/></>:<section className={studio.notice} role="alert"><p>{pickLocaleText(locale,'تعذّر تحميل تقدمك.','Could not load your progress.','Kan je voortgang niet laden.')}</p><button onClick={()=>void basic.refetch()}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button></section>}<section className={studio.notice}><LockKeyhole className="text-primary"/><h2 className="font-bold">{pickLocaleText(locale,'التحليلات المتقدمة وتحميل التقدم من مزايا Premium','Advanced analytics and progress downloads are Premium features','Uitgebreide analyses en voortgangsdownloads zijn Premium-functies')}</h2><LockedPremiumDialog><button type="button" className="mw-button-standard mw-button-secondary border px-4 py-2">{pickLocaleText(locale,'عرض مزايا Premium','Explore Premium','Bekijk Premium')}</button></LockedPremiumDialog></section></>:
    failure?<section role="alert" className={studio.notice}><p>{pickLocaleText(locale,'تعذّر تحميل رحلتك. تقدمك محفوظ.','Could not load your journey. Your progress is saved.','Kan je leertraject niet laden. Je voortgang blijft bewaard.')}</p><button className="inline-flex items-center gap-2 font-semibold text-primary" onClick={()=>{void selection.refetch();if(selectedGrade)void grade.refetch();else if(legacy)void advanced.refetch();}}><RefreshCw size={16}/>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button></section>:
    waiting||!j?<MathWorldSkeleton kind="report" count={3}/>:
    model?<JourneyBody model={model} locale={locale} actions={exportActions} trackId={selectedGrade?.trackId} stageId={scopeReady?j?.StageId??undefined:undefined} presentation={journeyPresentation(j,selectedGrade?.stageId,selectedGrade?.trackId)}/>:
    <section className={studio.notice}><p>{pickLocaleText(locale,'اختر صفك أو مستواك لبدء رحلتك.','Choose your grade or level to start your journey.','Kies je leerjaar of niveau om je leertraject te starten.')}</p><Link className="text-primary underline" href="/dashboard/categories">{pickLocaleText(locale,'استكشف الرياضيات','Explore mathematics','Ontdek wiskunde')}</Link></section>}
  </main>;
}

function JourneyBody({model:m,locale,basic=false,actions,trackId,stageId,presentation='standard'}:{model:JourneyModel;locale:string;basic?:boolean;actions?:ReactNode;trackId?:number|null;stageId?:number;presentation?:StudentPresentation}){
  const ar=locale==='ar';
  const early=presentation==='early';
  const professional=presentation==='professional'||presentation==='independent';
  const continueLabel=pickLocaleText(locale,'استمر','Continue','Doorgaan');
  const progress=ratio(m.solved,m.total);
  const allDone=m.total!==undefined&&m.total>0&&m.solved>=m.total;
  // A recommendation is a practice continuation, not a curriculum/mastery claim.
  const available=m.topics.filter(t=>t.id>0&&(basic?t.locked===false:t.locked!==true)&&typeof t.total==='number'&&t.total>0&&t.solved<t.total);
  const completed=(t:Topic|undefined)=>!!t&&typeof t.total==='number'&&t.total>0&&t.solved>=t.total;
  // The API already orders categories by published Category.Order. Preserve it.
  const sequenceNext=available[0];
  const resumed=available.find(t=>t.attempts>0||t.solved>0);
  const next=resumed??sequenceNext;
  const topicHref=(id:number)=>Number.isSafeInteger(id)&&id>0?(trackId&&trackId>0?`/dashboard/categories/${trackId}/${id}`:stageId&&stageId>0?`/dashboard/problems?stageId=${stageId}&categoryId=${id}`:null):null;
  const nextHref=next?topicHref(next.id):null;
  return <div data-current-grade-report={basic?undefined:true} data-basic-journey={basic?true:undefined} data-journey-presentation={presentation} className={studio.journey}>
    <section className={studio.journeySummary} data-journey-summary>
      <div className={studio.summaryCopy}><h2>{m.name}</h2>
        <div className={studio.progressCopy}><span className={studio.solvedGroup}><strong data-journey-solved><bdi dir="ltr" className={studio.ratio}>{m.total!==undefined?`${m.solved} / ${m.total}`:String(m.solved)}</bdi></strong><span>{pickLocaleText(locale,'مسألة منجزة','problems solved','opgaven opgelost')}</span></span>{progress!==null&&<span data-journey-percent className={studio.summaryPercent}><bdi dir="ltr">{progress.toFixed(1)}%</bdi></span>}</div>
        {progress!==null&&<div className={studio.progressTrack} role="progressbar" aria-label={pickLocaleText(locale,'تقدم الرحلة','Journey progress','Voortgang leertraject')} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><span style={{width:progress+'%'}}/></div>}
      </div><div className={studio.summaryArt}><StudentMathScene scene="journey" progress={progress} fallback={<svg viewBox="0 0 260 240" aria-hidden="true">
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
      </svg>}/></div>
    <div className={studio.highlights} data-grade-metrics={basic?undefined:true} style={basic?{gridTemplateColumns:"1fr"}:undefined}>
      {!basic&&<div><Target aria-hidden="true"/><strong><bdi dir="ltr">{percent(m.accuracy)}</bdi></strong><span>{pickLocaleText(locale,'دقة إجاباتك','Answer accuracy','Nauwkeurigheid')}</span></div>}
      <div className={studio.gold}><Star aria-hidden="true"/><strong><bdi dir="ltr">{m.points}</bdi></strong><span>{pickLocaleText(locale,'نقاطك','Your points','Jouw punten')}</span></div>
    </div>
      {actions&&<div className={studio.summaryActions}>{actions}</div>}
    </section>
    <JourneyMilestone kind="journey" ar={ar} scope={String(trackId??m.name)} complete={allDone}/>
    <section className={studio.atlas}>
      <div className={studio.atlasHeading}><Compass aria-hidden="true"/><div><h2>{early||professional?pickLocaleText(locale,'الفئات','Topics','Onderwerpen'):pickLocaleText(locale,'محطات رحلتك','Your stations','Jouw stations')}</h2></div></div>
      {m.topics.length===0?<p className="text-muted-foreground">{pickLocaleText(locale,'لا توجد محطات بعد.','No stations yet.','Nog geen stations.')}</p>:
      <div className={studio.mapHost} data-map-renderer="svg"><JourneyMapLight revision={m.topics.map(t=>[t.id,t.solved,t.total,t.locked].join(':')).join('|')+'|'+next?.id+'|'+locale}/><div className={studio.mapEndpoint} data-map-start><span className={studio.endpointIcon}><Flag size={22}/></span><span>{pickLocaleText(locale,'البداية','Start','Start')}</span></div><ul className={studio.stations} data-journey-map>{m.topics.map((t,i)=>{
        const p=ratio(t.solved,t.total);const done=t.total!==undefined&&t.total>0&&t.solved>=t.total;
        const started=t.attempts>0||t.solved>0;
        const current=t.id===next?.id;
        const accessible=(basic?t.locked===false:t.locked!==true)&&typeof t.total==='number'&&t.total>0;
        const href=accessible?topicHref(t.id):null;
        const previousComplete=done&&(i===0||completed(m.topics[i-1]));
        const nextComplete=done&&(i===m.topics.length-1?allDone:completed(m.topics[i+1]));
        const x=i%2===0?36:64;
        const incoming=`M50 0 C50 15 ${x} 20 ${x} 32`;
        const outgoing=`M${x} 68 C${x} 80 50 85 50 100`;
        const worldContent=<><div className={studio.stationMark}><div className={studio.worldPlatform}><JourneyWorld categoryId={t.id} current={current} complete={done} locked={t.locked===true} progress={p}/></div>{href&&current&&<span data-journey-continue-label className={studio.stationAction} aria-hidden="true"><Play size={16} fill="currentColor" aria-hidden="true"/>{continueLabel}</span>}</div>
          <div className={studio.stationText}>{current?<span className={studio.stationIndex}>{pickLocaleText(locale,'أنت هنا','You are here','Je bent hier')}</span>:presentation==='discovery'?<span className={studio.stationIndex}>{pickLocaleText(locale,'محطة','Station','Station')} <bdi dir="ltr">{i+1}</bdi></span>:null}<h3>{t.name}</h3>{(t.locked===true||basic&&t.locked===undefined||done)&&<span>{t.locked===true?'Premium':basic&&t.locked===undefined?pickLocaleText(locale,'الصلاحية غير مؤكدة','Access unverified','Toegang niet geverifieerd'):pickLocaleText(locale,'أحسنت، اكتملت!','Completed!','Voltooid!')}</span>}
            <strong><bdi dir="ltr" className={studio.ratio}>{t.total!==undefined?`${t.solved} / ${t.total}`:String(t.solved)}</bdi> <small>{pickLocaleText(locale,'مسألة','solved','opgelost')}</small></strong>{typeof t.mastered==='number'&&Number.isFinite(t.mastered)&&t.mastered>=0&&t.total!==undefined&&t.mastered<=t.total&&t.mastered!==t.solved&&<small data-recorded-mastery className={studio.worldMastery}>{pickLocaleText(locale,'إتقان','Mastered','Beheerst')}: <bdi dir="ltr">{t.mastered}</bdi></small>}</div></>;
        return <li className={studio.station} data-journey-station data-journey-recommendation={current?true:undefined} key={t.id} data-complete={done} data-started={started} data-locked={t.locked||undefined} data-current={current||undefined} id={current?'journey-current':undefined}>
          <svg data-map-rail className={studio.mapRail} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {[{d:incoming,done:previousComplete},{d:outgoing,done:nextComplete}].map(({d,done},index)=><g key={index}>
              <path d={d} className={studio.roadEdge} vectorEffect="non-scaling-stroke"/>
              <path d={d} data-traversed={done} className={studio.roadSurface} vectorEffect="non-scaling-stroke"/>
              {!done&&<path d={d} className={studio.roadCenter} vectorEffect="non-scaling-stroke"/>}
            </g>)}
          </svg>
          {href?<Link href={href} className={studio.worldEntry} data-world-entry aria-label={(current?continueLabel:pickLocaleText(locale,'استكشف المحطة','Explore station','Station verkennen'))+': '+t.name+' · '+t.solved+' / '+(t.total??'—')}>{worldContent}</Link>:<div className={studio.worldEntry}>{worldContent}</div>}
        </li>
      })}</ul><div className={studio.mapEndpoint} data-map-finish data-complete={allDone}><span className={studio.endpointIcon}><Flag size={22}/></span><span>{pickLocaleText(locale,'إنجاز الرحلة','Journey goal','Einddoel')}</span></div></div>}
    </section>


    {(!nextHref||allDone)&&<div className={studio.next}><div><h2>{pickLocaleText(locale,'استكشف المزيد','Explore more','Meer ontdekken')}</h2><p>{pickLocaleText(locale,'اختر فئة وتدرّب.','Choose a topic to practise.','Kies een onderwerp om te oefenen.')}</p></div><Link href="/dashboard/categories" className="mw-button-standard mw-button-primary px-4 py-3 font-semibold">{pickLocaleText(locale,'استكشف الفئات','Explore topics','Onderwerpen verkennen')}</Link></div>}
    <details className={studio.info}><summary>{pickLocaleText(locale,'عن أرقام رحلتي','About your progress','Over je voortgang')}</summary><p>{basic?pickLocaleText(locale,'تقدمك الأساسي حسب الفئات في مرحلتك.','Your basic progress across topics in your stage.','Je basisvoortgang per onderwerp in je niveau.'):m.permanent?pickLocaleText(locale,'المسائل والنقاط إنجازات دائمة.','Solved problems and points reflect permanent achievements.','Opgeloste opgaven en punten zijn blijvende prestaties.'):pickLocaleText(locale,'الإنجاز يعكس دورة التدريب الحالية، والنقاط والدقة من سجل المحاولات.','Completion reflects current practice; points and accuracy reflect recorded history.','De voltooiing weerspiegelt de huidige oefencyclus; punten en nauwkeurigheid komen uit je pogingsgeschiedenis.')}{m.shared&&pickLocaleText(locale,' يتضمن التدريب المشترك للمرحلة ضمن مسائل صفك. المحاولات المشتركة لا تُنسب حصراً إلى الصف.',' Includes shared stage practice filtered to your grade. Shared attempts are not exclusively grade-attributed.',' Inclusief gedeelde niveau-oefeningen gefilterd op jouw leerjaar. Gedeelde pogingen worden niet uitsluitend aan het leerjaar toegeschreven.')}</p><p>{pickLocaleText(locale,'ترتيب المحطات يتبع ترتيب الفئات المنشورة. إكمال مسائل المحطة لا يعني بالضرورة إتقان جميع مهاراتها.','Stations follow the published topic order. Solving all station problems does not necessarily mean every skill is mastered.','Stations volgen de gepubliceerde onderwerpvolgorde. Alle opgaven van een station oplossen betekent niet automatisch dat alle vaardigheden volledig beheerst zijn.')}</p></details>
  </div>;
}

/** Existing basic journey functions, not a second report or a Premium challenge. */
function BasicJourneyActions({data,locale}:{data:LearningJourney;locale:string}){
  const available=data.Categories.filter(c=>c.IsLocked===false&&c.TotalProblems>0);
  const review=available.some(c=>c.AttemptedProblems>c.SolvedProblems);
  const practice=useGetDailyChallengeQuery(data.StageId,{refetchOnMountOrArgChange:30,refetchOnFocus:true});
  // The endpoint remains authoritative for availability; no Premium access is bypassed.
  const optional=!practice.isError&&practice.currentData?.StageId===data.StageId?practice.currentData.Problems.filter(p=>available.some(c=>c.CategoryId===p.CategoryId)):[];
  if(!review&&optional.length===0)return null;
  return <section data-basic-journey-actions className={studio.notice}>
    {review&&<Link href="/dashboard/error-notebook" className="font-semibold text-primary underline">{pickLocaleText(locale,'راجع دفتر الأخطاء','Review your error notebook','Bekijk je foutennotitieboek')}</Link>}
    {optional.length>0&&<><h2 className="font-bold">{pickLocaleText(locale,'اقتراحات للممارسة','Optional practice suggestions','Vrijblijvende oefensuggesties')}</h2><p className="text-sm text-muted-foreground">{pickLocaleText(locale,'من فئاتك المفتوحة، وليست تحدي Premium.','From your unlocked topics, separate from the Premium challenge.','Uit je ontgrendelde onderwerpen, los van de Premium-uitdaging.')}</p><ul className="space-y-2">{optional.map(p=><li key={p.Id}><Link href={'/dashboard/problems/'+p.Id} className="font-semibold text-primary underline"><ProblemTitle text={pickLocalizedField(locale,{ar:p.TitleAr,en:p.TitleEn,nl:p.TitleNl})}/></Link>{p.IsSolved&&<span className="ms-2 text-sm text-muted-foreground">{pickLocaleText(locale,'تم الحل','Solved','Opgelost')}</span>}</li>)}</ul></>}
  </section>;
}
