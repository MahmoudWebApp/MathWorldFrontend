'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { useGetPublicBrandQuery, isSafeBrandLogo } from '@/store/api/platformBrandApi';
import { cn } from '@/lib/utils';
import { BrandMark } from '@/components/layout/BrandMark';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  const ar = useLocale() === 'ar';
  const [hydrated,setHydrated]=useState(false);
  useEffect(()=>setHydrated(true),[]);
  const { data: fetchedBrand } = useGetPublicBrandQuery(undefined, { skip:!hydrated, refetchOnMountOrArgChange: 60 });
  // Match server markup even when another layout boundary already filled the cache.
  const data=hydrated?fetchedBrand:undefined;
  const [failedLogo, setFailedLogo] = useState('');
  const logo = data?.Profile.LogoUrl;
  const customLogo = logo && data && !(/\/mathworld-mark-(?:transparent-v3\.png|balanced-v4\.(?:svg|png)|gradient-v5\.png)(?:[?#].*)?$/i.test(logo)) && logo !== failedLogo && isSafeBrandLogo(logo, data.WebsiteUrl) ? logo : null;
  const configuredName = ar ? data?.Profile.NameAr : data?.Profile.NameEn;
  const name = !configuredName || configuredName.trim().toLowerCase() === 'mathworld' ? 'MathSuper' : configuredName;
  return (
    <div className={cn(compact ? 'brand-logo-lockup' : 'brand-logo-lockup brand-logo-lockup-large', className)}>
      <span className={cn('brand-mark-shell', !compact && 'brand-mark-shell-large')}>
        {customLogo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={customLogo} alt={name} onError={() => setFailedLogo(customLogo)} className={cn('object-contain', compact ? 'h-11 w-11' : 'h-16 w-16')} />
        ) : <BrandMark className={compact ? 'h-11 w-11' : 'h-16 w-16'} />}
      </span>
      <span className={cn('brand-wordmark font-extrabold tracking-tight', compact ? 'hidden text-[1.2rem] min-[430px]:inline' : 'text-2xl')} dir="auto">
        {name.toLowerCase()==='mathsuper'?<span dir="ltr" aria-label="MathSuper" className="mw-brand-flow">MathSuper</span>:<span className="mw-brand-flow">{name}</span>}
      </span>
    </div>
  );
}
