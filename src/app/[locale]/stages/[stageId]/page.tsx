import type { Metadata } from 'next';
import { getPublicCategories, getPublicStages, SITE_URL } from '@/lib/publicCurriculum';
import { getStageAccent } from '@/lib/stageVisuals';
import { pickLocaleText, pickLocalizedField } from '@/i18n/text';
import StageCategoriesClient from './StageCategoriesClient';

interface Props { params: Promise<{ locale: string; stageId: string }> }

export const revalidate = 120;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, stageId: raw } = await params;
  const stageId = Number(raw);
  const stage = (await getPublicStages()).find(s => s.Id === stageId);
  const name = pickLocalizedField(locale, {
    ar: stage?.NameAr,
    en: stage?.NameEn,
    nl: (stage as { NameNl?: string | null } | undefined)?.NameNl,
  }) || pickLocaleText(locale, 'مرحلة تعليمية', 'Learning stage', 'Onderwijsniveau');
  const description = pickLocalizedField(locale, {
    ar: stage?.DescriptionAr,
    en: stage?.DescriptionEn,
    nl: (stage as { DescriptionNl?: string | null } | undefined)?.DescriptionNl,
  }).trim()
    || pickLocaleText(locale,
      'استكشف فئات الرياضيات والمهارات المرتبطة بهذه المرحلة.',
      'Explore this stage’s coherent mathematics topics and learning skills.',
      'Ontdek de wiskundeonderwerpen en leervaardigheden van dit niveau.');
  const path = `/stages/${stageId}`;
  return {
    title: `${name} | MathSuper`, description,
    alternates: {
      canonical: `${SITE_URL}/${locale}${path}`,
      languages: { ar: `${SITE_URL}/ar${path}`, en: `${SITE_URL}/en${path}` },
    },
    openGraph: {
      title: `${name} | MathSuper`, description, siteName: 'MathSuper',
      type: 'website', url: `${SITE_URL}/${locale}${path}`,
    },
    robots: locale === 'nl' || !stage || !Number.isSafeInteger(stageId) ? { index: false, follow: locale !== 'nl' } : undefined,
  };
}

export default async function StagePage({ params }: Props) {
  const { locale, stageId: raw } = await params;
  const stageId = Number(raw);
  const [stages, categories] = await Promise.all([getPublicStages(), getPublicCategories()]);
  const stage = stages.find(s => s.Id === stageId);
  const name = pickLocalizedField(locale, {
    ar: stage?.NameAr,
    en: stage?.NameEn,
    nl: (stage as { NameNl?: string | null } | undefined)?.NameNl,
  }) || pickLocaleText(locale, 'المرحلة التعليمية', 'Learning stage', 'Onderwijsniveau');
  const description = pickLocalizedField(locale, {
    ar: stage?.DescriptionAr,
    en: stage?.DescriptionEn,
    nl: (stage as { DescriptionNl?: string | null } | undefined)?.DescriptionNl,
  }).trim()
    || pickLocaleText(locale,
      'تعرّف إلى موضوعات الرياضيات والمهارات التي تنمّيها في هذه المرحلة.',
      'Explore mathematics topics and learning objectives for this stage.',
      'Ontdek de wiskundeonderwerpen en leerdoelen voor dit niveau.');
  const topics = categories
    .filter(topic => topic.StageId === stageId)
    .sort((a,b) => a.Order - b.Order);

  const schema = stage && locale !== 'nl' && {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name, description, inLanguage: locale, educationalLevel: name,
    url: `${SITE_URL}/${locale}/stages/${stageId}`,
    provider: { '@type': 'EducationalOrganization', name: 'MathSuper', url: SITE_URL },
    hasPart: topics.map(topic => ({
      '@type': 'LearningResource',
      name: pickLocalizedField(locale, { ar: topic.NameAr, en: topic.NameEn }),
      description: pickLocalizedField(locale, { ar: topic.DescriptionAr, en: topic.DescriptionEn }),
    })),
  };

  return (
    <div className="relative">
      <header className="mx-auto w-full max-w-[1480px] px-4 pb-5 pt-8 sm:px-6 lg:px-12">
        <div className="border-t-2 border-b border-b-border pb-5 pt-5" style={{borderTopColor:getStageAccent(stage || { Id: stageId })}}>
          <p className="mb-2 text-xs font-bold text-muted-foreground">{pickLocaleText(locale, "دليل المراحل التعليمية", "LEARNING STAGE ATLAS", "OVERZICHT ONDERWIJSNIVEAUS")}</p>
          <h1
            className="brand-display-title text-3xl font-black tracking-tight sm:text-5xl"
            style={{ color: `color-mix(in srgb, ${getStageAccent(stage || { Id: stageId })} var(--atlas-stage-ink-weight, 100%), var(--color-foreground))` }}
          >
            {name}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-8 text-muted-foreground sm:text-lg">
            {description}
          </p>
        </div>
      </header>
      <StageCategoriesClient stageId={stageId} />
      {schema && (
        <script type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
        />
      )}
    </div>
  );
}
