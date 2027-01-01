'use client';

import type { ReactNode } from 'react';
import { useLocale } from 'next-intl';
import { CheckCircle2, Crown } from 'lucide-react';
import type { getPremiumBenefits } from '@/lib/premium-benefits';
import { pickLocaleText } from '@/i18n/text';
import { getPremiumActivation } from '@/lib/premium-activation';

interface PlanComparisonProps {
  ar: boolean;
  freeFeatures: readonly string[];
  premiumFeatures: ReturnType<typeof getPremiumBenefits>;
  currentPlan?: 'free' | 'premium';
  premiumAction?: ReactNode;
}

/** One composition for public plans and authenticated upgrades. Only account actions differ. */
export function PlanComparison({ ar, freeFeatures, premiumFeatures, currentPlan, premiumAction }: PlanComparisonProps) {
  const locale = useLocale();
  const effectiveLocale = locale || (ar ? 'ar' : 'en');
  const currentLabel = pickLocaleText(effectiveLocale, 'خطتك الحالية', 'Current plan', 'Huidig abonnement');
  const tiers = [
    { id: 'free', title: 'Free', features: freeFeatures.map((text, index) => ({ id: String(index), text, Icon: CheckCircle2 })) },
    { id: 'premium', title: 'Premium', features: premiumFeatures.map(feature => ({ id: feature.id, text: pickLocaleText(effectiveLocale, feature.ar, feature.en, feature.nl), Icon: feature.icon })) },
  ] as const;
  return (
    <div data-plan-comparison className="grid min-w-0 gap-5">
      {tiers.map((tier, index) => (
        <section key={tier.id} data-plan-tier={tier.id} data-current-plan={currentPlan === tier.id}
          className="min-w-0 border border-border bg-card">
          <header className={`flex min-w-0 flex-wrap items-center justify-between gap-3 border-t-2 border-b border-b-border px-4 py-4 sm:px-6 ${tier.id === 'premium' ? 'border-t-[#806000] dark:border-t-[#FFD700]' : 'border-t-muted-foreground/50'}`}>
            <div className="flex min-w-0 items-center gap-3">
              <span dir="ltr" className="font-mono text-xs font-bold text-muted-foreground" aria-hidden="true">0{index + 1}</span>
              <h2 className="flex min-w-0 items-center gap-2 text-2xl font-black">
                {tier.id === 'premium' && <Crown className="h-5 w-5 shrink-0 mw-reward-icon" aria-hidden="true"/>}
                {tier.title}
              </h2>
            </div>
            {tier.id === 'premium' && <p className="text-lg font-black text-[#806000] dark:text-[#FFD700]">{getPremiumActivation(ar, locale).price}</p>}
            {currentPlan === tier.id && <span className={`inline-flex items-center gap-2 border px-3 py-1.5 text-xs font-bold ${tier.id==='premium'?'border-[#806000]/35 bg-[#FFD700]/10 text-[#806000] dark:text-[#FFD700]':'border-primary/30 bg-primary/10 text-primary'}`}>
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true"/>{currentLabel}
            </span>}
          </header>
          <ul className={`grid min-w-0 gap-px bg-border ${tier.id === 'free' ? 'md:grid-cols-3' : 'sm:grid-cols-2'}`}>
            {tier.features.map(({id, text, Icon}) => (
              <li key={id} className="flex min-w-0 items-start gap-3 bg-card px-4 py-4 text-sm leading-6 sm:px-5">
                <Icon data-plan-feature-icon={id} className={`mt-1 h-4 w-4 shrink-0 ${id==='challenge'?'text-red-700 dark:text-red-400':tier.id==='premium'?'mw-reward-icon':'text-primary'}`} aria-hidden="true"/>
                <span className="min-w-0 break-words">{text}{id==='exams' && <span className="text-muted-foreground"> {pickLocaleText(effectiveLocale, '(عند إتاحة الميزة)', '(when available)', '(indien beschikbaar)')}</span>}</span>
              </li>
            ))}
          </ul>
          {tier.id === 'premium' && premiumAction && <div className="flex flex-wrap justify-end border-t border-border px-4 py-3 sm:px-6">{premiumAction}</div>}
        </section>
      ))}
    </div>
  );
}
