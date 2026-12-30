'use client';
import { MathWorldSkeleton } from '@/components/ui/MathWorldLoading';
import {WorkspacePageHeader} from '@/components/ui/WorkspacePageHeader';

import { useMemo } from 'react';
import {useFileProgress} from '@/components/ui/useFileProgress';
import { useLocale } from 'next-intl';
import { useSelector } from 'react-redux';
import { BarChart3, Download, Printer, LockKeyhole } from 'lucide-react';
import { LockedPremiumDialog } from '@/components/premium/LockedPremiumDialog';
import { Link } from '@/i18n/routing';
import { getIntlLocale, pickLocaleText } from '@/i18n/text';
import type { RootState } from '@/store';
import { useGetPremiumProgressReportQuery } from '@/store/api/usersApi';

const formatCell = (value: string | number) => {
  const text = String(value);
  const safe = /^[\s]*[=+@-]/.test(text) ? "'" + text : text;
  return '"' + safe.replace(/"/g, '""') + '"';
};

export default function PremiumProgressReportPage() {
  const locale = useLocale();
  const ar = locale === 'ar';
  const fileProgress=useFileProgress();
  const user = useSelector((state: RootState) => state.auth.user);
  const premium = user?.SubscriptionType?.toLowerCase() === 'premium';
  const stageId = user?.CurrentStageId ?? null;
  const activeStage = stageId ?? undefined;
  const { data, isLoading, error, refetch } =
    useGetPremiumProgressReportQuery(activeStage, {
      skip: !premium || !activeStage,
      refetchOnMountOrArgChange: true,
    });
  const isForbidden = !!error && typeof error === 'object' &&
    'status' in error && error.status === 403;
  const nf = useMemo(() => new Intl.NumberFormat(getIntlLocale(locale)), [locale]);

  const downloadCsv = () => {
    if (!data) return;
    void fileProgress.run(async()=>{
    const lines: (string | number)[][] = [
      locale === 'nl'
        ? ['Onderwerp', 'Totaal opgaven', 'Geprobeerd', 'Opgelost', 'Eerste poging goed', 'Beheerst', 'Voltooiing %', 'Punten']
        : ar
          ? ['الفئة','إجمالي المسائل','المسائل المجرّبة','المحلولة','صحيحة من أول محاولة','متقنة','نسبة الإنجاز','النقاط']
          : ['Category', 'Total problems', 'Attempted', 'Solved', 'First try correct', 'Mastered', 'Completion %', 'Awarded points'],
      ...data.Categories.map(row => [
        row.Name, row.TotalProblems, row.AttemptedProblems, row.SolvedProblems,
        row.FirstTryCorrect, row.MasteredProblems, row.CompletionPercent,
        row.OfficialPoints,
      ]),
    ];
    const csv = '\uFEFF' + lines.map(row => row.map(formatCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mathsuper-stage-${data.StageId}-report.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),60_000);
    });
  };

  return (
    <main className="container mx-auto max-w-5xl space-y-6 px-4 py-8 md:px-8 print:max-w-none print:px-0 print:py-0 print:text-black">{fileProgress.modal}
      
      <header>
        <WorkspacePageHeader title={pickLocaleText(locale,'تقرير التقدم','Progress report','Voortgangsrapport')} icon={BarChart3}/>
        
      </header>

      {!premium ? (
        <section className="math-card rounded-2xl border border-border p-6">
          <LockKeyhole className="mb-3 h-8 w-8 text-primary" aria-hidden="true" />
          <h2 className="font-bold">{pickLocaleText(locale, 'هذه الميزة لمشتركي Premium', 'Premium members only', 'Alleen voor Premium-leden')}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {pickLocaleText(locale, 'تقدر تكمل حل المسائل المتاحة لك بدون حد يومي.',
              'You can continue solving available problems with no daily limit.',
              'Je kunt de beschikbare opgaven blijven oplossen zonder daglimiet.')}
          </p>
          <LockedPremiumDialog>
            <button type="button" className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-primary/30 px-4 py-2 text-sm font-semibold text-primary">
              {pickLocaleText(locale, 'عرض مميزات الحساب', 'Compare account benefits', 'Accountvoordelen vergelijken')}
            </button>
          </LockedPremiumDialog>
        </section>
      ) : !activeStage ? (
        <section className="math-card rounded-2xl border border-border p-6">
          <h2 className="font-bold">
            {pickLocaleText(locale, 'اختر مرحلتك التعليمية لعرض التقرير', 'Choose a learning stage to view your report', 'Kies een onderwijsniveau om je rapport te bekijken')}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {pickLocaleText(locale, 'تقدمك السابق محفوظ، بس لازم تختار المرحلة اللي بدك تشوف تقريرها.',
              'Your past work is preserved. Select a stage to see its report.',
              'Je eerdere werk blijft bewaard. Selecteer een niveau om het rapport te zien.')}
          </p>
          <Link href="/learning-stage"
            className="mt-4 inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">
            {pickLocaleText(locale, 'اختيار المرحلة', 'Choose stage', 'Niveau kiezen')}
          </Link>
        </section>
      ) : (
        <>
          {isForbidden && (
            <p role="alert" className="rounded-xl border border-destructive/30 bg-card p-5">
              {pickLocaleText(locale, 'صلاحية Premium تغيّرت. حدّث ملف حسابك أو راجع الإدارة.',
                'Your Premium access has changed. Refresh your account or contact an admin.',
                'Je Premium-toegang is gewijzigd. Vernieuw je account of neem contact op met een beheerder.')}
            </p>
          )}
          {error && !isForbidden && (
            <div role="alert" className="rounded-xl border border-destructive/30 bg-card p-5">
              <p>{pickLocaleText(locale, 'تعذر تحميل التقرير حالياً.', 'The report could not be loaded.', 'Het rapport kan momenteel niet worden geladen.')}</p>
              <button type="button" onClick={() => void refetch()} className="mt-2 text-primary underline">
                {pickLocaleText(locale, 'إعادة المحاولة', 'Retry', 'Opnieuw proberen')}
              </button>
            </div>
          )}
          {isLoading && !data && (
            <MathWorldSkeleton kind="report" count={4}/>
          )}
          {data && !error && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">{data.StageName}</h2>
                  <p className="text-sm text-muted-foreground">{pickLocaleText(locale,'الصف أو المساق الحالي','Current grade or course','Huidig leerjaar of huidige cursus')}</p>
                </div>
                <div className="flex flex-wrap gap-2 print:hidden">
                  <button type="button" onClick={() => window.print()}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#475569] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#334155] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
                    <Printer className="h-4 w-4" aria-hidden />
                    {pickLocaleText(locale, 'طباعة أو حفظ PDF', 'Print / Save as PDF', 'Afdrukken / Opslaan als PDF')}
                  </button>
                  
                  <button type="button" onClick={downloadCsv} disabled={fileProgress.busy}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#217346] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#195b38] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
                    <Download className="h-4 w-4" aria-hidden />
                    {pickLocaleText(locale, 'تصدير CSV لـExcel', 'Export CSV for Excel', 'CSV exporteren voor Excel')}
                  </button>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: pickLocaleText(locale, 'نسبة الإنجاز', 'Completion', 'Voltooiing'), value: `${data.CompletionPercent}%` },
                  { label: pickLocaleText(locale, 'المسائل المحلولة', 'Solved', 'Opgelost'), value: `${nf.format(data.SolvedProblems)}/${nf.format(data.TotalProblems)}` },
                  { label: pickLocaleText(locale, 'صحيحة من أول مرة', 'First-try correct', 'Eerste poging goed'), value: nf.format(data.FirstTryCorrect) },
                  { label: pickLocaleText(locale, 'نقاط مكتسبة', 'Awarded points', 'Toegekende punten'), value: nf.format(data.OfficialPoints) },
                ].map(item => (
                  <div key={item.label} className="math-card rounded-2xl border border-border p-5">
                    <p className="text-sm text-muted-foreground">{item.label}</p>
                    <strong className="mt-2 block text-2xl font-bold">{item.value}</strong>
                  </div>
                ))}
              </div>
              <section className="math-card rounded-2xl border border-border p-5">
                <h2 className="mb-4 text-lg font-bold">
                  {pickLocaleText(locale, 'التقدم في كل فئة', 'Progress by category', 'Voortgang per onderwerp')}
                </h2>
                {data.Categories.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    {pickLocaleText(locale, 'لا توجد فئات في هذه المرحلة بعد.', 'No categories in this stage yet.', 'Er zijn nog geen onderwerpen in dit niveau.')}
                  </p>
                )}
                <div className="space-y-4">
                  {data.Categories.map(category => (
                    <article key={category.CategoryId}>
                      <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
                        <h3 className="font-semibold">{category.Name}</h3>
                        <span className="tabular-nums text-muted-foreground">
                          {nf.format(category.SolvedProblems)}/{nf.format(category.TotalProblems)}
                          {' · '}{category.CompletionPercent}%
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted"
                        role="progressbar" aria-valuenow={category.CompletionPercent}
                        aria-valuemin={0} aria-valuemax={100}>
                        <div className="h-full rounded-full bg-primary"
                          style={{ width: `${Math.max(0, Math.min(100, category.CompletionPercent))}%` }} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {pickLocaleText(locale, 'متقنة', 'Mastered', 'Beheerst')}: {nf.format(category.MasteredProblems)}
                        {' · '}{pickLocaleText(locale, 'نقاط', 'Points', 'Punten')}: {nf.format(category.OfficialPoints)}
                      </p>
                    </article>
                  ))}
                </div>
              </section>
              <p className="text-xs text-muted-foreground print:hidden">
                {pickLocaleText(
                  locale,
                  'التصدير الحالي CSV متوافق مع Excel. ملفات XLSX وPDF الأصلية ضمن المرحلة التالية.',
                  'Current export is Excel-compatible CSV. Native XLSX and PDF are planned separately.',
                  'De huidige export is een Excel-compatibel CSV-bestand. Native XLSX en PDF worden apart gepland.'
                )}
              </p>
            </>
          )}
        </>
      )}
    </main>
  );
}
