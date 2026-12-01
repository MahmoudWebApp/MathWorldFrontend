'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Mail, Phone, MapPin, ExternalLink } from 'lucide-react';
import { useGetPublicBrandQuery, publishedSocialLinks } from '@/store/api/platformBrandApi';
import { socialLinks as icons } from '@/components/layout/socialLinks';

export function ContactLinks() {
  const ar = useLocale() === 'ar';
  const t = useTranslations('contact');
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const query = useGetPublicBrandQuery(undefined, { skip: !hydrated, refetchOnMountOrArgChange: 60 });
  // Another layout boundary may already have populated the shared brand cache.
  // Keep the first render identical to the server, even in that case.
  const isLoading = !hydrated || query.isLoading || query.isUninitialized;
  const isError = hydrated && query.isError;
  const refetch = query.refetch;
  const profile = hydrated ? query.data?.Profile : undefined;
  const published = publishedSocialLinks(profile);
  const address = ar ? profile?.ContactAddressAr : profile?.ContactAddressEn;
  return <section className="mw-contact-panel">
    <div className="space-y-4"><header><h2 className="text-xl font-bold">{ar?'معلومات التواصل':'Contact information'}</h2></header>
      {isLoading && <p role="status" className="text-center">{ar?'جارٍ التحميل…':'Loading…'}</p>}
      {isError && <p role="alert" className="text-center">{ar?'تعذّر تحميل بيانات التواصل.':'Could not load contact details.'} <button type="button" className="text-primary underline" onClick={()=>void refetch()}>{ar?'إعادة المحاولة':'Retry'}</button></p>}
      {!isLoading && !isError && !profile?.SupportEmail && !profile?.Phone && !address && published.length===0 && <p className="text-center text-muted-foreground">{ar?'لا توجد بيانات تواصل منشورة حالياً.':'No contact details are published yet.'}</p>}
      {profile?.SupportEmail && <div className="mw-contact-rail"><Mail className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true"/><div className="min-w-0"><h3 className="font-bold">{t('email.title')}</h3><a dir="ltr" className="break-all text-primary underline" href={`mailto:${profile.SupportEmail}`}>{profile.SupportEmail}</a></div></div>}
      {(profile?.Phone || address) && <div className="space-y-3 border-b border-border pb-4">{profile?.Phone && <div className="flex items-start gap-3"><Phone className="mt-1 h-5 w-5 shrink-0 text-primary"/><div className="min-w-0"><h3 className="font-bold">{ar?'الهاتف':'Phone'}</h3><a dir="ltr" className="break-all text-primary underline" href={`tel:${profile.Phone.replace(/[^+\d]/g,'')}`}>{profile.Phone}</a></div></div>}{address && <div className="flex items-start gap-3"><MapPin className="mt-1 h-5 w-5 shrink-0 text-primary"/><p className="min-w-0 break-words">{address}</p></div>}</div>}
      {published.length>0 && <div className="space-y-4 text-center"><h2 className="text-lg font-bold">{t('social.title')}</h2><div className="flex flex-wrap justify-center gap-3">{published.map(link=><a key={link.Platform} href={link.Url} target="_blank" rel="noopener noreferrer" aria-label={ar?link.LabelAr:link.LabelEn} title={ar?link.LabelAr:link.LabelEn} className="grid h-14 w-14 shrink-0 place-items-center rounded-xl mw-social-brand [&_svg]:h-6 [&_svg]:w-6 sm:h-16 sm:w-16 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{icons.find(icon=>icon.name.toLowerCase()===link.Platform.toLowerCase())?.icon ?? <ExternalLink className="h-5 w-5" />}</a>)}</div></div>}
    </div>
  </section>;
}
