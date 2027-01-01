'use client';

import {StudentGridHeader} from '@/components/dashboard/StudentGridHeader';
import design from '@/components/curriculum/TopicAtlas.module.css';
import { StudentTrackWorkspace } from '@/components/curriculum/TrackViews';
import { StudentCategoryLoading, StudentCategorySkeleton } from '@/components/dashboard/StudentCategoryLoading';
import { useGetTrackSelectionQuery,useGetPublishedTracksQuery } from '@/store/api/stagesApi';
import { useLocale } from 'next-intl';
import { pickLocaleText, pickLocalizedField } from '@/i18n/text';
import { useState } from 'react';
import {StageTopicArtwork} from '@/components/stages/StageTopicArtwork';
import {TopicGeometry,topicGeometryKind} from '@/components/math/TopicGeometry';
import { Link } from '@/i18n/routing';
import { BookOpen, ListChecks, Calculator, LockKeyhole, RefreshCw, RotateCcw } from 'lucide-react';
import { useGetLearningStageQuery, useGetLearningJourneyQuery, useResetPracticeMutation } from '@/store/api/usersApi';
import { useGetStageCategoryAccessQuery, useGetStudentSubscriptionQuery } from '@/store/api/categoriesApi';
import { LockedCategoryOverlay } from '@/components/premium/LockedCategoryOverlay';
import { CategorySkillsPopover } from '@/components/curriculum/CategorySkillsDialog';
import { getStageAccent } from '@/lib/stageVisuals';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog';

export default function StudentCategoriesPage() {
  // Every reset requires a deliberate confirmation; only confirmReset posts to API.
  const [target, setTarget] = useState<{ scope: 'stage' | 'category'; categoryId?: number; name: string; attempted: number } | null>(null);
  const [resetMessage, setResetMessage] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetPractice, { isLoading: resetting }] = useResetPracticeMutation();
  const locale = useLocale();
  const ar = locale === 'ar';
  const { data: selected, isLoading: selecting, isFetching: refreshingStage, isError: selectedError, refetch: reloadSelected } = useGetLearningStageQuery();
  const stageId = selected?.StageId ?? 0;
  const trackSelection=useGetTrackSelectionQuery(undefined,{refetchOnMountOrArgChange:true});
  const selectionPending = trackSelection.isLoading || trackSelection.isFetching;
  const stagePending = selecting || refreshingStage;
  const selection = trackSelection.currentData;
  // The selection endpoint returns only a published, visible track for the student's stage.
  // Wait for both account queries to settle so a previous grade cannot be rendered during a switch.
  const confirmedTrackId = !stagePending && !selectedError && !selectionPending && !trackSelection.isError &&
    stageId > 0 && selection?.Enabled && selection.StageId === stageId && selection.TrackId
    ? selection.TrackId : null;
  // The complete stage catalog is needed only to resolve an unselected/legacy stage.
  const needsTrackCatalog = stageId > 0 && !stagePending && !selectedError &&
    !selectionPending && confirmedTrackId === null;
  const trackCatalog=useGetPublishedTracksQuery(stageId,{skip:!needsTrackCatalog,refetchOnMountOrArgChange:120});
  // Only fetch legacy stage data after the catalog confirms that the track UI is unavailable.
  const useLegacyStage = needsTrackCatalog && (
    trackCatalog.isError
      ? (trackCatalog.error as {status?:number})?.status===404
      : !!trackCatalog.currentData && (!trackCatalog.currentData.Enabled || trackCatalog.currentData.Items.length===0)
  );
  const { currentData: journey, isFetching: fetchingJourney, isError: journeyError } = useGetLearningJourneyQuery(stageId, {
    skip: !useLegacyStage,
    refetchOnMountOrArgChange: 45,
  });
  const categoryProgress = new Map((journey?.Categories ?? []).map(item => [item.CategoryId, item]));
  const { data: access, isLoading: loadingAccess, isError: accessError, refetch: reloadAccess } =
    useGetStageCategoryAccessQuery(stageId, { skip: !useLegacyStage, refetchOnMountOrArgChange: 45 });
  const { data: subscription, isLoading: loadingPlan, isError: planError, refetch: reloadPlan } =
    useGetStudentSubscriptionQuery(undefined, { skip: !useLegacyStage, refetchOnMountOrArgChange: 45 });
  const accent = getStageAccent({ Id: stageId, NameAr: selected?.NameAr, NameEn: selected?.NameEn });
  const loading = selecting || (stageId > 0 && (!useLegacyStage || loadingAccess || loadingPlan));
  const failed = selectedError || accessError || planError;
  const stageName = selected ? pickLocalizedField(locale, { ar: selected.NameAr, en: selected.NameEn, nl: (selected as { NameNl?: string | null }).NameNl }) : '';
  const unlocked = new Set(access?.FreeCategoryIds ?? []);
  function canRestart(categoryId?:number) {
    if(!journey||fetchingJourney||journeyError||!access||!subscription||failed||loading||stageId<=0)return false;
    const complete=(id:number,total:number)=>{const p=categoryProgress.get(id);return total>0&&p?.TotalProblems===total&&p.SolvedProblems===total&&(subscription.IsPremium||unlocked.has(id));};
    return categoryId===undefined?access.Categories.length>0&&access.Categories.every(c=>complete(c.Id,c.ProblemsCount??0)):access.Categories.some(c=>c.Id===categoryId&&complete(c.Id,c.ProblemsCount??0));
  }
  async function confirmReset() {
    if (!target || resetting || !canRestart(target.categoryId)) return;
    setResetError('');
    try {
      await resetPractice({ StageId: stageId, CategoryId: target.categoryId }).unwrap();
      setResetMessage(pickLocaleText(
        locale,
        `بدأ تدريب جديد في ${target.name}.`,
        `A new practice cycle has started in ${target.name}.`,
        `Er is een nieuwe oefenronde gestart in ${target.name}.`,
      ));
      setTarget(null);
    } catch {
      setResetError(pickLocaleText(
        locale,
        'تعذرت إعادة التدريب. لم يتغير تقدمك.',
        'Practice restart failed. Your progress was not changed.',
        'Opnieuw starten is mislukt. Je voortgang is niet gewijzigd.',
      ));
    }
  }

  const topicsTitle = pickLocaleText(locale,'الفئات','Topics','Onderwerpen');
  const learningMapKicker = pickLocaleText(locale,'خريطة التعلّم','LEARNING MAP','LEERKAART');
  if(stagePending || (stageId > 0 && selectionPending) ||
    (needsTrackCatalog && (trackCatalog.isUninitialized || trackCatalog.isLoading || (!trackCatalog.currentData && trackCatalog.isFetching))))
    return <StudentCategoryLoading ar={ar}/>;
  if(selectedError)
    return <main className={design.workspace}><StudentGridHeader tone="topics" icon={BookOpen} title={topicsTitle} kicker={learningMapKicker}/><button className="underline" onClick={()=>void reloadSelected()}>{pickLocaleText(locale,'تعذّر تحميل المرحلة. إعادة المحاولة','Could not load stage. Retry','Kan niveau niet laden. Opnieuw proberen')}</button></main>;
  if(confirmedTrackId !== null)
    return <StudentTrackWorkspace key={confirmedTrackId} trackId={confirmedTrackId}/>;
  if(needsTrackCatalog && trackCatalog.isError && (trackCatalog.error as {status?:number})?.status!==404)
    return <main className={design.workspace}><StudentGridHeader tone="topics" icon={BookOpen} title={topicsTitle} kicker={learningMapKicker}/><button className="underline" onClick={()=>void trackCatalog.refetch()}>{pickLocaleText(locale,'تعذّر تحميل المسارات. إعادة المحاولة','Could not load tracks. Retry','Kan leertrajecten niet laden. Opnieuw proberen')}</button></main>;
  if(needsTrackCatalog && trackCatalog.currentData?.Enabled && trackCatalog.currentData.Items.length>0 && trackSelection.isError)
    return <main className={design.workspace}><StudentGridHeader tone="topics" icon={BookOpen} title={topicsTitle} kicker={learningMapKicker}/><button className="underline" onClick={()=>void trackSelection.refetch()}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button></main>;
  if(needsTrackCatalog && trackCatalog.currentData?.Enabled && trackCatalog.currentData.Items.length>0)
    return <main className="mx-auto max-w-xl p-6"><h1 className="text-xl font-bold">{pickLocaleText(locale,'اختر صفك أو مساقك','Choose your grade or course','Kies je leerjaar of niveau')}</h1><Link className="mt-4 inline-block rounded-xl bg-primary px-4 py-3 text-primary-foreground" href="/learning-stage">{pickLocaleText(locale,'اختيار المسار','Choose learning track','Leertraject kiezen')}</Link></main>;
  return (
    <main data-legacy-topic-atlas className={design.workspace} style={{ "--stage-accent": accent } as import("react").CSSProperties}>
      <StudentGridHeader tone="topics" icon={BookOpen} title={topicsTitle} kicker={learningMapKicker} subtitle={stageName||undefined} actions={canRestart() && (
          <button type="button" disabled={resetting} onClick={() => { setResetError(''); setTarget({
            scope: 'stage', attempted: journey?.AttemptedProblems ?? 0,
            name: stageName || pickLocaleText(locale, 'المرحلة الحالية', 'current stage', 'huidige niveau'),
          }); }}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-500/40 px-4 py-2 text-sm font-semibold">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {pickLocaleText(locale, 'إعادة تدريب المرحلة', 'Restart stage', 'Niveau opnieuw starten')}
          </button>
        )}/>
      <Dialog open={!!target} onOpenChange={open => { if (!open && !resetting) setTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-600">
              <RotateCcw className="h-6 w-6" aria-hidden="true" />
            </div>
            <DialogTitle>{pickLocaleText(locale, 'تأكيد إعادة التدريب', 'Confirm practice restart', 'Opnieuw starten bevestigen')}</DialogTitle>
            <DialogDescription>
              {target?.scope === 'category'
                ? pickLocaleText(locale, 'رح تعيد تدريب الفئة التالية:', 'You are restarting this category:', 'Je start dit onderwerp opnieuw:')
                : pickLocaleText(locale, 'رح تعيد تدريب المرحلة كاملة:', 'You are restarting the entire stage:', 'Je start het volledige niveau opnieuw:')}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-border/70 bg-muted/40 px-4 py-3">
            <p className="font-bold text-foreground">{target?.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {target?.attempted} {pickLocaleText(locale, 'مسألة مجرّبة ضمن نطاق الإعادة', 'attempted problems in this reset scope', 'geprobeerde opgaven in dit bereik')}
            </p>
          </div>
          <div className="space-y-2 text-sm leading-7 text-foreground">
            <p className="font-semibold">{pickLocaleText(locale, 'شو رح يصير بعد الموافقة؟', 'What happens after confirming?', 'Wat gebeurt er na bevestiging?')}</p>
            <ul className="list-inside list-disc space-y-1 text-muted-foreground">
              <li>{pickLocaleText(locale, 'المسائل اللي جربتها بهذا النطاق رح ترجع جديدة وغير محلولة.', 'Attempted questions in this scope become new and unsolved.', 'Geprobeerde opgaven binnen dit bereik worden weer nieuw en onopgelost.')}</li>
              <li>{pickLocaleText(locale, 'تقدم التدريب الحالي ودفتر أخطائه لهذا النطاق رح يتصفّروا.', 'Current practice progress and error-notebook entries for this scope are reset.', 'De huidige oefenvoortgang en het foutenboek voor dit bereik worden gereset.')}</li>
              <li>{pickLocaleText(locale, 'المراحل والفئات خارج نطاق الإعادة ما رح تتأثر.', 'Other stages and categories outside this scope are not affected.', 'Andere niveaus en onderwerpen buiten dit bereik blijven ongewijzigd.')}</li>
              <li>{pickLocaleText(locale, 'المفضلة والنقاط الدائمة والشهادات بتضل محفوظة، والتصفير ما فيك تتراجع عنه.', 'Favorites, lifetime points and certificates remain saved; this reset cannot be undone.', 'Favorieten, blijvende punten en certificaten blijven bewaard; deze reset kan niet ongedaan worden gemaakt.')}</li>
            </ul>
          </div>
          {resetError && <p role="alert" className="text-sm text-destructive">{resetError}</p>}
          <DialogFooter>
            <button type="button" disabled={resetting} onClick={() => setTarget(null)}
              className="min-h-11 rounded-xl border border-border px-5 py-2.5 font-bold disabled:opacity-50">
              {pickLocaleText(locale, 'إلغاء', 'Cancel', 'Annuleren')}
            </button>
            <button type="button" disabled={resetting || !target || !canRestart(target.categoryId)} onClick={() => void confirmReset()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 font-bold text-white transition-colors hover:bg-amber-700 disabled:opacity-50">
              <RotateCcw className={`h-4 w-4 ${resetting ? 'animate-spin' : ''}`} aria-hidden="true" />
              {resetting ? pickLocaleText(locale, 'جارٍ إعادة التدريب…', 'Restarting…', 'Opnieuw starten…') : pickLocaleText(locale, 'موافق', 'Confirm', 'Bevestigen')}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {!target && resetMessage && <p role="status" className="font-semibold text-primary">{resetMessage}</p>}
      {loading ? (
        <StudentCategorySkeleton ar={ar}/>
      ) : failed ? (
        <div role="alert" className="rounded-2xl border border-destructive/30 p-6">
          <p>{pickLocaleText(locale, 'تعذّر تحميل الفئات أو صلاحيات الحساب.', 'Could not load topics or subscription access.', 'Kan onderwerpen of abonnementsrechten niet laden.')}</p>
          <button type="button" onClick={() => { void reloadSelected(); if(stageId>0) void reloadAccess(); void reloadPlan(); }}
            className="mt-3 inline-flex items-center gap-2 rounded-xl border px-4 py-2 font-semibold">
            <RefreshCw size={16} />{pickLocaleText(locale, 'إعادة المحاولة', 'Retry', 'Opnieuw proberen')}
          </button>
        </div>
      ) : stageId <= 0 ? (
        <section className="rounded-3xl border bg-card p-8 text-center">
          <BookOpen className="mx-auto mb-3 h-9 w-9 text-primary" />
          <h2 className="text-lg font-bold">{pickLocaleText(locale, 'اختر مرحلتك التعليمية لتبدأ', 'Select your learning stage to begin', 'Kies je onderwijsniveau om te beginnen')}</h2>
          <Link href="/learning-stage" className="mt-4 inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">
            {pickLocaleText(locale, 'اختيار المرحلة', 'Choose stage', 'Niveau kiezen')}
          </Link>
        </section>
      ) : !access || !subscription ? (
        <p className="rounded-2xl border p-6 text-muted-foreground">{pickLocaleText(locale, 'تعذّر التحقق من صلاحيات الفئات. أعد المحاولة.', 'Unable to verify your topic access. Please retry.', 'Kan je toegang tot onderwerpen niet verifiëren. Probeer opnieuw.')}</p>
      ) : access.Categories.length === 0 ? (
        <p className="rounded-2xl border p-8 text-center text-muted-foreground">{pickLocaleText(locale, 'لا توجد فئات منشورة لهذه المرحلة حالياً.', 'No published topics for this stage yet.', 'Er zijn nog geen gepubliceerde onderwerpen voor dit niveau.')}</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {subscription.IsPremium
              ? pickLocaleText(locale, 'جميع فئات مرحلتك متاحة.', 'All topics in your stage are available.', 'Alle onderwerpen van je niveau zijn beschikbaar.')
              : pickLocaleText(locale, 'الفئات المفتوحة جاهزة للتعلّم. اضغط القفل لمعرفة مميزات Premium.', 'Practice unlocked topics; tap a lock to explore Premium benefits.', 'Oefen de ontgrendelde onderwerpen; tik op een slotje om Premium-voordelen te bekijken.')}
          </p>
          <div className={design.topicGrid}>
            {[...access.Categories].sort((a,b)=>(subscription.IsPremium?0:Number(unlocked.has(b.Id))-Number(unlocked.has(a.Id)))||a.Order-b.Order||a.Id-b.Id).map((category,index) => {
              const name = pickLocalizedField(locale, { ar: category.NameAr, en: category.NameEn, nl: category.NameNl });
              const description = pickLocalizedField(locale, { ar: category.DescriptionAr, en: category.DescriptionEn, nl: category.DescriptionNl });
              const locked = !subscription.IsPremium && !unlocked.has(category.Id);
              const empty = category.ProblemsCount === 0;
              const iconUrl = category.Icon;
              const progress = categoryProgress.get(category.Id);
              const solvedCount = progress?.SolvedProblems ?? 0;
              const totalCount = progress?.TotalProblems ?? category.ProblemsCount ?? 0;
              const completion = totalCount > 0 ? Math.min(100, Math.round(100 * solvedCount / totalCount)) : 0;
              const skillsButton = (
                <CategorySkillsPopover stageId={stageId} category={category} trigger={<button type="button" className="inline-flex min-h-11 min-w-0 w-full items-center justify-center gap-1 rounded-xl border mw-topic-action px-1 py-2 text-xs font-bold" style={{ "--stage-accent": accent } as import("react").CSSProperties}>
                  <ListChecks className="h-4 w-4" style={{ color: `color-mix(in srgb, ${accent} var(--atlas-stage-ink-weight, 100%), var(--color-foreground))` }} aria-hidden="true" />
                  {pickLocaleText(locale, 'مهارات', 'Skills', 'Vaardigheden')}
                </button>}/>
              );
              const card = (
                <div data-topic-atlas-card className={`${design.topicCard} flex-1`} style={{ "--stage-accent": accent } as import("react").CSSProperties}>
                  <div className={design.cardIndex} aria-hidden="true"><span dir="ltr">{String(index+1).padStart(2,"0")}</span><span className={design.indexRule}/></div>
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center atlas-topic-glyph border"
                      style={{ backgroundColor: `${accent}18`, borderColor: `${accent}40` }}>
                      {topicGeometryKind(category.Id) ? <TopicGeometry categoryId={category.Id} className="h-9 w-9" style={{color: `color-mix(in srgb, ${accent} var(--atlas-stage-ink-weight, 100%), var(--color-foreground))`}}/> : iconUrl && (iconUrl.startsWith('/') || iconUrl.startsWith('https://'))
                        ? <StageTopicArtwork src={iconUrl} size={36} accent={accent}/>
                        : <BookOpen className="h-6 w-6" style={{color: `color-mix(in srgb, ${accent} var(--atlas-stage-ink-weight, 100%), var(--color-foreground))`}} />}
                    </div>
                    <h2 className="min-w-0 flex-1 self-center break-words text-base leading-[1.4] min-h-[4.2em] font-bold [overflow-wrap:anywhere]" style={{ color: `color-mix(in srgb, ${accent} var(--atlas-stage-ink-weight, 100%), var(--color-foreground))` }}>{name}</h2>
                    {locked && <LockKeyhole className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
                  </div>
                  {description && <p className="mt-2 line-clamp-3 text-xs leading-5 text-muted-foreground">{description}</p>}
                  {progress && progress.AttemptedProblems > 0 && (
                    <div className="mt-3 space-y-1.5">
                      <p className="text-xs text-muted-foreground">
                        {pickLocaleText(
                          locale,
                          `حللت ${solvedCount} من ${totalCount} · أتقنت ${progress.MasteredProblems} مسألة`,
                          `Solved ${solvedCount} of ${totalCount} · mastered ${progress.MasteredProblems}`,
                          `${solvedCount} van ${totalCount} opgelost · ${progress.MasteredProblems} beheerst`,
                        )}
                      </p>
                      <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion}
                        aria-label={pickLocaleText(locale, `تقدمك في ${name}`, `Your progress in ${name}`, `Jouw voortgang in ${name}`)}
                        className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full motion-safe:transition-[width] motion-safe:duration-200 motion-safe:ease-out motion-reduce:transition-none" style={{ width: `${completion}%`, backgroundColor: accent }} />
                      </div>
                    </div>
                  )}
                  <div className="mt-auto pt-3 text-xs font-extrabold">
                    {locked ? <span className="text-muted-foreground">{pickLocaleText(locale, 'Premium · مقفولة', 'Premium · Locked', 'Premium · Vergrendeld')}</span> :
                      empty ? <span className="text-muted-foreground">{pickLocaleText(locale, 'لا توجد مسائل حالياً', 'No problems yet', 'Nog geen opgaven')}</span> :
                      <span className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5"
                        style={{ color: `color-mix(in srgb, ${accent} var(--atlas-stage-ink-weight, 100%), var(--color-foreground))`, backgroundColor: accent + '15' }}>
                        <Calculator className="h-4 w-4" aria-hidden="true" />
                        {category.ProblemsCount ?? '—'} {pickLocaleText(locale, 'مسألة', 'problems', 'opgaven')}
                      </span>}
                  </div>
                  {!locked && (
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border/60 pt-3">
                      {empty ? (
                        <span aria-disabled="true" className="flex min-h-11 items-center justify-center gap-1 rounded-xl bg-muted px-2 py-2 text-center text-xs font-bold text-muted-foreground">
                          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {pickLocaleText(locale, 'تدرّب', 'Practice', 'Oefenen')}
                        </span>
                      ) : (
                        <Link href={`/dashboard/problems?categoryId=${category.Id}&stageId=${stageId}`}
                          className="flex min-h-11 items-center justify-center gap-1 rounded-xl mw-topic-action-solid px-2 py-2 text-center text-xs font-bold transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {pickLocaleText(locale, 'تدرّب', 'Practice', 'Oefenen')}
                        </Link>
                      )}
                      {skillsButton}
                      <button type="button" disabled={resetting || !canRestart(category.Id)}
                        title={!canRestart(category.Id)
                          ? pickLocaleText(locale, 'أكمل جميع مسائل الفئة أولاً', 'Complete every question in the topic first', 'Voltooi eerst alle opgaven van dit onderwerp') : undefined}
                        onClick={() => { setResetError(''); setTarget({ scope: 'category', categoryId: category.Id, name, attempted: progress?.AttemptedProblems ?? 0 }); }}
                        className="col-span-2 justify-self-end flex min-h-11 items-center justify-center gap-1 rounded-xl border mw-topic-action px-2 py-2 text-center text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40">
                        <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {pickLocaleText(locale, 'إعادة التدريب', 'Restart practice', 'Opnieuw oefenen')}
                      </button>
                    </div>
                  )}
                </div>
              );
              if (locked) return (
                <article key={category.Id} className="relative isolate flex h-full min-h-52 flex-col overflow-hidden bg-card">
                  <div inert className="flex flex-1 flex-col gap-2">{card}{skillsButton}</div>
                  <LockedCategoryOverlay name={name} accent={accent}/>
                </article>
              );
              return <div key={category.Id} className={empty ? 'flex h-full min-w-0 flex-col bg-card opacity-75' : 'flex h-full min-w-0 flex-col bg-card'}>{card}</div>;
            })}
          </div>
        </>
      )}
    </main>
  );
}
