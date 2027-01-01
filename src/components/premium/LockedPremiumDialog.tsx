'use client';

import { type ReactNode, useState } from 'react';
import { useLocale } from 'next-intl';
import { pickLocaleText } from '@/i18n/text';
import { LockKeyhole } from 'lucide-react';
import { getPremiumBenefits } from '@/lib/premium-benefits';
import { PremiumActivationAction } from './PremiumActivationAction';
import { useGetCustomExamAvailabilityQuery } from '@/store/api/usersApi';
import { Link } from '@/i18n/routing';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader,
  DialogTitle, DialogTrigger,
} from '@/components/ui/Dialog';

interface LockedPremiumDialogProps {
  children: ReactNode;
  topicName?: string;
  featureName?: string;
}

/** Accessible, shared paywall explanation. Never grants access in the client. */
export function LockedPremiumDialog({ children, topicName, featureName }: LockedPremiumDialogProps) {
  const locale = useLocale();
  const [open,setOpen]=useState(false);
  const {currentData:exams}=useGetCustomExamAvailabilityQuery(undefined,{skip:!open});
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="w-[min(94vw,30rem)] rounded-3xl p-5 sm:p-7">
        <DialogHeader>
          <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <LockKeyhole className="h-6 w-6" aria-hidden="true" />
          </span>
          <DialogTitle className="text-xl font-extrabold leading-8">
            {pickLocaleText(locale, 'مميزات Premium', 'Premium benefits', 'Premium-voordelen')}
          </DialogTitle>
          <DialogDescription className="pt-1 text-sm leading-7">
            {featureName
              ? pickLocaleText(locale, `ميزة «${featureName}» متاحة بعد ترقية حسابك.`, `Upgrade to unlock “${featureName}”.`, `Upgrade je account om “${featureName}” te ontgrendelen.`)
              : topicName
              ? pickLocaleText(locale, `فئة «${topicName}» متاحة عند ترقية حسابك.`, `Upgrade to access the “${topicName}” topic.`, `Upgrade je account voor toegang tot het onderwerp “${topicName}”.`)
              : pickLocaleText(locale, 'تعرّف إلى المزايا التي يمكن فتحها عند الترقية.', 'Explore the additional benefits available with Premium.', 'Ontdek welke extra voordelen je krijgt met Premium.')}
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-3 rounded-2xl border border-border/80 bg-muted/30 p-4 text-sm">
          {getPremiumBenefits(exams?.Enabled===true).map(({id,icon:Icon,ar:titleAr,en:titleEn,nl:titleNl})=><li key={id} className="flex items-start gap-3"><Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary"/><span>{pickLocaleText(locale,titleAr,titleEn,titleNl)}</span></li>)}
        </ul>
        <PremiumActivationAction ar={locale === 'ar'}/>
        <Link href="/dashboard/upgrade" className="flex min-h-11 items-center justify-center rounded-xl border border-primary/30 px-5 py-3 text-sm font-bold text-primary hover:bg-primary/5">
          {pickLocaleText(locale, 'عرض الباقات وتفعيل الكود', 'View plans and redeem a code', 'Bekijk abonnementen en wissel een code in')}
        </Link>
      </DialogContent>
    </Dialog>
  );
}
