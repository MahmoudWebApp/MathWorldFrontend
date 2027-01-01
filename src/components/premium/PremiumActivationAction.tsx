'use client';
import { useLocale } from 'next-intl';
import { MessageCircle } from 'lucide-react';
import { getPremiumActivation } from '@/lib/premium-activation';

interface PremiumActivationActionProps {
  ar: boolean;
  showPrice?: boolean;
}

/** Shared customer support action; it does not create an order or grant Premium. */
export function PremiumActivationAction({ ar, showPrice = true }: PremiumActivationActionProps) {
  const activation = getPremiumActivation(ar, useLocale());
  return (
    <div className="w-full space-y-3">
      {showPrice && <p className="text-lg font-extrabold text-foreground">{activation.price}</p>}
      <p className="text-sm leading-6 text-muted-foreground">{activation.description}</p>
      <a href={activation.href} target="_blank" rel="noopener noreferrer"
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#176b42] px-4 py-3 text-center text-sm font-bold text-white hover:bg-[#125735] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b42] sm:w-auto">
        <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
        {activation.label}
      </a>
    </div>
  );
}
