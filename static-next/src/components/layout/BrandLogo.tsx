'use client';


import { useLocale } from 'next-intl';
import snapshot from '@/static-data/snapshot.json';
import { cn } from '@/lib/utils';
import { BrandMark } from '@/components/layout/BrandMark';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  const ar = useLocale() === 'ar';
  const data=snapshot.brand;
  const configuredName = ar ? data?.Profile.NameAr : data?.Profile.NameEn;
  const name = !configuredName || configuredName.trim().toLowerCase() === 'mathworld' ? 'MathSuper' : configuredName;
  return (
    <div className={cn(compact ? 'brand-logo-lockup' : 'brand-logo-lockup brand-logo-lockup-large', className)}>
      <span className={cn('brand-mark-shell', !compact && 'brand-mark-shell-large')}>
        {<BrandMark className={compact ? 'h-11 w-11' : 'h-16 w-16'} />}
      </span>
      <span className={cn('brand-wordmark font-extrabold tracking-tight', compact ? 'hidden text-[1.2rem] min-[430px]:inline' : 'text-2xl')} dir="auto">
        {name.toLowerCase()==='mathsuper'?<span dir="ltr" aria-label="MathSuper" className="mw-brand-flow">MathSuper</span>:<span className="mw-brand-flow">{name}</span>}
      </span>
    </div>
  );
}
