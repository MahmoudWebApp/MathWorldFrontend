'use client';
import {StudentGridHeader} from '@/components/dashboard/StudentGridHeader';
import design from './TopicAtlas.module.css';
import {ProblemTitle} from '@/components/problems/ProblemTitle';
import {ProblemCard} from '@/components/problems/ProblemCard';
import {Pagination} from '@/components/ui/Pagination';
import { MathWorldSkeleton } from '@/components/ui/MathWorldLoading';
import { StudentCategoryLoading } from '@/components/dashboard/StudentCategoryLoading';
import {useEffect,useState} from 'react';
import {motion} from 'framer-motion';
import {BookOpen, BookOpenText, Calculator, ListChecks, LockKeyhole, RotateCcw, GraduationCap, Search, X} from 'lucide-react';
import {StageTopicArtwork} from '@/components/stages/StageTopicArtwork';
import {TopicGeometry,topicGeometryKind} from '@/components/math/TopicGeometry';
import type {CSSProperties} from 'react';
import {getStageAccent} from '@/lib/stageVisuals';
import {LockedCategoryOverlay} from '@/components/premium/LockedCategoryOverlay';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '@/components/ui/Tabs';
import {useLocale} from 'next-intl';
import {Link} from '@/i18n/routing';
import {pickLocaleText, pickLocalizedField} from '@/i18n/text';
import {useGetPublishedTracksQuery,useGetPublishedTrackQuery,useGetTrackProgressQuery,useGetTrackPracticeQuery} from '@/store/api/stagesApi';
import {useResetPracticeMutation} from '@/store/api/usersApi';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter} from '@/components/ui/Dialog';
import {SkillsPopover} from '@/components/curriculum/CategorySkillsDialog';
import {studentPresentation} from '@/lib/studentPresentation';
const btn='mw-button-standard mw-button-semantic border px-3 py-2 text-sm font-semibold disabled:opacity-50';
export function GradeAge({code,ar,locale}:{code:string;ar:boolean;locale?:string}){
 const resolvedLocale = locale ?? (ar ? 'ar' : 'en');
 const match=/^grade-(\d+)$/.exec(code);
 if(!match)return null;
 const grade=Number(match[1]);
 if(grade<1||grade>12)return null;
 return <span className="block text-xs opacity-80">{pickLocaleText(resolvedLocale, `العمر التقريبي: ${grade+5}–${grade+6} سنة`, `Typical age: ${grade+5}–${grade+6} years`, `Richtleeftijd: ${grade+5}–${grade+6} jaar`)}</span>;
}
function TopicIcon({icon,accent,categoryId}:{icon:string;accent:string;categoryId:number}){
 const path=icon?.trim().replace(/^https:\/\/math-world-frontend\.vercel\.app(?=\/)/,'');
 // The SVG artwork already has its stage-coloured background and white
 // mathematical glyph. A CSS mask destroys the internal glyph.
 const safe=path&&(/^\/category-icons\/[a-zA-Z0-9_-]+\.svg$/.test(path)||/^https:\/\/[^\s]+\.(?:svg|png|webp|jpg|jpeg)(?:\?[^\s]*)?$/i.test(path));
 return <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden atlas-topic-glyph border" style={{backgroundColor:accent+'12',borderColor:accent+'40',color: `color-mix(in srgb, ${accent} var(--atlas-stage-ink-weight, 100%), var(--color-foreground))`}}>{topicGeometryKind(categoryId)?<TopicGeometry categoryId={categoryId} className="h-9 w-9"/>:safe?<StageTopicArtwork src={path} size={40} accent={accent}/>:<BookOpenText size={25} aria-hidden="true"/>}</span>;
}
function TopicCount({count,locale,accent}:{count:number;locale:string;accent:string}){
 return <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold" style={{color: `color-mix(in srgb, ${accent} var(--atlas-stage-ink-weight, 100%), var(--color-foreground))`,backgroundColor:accent+'16'}}><Calculator size={15} aria-hidden="true"/><span className="tabular-nums">{count}</span>{pickLocaleText(locale,'مسألة','problems','opgaven')}</span>;
}
function TopicHeading({name,icon,count,accent,locale,categoryId}:{name:string;icon:string;count:number;accent:string;locale:string;categoryId:number}){
 return <div className={design.topicHeading}><div className={design.topicHeadingMain}><TopicIcon icon={icon} accent={accent} categoryId={categoryId}/><h3 className="min-w-0 break-words self-center [overflow-wrap:anywhere] text-base font-extrabold sm:text-lg" style={{color: `color-mix(in srgb, ${accent} var(--atlas-stage-ink-weight, 100%), var(--color-foreground))`}}>{name}</h3></div><TopicCount count={count} accent={accent} locale={locale}/></div>;
}
function PublicTrackDetails({id,locale}:{id:number;locale:string}){
 const {currentData:data,isFetching,isError,refetch}=useGetPublishedTrackQuery(id,{refetchOnMountOrArgChange:120});
 if(isFetching&&!data)return <MathWorldSkeleton kind="cards" count={6}/>;
 if(isError)return <p role="alert">{pickLocaleText(locale,'تعذّر تحميل المسار.','Could not load track.','Kan het leertraject niet laden.')} <button onClick={()=>void refetch()} className={btn}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button></p>;
 if(!data)return null;
 const accent=getStageAccent({Id:data.Track.StageId});
 return <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:.22}} className="space-y-5">
 <div className={design.topicGrid} data-public-topic-grid>{[...data.Categories].sort((a,b)=>Number(b.IsFree)-Number(a.IsFree)).map((c,index)=>{
   const cName=pickLocalizedField(locale,{ar:c.NameAr,en:c.NameEn,nl:c.NameNl});
   const cDesc=pickLocalizedField(locale,{ar:c.DescriptionAr,en:c.DescriptionEn,nl:c.DescriptionNl});
   return <article key={c.Id} data-public-topic-card className={design.topicCard} style={{"--stage-accent":accent} as CSSProperties}>
 <div className={design.cardIndex} aria-hidden="true"><span dir="ltr">{String(index+1).padStart(2,"0")}</span><span className={design.indexRule}/></div>
 
 <TopicHeading categoryId={c.Id} name={cName} icon={c.Icon} count={c.ProblemsCount} accent={accent} locale={locale}/>
 <p className="text-sm leading-6 text-muted-foreground">{cDesc}</p>
 <div className={`${design.topicActions} mt-auto`}><SkillsPopover title={cName} trigger={<button className="inline-flex min-h-10 items-center gap-2 mw-button-standard border mw-topic-action px-3 py-2 text-xs font-bold"><ListChecks size={16} style={{color: `color-mix(in srgb, ${accent} var(--atlas-stage-ink-weight, 100%), var(--color-foreground))`}}/>{pickLocaleText(locale,'عرض المهارات','View skills','Vaardigheden bekijken')}</button>}><ul className="max-h-[55vh] space-y-3 overflow-y-auto ps-4">{data.Skills.filter(s=>s.CategoryId===c.Id).map(s=><li key={s.Id}><strong>{pickLocalizedField(locale,{ar:s.NameAr,en:s.NameEn,nl:s.NameNl})}</strong><p className="text-sm text-muted-foreground">{pickLocalizedField(locale,{ar:s.DescriptionAr,en:s.DescriptionEn,nl:s.DescriptionNl})}</p></li>)}</ul></SkillsPopover></div>
 </article>;})}</div>
 {data.Examples.length>0&&<section className={design.publicExamples}><h3 className="mb-3 font-bold">{pickLocaleText(locale,'أمثلة من عناوين المسائل','Example problem titles','Voorbeelden van opgaventitels')}</h3><ul className="list-disc space-y-2 ps-5 text-sm leading-7">{data.Examples.map(p=><li key={p.Id}><ProblemTitle text={pickLocalizedField(locale,{ar:p.TitleAr,en:p.TitleEn,nl:p.TitleNl})}/></li>)}</ul></section>}
 </motion.div>;
}
export function PublicTrackCatalog({stageId}:{stageId:number}){
 const locale=useLocale();const ar=locale==='ar';const {currentData:data}=useGetPublishedTracksQuery(stageId,{refetchOnMountOrArgChange:120});
 const [selected,setSelected]=useState<number|null>(null);
 useEffect(()=>{const m=/^#track-(\d+)$/.exec(window.location.hash);if(m)setSelected(Number(m[1]));},[stageId]);
 if(!data?.Enabled||!data.Items.length)return null;
 const effective=data.Items.find(x=>x.Id===selected)?.Id??data.Items[0].Id;
 return <section className="mb-8 space-y-5 mw-topic-tabs" style={{"--stage-accent":getStageAccent({Id:stageId})} as CSSProperties}><h2 className="text-xl font-bold">{stageId===4?pickLocaleText(locale,'المستويات الجامعية','University levels','Universitaire niveaus'):pickLocaleText(locale,'الصفوف الدراسية','School grades','Leerjaren')}</h2>
 <Tabs dir={ar?'rtl':'ltr'} value={String(effective)} onValueChange={v=>setSelected(Number(v))}>
 <TabsList className="grid h-auto grid-cols-2 gap-1 p-1 sm:grid-cols-3 lg:grid-cols-6">{data.Items.map(t=><TabsTrigger key={t.Id} value={String(t.Id)} className="min-h-11 w-full whitespace-normal px-3 py-3 text-center font-bold">{pickLocalizedField(locale,{ar:t.NameAr,en:t.NameEn,nl:t.NameNl})}</TabsTrigger>)}</TabsList>
 {data.Items.filter(t=>t.Id===effective).map(t=><div key={t.Id} className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border mw-topic-surface px-4 py-3 text-sm text-muted-foreground"><span className="flex items-center gap-2"><GraduationCap size={17} style={{color:getStageAccent({Id:stageId})}}/><GradeAge code={t.Code} ar={ar} locale={locale}/></span><span className="flex items-center gap-1.5"><Calculator size={16} style={{color:getStageAccent({Id:stageId})}}/>{t.ProblemsCount} {pickLocaleText(locale,'مسألة','problems','opgaven')}</span><span className="flex items-center gap-1.5"><ListChecks size={16} style={{color:getStageAccent({Id:stageId})}}/>{t.SkillsCount} {pickLocaleText(locale,'مهارة','skills','vaardigheden')}</span></div>)}
 <TabsContent value={String(effective)} className="mt-6"><PublicTrackDetails key={effective} id={effective} locale={locale}/></TabsContent></Tabs>
 </section>;
}
function Practice({id,categoryId,locale}:{id:number;categoryId:number;locale:string}){
  const [page,setPage]=useState(1);
  const [input,setInput]=useState('');
  const [q,setQ]=useState('');
  const [hideSolved,setHideSolved]=useState(false);
  useEffect(()=>{
    const timer=window.setTimeout(()=>{setQ(input.trim());setPage(1);},input.trim()?350:0);
    return ()=>window.clearTimeout(timer);
  },[input]);
  const pending=input.trim()!==q;
  const {currentData:data,isFetching,isError,refetch}=useGetTrackPracticeQuery({id,categoryId,page,q,hideSolved},{refetchOnMountOrArgChange:true});
  useEffect(()=>{if(data&&!pending&&page>Math.max(1,Math.ceil(data.Total/data.PageSize)))setPage(Math.max(1,Math.ceil(data.Total/data.PageSize)));},[data,page,pending]);
  return <div className="space-y-3">
    <div className={design.practiceToolbar}>
      <div className="relative min-w-0 flex-1 basis-52">
        <Search size={19} aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground"/>
        <input type="search" maxLength={120} value={input} onChange={e=>setInput(e.target.value)} aria-label={pickLocaleText(locale,'البحث في مسائل الفئة','Search topic problems','Zoek in opgaven van dit onderwerp')} placeholder={pickLocaleText(locale,'ابحث في مسائل الفئة…','Search topic problems…','Zoek in opgaven van dit onderwerp…')} className="min-h-12 w-full rounded-xl border bg-card ps-10 pe-10 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"/>
        {input&&<button type="button" aria-label={pickLocaleText(locale,'مسح البحث','Clear search','Zoekopdracht wissen')} onClick={()=>{setInput('');setQ('');setPage(1);}} className="absolute end-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg"><X size={17}/></button>}
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={hideSolved} onChange={e=>{setHideSolved(e.target.checked);setPage(1);}}/>{pickLocaleText(locale,'إخفاء المحلولة','Hide solved','Opgeloste verbergen')}</label>
    </div>
    {(pending||(isFetching&&!data))&&<MathWorldSkeleton kind="problem" count={5}/>}
    {isError&&<p role="alert">{pickLocaleText(locale,'تعذّر تحميل المسائل.','Could not load problems.','Kan de opgaven niet laden.')} <button className={btn} onClick={()=>void refetch()}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button></p>}
    {data&&!isError&&!pending&&<>
      {data.Items.length===0&&<p role="status" className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">{pickLocaleText(locale,'لا توجد مسائل مطابقة','No matching problems','Geen overeenkomende opgaven')}</p>}
      {data.Items.map(p=><ProblemCard key={p.Id} showContext={false} href={'/dashboard/problems/'+p.Id+'?trackId='+id+'&categoryId='+categoryId+'&page='+page}
        problem={{Id:p.Id,Title:pickLocalizedField(locale,{ar:p.TitleAr,en:p.TitleEn,nl:p.TitleNl}),StageId:p.StageId,StageName:pickLocalizedField(locale,{ar:p.StageNameAr,en:p.StageNameEn,nl:p.StageNameNl})||undefined,CategoryId:p.CategoryId,CategoryName:pickLocalizedField(locale,{ar:p.CategoryNameAr,en:p.CategoryNameEn,nl:p.CategoryNameNl}),Points:p.Points,ViewsCount:0,RequiresLogin:true,IsSolved:p.IsSolved,HasAttempted:p.HasAttempted,IsFavorite:p.IsFavorite}}/>)}
      {data.Total>data.PageSize&&<Pagination page={page} pageSize={data.PageSize} total={data.Total} onPageChange={setPage} disabled={isFetching}/>}

    </>}
  </div>;
}
export function StudentTrackWorkspace({trackId,categoryId}:{trackId:number;categoryId?:number}){
  const locale=useLocale();const ar=locale==='ar';const detail=useGetPublishedTrackQuery(trackId,{refetchOnMountOrArgChange:120});
  const progress=useGetTrackProgressQuery(trackId,{refetchOnMountOrArgChange:true});
  const data=detail.currentData;const stats=progress.currentData;
  const [target,setTarget]=useState<{categoryId?:number;name:string}|null>(null);
  const [reset,resetState]=useResetPracticeMutation();
  const [notice,setNotice]=useState('');const [error,setError]=useState('');
  function canRestart(id?:number){
    if(!data||!stats||progress.isFetching||progress.isError||!stats.TrackPracticeIsolationEnabled||stats.TrackId!==trackId)return false;
    const complete=(categoryId:number,total:number)=>{const p=stats.Categories.find(c=>c.CategoryId===categoryId);return total>0&&p?.IsLocked===false&&p.Solved===total;};
    return id===undefined?stats.ProblemsCount>0&&stats.Solved===stats.ProblemsCount&&data.Categories.every(c=>complete(c.Id,c.ProblemsCount)):data.Categories.some(c=>c.Id===id&&complete(c.Id,c.ProblemsCount));
  }
  async function confirm(){if(!target||!stats||resetState.isLoading||!canRestart(target.categoryId))return;
    setError('');try{await reset({StageId:stats.StageId,TrackId:trackId,CategoryId:target.categoryId}).unwrap();setTarget(null);setNotice(pickLocaleText(locale,'بدأ تدريب جديد ضمن النطاق المحدد.','A new practice cycle has started in the selected scope.','Er is een nieuwe oefencyclus gestart voor het geselecteerde bereik.'));}
    catch{setError(pickLocaleText(locale,'تعذّرت إعادة التدريب. حدّث المسار وحاول مجدداً.','Restart failed. Refresh the track and retry.','Opnieuw starten mislukt. Vernieuw het leertraject en probeer opnieuw.'));}}

  if(detail.isError||progress.isError)return <main className="p-6"><p role="alert">{pickLocaleText(locale,'تعذّر تحميل المسار أو تقدمه.','Could not load track or progress.','Kan het leertraject of de voortgang niet laden.')}</p><button className={btn} onClick={()=>{void detail.refetch();void progress.refetch();}}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button> <Link href="/dashboard/settings">{pickLocaleText(locale,'الإعدادات','Settings','Instellingen')}</Link></main>;
  if(!data||!stats)return categoryId===undefined?<StudentCategoryLoading ar={ar}/>:<main className="mx-auto w-full max-w-4xl space-y-4 p-4 sm:p-6"><MathWorldSkeleton kind="problem" count={5}/></main>;
  const presentation=studentPresentation(data.Track);
  const early=presentation==='early';
  const professional=presentation==='professional';
  const independent=presentation==='independent';
  const topicAction=pickLocaleText(locale,'تدرّب','Practice','Oefenen');
  const byId=new Map(stats.Categories.map(c=>[c.CategoryId,c]));
  const accent=getStageAccent({Id:data.Track.StageId});
  const trackName=pickLocalizedField(locale,{ar:data.Track.NameAr,en:data.Track.NameEn,nl:data.Track.NameNl});
  if(categoryId!==undefined){
    const topic=data.Categories.find(c=>c.Id===categoryId);
    const access=byId.get(categoryId);
    return <main data-topic-practice data-student-presentation={presentation} className={design.practiceWorkspace} style={{'--stage-accent':accent} as CSSProperties}>
      {topic&&access?.IsLocked===false&&data.Track.Id===trackId&&stats.TrackId===trackId?<><StudentGridHeader tone="topics" title={pickLocalizedField(locale,{ar:topic.NameAr,en:topic.NameEn,nl:topic.NameNl})} kicker={pickLocaleText(locale,'مساحة التدريب','PRACTICE STUDIO','OEFENSTUDIO')} meta={<><bdi dir="ltr">{topic.ProblemsCount}</bdi> {pickLocaleText(locale,'مسألة','problems','opgaven')}</>} art={<TopicIcon icon={topic.Icon} accent={accent} categoryId={topic.Id}/>}/><Practice key={categoryId} id={trackId} categoryId={categoryId} locale={locale}/></>:<p role="alert">{pickLocaleText(locale,'هذه الفئة غير متاحة لحسابك.','This topic is unavailable for your account.','Dit onderwerp is niet beschikbaar voor je account.')}</p>}
    </main>;
  }
  return <main data-topic-atlas data-student-presentation={presentation} className={design.workspace} style={{'--stage-accent':accent} as CSSProperties}>
    <StudentGridHeader tone="topics" icon={BookOpen} title={pickLocaleText(locale,'الفئات','Topics','Onderwerpen')} kicker={professional||early?undefined:pickLocaleText(locale,'خريطة التعلّم','LEARNING MAP','LEERKAART')} subtitle={trackName}/>
    <Dialog open={!!target} onOpenChange={open=>{if(!open&&!resetState.isLoading)setTarget(null)}}><DialogContent><DialogHeader><DialogTitle>{pickLocaleText(locale,'تأكيد إعادة التدريب','Confirm practice restart','Opnieuw starten bevestigen')}</DialogTitle><DialogDescription>{target?.name}</DialogDescription></DialogHeader><p>{pickLocaleText(locale,'يعود تقدم التدريب ودفتر الأخطاء في هذا النطاق فقط إلى البداية. النقاط الدائمة والمفضلة والشهادات وتقدم الصفوف الأخرى محفوظة.','Only practice progress and review errors in this scope reset. Lifetime points, favorites, certificates and other tracks remain.','Alleen oefenvoortgang en foutennotitieboek binnen dit bereik worden gereset. Blijvende punten, favorieten, certificaten en andere leertrajecten blijven behouden.')}</p>{error&&<p role="alert" className="text-destructive">{error}</p>}<DialogFooter><button className={btn} disabled={resetState.isLoading} onClick={()=>setTarget(null)}>{pickLocaleText(locale,'إلغاء','Cancel','Annuleren')}</button><button className={btn+' mw-button-primary text-white'} disabled={resetState.isLoading||!target||!canRestart(target.categoryId)} onClick={()=>void confirm()}>{pickLocaleText(locale,'تأكيد','Confirm','Bevestigen')}</button></DialogFooter></DialogContent></Dialog>
    {notice&&<p role="status" className="text-primary">{notice}</p>}
    <section className={design.trackSummary} data-topic-summary><div className={design.summaryCopy}><p className={design.kicker}>{pickLocaleText(locale,'التقدم','PROGRESS','VOORTGANG')}</p><strong dir="ltr" className={design.percent}>{stats.CompletionPercent}%</strong><p className="text-sm text-muted-foreground"><b dir="ltr">{stats.Solved} / {stats.ProblemsCount}</b> {pickLocaleText(locale,'مسألة محلولة','problems solved','opgaven opgelost')}</p></div><div className={design.summaryPlot}><svg viewBox="0 0 300 94" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" opacity=".3">{Array.from({length:7},(_,i)=><path key={i} d={`M${10+i*12} 83 Q150 ${-55+i*20} ${290-i*12} 83`}/>)}</g><path d="M10 83H290" stroke="currentColor" opacity=".3"/><g stroke="currentColor" opacity=".5">{Array.from({length:11},(_,i)=><path key={i} d={`M${10+i*28} 76v7`}/>)}</g></svg><progress aria-label={pickLocaleText(locale,'تقدم المسار','Track progress','Voortgang leertraject')} className="mw-stage-progress w-full" max={100} value={stats.CompletionPercent}/></div>{canRestart()&&<button className={btn} disabled={resetState.isLoading} onClick={()=>{setError('');setNotice('');setTarget({name:trackName})}}>{pickLocaleText(locale,'إعادة تدريب الصف أو المستوى','Restart grade or level','Leerjaar of niveau opnieuw starten')}</button>}</section>
    <div className={design.topicGrid}>{[...data.Categories].sort((a,b)=>{const rank=(id:number)=>byId.get(id)?.IsLocked===false?0:byId.get(id)?.IsLocked===true?2:1;return rank(a.Id)-rank(b.Id);}).map((c,index)=>{const p=byId.get(c.Id);const locked=p?.IsLocked===true;const available=p?.IsLocked===false;const href=`/dashboard/categories/${trackId}/${c.Id}`;const cName=pickLocalizedField(locale,{ar:c.NameAr,en:c.NameEn,nl:c.NameNl});const cDesc=pickLocalizedField(locale,{ar:c.DescriptionAr,en:c.DescriptionEn,nl:c.DescriptionNl});return <article key={c.Id} data-topic-atlas-card className={design.topicCard}>
      {!early&&!professional&&!independent&&<div className={design.cardIndex} aria-hidden="true"><span dir="ltr">{String(index+1).padStart(2,'0')}</span><span className={design.indexRule}/></div>}
      {available?<Link href={href} aria-label={cName} data-topic-heading-link className={design.topicHeadingLink}>{<TopicHeading categoryId={c.Id} name={cName} icon={c.Icon} count={c.ProblemsCount} accent={accent} locale={locale}/>}</Link>:<TopicHeading categoryId={c.Id} name={cName} icon={c.Icon} count={c.ProblemsCount} accent={accent} locale={locale}/>}
      {!early&&<p className="text-sm text-muted-foreground">{cDesc}</p>}
      <div className={design.topicProgress}><span>{pickLocaleText(locale,'محلولة','Solved','Opgelost')}: <b dir="ltr">{p?.Solved??0}/{c.ProblemsCount}</b></span><progress aria-label={pickLocaleText(locale,'تقدم الفئة','Topic progress','Voortgang onderwerp')} className="mw-stage-progress min-w-0 flex-1" max={Math.max(1,c.ProblemsCount)} value={p?.Solved??0}/></div>
      <div inert={locked} className={`${design.topicActions} ${design.studentTopicActions}`}><SkillsPopover title={cName} trigger={<button data-topic-skills className={btn+' mw-topic-action inline-flex items-center justify-center gap-1'}><ListChecks size={16} style={{color: `color-mix(in srgb, ${accent} var(--atlas-stage-ink-weight, 100%), var(--color-foreground))`}}/>{pickLocaleText(locale,'مهارات','Skills','Vaardigheden')}</button>}>{early&&<p className="mb-3 text-sm text-muted-foreground">{cDesc}</p>}<ul className="max-h-[55vh] space-y-3 overflow-y-auto">{data.Skills.filter(s=>s.CategoryId===c.Id).map(s=><li key={s.Id} className="flex gap-2"><ListChecks size={17} className="mt-1 shrink-0" style={{color: `color-mix(in srgb, ${accent} var(--atlas-stage-ink-weight, 100%), var(--color-foreground))`}}/><div><strong>{pickLocalizedField(locale,{ar:s.NameAr,en:s.NameEn,nl:s.NameNl})}</strong><p className="text-sm text-muted-foreground">{pickLocalizedField(locale,{ar:s.DescriptionAr,en:s.DescriptionEn,nl:s.DescriptionNl})}</p></div></li>)}</ul></SkillsPopover>
      {locked?<span className={btn+" mw-topic-action inline-flex items-center gap-2"}><LockKeyhole size={16}/>{pickLocaleText(locale,"مقفلة","Locked","Vergrendeld")}</span>:available?<Link href={href} data-topic-primary className={btn+' mw-topic-action-solid inline-flex items-center justify-center gap-1'}><BookOpenText size={16}/>{topicAction}</Link>:<span className="text-xs text-muted-foreground">{pickLocaleText(locale,'التحقق من الصلاحيات','Checking access','Toegang controleren')}</span>}{available&&canRestart(c.Id)&&<button data-topic-restart className={btn+' mw-topic-action'} disabled={resetState.isLoading} onClick={()=>{setError('');setNotice('');setTarget({categoryId:c.Id,name:cName})}}><RotateCcw size={15} className="me-1 inline"/>{pickLocaleText(locale,'إعادة تدريب الفئة','Restart topic','Onderwerp opnieuw starten')}</button>}</div>
      {locked&&<LockedCategoryOverlay name={cName} accent={accent}/>}
    </article>;})}</div>
  </main>;
}
