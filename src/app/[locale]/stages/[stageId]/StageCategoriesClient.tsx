'use client';

import {StageTopicArtwork} from '@/components/stages/StageTopicArtwork';
import { useLocale } from 'next-intl';
import { useSelector } from 'react-redux';
import { BookOpenText, ListChecks, Calculator } from 'lucide-react';

import { Link } from '@/i18n/routing';
import { pickLocaleText, pickLocalizedField } from '@/i18n/text';
import type { RootState } from '@/store';
import { useGetPublishedTracksQuery } from '@/store/api/stagesApi';
import { useGetStageCategoryAccessQuery } from '@/store/api/categoriesApi';
import { getStageAccent } from '@/lib/stageVisuals';
import { PublicTrackCatalog } from '@/components/curriculum/TrackViews';
import design from '@/components/curriculum/TopicAtlas.module.css';
import { MathWorldLoading } from '@/components/ui/MathWorldLoading';
import { CategorySkillsPopover } from '@/components/curriculum/CategorySkillsDialog';

/**
 * Public stage overview: one server-rendered heading/description, live
 * category cards, a concise objective section, and one login CTA.
 * Actual solving and Premium gates remain in learner routes and the backend.
 */
export default function StageCategoriesClient({ stageId }: { stageId: number }) {
  const locale = useLocale();
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  const stageAccent = getStageAccent({ Id: stageId });
  // Keep the semantic hue but use the shared dark-mode ink weight for readable text.
  const stageInk = 'color-mix(in srgb, var(--stage-accent) var(--atlas-stage-ink-weight, 85%), var(--color-foreground))';
  const validStage=Number.isSafeInteger(stageId)&&stageId>0;
  const tracks=useGetPublishedTracksQuery(stageId,{skip:!validStage,refetchOnMountOrArgChange:120});
  const hasTracks=tracks.currentData?.Enabled===true&&tracks.currentData.Items.length>0;
  // Only fetch the legacy topic list after the current stage catalog confirms
  // there are no published tracks. A failed catalog request is not an empty catalog.
  const legacy=validStage&&!!tracks.currentData&&!tracks.isError&&!hasTracks;
  const { currentData:data, isLoading, isFetching, isError, refetch } = useGetStageCategoryAccessQuery(stageId, {
    skip:!legacy,
    refetchOnMountOrArgChange:120,
  });
  const categories = (data?.Categories ?? [])
    .map(category => ({ ...category, StageId: stageId }))
    .sort((a,b)=>Number(data?.FreeCategoryIds.includes(b.Id)??false)-Number(data?.FreeCategoryIds.includes(a.Id)??false)||(a.Order??0)-(b.Order??0)||a.Id-b.Id);

  return (
    <section className="mx-auto w-full max-w-[1480px] px-4 pb-16 pt-2 sm:px-6 lg:px-12">
      {!validStage?<p role="alert">{pickLocaleText(locale,'المرحلة غير متاحة.','Stage unavailable.','Niveau niet beschikbaar.')}</p>:hasTracks?<PublicTrackCatalog stageId={stageId}/>:tracks.isLoading||(!tracks.currentData&&tracks.isFetching)?<MathWorldLoading compact mode="tab"/>:tracks.isError?<p role="alert">{pickLocaleText(locale,"تعذّر تحميل الصفوف والمساقات.","Could not load grades and courses.","Kan de leerjaren en cursussen niet laden.")} <button onClick={()=>void tracks.refetch()} className="underline">{pickLocaleText(locale,"إعادة المحاولة","Retry","Opnieuw proberen")}</button></p>:<>
      <div className="mb-5">
        <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">
          {pickLocaleText(locale, 'فئات هذه المرحلة التعليمية', 'Mathematics topics in this stage', 'Wiskundeonderwerpen voor dit niveau')}
        </h2>

      </div>

      {isLoading || (isFetching&&!data) ? (
        <MathWorldLoading compact/>
      ) : isError ? (
        <div role="alert" className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
          {pickLocaleText(locale, 'تعذر تحميل الفئات حالياً.', 'Could not load the topics right now.', 'Kan de onderwerpen momenteel niet laden.')}
          <button type="button" onClick={() => void refetch()} className="ms-3 font-bold text-primary underline underline-offset-2">
            {pickLocaleText(locale, 'إعادة المحاولة', 'Retry', 'Opnieuw proberen')}
          </button>
        </div>
      ) : categories.length === 0 ? (
        <p className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
          {pickLocaleText(locale, 'لا توجد فئات منشورة لهذه المرحلة حالياً.', 'No topics are currently published for this stage.', 'Er zijn momenteel geen onderwerpen gepubliceerd voor dit niveau.')}
        </p>
      ) : (
        <div className={design.topicGrid} data-public-topic-grid>
          {categories.map((category,index) => {
            const name = pickLocalizedField(locale, { ar: category.NameAr, en: category.NameEn, nl: category.NameNl });
            const description = pickLocalizedField(locale, { ar: category.DescriptionAr, en: category.DescriptionEn, nl: category.DescriptionNl });
            const iconUrl = category.Icon?.trim() ?? '';
            return (
              <article
                key={category.Id}
                className={design.topicCard} data-public-topic-card
                style={{ "--stage-accent": stageAccent } as import("react").CSSProperties}
              >
                <div className={design.cardIndex} aria-hidden="true"><span dir="ltr">{String(index+1).padStart(2,"0")}</span><span className={design.indexRule}/></div>
                <div
                  className="flex h-12 w-12 items-center justify-center atlas-topic-glyph border"
                  style={{ backgroundColor: `${stageAccent}20`, borderColor: `${stageAccent}55` }}
                >
                  {iconUrl.startsWith('https://') || iconUrl.startsWith('/') ? (
                    <StageTopicArtwork src={iconUrl} size={44} accent={stageAccent}/>
                  ) : iconUrl && iconUrl.length <= 4 ? (
                    <span aria-hidden="true" className="text-2xl">{iconUrl}</span>
                  ) : (
                    <BookOpenText aria-hidden="true" className="h-7 w-7" style={{ color: stageAccent }} />
                  )}
                </div>
                <h3 className="text-base font-bold sm:text-lg" style={{ color: stageInk }}>{name}</h3>
                {description?.trim() && (
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">{description}</p>
                )}
                <div className={`${design.topicActions} mt-auto justify-between`}>
                  <span className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-extrabold"
                    style={{ color: stageInk, backgroundColor: stageAccent + '14' }}>
                    <Calculator className="h-4 w-4" aria-hidden="true" />
                    {category.ProblemsCount ?? 0} {pickLocaleText(locale, 'مسألة', 'problems', 'opgaven')}
                  </span>
                  <CategorySkillsPopover stageId={stageId} category={category} trigger={<button type="button"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border mw-topic-action px-3 py-2 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" style={{ color: stageInk }}>
                    <ListChecks className="h-4 w-4" aria-hidden="true" />
                    {pickLocaleText(locale, 'عرض المهارات', 'View skills', 'Vaardigheden bekijken')}
                  </button>}/>
                </div>
              </article>
            );
          })}
        </div>
      )}

      </>}
      {!isAuthenticated && (
        <div className="mt-8 flex justify-center border-t border-border pt-6">
          <Link href="/register" data-stage-join className="inline-flex min-h-11 items-center justify-center mw-button-standard mw-button-primary mw-button-wave px-6 py-3 text-sm font-bold text-primary-foreground">
            {pickLocaleText(locale, 'انضم لنا', 'Join us', 'Doe mee')}
          </Link>
        </div>
      )}
    </section>
  );
}
