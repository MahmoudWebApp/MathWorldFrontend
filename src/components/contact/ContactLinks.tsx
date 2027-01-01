'use client';

import { useLocale, useTranslations } from 'next-intl';
import { pickLocaleText } from '@/i18n/text';
import { useEffect, useState } from 'react';
import { Mail, Phone, MapPin } from 'lucide-react';
import { useGetPublicBrandQuery, publishedSocialLinks } from '@/store/api/platformBrandApi';
import { SocialBrandLink } from '@/components/layout/SocialBrandLink';

export function ContactLinks() {
  const locale = useLocale();
  const ar = locale === 'ar';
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
    <div className="space-y-4"><header><h2 className="text-xl font-bold">{pickLocaleText(locale,'معلومات التواصل','Contact information','Contactgegevens')}</h2></header>
      {isLoading && <p role="status" className="text-center">{pickLocaleText(locale,'جارٍ التحميل…','Loading…','Laden…')}</p>}
      {isError && <p role="alert" className="text-center">{pickLocaleText(locale,'تعذّر تحميل بيانات التواصل.','Could not load contact details.','Kan contactgegevens niet laden.')} <button type="button" className="text-primary underline" onClick={()=>void refetch()}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button></p>}
      {!isLoading && !isError && !profile?.SupportEmail && !profile?.Phone && !address && published.length===0 && <p className="text-center text-muted-foreground">{pickLocaleText(locale,'لا توجد بيانات تواصل منشورة حالياً.','No contact details are published yet.','Er zijn nog geen contactgegevens gepubliceerd.')}</p>}
      {profile?.SupportEmail && <div className="mw-contact-rail"><Mail className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true"/><div className="min-w-0"><h3 className="font-bold">{t('email.title')}</h3><a dir="ltr" className="break-all text-primary underline" href={`mailto:${profile.SupportEmail}`}>{profile.SupportEmail}</a></div></div>}
      {(profile?.Phone || address) && <div className="space-y-3 border-b border-border pb-4">{profile?.Phone && <div className="flex items-start gap-3"><Phone className="mt-1 h-5 w-5 shrink-0 text-primary"/><div className="min-w-0"><h3 className="font-bold">{pickLocaleText(locale,'الهاتف','Phone','Telefoon')}</h3><a dir="ltr" className="break-all text-primary underline" href={`tel:${profile.Phone.replace(/[^+\d]/g,'')}`}>{profile.Phone}</a></div></div>}{address && <div className="flex items-start gap-3"><MapPin className="mt-1 h-5 w-5 shrink-0 text-primary"/><p className="min-w-0 break-words">{address}</p></div>}</div>}
      {published.length>0 && <div className="space-y-4 text-center"><h2 className="text-lg font-bold">{t('social.title')}</h2><div className="flex flex-wrap justify-center gap-3">{published.map(link=><SocialBrandLink key={link.Platform} social={link} ar={ar}/>)}</div></div>}
    </div>
  </section>;
}
