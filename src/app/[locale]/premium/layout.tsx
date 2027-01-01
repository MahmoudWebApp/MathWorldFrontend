import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/publicCurriculum';
import { pickLocaleText } from '@/i18n/text';

export async function generateMetadata({
  params,
}: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const title = pickLocaleText(
    locale,
    'مقارنة حساب Free وPremium | MathSuper',
    'Free vs Premium features | MathSuper',
    'Gratis vs. Premium-functies | MathSuper'
  );
  const description = pickLocaleText(
    locale,
    'قارن بين حساب MathSuper المجاني والمدفوع، والفئات المفتوحة، والتحديات اليومية، والتقارير. لا توجد أسعار معروضة حالياً.',
    'Compare MathSuper Free and Premium accounts, learning topics, daily challenges and reports. No prices are published yet.',
    'Vergelijk MathSuper Gratis en Premium-accounts, onderwerpen, dagelijkse uitdagingen en rapporten. Er zijn nog geen prijzen gepubliceerd.'
  );
  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/premium`,
      languages: { ar: `${SITE_URL}/ar/premium`, en: `${SITE_URL}/en/premium` },
    },
    robots: locale === 'nl' ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: 'MathSuper',
      url: `${SITE_URL}/${locale}/premium`,
      images: [{ url: `${SITE_URL}/mathworld-logo.png`, alt: 'MathSuper' }],
    },
  };
}

export default function PremiumPublicLayout({ children }: { children: React.ReactNode }) {
  return children;
}
