"use client"; // Note: Footer is now a Client component for Framer Motion interactions

import { Link } from '@/i18n/routing';
import {useEffect,useState} from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { pickLocaleText } from '@/i18n/text';
import { useGetPublicBrandQuery, publishedSocialLinks, defaultSocialLinks } from '@/store/api/platformBrandApi';
import { SocialBrandLink } from './SocialBrandLink';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const t = useTranslations();
  const locale = useLocale();
  const ar = locale === 'ar';
  const [hydrated,setHydrated]=useState(false);
  useEffect(()=>setHydrated(true),[]);
  const { data: fetchedBrand } = useGetPublicBrandQuery(undefined, { skip:!hydrated, refetchOnMountOrArgChange: 60 });
  const brand=hydrated?fetchedBrand:undefined;
  const profile = brand?.Profile;
  const published = brand?.Revision===0 && !profile?.SocialLinks.length ? defaultSocialLinks : publishedSocialLinks(profile);

  const footerLinks = [
    {
      title: t('footer.links'),
      links: [
        { href: '/', label: t('nav.home') },
        { href: '/stages', label: t('nav.stages') },
        { href: '/premium', label: t('nav.plans') },
        { href: '/about', label: t('footer.about') },
      ],
    },
    {
      title: t('footer.support'),
      links: [
        { href: '/contact', label: t('footer.contact') },
        { href: '/privacy', label: t('footer.privacy') },
      ],
    },
  ];

  return (
    <footer data-architecture-footer className="relative z-10 border-t border-border bg-background">
      <div className="mx-auto max-w-[1480px] px-4 sm:px-8 lg:px-[5vw]">
        <div className="flex items-center justify-between gap-4 border-b border-border py-3">
          <span className="text-xs font-extrabold text-muted-foreground" dir="ltr">MATHSUPER / ∞</span>
          <span className="text-xs font-bold text-muted-foreground">{pickLocaleText(locale, 'استمر في الاكتشاف', 'KEEP EXPLORING', 'BLIJF ONTDEKKEN')}</span>
        </div>
        <div className="grid gap-6 py-6 lg:grid-cols-[1.15fr_1fr_.55fr] lg:gap-8 lg:py-8">
          <div className="min-w-0">
            <Link href="/" className="inline-flex items-center" aria-label="MathSuper"><BrandLogo className="w-[190px]"/></Link>
            <p className="mt-4 max-w-md text-sm leading-7 text-muted-foreground">{(locale==='nl'?t('footer.description'):(ar?profile?.DescriptionAr:profile?.DescriptionEn))||t('footer.description')}</p>
            <div className="mt-4 space-y-2 text-sm">
              {profile?.SupportEmail&&<p className="break-all"><a href={`mailto:${profile.SupportEmail}`}>{profile.SupportEmail}</a></p>}
              {profile?.Phone&&<p dir="ltr">{profile.Phone}</p>}
              {(ar?profile?.ContactAddressAr:profile?.ContactAddressEn)&&<p>{ar?profile?.ContactAddressAr:profile?.ContactAddressEn}</p>}
            </div>
            {published.length>0&&<div className="mt-5 flex flex-wrap gap-2">
              {published.map(social=><SocialBrandLink key={social.Platform} social={social} ar={ar}/>)}
            </div>}
          </div>
          <div className="grid min-w-0 grid-cols-2 gap-5">
            {footerLinks.map(column=><div key={column.title} className="min-w-0">
              <h3 className="mb-3 text-sm font-extrabold">{column.title}</h3>
              <ul>{column.links.map(link=><li key={link.href} className="border-b border-border">
                <Link href={link.href} className="group flex min-h-11 items-center justify-between gap-2 py-2 text-sm text-muted-foreground hover:text-primary">
                  <span>{link.label}</span>
                </Link></li>)}</ul>
            </div>)}
          </div>
          <div className="hidden items-center justify-center lg:flex" aria-hidden="true">
            <svg viewBox="0 0 160 160" className="w-full max-w-44 text-primary" fill="none" stroke="currentColor">
              <circle cx="80" cy="80" r="72" strokeOpacity=".22"/>
              {Array.from({length:12},(_,i)=><ellipse key={i} cx="80" cy="80" rx="68" ry="25" transform={`rotate(${i*15} 80 80)`} strokeOpacity={.2+i*.035}/>)}
              <circle cx="80" cy="80" r="4" fill="currentColor"/>
            </svg>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-3 text-xs text-muted-foreground">
          <p suppressHydrationWarning>{t('footer.copyright',{year:new Date().getFullYear()})}</p><span dir="ltr" aria-hidden="true" className="font-bold">π / e / φ</span>
        </div>
      </div>
    </footer>
  );
}
