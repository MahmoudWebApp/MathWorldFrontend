'use client';

import { useLocale } from 'next-intl';
import { BookOpen, ChevronDown } from 'lucide-react';
import type { CategoryDto } from '@/store/api/categoriesApi';
import { pickLocaleText, pickLocalizedField } from '@/i18n/text';
import { useGetPublishedStageSkillsQuery } from '@/store/api/curriculumApi';

/**
 * Shows only explicitly published curriculum objectives from the API.
 * No fabricated mastery percentages; locked topics remain protected by
 * existing categories/probIems access policy.
 */
export function PublishedStageSkillsPanel({
  stageId,
  categories,
}: {
  stageId: number;
  categories: CategoryDto[];
}) {
  const locale = useLocale();
  const { data, isLoading, isError } = useGetPublishedStageSkillsQuery(stageId, {
    skip: stageId <= 0,
  });

  // Curriculum metadata must never break the main category list if the
  // backend has not yet been deployed or the draft skills are unpublished.
  if (isLoading || isError || !data?.length) return null;

  const groups = categories.map(category => ({
    category,
    skills: data.filter(skill => skill.CategoryId === category.Id),
  })).filter(group => group.skills.length > 0);

  if (!groups.length) return null;

  return (
    <details className="group mb-8 rounded-2xl border border-border/70 bg-card/80">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden sm:p-5">
        <BookOpen className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <span className="flex-1">
          <strong className="block text-sm font-extrabold sm:text-base">
            {pickLocaleText(locale, 'المهارات الرياضية المنشورة ضمن هذه المرحلة', 'Published learning skills in this stage', 'Gepubliceerde leervaardigheden voor dit niveau')}
          </strong>
          <span className="mt-1 block text-xs leading-6 text-muted-foreground">
            {pickLocaleText(
              locale,
              `استكشف ${data.length} مهارات موزعة حسب فئات واضحة، مع استمرار تطوير تغطية المنهج.`,
              `Explore ${data.length} skills grouped by coherent topics, with more curriculum coverage under development.`,
              `Ontdek ${data.length} vaardigheden gegroepeerd per onderwerp, terwijl de dekking van het curriculum verder wordt uitgebreid.`
            )}
          </span>
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="grid gap-3 border-t border-border/70 p-4 sm:grid-cols-2 sm:p-5">
        {groups.map(({ category, skills }) => (
          <section key={category.Id} className="rounded-xl border border-border/70 p-3">
            <h3 className="font-semibold">
              {pickLocalizedField(locale, { ar: category.NameAr, en: category.NameEn, nl: category.NameNl })}
            </h3>
            <ul className="mt-3 space-y-2">
              {skills.map(skill => {
                const name = pickLocalizedField(locale, { ar: skill.NameAr, en: skill.NameEn, nl: (skill as { NameNl?: string | null }).NameNl });
                const desc = pickLocalizedField(locale, { ar: skill.DescriptionAr, en: skill.DescriptionEn, nl: (skill as { DescriptionNl?: string | null }).DescriptionNl });
                return (
                <li key={skill.StableKey} className="rounded-lg bg-muted/50 px-3 py-2">
                  <div className="text-sm font-medium">
                    {name}
                  </div>
                  {desc.trim() && desc !== name && (
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {desc}
                    </p>
                  )}
                </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <p className="px-4 pb-4 text-xs leading-5 text-muted-foreground sm:px-5">
        {pickLocaleText(
          locale,
          'هذه أهداف تعليمية وليست شهادات اعتماد أو نسب إتقان؛ نتائج الطالب تُحسب فقط من محاولاته الفعلية.',
          'These are learning objectives, not accreditation or mastery scores. Learner results come only from real attempts.',
          'Dit zijn leerdoelen, geen accreditatie of beheersingsscores. Leerlingresultaten komen uitsluitend uit echte pogingen.'
        )}
      </p>
    </details>
  );
}
