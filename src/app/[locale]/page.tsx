// File: app/[locale]/page.tsx
// Next.js 15 - params is a Promise, must use await

import { getTranslations } from 'next-intl/server';
import { SITE_URL } from '@/lib/publicCurriculum';
import { HeroSection } from "@/components/home/HeroSection";
import { StagesSection } from '@/components/home/StagesSection';
import { StatsSection } from '@/components/about/StatsSection';
import { CurriculumSourcesSection } from '@/components/curriculum/CurriculumSourcesSection';


export async function generateMetadata({ 
  params 
}: { 
  params: Promise<{ locale: string }> 
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  
  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: `${SITE_URL}/${locale}`,
      languages: { ar: `${SITE_URL}/ar`, en: `${SITE_URL}/en` },
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
      siteName: 'MathSuper', type: 'website',
      url: `${SITE_URL}/${locale}`,
      images: [{ url: `${SITE_URL}/mathworld-logo.png`, alt: 'MathSuper' }],
    }, 
  };
}

export default function HomePage() {
  return (
    <div className="flex flex-col">
      <HeroSection />
      <StagesSection />
      <CurriculumSourcesSection architecture />
      <StatsSection architecture />
    </div>
  );
}