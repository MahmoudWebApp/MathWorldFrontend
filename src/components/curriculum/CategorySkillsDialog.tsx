'use client';

import { BookOpenCheck, RefreshCw } from 'lucide-react';
import { useLocale } from 'next-intl';

import * as Popover from '@radix-ui/react-popover';
import { cloneElement, useRef, type ReactElement, type ReactNode } from 'react';
import { MathWorldLoading } from '@/components/ui/MathWorldLoading';
import { pickLocaleText, pickLocalizedField } from '@/i18n/text';
import { useGetPublishedStageSkillsQuery } from '@/store/api/curriculumApi';

/**
 * Same API-owned, published-only learning outcomes in public and learner pages.
 * CurriculumSkills already has CategoryId and both languages; duplicating the
 * relationship in a string field on Categories would create two sources of truth.
 */
export function SkillsPopover({trigger,title,children}:{trigger:ReactElement;title:string;children:ReactNode}){
  const locale=useLocale();
  const ar=locale==='ar';
  // A non-modal Radix popover keeps focus wherever it was; restore it to the
  // trigger on Escape so keyboard dismissal is deterministic for screen readers
  // and the responsive smoke contract ("Escape must restore focus to the skills trigger").
  const triggerRef=useRef<HTMLElement|null>(null);
  const focusTrigger=()=>{triggerRef.current?.focus?.();};
  return <Popover.Root modal={false}>
    <Popover.Trigger asChild>{cloneElement(
      trigger as ReactElement<Record<string, unknown> & { ref?: unknown}>,
      { ref: triggerRef },
    )}</Popover.Trigger>
    <Popover.Portal><Popover.Content dir={ar?'rtl':'ltr'} side="bottom" align="start" sideOffset={9} collisionPadding={12} data-skills-popover onEscapeKeyDown={focusTrigger} className="mw-skills-popover z-[70] w-[min(88vw,430px)] max-h-[min(70vh,var(--radix-popover-content-available-height))] overflow-y-auto rounded-none border border-border border-t-2 border-t-primary bg-popover p-4 text-popover-foreground outline-none focus-visible:outline-2 focus-visible:outline-primary">
      
      <div className="mb-3 space-y-1 border-b pb-3"><h3 className="flex items-center gap-2 font-bold text-primary"><BookOpenCheck className="h-5 w-5"/>{pickLocaleText(locale,'المهارات التعليمية','Learning skills','Leervaardigheden')}</h3><p className="text-sm text-muted-foreground">{title}</p></div>
      {children}
    </Popover.Content></Popover.Portal>
  </Popover.Root>;
}
export function CategorySkillsPopover({stageId,category,trigger}:{stageId:number;category:{Id:number;NameAr:string;NameEn:string;NameNl?:string|null};trigger:ReactElement}){
  const locale=useLocale();
  return <SkillsPopover trigger={trigger} title={pickLocalizedField(locale,{ar:category.NameAr,en:category.NameEn,nl:category.NameNl})}><PublishedSkills stageId={stageId} categoryId={category.Id}/></SkillsPopover>;
}
function PublishedSkills({stageId,categoryId}:{stageId:number;categoryId:number}){
  const locale=useLocale();
  const {currentData:skills,isLoading,isFetching,isError,refetch}=useGetPublishedStageSkillsQuery(stageId,{skip:stageId<=0});
  const published=(skills??[]).filter(skill=>skill.CategoryId===categoryId);
  return <div className="space-y-3">
        {isLoading || (isFetching && !skills) ? (
          <MathWorldLoading compact />
        ) : isError || !skills ? (
          <div role="alert" className="space-y-3 text-sm">
            <p>{pickLocaleText(locale, 'تعذّر تحميل مهارات هذه الفئة من الخادم.', 'Could not load skills for this topic.', 'Kan de vaardigheden voor dit onderwerp niet laden.')}</p>
            <button type="button" onClick={() => void refetch()}
              className="inline-flex min-h-10 items-center gap-2 mw-button-standard mw-button-primary px-4 font-bold text-primary-foreground">
              <RefreshCw className="h-4 w-4" />
              {pickLocaleText(locale, 'إعادة المحاولة', 'Retry', 'Opnieuw proberen')}
            </button>
          </div>
        ) : published.length ? (
          <div className="max-h-[55vh] space-y-3 overflow-y-auto">
            {published.map((skill, index) => {
              const skillName = pickLocalizedField(locale, { ar: skill.NameAr, en: skill.NameEn, nl: (skill as { NameNl?: string | null }).NameNl });
              const skillDesc = pickLocalizedField(locale, { ar: skill.DescriptionAr, en: skill.DescriptionEn, nl: (skill as { DescriptionNl?: string | null }).DescriptionNl });
              return (
              <div key={skill.StableKey} className="border-b border-border/80 px-1 py-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-primary/25 bg-primary/10 text-xs font-bold text-primary">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-bold text-foreground">{skillName}</h3>
                    {skillDesc.trim() && skillDesc.trim() !== skillName.trim() && (
                      <p className="mt-1 text-sm leading-7 text-muted-foreground">
                        {skillDesc}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
            {pickLocaleText(
              locale,
              'مهارات هذه الفئة قيد المراجعة التعليمية، وما منشورة للعرض بعد.',
              'The learning objectives for this topic are under editorial review and are not published yet.',
              'De leerdoelen voor dit onderwerp worden nog redactioneel beoordeeld en zijn nog niet gepubliceerd.'
            )}
          </p>
        )}
        <p className="text-xs leading-6 text-muted-foreground">
          {pickLocaleText(
            locale,
            'المهارات أهداف تعلّم، مو نسب إتقان أو شهادات اعتماد. تقدّمك بينحسب من محاولاتك الفعلية.',
            'These are learning objectives, not mastery claims or accreditation. Progress uses actual attempts.',
            'Dit zijn leerdoelen, geen beheersingsclaims of accreditatie. Je voortgang is gebaseerd op je echte pogingen.'
          )}
        </p>
    </div>;
}
