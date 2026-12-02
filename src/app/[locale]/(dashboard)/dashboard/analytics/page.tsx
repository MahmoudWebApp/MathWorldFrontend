'use client';
import studio from './AnalyticsStudio.module.css';
import {useFileProgress} from '@/components/ui/useFileProgress';
import { ProblemTitle } from '@/components/problems/ProblemTitle';
import {WorkspacePageHeader} from '@/components/ui/WorkspacePageHeader';

import { useLocale } from 'next-intl';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '@/store';
import { skipToken } from '@reduxjs/toolkit/query';
import { BarChart3, FileDown, FileSpreadsheet, FileText, LockKeyhole, Printer, RefreshCw } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { LockedPremiumDialog } from '@/components/premium/LockedPremiumDialog';
import { MathWorldLoading, MathWorldSkeleton } from '@/components/ui/MathWorldLoading';
import {
  useGetStudentEntitlementQuery,
  useGetLearningJourneyQuery,
  type AnalyticsFilter,
  type CurrentGradeReport,
  useGetCurrentGradeReportQuery,
  useExportCurrentGradeReportMutation,
  useGetPremiumAnalyticsQuery,
  useExportPremiumAnalyticsXlsxMutation,
  useExportPremiumAnalyticsPdfMutation,
} from '@/store/api/usersApi';

function formatReportDate(value: string, locale: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date);
}

export default function PremiumAnalyticsPage() {
  const locale = useLocale();
  const ar = locale === 'ar';
  // Export language must never alter the language or direction of this page.
  const reportAr = ar;
  const exportLock = useRef(false);
  const fileProgress=useFileProgress();
  const isStudent = useSelector(
    (state: { auth: { isAuthenticated: boolean; user: { Role?: string } | null } }) =>
      state.auth.isAuthenticated && state.auth.user?.Role === 'Student',
  );
  const actor=useSelector((state:RootState)=>state.auth.user);
  const { data: entitlement, isLoading: loadingEntitlement, isFetching: fetchingEntitlement, isError: entitlementError,
    refetch: refetchEntitlement } = useGetStudentEntitlementQuery(undefined, { skip: !isStudent });
  const premium = entitlement?.IsPremium === true;
  const journey=useGetLearningJourneyQuery(undefined,{skip:!isStudent||!premium,refetchOnMountOrArgChange:true});
  const j=journey.currentData;
  const canFilter=j?.LearningSessionsEnabled===true;
  const [reportView,setReportView]=useState<'grade'|'advanced'>('grade');
  const selectedGrade=actor&&j&&!journey.isError&&j.TrackId&&j.TrackId>0&&j.StageId===actor.CurrentStageId
    ?{userId:actor.Id,stageId:j.StageId,trackId:j.TrackId}:null;
  const showGrade=Boolean(selectedGrade)&&reportView==='grade';
  const grade=useGetCurrentGradeReportQuery(isStudent&&premium&&showGrade&&selectedGrade?selectedGrade:skipToken,{refetchOnMountOrArgChange:30});
  const [exportGrade,{isLoading:exportingGrade}]=useExportCurrentGradeReportMutation();
  const scopeKey=isStudent&&premium&&actor&&selectedGrade&&showGrade&&!grade.isError
    ?[actor.Id,selectedGrade.stageId,selectedGrade.trackId].join(':'):null;
  const activeExportScope=useRef<string|null>(null);
  useEffect(()=>{activeExportScope.current=scopeKey;return()=>{activeExportScope.current=null;};},[scopeKey]);
  const [scope,setScope]=useState('track');
  const [days,setDays]=useState(0);
  const validCategory=scope.startsWith('category:')&&j?.Categories.some(c=>String(c.CategoryId)===scope.slice(9));
  const filters:AnalyticsFilter=canFilter&&j?{stageId:j.StageId,...(j.TrackId?{trackId:j.TrackId}:{}),...(validCategory?{categoryId:Number(scope.slice(9))}:{}),...(days?{days}:{})}:{};
  const [exportXlsx, { isLoading: exportingXlsx }] =
    useExportPremiumAnalyticsXlsxMutation();
  const [exportPdf, { isLoading: exportingPdf }] =
    useExportPremiumAnalyticsPdfMutation();
  const [downloadError, setDownloadError] = useState(false);
  const [preparingExport, setPreparingExport] = useState(false);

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
    const blob = showGrade&&selectedGrade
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
    const blob = showGrade&&selectedGrade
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
    if (exportLock.current || (showGrade&&(!scopeKey||!grade.currentData||grade.isError))) return;
    const requestedScope=showGrade?scopeKey:null;
    exportLock.current = true;
    const language = ar ? 'ar' : 'en';
    setPreparingExport(true);
    setDownloadError(false);
    await fileProgress.run(async () => {
      if (action === 'excel') {
        const blob = await getExcelBlob(language);
        if(showGrade&&activeExportScope.current!==requestedScope)throw new Error('Report scope changed');
        saveReportFile(blob, showGrade?`mathsuper-grade-${selectedGrade?.trackId}-${language}.xlsx`:`mathsuper-premium-analytics-${language}.xlsx`);
      } else {
        const blob = await getPdfBlob(language);
        if(showGrade&&activeExportScope.current!==requestedScope)throw new Error('Report scope changed');
        if (action === 'print') await printPdfBlob(blob);
        else saveReportFile(blob, showGrade?`mathsuper-grade-${selectedGrade?.trackId}-${language}.pdf`:`mathsuper-premium-analytics-${language}.pdf`);
      }
    }, action === 'print');
    {
      exportLock.current = false;
      setPreparingExport(false);
    }
  };

  const { currentData: report, isLoading, isFetching, isError, refetch } = useGetPremiumAnalyticsQuery(canFilter?filters:undefined, {
    skip: !isStudent || !premium || showGrade || (!j&&!journey.isError),
    refetchOnMountOrArgChange: 30,
  });

  const tiles = report ? [
    { label: reportAr ? 'المسائل المحلولة' : 'Unique solved', value: report.TotalProblems===undefined?report.SolvedProblems:`${report.SolvedProblems} / ${report.TotalProblems}` },
     { label: reportAr ? 'نسبة الإنجاز' : 'Completion', value: report.TotalProblems!==undefined&&report.TotalProblems>0?`${Math.min(100,Math.round(report.SolvedProblems/report.TotalProblems*100))}%`:'—' },
    { label: reportAr ? 'عدد المحاولات' : 'Total attempts', value: report.Attempts },
    { label: reportAr ? 'الإجابات الصحيحة' : 'Correct attempts', value: report.CorrectAttempts },
    { label: reportAr ? 'النقاط المكتسبة' : 'Earned points', value: report.AwardedPoints, gold:true },
  ] : [];
  const categoriesForChart = report
    ? [...report.Categories].sort((a, b) => b.SolvedProblems - a.SolvedProblems)
        .slice(0, 10)
    : [];
  const maxCategorySolved = Math.max(1, ...categoriesForChart.map(c => c.SolvedProblems));
  const chartStep = Math.max(1, Math.ceil(maxCategorySolved / 4));
  const chartMax = chartStep * 4;
  const chartTicks = [0, chartStep, chartStep * 2, chartStep * 3, chartMax];
  const correctness = report && report.Attempts > 0
    ? Math.round(report.CorrectAttempts / report.Attempts * 100) : null;

  const reportSwitch=selectedGrade&&premium&&isStudent?(
    <div className="premium-report-actions flex flex-wrap gap-2" role="group" aria-label={ar?'نوع التقرير':'Report type'}>
      <button type="button" data-report-view="grade" aria-pressed={showGrade} disabled={preparingExport} onClick={()=>setReportView('grade')}
        className={`mw-button-standard ${showGrade?'mw-button-primary':'mw-button-secondary'} min-h-11 border px-4 py-2 font-semibold`}>{ar?'تقرير الصف الحالي':'Current grade report'}</button>
      <button type="button" data-report-view="advanced" aria-pressed={!showGrade} disabled={preparingExport} onClick={()=>setReportView('advanced')}
        className={`mw-button-standard ${!showGrade?'mw-button-primary':'mw-button-secondary'} min-h-11 border px-4 py-2 font-semibold`}>{ar?'التحليلات المتقدمة':'Advanced analytics'}</button>
    </div>
  ):null;
  const activeGrade=showGrade&&!grade.isError?grade.currentData:undefined;
  return (
    <main dir={reportAr ? 'rtl' : 'ltr'} data-analytics-studio className={studio.workspace}>{fileProgress.modal}
      <style jsx global>{`
        @media print {
          @page { size: A4 landscape; margin: 12mm; }
          body > div header.sticky, body > div footer { display: none !important; }
          .premium-report-actions { display: none !important; }
          .premium-report-table { overflow: visible !important; }
          .premium-report-card { break-inside: avoid; box-shadow: none !important; }
          .premium-report-chart-bar { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
          .premium-report-letterhead { break-after: avoid; background: #FAF8FF !important; color: #110C1E !important; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
          .premium-report-letterhead .brand-wordmark { color: #6D28D9 !important; -webkit-text-fill-color: #6D28D9 !important; }
        }
      `}</style>
      
      <div className="flex min-w-0 flex-col items-stretch gap-3 xl:flex-row xl:items-start xl:justify-between" data-report-header>
        <div className="min-w-0 xl:flex-1">
          <WorkspacePageHeader title={reportAr?'التقارير والإحصائيات':'Reports and analytics'} icon={BarChart3}/>
          
        </div>
        {(showGrade?activeGrade:report) && (
          <div className="premium-report-actions flex min-w-0 flex-wrap items-center gap-2 xl:shrink-0" data-report-export-actions>
            <button type="button" disabled={preparingExport || exportingXlsx || exportingPdf || exportingGrade}
              onClick={() => openReportAction('excel')}
              className="inline-flex min-h-11 min-w-32 items-center justify-center gap-2 mw-button-standard mw-button-semantic bg-[#217346] hover:bg-[#195b38] px-4 py-2.5 text-sm font-semibold text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50">
              <FileSpreadsheet className="h-[18px] w-[18px]" aria-hidden="true" />
              {exportingXlsx ? (ar ? 'جارٍ التحميل…' : 'Downloading…') : (ar ? 'تحميل Excel' : 'Download Excel')}
            </button>
            <button type="button" disabled={preparingExport || exportingXlsx || exportingPdf || exportingGrade}
              onClick={() => openReportAction('pdf')}
              className="inline-flex min-h-11 min-w-32 items-center justify-center gap-2 mw-button-standard mw-button-semantic bg-[#b91c1c] hover:bg-[#991b1b] px-4 py-2.5 text-sm font-semibold text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50">
              <FileDown className="h-[18px] w-[18px]" aria-hidden="true" />
              {exportingPdf ? (ar ? 'جارٍ التحميل…' : 'Downloading…') : (ar ? 'تحميل PDF' : 'Download PDF')}
            </button>
            <button type="button" disabled={preparingExport || exportingXlsx || exportingPdf || exportingGrade}
              onClick={() => openReportAction('print')}
              className="inline-flex min-h-11 min-w-32 items-center justify-center gap-2 mw-button-standard mw-button-semantic bg-[#475569] hover:bg-[#334155] px-4 py-2.5 text-sm font-semibold text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50">
              <Printer className="h-[18px] w-[18px]" aria-hidden="true" />
              {ar ? 'طباعة' : 'Print'}
            </button>
          </div>
        )}
      </div>

      {reportSwitch}
      {!showGrade&&canFilter&&premium&&j&&<section className="premium-report-actions atlas-surface grid min-w-0 gap-3 border bg-card p-4 sm:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold">{ar?'النطاق':'Scope'}<select disabled={preparingExport} className="mw-filter-field" value={validCategory?scope:"track"} onChange={e=>setScope(e.target.value)}>
          <option value="track">{ar?'الصف أو المساق الحالي':'Current grade or course'}</option>
          
          {j.Categories.map(c=><option key={c.CategoryId} value={'category:'+c.CategoryId}>{ar?c.NameAr:c.NameEn}</option>)}
        </select></label>
        <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold">{ar?'الفترة':'Period'}<select disabled={preparingExport} className="mw-filter-field" value={days} onChange={e=>setDays(Number(e.target.value))}>
          <option value={0}>{ar?'كل الوقت':'All time'}</option>{[7,30,90,365].map(d=><option key={d} value={d}>{d} {ar?'يوم':'days'}</option>)}
        </select></label>
        <p className="text-xs text-muted-foreground sm:col-span-2">{ar?'النقاط حسب تاريخ اكتسابها؛ دفتر الأخطاء يعرض الحالة الحالية. زمن الجلسات الموجهة غير مقاس.':'Points follow their original earn date; review errors show current state. Guided-session time is not measured.'}</p>
      </section>}
      {downloadError && !preparingExport && (
        <div role="alert" className="premium-report-actions rounded-xl border border-destructive/30 p-3 text-sm text-destructive">
          {ar ? 'تعذّر تنزيل التقرير. تحقق من اشتراك Premium واتصال الإنترنت.'
            : 'Download failed. Check Premium access and your connection.'}
        </div>
      )}
      {!isStudent ? (
        <div className="premium-report-actions rounded-2xl border p-6">
          <p className="mb-3">{ar ? 'سجّل الدخول بحساب طالب لعرض التقرير.' : 'Sign in with a student account to view the report.'}</p>
          <Link href="/login" className="font-semibold text-primary underline">{ar ? 'تسجيل الدخول' : 'Sign in'}</Link>
        </div>
      ) : loadingEntitlement || (fetchingEntitlement && !entitlement) ? (
        <MathWorldSkeleton kind="report" count={4}/>
      ) : entitlementError || !entitlement ? (
        <div role="alert" className="premium-report-actions space-y-3 rounded-2xl border p-6">
          <p>{ar ? 'تعذّر التحقق من صلاحية اشتراكك.' : 'Subscription verification failed.'}</p>
          <button onClick={() => void refetchEntitlement()} className="font-semibold text-primary">
            <RefreshCw className="me-2 inline h-4 w-4" />{ar ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      ) : !premium ? (
        <div className="premium-report-actions space-y-3 rounded-2xl border border-primary/20 bg-primary/5 p-6">
          <LockKeyhole className="h-8 w-8 text-primary" />
          <h2 className="text-xl font-bold">{ar ? 'التقرير المتقدم من مزايا Premium' : 'Advanced reports require Premium'}</h2>
          <p className="text-sm text-muted-foreground">
            {ar ? 'حسابك المجاني يمكنه الاستمرار بحل مسائل غير محدودة ضمن فئتين بكل مرحلة.'
              : 'Free accounts can still solve unlimited problems in two unlocked categories per stage.'}
          </p>
          <LockedPremiumDialog>
            <button type="button" className="mw-button-standard mw-button-secondary inline-flex min-h-11 border border-primary/30 px-4 py-2 font-semibold text-primary">
              {ar ? 'عرض مزايا Premium' : 'Explore Premium'}
            </button>
          </LockedPremiumDialog>
        </div>
      ) : showGrade ? (
        activeGrade?<CurrentGradeBody report={activeGrade} ar={ar} locale={locale}/>:
        grade.isError?<div role="alert" className="space-y-3 border p-6">
          <p>{ar?'تعذّر تحميل تقرير الصف الحالي. لم يتغير تقدمك.':'Could not load the current grade report. Your progress has not changed.'}</p>
          <button type="button" className="mw-button-standard mw-button-secondary border px-4 py-2" onClick={()=>{void journey.refetch();void grade.refetch();}}>{ar?'إعادة المحاولة':'Retry'}</button>
        </div>:<MathWorldSkeleton kind="report" count={4}/>
      ) : isLoading || (isFetching&&!report) || (!j&&!journey.isError) ? (
        <MathWorldSkeleton kind="report" count={4}/>
      ) : isError || !report ? (
        <div role="alert" className="premium-report-actions space-y-3 rounded-2xl border p-6">
          <p>{ar ? 'تعذّر جلب التقرير.' : 'Could not load the report.'}</p>
          <button className="font-semibold text-primary" onClick={() => void refetch()}>
            {ar ? 'إعادة المحاولة' : 'Try again'}
          </button>
        </div>
      ) : (
        <>
          <header className={`premium-report-letterhead ${studio.letterhead}`}>
            <div className="flex flex-wrap items-center gap-3">
              <BrandLogo compact className="shrink-0" />
              <span className="text-xs text-muted-foreground">
                {reportAr ? 'منصة الرياضيات التفاعلية' : 'Interactive mathematics learning'}
              </span>
            </div>
            <div className="text-sm">
              <div className="font-bold">{reportAr ? 'تقرير التقدم الشخصي' : 'Personal progress report'}</div>
              <time className="text-xs text-muted-foreground" dateTime={report.GeneratedAtUtc}>
                {formatReportDate(report.GeneratedAtUtc, reportAr ? 'ar' : 'en')}
              </time>
            </div>
          </header>
          <div data-analytics-metrics className={studio.metrics}>
            {tiles.map((tile,index) => (
              <section className={`premium-report-card ${studio.metric}`} key={tile.label}>
                <span aria-hidden="true" dir="ltr" className={studio.metricIndex}>{String(index+1).padStart(2,"0")}</span>
                <p className="text-xs text-muted-foreground sm:text-sm">{tile.label}</p>
                <strong className={`mt-2 block break-words text-xl font-extrabold tabular-nums sm:text-3xl ${tile.gold?"text-amber-600 dark:text-yellow-300":"text-primary"}`}><bdi dir="ltr">{tile.value}</bdi></strong>
              </section>
            ))}
          </div>
          <div className={`premium-report-card ${studio.accuracy}`}>
            <div>
              <h2 className="font-bold">{reportAr ? 'دقة جميع المحاولات' : 'Overall attempt accuracy'}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {reportAr ? 'عدد الإجابات الصحيحة مقسوماً على إجمالي المحاولات.'
                  : 'Correct answers divided by all recorded attempts.'}
              </p>
            </div>
            <div className="flex min-w-[7rem] items-center gap-3">
              {correctness!==null&&<svg viewBox="0 0 48 48" className="h-14 w-14 shrink-0" aria-hidden="true">
                <circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" strokeOpacity=".13" strokeWidth="4"/>
                <circle cx="24" cy="24" r="19" fill="none" stroke="#5c24ff" strokeWidth="4" pathLength="100" strokeDasharray={`${Math.max(0,Math.min(100,correctness))} 100`} transform="rotate(-90 24 24)" className="motion-safe:transition-[stroke-dasharray] motion-safe:duration-200"/>
              </svg>}
              <strong className="text-3xl font-extrabold tabular-nums text-primary"><bdi dir="ltr">{correctness===null?'—':`${correctness}%`}</bdi></strong>
            </div>
          </div>
          {categoriesForChart.length > 0 && (
            <section className={`premium-report-card space-y-4 ${studio.sheet}`}>
              <h2 className="text-xl font-bold">{reportAr ? 'مخطط المسائل المحلولة حسب الفئة' : 'Solved questions by topic'}</h2>
              <div className="space-y-3" aria-label={reportAr ? 'مخطط عدد المسائل المحلولة في الفئات' : 'Bar chart of solved questions by topic'}>
                <div dir="ltr" className="flex justify-between text-xs tabular-nums text-muted-foreground" aria-hidden="true">
                  {chartTicks.map(tick=><span key={tick}>{tick}</span>)}
                </div>
                {categoriesForChart.map(category => (
                  <div key={category.CategoryId} className="min-w-0 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 break-words text-xs font-medium sm:text-sm">{reportAr ? category.CategoryNameAr : category.CategoryNameEn}</span>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-primary">{category.SolvedProblems}</span>
                    </div>
                    <div dir="ltr" className="premium-report-chart-bar relative h-3 overflow-hidden rounded-sm bg-primary/10" aria-hidden="true">
                      <div className="h-full rounded-sm bg-gradient-to-r from-violet-600 to-fuchsia-500 motion-safe:transition-[width] motion-safe:duration-200"
                        style={{ width: `${100 * Math.max(0,category.SolvedProblems) / chartMax}%` }} />
                      {[25,50,75].map(tick=><span key={tick} className="pointer-events-none absolute inset-y-0 border-l border-foreground/15" style={{left:`${tick}%`}}/>)}
                    </div>
                  </div>
                ))}
              </div>
              {report.Categories.length > 10 && <p className="text-xs text-muted-foreground">
                {reportAr ? 'أعلى 10 فئات حسب عدد المسائل المحلولة. التفاصيل الكاملة بالجدول.'
                  : 'Top 10 topics by solved questions. All topics are listed below.'}
              </p>}
            </section>
          )}
          <section className={`premium-report-card space-y-4 ${studio.sheet}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-xl font-bold">
                <FileText className="h-5 w-5 text-primary" />
                {reportAr ? 'التقدم حسب فئات الصف الحالي' : 'Progress by current grade category'}
              </h2>
              {formatReportDate(report.GeneratedAtUtc, reportAr ? 'ar' : 'en') && (
                <time dateTime={report.GeneratedAtUtc} className="text-xs text-muted-foreground">
                  {formatReportDate(report.GeneratedAtUtc, reportAr ? 'ar' : 'en')}
                </time>
              )}
            </div>
            {report.Categories.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {reportAr ? 'ما عندك محاولات بعد. ابدأ الحل حتى تظهر إحصائياتك.'
                  : 'No attempts recorded yet. Start solving to populate your report.'}
              </p>
            ) : (
              <div className="premium-report-table max-w-full overflow-x-auto">
                <table className="w-full min-w-[660px] border-collapse text-sm md:table-fixed md:text-xs xl:table-auto xl:text-sm">
                  <thead className="bg-muted/60 text-muted-foreground">
                    <tr>
                      <th className="p-3 md:px-2 md:break-words xl:px-3 text-start">{reportAr ? 'المرحلة' : 'Stage'}</th>
                      <th className="p-3 md:px-2 md:break-words xl:px-3 text-start">{reportAr ? 'الفئة' : 'Category'}</th>
                      <th className="p-3 md:px-2 md:break-words xl:px-3 text-end">{reportAr ? 'المحلولة' : 'Solved'}</th>
                      <th className="p-3 md:px-2 md:break-words xl:px-3 text-end">{reportAr ? 'المحاولات' : 'Attempts'}</th>
                      <th className="p-3 md:px-2 md:break-words xl:px-3 text-end">{reportAr ? 'الدقة' : 'Accuracy'}</th>
                      <th className="p-3 md:px-2 md:break-words xl:px-3 text-end">{reportAr ? 'الإتقان الحالي' : 'Current mastery'}</th>
                      <th className="p-3 md:px-2 md:break-words xl:px-3 text-end">{reportAr ? 'دفتر الأخطاء' : 'Error notebook'}</th>
                      <th className="p-3 md:px-2 md:break-words xl:px-3 text-end">{reportAr ? 'النقاط' : 'Points'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.Categories.map(category => (
                      <tr key={category.CategoryId} className="border-t">
                        <td className="p-3 md:px-2 md:break-words xl:px-3">{reportAr ? category.StageNameAr : category.StageNameEn}</td>
                        <td className="p-3 md:px-2 md:break-words xl:px-3 font-medium">{reportAr ? category.CategoryNameAr : category.CategoryNameEn}</td>
                        <td className="p-3 md:px-2 md:break-words xl:px-3 text-end tabular-nums"><bdi dir="ltr">{category.TotalProblems!==undefined?`${category.SolvedProblems} / ${category.TotalProblems}`:category.SolvedProblems}</bdi></td>
                        <td className="p-3 md:px-2 md:break-words xl:px-3 text-end tabular-nums">{category.Attempts}</td>
                        <td className="p-3 md:px-2 md:break-words xl:px-3 text-end tabular-nums">{category.Attempts?`${Math.round(category.CorrectAttempts/category.Attempts*100)}%`:'—'}</td>
                        <td className="p-3 md:px-2 md:break-words xl:px-3 text-end tabular-nums">{category.MasteredProblems===undefined?'—':<><span className={category.TotalProblems&&category.MasteredProblems>=category.TotalProblems?'text-green-600 dark:text-green-400':'text-foreground'}><bdi dir="ltr">{category.TotalProblems!==undefined?`${category.MasteredProblems} / ${category.TotalProblems}`:category.MasteredProblems}</bdi></span>{!!category.TotalProblems&&<span className="block text-xs text-muted-foreground">{Math.round(category.MasteredProblems/category.TotalProblems*100)}%</span>}</>}</td>
                        <td className="p-3 md:px-2 md:break-words xl:px-3 text-end tabular-nums">{category.ErrorNotebookProblems}</td>
                        <td className="p-3 md:px-2 md:break-words xl:px-3 text-end font-bold tabular-nums text-amber-600 dark:text-yellow-300">{category.AwardedPoints}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-xs text-muted-foreground">{reportAr?'الإتقان الحالي يستند إلى حالة المسائل المسجلة، وليس إلى دقة المحاولات فقط.':'Current mastery uses recorded problem mastery, not just attempt accuracy.'}</p>
            <p className="text-xs text-muted-foreground print:text-black">
              {reportAr ? 'حمّل التقرير بصيغة Excel أو PDF، أو اطبعه مباشرة.'
                : 'Download the Excel or PDF report, or print it directly.'}
            </p>
          </section>
          {report.RecentAttempts&&<section className="rounded-2xl border bg-card p-5 space-y-3"><h2 className="text-xl font-bold">{ar?'آخر المحاولات':'Recent attempts'}</h2>{report.RecentAttempts.length===0?<p className="text-sm text-muted-foreground">{ar?'لا توجد محاولات بعد':'No attempts yet'}</p>:report.RecentAttempts.map((attempt,index)=><div key={`${attempt.ProblemId}-${index}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3"><span className="font-medium min-w-0 break-words"><ProblemTitle text={ar?attempt.TitleAr:attempt.TitleEn}/></span><span className={attempt.IsCorrect?'text-green-600 dark:text-green-400':'text-red-600 dark:text-red-400'}>{attempt.IsCorrect?(ar?'صحيحة':'Correct'):(ar?'خاطئة':'Incorrect')}</span><time className="text-xs text-muted-foreground" dateTime={attempt.SubmittedAtUtc}>{formatReportDate(attempt.SubmittedAtUtc,locale)}</time></div>)}</section>}
        </>
      )}
      {preparingExport && <div role="status" className="premium-report-actions"><MathWorldLoading inline message={ar?'جاري تجهيز الملف…':'Preparing your file…'}/></div>}
    </main>
  );
}

function CurrentGradeBody({report,ar,locale}:{report:CurrentGradeReport;ar:boolean;locale:string}){
  const percent=(value:number|null|undefined)=>typeof value==='number'&&Number.isFinite(value)?value.toFixed(1)+'%':'—';
  const metrics=[
    {label:ar?'المسائل المحلولة':'Solved',value:`${report.Solved} / ${report.ProblemsCount}`},
    {label:ar?'نسبة الإنجاز':'Completion',value:percent(report.CompletionPercent)},
    {label:ar?'المحاولات المسجلة':'Recorded attempts',value:report.Attempts},
    {label:ar?'دقة المحاولات المسجلة':'Recorded accuracy',value:percent(report.AccuracyPercent)},
    {label:ar?'النقاط المكتسبة':'Earned points',value:report.Points,gold:true},
  ];
  return <div className="flex min-w-0 flex-col gap-6" data-current-grade-report>
    <header className={studio.letterhead}><BrandLogo compact/><div>
      <h2 className="font-bold">{ar?'تقرير الصف الحالي':'Current grade report'}</h2>
      <p className="text-sm text-muted-foreground">{ar?report.Track.NameAr:report.Track.NameEn}</p>
    </div></header>
    <div data-grade-metrics className={studio.metrics}>{metrics.map((metric,index)=><section key={metric.label} className={studio.metric}>
      <span className={studio.metricIndex} dir="ltr" aria-hidden="true">{String(index+1).padStart(2,'0')}</span>
      <p className="text-xs text-muted-foreground sm:text-sm">{metric.label}</p>
      <strong className={metric.gold?'text-amber-600 dark:text-yellow-300':'text-primary'}><bdi dir="ltr">{metric.value}</bdi></strong>
    </section>)}</div>
    <details className={studio.sheet}><summary className="cursor-pointer font-semibold">{ar?'كيف تُحسب النتائج؟':'How are results calculated?'}</summary>
      <p className="mt-3 text-sm text-muted-foreground">{report.ProgressScope==='SharedStagePracticeCycle'?
        (ar?'الإنجاز والإتقان من التدريب المشترك للمرحلة، مفلتران على مسائل الصف الحالي. الدقة والنقاط والمحاولات تشمل التدريب المشترك والجلسات المسجلة لهذا الصف، ولا تُنسب حصراً إلى الصف.':'Completion and mastery use shared stage practice filtered to current-grade problems. Accuracy, points and attempts include shared practice and recorded grade sessions, not exclusively grade-attributed history.'):
        (ar?'الإنجاز والإتقان للدورة الحالية؛ الدقة والنقاط والمحاولات للتاريخ المسجل في هذا الصف.':'Completion and mastery reflect the current cycle; accuracy, points and attempts reflect recorded history in this grade.')}</p>
    </details>
    <section className={studio.sheet}><h2 className="mb-3 font-bold">{ar?'الأداء حسب الفئة':'Performance by category'}</h2>
      {report.Categories.length===0?<p className="text-sm text-muted-foreground">{ar?'لا توجد فئات بعد.':'No categories yet.'}</p>:
      <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-sm"><thead><tr>
        {[ar?'الفئة':'Category',ar?'المحلولة':'Solved',ar?'المحاولات':'Attempts',ar?'الإتقان':'Mastery',ar?'الدقة':'Accuracy',ar?'النقاط':'Points'].map(x=><th key={x} className="p-3 text-start">{x}</th>)}
      </tr></thead><tbody>{report.Categories.map(c=><tr className="border-t" key={c.CategoryId}>
        <td className="p-3">{ar?c.NameAr:c.NameEn}</td><td className="p-3"><bdi dir="ltr">{c.Solved} / {c.ProblemsCount}</bdi></td>
        <td className="p-3">{c.Attempts}</td><td className="p-3"><bdi dir="ltr">{percent(c.MasteryPercent)}</bdi></td>
        <td className="p-3"><bdi dir="ltr">{percent(c.AccuracyPercent)}</bdi></td><td className="p-3 font-bold text-amber-600 dark:text-yellow-300">{c.Points}</td>
      </tr>)}</tbody></table></div>}
    </section>
    <section className={studio.sheet}><h2 className="mb-3 font-bold">{ar?'المحاولات الأخيرة':'Recent attempts'}</h2>
      {report.RecentAttempts.length===0?<p className="text-sm text-muted-foreground">{ar?'لا توجد محاولات مسجلة لهذا الصف.':'No recorded attempts for this grade.'}</p>:
      report.RecentAttempts.map((a,index)=><div key={`${a.ProblemId}-${index}`} className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b py-3">
        <span className="min-w-0 break-words"><ProblemTitle text={ar?a.TitleAr:a.TitleEn}/></span>
        <span className={a.IsCorrect?'text-green-600 dark:text-green-400':'text-red-600 dark:text-red-400'}>{a.IsCorrect?(ar?'صحيحة':'Correct'):(ar?'خاطئة':'Incorrect')}</span>
        <bdi className="text-amber-600 dark:text-yellow-300" dir="ltr">+{a.PointsEarned}</bdi>
        <time dateTime={a.SubmittedAtUtc} className="text-xs text-muted-foreground">{formatReportDate(a.SubmittedAtUtc,locale)}</time>
      </div>)}
    </section>
  </div>;
}
