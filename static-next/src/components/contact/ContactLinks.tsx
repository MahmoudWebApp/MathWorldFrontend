'use client';

import { useLocale, useTranslations } from 'next-intl';

import { Mail, Phone, MapPin } from 'lucide-react';
import { publishedSocialLinks, type BrandView } from '@/store/api/platformBrandApi';
import snapshot from '@/static-data/snapshot.json';
import { SocialBrandLink } from '@/components/layout/SocialBrandLink';

export function ContactLinks() {
  const ar = useLocale() === 'ar';
  const t = useTranslations('contact');
  const brand:BrandView=snapshot.brand;
  const profile=brand.Profile;
  const published = publishedSocialLinks(profile);
  const address = ar ? profile?.ContactAddressAr : profile?.ContactAddressEn;
  return <section className="mw-contact-panel">
    <div className="space-y-4"><header><h2 className="text-xl font-bold">{ar?'معلومات التواصل':'Contact information'}</h2></header>
      {profile?.SupportEmail && <div className="mw-contact-rail"><Mail className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true"/><div className="min-w-0"><h3 className="font-bold">{t('email.title')}</h3><a dir="ltr" className="break-all text-primary underline" href={`mailto:${profile.SupportEmail}`}>{profile.SupportEmail}</a></div></div>}
      {(profile?.Phone || address) && <div className="space-y-3 border-b border-border pb-4">{profile?.Phone && <div className="flex items-start gap-3"><Phone className="mt-1 h-5 w-5 shrink-0 text-primary"/><div className="min-w-0"><h3 className="font-bold">{ar?'الهاتف':'Phone'}</h3><a dir="ltr" className="break-all text-primary underline" href={`tel:${profile.Phone.replace(/[^+\d]/g,'')}`}>{profile.Phone}</a></div></div>}{address && <div className="flex items-start gap-3"><MapPin className="mt-1 h-5 w-5 shrink-0 text-primary"/><p className="min-w-0 break-words">{address}</p></div>}</div>}
      {published.length>0 && <div className="space-y-4 text-center"><h2 className="text-lg font-bold">{t('social.title')}</h2><div className="flex flex-wrap justify-center gap-3">{published.map(link=><SocialBrandLink key={link.Platform} social={link} ar={ar}/>)}</div></div>}
    </div>
  </section>;
}
