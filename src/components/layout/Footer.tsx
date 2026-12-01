"use client"; // Note: Footer is now a Client component for Framer Motion interactions

import { Link } from '@/i18n/routing';
import {useEffect,useState} from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { ExternalLink } from 'lucide-react';
import { useGetPublicBrandQuery, publishedSocialLinks, defaultSocialLinks } from '@/store/api/platformBrandApi';
import { socialLinks } from './socialLinks';
import { motion, useReducedMotion } from 'framer-motion';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const t = useTranslations();
  const ar = useLocale() === 'ar';
  const reduced=useReducedMotion();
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
        <div className="flex items-center justify-between gap-4 border-b border-border py-5">
          <span className="text-xs font-extrabold text-muted-foreground" dir="ltr">MATHSUPER / ∞</span>
          <span className="text-xs font-bold text-muted-foreground">{ar?'استمر في الاكتشاف':'KEEP EXPLORING'}</span>
        </div>
        <div className="grid gap-8 py-9 lg:grid-cols-[1.15fr_1fr_.55fr] lg:gap-10 lg:py-12">
          <div className="min-w-0">
            <Link href="/" className="inline-flex items-center" aria-label="MathSuper"><BrandLogo className="w-[190px]"/></Link>
            <p className="mt-4 max-w-md text-sm leading-7 text-muted-foreground">{(ar?profile?.DescriptionAr:profile?.DescriptionEn)||t('footer.description')}</p>
            <div className="mt-4 space-y-2 text-sm">
              {profile?.SupportEmail&&<p className="break-all"><a href={`mailto:${profile.SupportEmail}`}>{profile.SupportEmail}</a></p>}
              {profile?.Phone&&<p dir="ltr">{profile.Phone}</p>}
              {(ar?profile?.ContactAddressAr:profile?.ContactAddressEn)&&<p>{ar?profile?.ContactAddressAr:profile?.ContactAddressEn}</p>}
            </div>
            {published.length>0&&<div className="mt-5 flex flex-wrap gap-2">
              {published.map(social=><motion.a key={social.Platform} href={social.Url} target="_blank" rel="noopener noreferrer"
                whileTap={reduced?undefined:{scale:.94}} className="mw-social-brand grid h-11 w-11 shrink-0 place-items-center rounded-none border focus-visible:outline-2"
                aria-label={ar?social.LabelAr:social.LabelEn}>
                {socialLinks.find(item=>item.name.toLowerCase()===social.Platform.toLowerCase())?.icon??<ExternalLink className="h-4 w-4"/>}
              </motion.a>)}
            </div>}
          </div>
          <div className="grid min-w-0 grid-cols-2 gap-5">
            {footerLinks.map(column=><div key={column.title} className="min-w-0">
              <h3 className="mb-3 text-sm font-extrabold">{column.title}</h3>
              <ul>{column.links.map(link=><li key={link.href} className="border-b border-border">
                <Link href={link.href} className="group flex min-h-11 items-center justify-between gap-2 py-2 text-sm text-muted-foreground hover:text-primary">
                  <span>{link.label}</span><ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-60 transition-transform group-hover:-translate-y-0.5" aria-hidden="true"/>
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-5 text-xs text-muted-foreground">
          <p suppressHydrationWarning>{t('footer.copyright',{year:new Date().getFullYear()})}</p><span dir="ltr" aria-hidden="true" className="font-bold">π / e / φ</span>
        </div>
      </div>
    </footer>
  );
}
