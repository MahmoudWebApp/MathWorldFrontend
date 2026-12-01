import { getTranslations } from 'next-intl/server';
import {ContactForm} from '@/components/contact/ContactForm';
import { ContactHero } from '@/components/contact/ContactHero';
import { ContactLinks } from '@/components/contact/ContactLinks';

export async function generateMetadata({ 
  params 
}: { 
  params: Promise<{ locale: string }> 
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'contact.metadata' });
  
  return {
    title: t('title'),
    description: t('description'), 
  };
}

export default function ContactPage() {
  return (
    <div className="mw-contact-page flex flex-col">
      <ContactHero />
      <div className="mx-auto grid w-full max-w-6xl items-start gap-6 px-4 pt-6 pb-14 sm:px-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ContactForm />
        <ContactLinks />
      </div>
    </div>
  );
}