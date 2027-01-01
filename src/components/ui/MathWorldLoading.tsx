'use client';

import { useLocale } from 'next-intl';
import { pickLocaleText } from '@/i18n/text';
function GeometricLoader({size}:{size:number}) {
  return <svg data-geometric-loader aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 64 64" fill="none" className="shrink-0 text-primary">
    <path d="M32 3 61 32 32 61 3 32Z" stroke="currentColor" strokeOpacity=".22"/>
    <path d="M10 32H54M32 10V54" stroke="currentColor" strokeOpacity=".24"/>
    <g className="mw-loader-orbit"><path d="M32 8 56 32 32 56 8 32Z" stroke="#5c24ff" strokeWidth="2.5" strokeDasharray="42 94" strokeLinecap="round"/><path d="M32 56 8 32 32 8 56 32Z" stroke="#ff2399" strokeWidth="2.5" strokeDasharray="42 94" strokeLinecap="round"/></g>
    <path d="M22 22H42V42H22Z" stroke="currentColor" strokeWidth="2"/><path d="m22 42 20-20" stroke="currentColor" strokeWidth="1.5"/><circle cx="32" cy="32" r="2.5" fill="#ff2399"/>
  </svg>;
}

type Props = {
  message?: string;
  mode?: 'load' | 'search' | 'filter' | 'tab';
  inline?: boolean;
  compact?: boolean;
  skeleton?: boolean;
  className?: string;
};

/**
 * One accessible loading identity across public, student and admin routes.
 * Uses a lightweight mathematical coordinate glyph, without the brand logo.
 * Never inserts placeholder values, progress metrics or account details.
 */
export function MathWorldLoading({
  message,
  compact = false,
  mode = 'load',
  inline = false,
  skeleton = false,
  className = '',
}: Props) {
  const locale = useLocale();

  const copy = message ?? ({
    load: pickLocaleText(locale, 'جارٍ تحميل البيانات…', 'Loading data…', 'Gegevens laden…'),
    search: pickLocaleText(locale, 'جارٍ البحث…', 'Searching…', 'Zoeken…'),
    filter: pickLocaleText(locale, 'جارٍ تصفية النتائج…', 'Filtering results…', 'Resultaten filteren…'),
    tab: pickLocaleText(locale, 'جارٍ تحميل القسم…', 'Loading section…', 'Onderdeel laden…'),
  }[mode]);
  if(inline)return <span role="status" aria-live="polite" aria-busy="true" className="inline-flex items-center gap-2 text-xs font-medium text-primary"><GeometricLoader size={24}/>{copy}</span>;
  return (
    <div role="status" aria-live="polite" aria-busy="true"
      aria-label={copy}
      className={`flex w-full flex-col items-center justify-center gap-4 px-5 text-center ${compact ? 'min-h-36 py-5' : 'min-h-[240px] py-9'} ${className}`}>
      <GeometricLoader size={compact?64:88}/>
      <p className="text-sm font-medium text-muted-foreground">{copy}</p>
      {skeleton && (
        <div aria-hidden="true" className="mt-3 grid w-full max-w-5xl atlas-skeleton grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-24 atlas-surface border border-border/60 bg-card/65 p-4">
              <div className="h-3 w-3/5 rounded bg-primary/10" />
              <div className="mt-5 h-7 w-2/5 rounded bg-primary/15" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Layout-preserving skeletons for the first load of known content. */
export function MathWorldSkeleton({kind='cards',count=6}:{kind?:'cards'|'table'|'dashboard'|'certificate'|'exam'|'problem'|'notebook'|'report'|'stage';count?:number}) {
  const locale=useLocale();
  const loadingContent=pickLocaleText(locale,'جارٍ تحميل المحتوى','Loading content','Inhoud laden');
  const shape='rounded bg-muted/80';
  if(kind==='stage')return <div role="status" aria-busy="true" aria-label={pickLocaleText(locale,'جارٍ تحميل المراحل','Loading stages','Niveaus laden')} className="mx-auto grid max-w-7xl grid-cols-2 gap-3 pb-20 sm:gap-5 lg:gap-8 xl:grid-cols-4 atlas-skeleton">
    {Array.from({length:count},(_,i)=><div key={i} aria-hidden="true" className="space-y-4 atlas-surface border bg-card p-4 sm:p-6"><div className={shape+' mx-auto h-16 w-16 rounded-2xl'}/><div className={shape+' mx-auto h-5 w-3/4'}/><div className={shape+' h-4 w-full'}/><div className={shape+' h-4 w-2/3'}/><div className={shape+' h-11 w-full'}/></div>)}
  </div>;
  if(kind==='report')return <div role="status" aria-busy="true" aria-label={pickLocaleText(locale,'جارٍ إعداد التقرير','Preparing report','Rapport voorbereiden')} className="space-y-4 atlas-skeleton">
    <div aria-hidden="true" className="space-y-3 atlas-surface border bg-card p-5"><div className={shape+' h-6 w-1/2'}/><div className={shape+' h-4 w-2/3'}/><div className={shape+' h-2 w-full'}/></div>
    <div aria-hidden="true" className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({length:count},(_,i)=><div key={i} className="space-y-3 atlas-surface border bg-card p-4"><div className={shape+' h-6 w-6'}/><div className={shape+' h-7 w-1/2'}/><div className={shape+' h-3 w-3/4'}/></div>)}</div>
    <div aria-hidden="true" className="space-y-4 atlas-surface border bg-card p-5"><div className={shape+' h-5 w-1/3'}/><div className={shape+' h-56 w-full'}/></div>
  </div>;
  if(kind==='problem'||kind==='notebook')return <div role="status" aria-busy="true" aria-label={loadingContent} className={kind==='notebook'?'grid gap-4 md:grid-cols-2 atlas-skeleton':'space-y-4 atlas-skeleton'}>
    {Array.from({length:count},(_,i)=><div key={i} aria-hidden="true" className="space-y-3 atlas-surface border bg-card p-4">
      <div className="flex items-start gap-3"><div className={shape+' h-9 w-9 shrink-0'}/><div className="flex-1 space-y-2"><div className={shape+' h-5 w-3/4'}/><div className={shape+' h-4 w-1/2'}/></div></div>
      <div className="flex gap-2"><div className={shape+' h-6 w-20'}/><div className={shape+' h-6 w-24'}/></div>
      {kind==='notebook'&&<><div className={shape+' h-4 w-full'}/><div className={shape+' h-4 w-2/3'}/></>}
      <div className="flex justify-between gap-2 border-t pt-3"><div className={shape+' h-5 w-12'}/><div className={shape+' h-5 w-24'}/></div>
    </div>)}
  </div>;
  if(kind==='certificate'||kind==='exam')return <div role="status" aria-busy="true" aria-label={loadingContent} className="w-full space-y-3 atlas-skeleton">
    {Array.from({length:count},(_,i)=><div key={i} aria-hidden="true" className={kind==='certificate'?'space-y-3 atlas-surface border bg-card p-4':'flex flex-wrap items-center justify-between gap-3 atlas-surface border bg-card p-3'}>
      <div className="flex min-w-0 flex-1 items-center gap-3">{kind==='certificate'&&<div className={shape+' h-7 w-7 shrink-0'}/>}<div className="flex-1 space-y-2"><div className={shape+' h-5 w-3/4'}/><div className={shape+' h-4 w-1/2'}/></div></div>
      {kind==='certificate'&&<div className={shape+' h-4 w-2/3'}/>}
      <div className="flex flex-wrap gap-2"><div className={shape+' h-11 w-32'}/>{kind==='exam'&&<div className={shape+' h-11 w-20'}/>}</div>
    </div>)}
  </div>;
  return <div role="status" aria-busy="true" aria-label={loadingContent} className="w-full space-y-4 atlas-skeleton">
    {kind==='dashboard'&&<div aria-hidden="true" className="space-y-3 atlas-surface border bg-card p-6"><div className={shape+' h-8 w-1/2'}/><div className={shape+' h-4 w-2/3'}/><div className={shape+' h-3 w-full'}/></div>}
    <div aria-hidden="true" className={kind==='table'?'divide-y overflow-hidden rounded-xl border bg-card':'grid grid-cols-2 gap-3 sm:grid-cols-3'}>
    {Array.from({length:count},(_,i)=>kind==='table'?<div key={i} className="grid grid-cols-[1fr_4fr_2fr_1fr] items-center gap-3 p-4"><div className={shape+' h-4 w-10'}/><div className={shape+' h-4 w-4/5'}/><div className={shape+' h-6 w-20 max-w-full'}/><div className={shape+' h-7 w-full'}/></div>:<div key={i} className="space-y-3 atlas-surface border bg-card p-4"><div className={shape+' h-10 w-10'}/><div className={shape+' h-5 w-3/4'}/><div className={shape+' h-3 w-full'}/><div className={shape+' h-3 w-2/3'}/></div>)}
    </div>
  </div>;
}
