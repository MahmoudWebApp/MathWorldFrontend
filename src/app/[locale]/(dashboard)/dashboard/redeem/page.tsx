'use client';

import {StudentGridHeader} from '@/components/dashboard/StudentGridHeader';
import { useState, type FormEvent } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { getIntlLocale, pickLocaleText } from '@/i18n/text';
import { PremiumActivationAction } from '@/components/premium/PremiumActivationAction';
import { CheckCircle2, Gift, ShieldCheck } from 'lucide-react';
import { categoriesApi } from '@/store/api/categoriesApi';
import { notificationsApi } from '@/store/api/notificationsApi';
import { useRedeemPremiumCodeMutation, type PremiumGiftRedemption } from '@/store/api/usersApi';

export default function RedeemPremiumGiftPage() {
  const locale = useLocale();
  const ar = locale === 'ar';
  const dispatch = useDispatch();
  const account = useSelector(
    (state: { auth: { isAuthenticated: boolean; user: { Role?: string; SubscriptionType?: string } | null } }) =>
      state.auth.isAuthenticated ? state.auth.user : null
  );
  const student = account?.Role === 'Student';
  const premium = account?.SubscriptionType?.toLowerCase() === 'premium';
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [redemption, setRedemption] = useState<PremiumGiftRedemption | null>(null);
  const [redeem, { isLoading }] = useRedeemPremiumCodeMutation();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setRedemption(null);
    const text = code.trim();
    if (!text || text.length > 100) {
      setError(pickLocaleText(locale, 'أدخل كود خصم 100% صحيحاً.', 'Enter a valid 100% Premium code.', 'Voer een geldige 100%-Premium-code in.'));
      return;
    }
    try {
      const result = await redeem(text).unwrap();
      setRedemption(result);
      setCode('');
      // The access cache lives in another RTK Query API slice.
      dispatch(categoriesApi.util.invalidateTags(['StageAccess', 'Category', 'Subscription']));
      dispatch(notificationsApi.util.invalidateTags(['Inbox']));
    } catch {
      setError(pickLocaleText(
        locale,
        'تعذر تفعيل الكود. قد يكون مستخدماً أو منتهي الصلاحية، أو حسابك Premium بلا تاريخ انتهاء.',
        'Could not redeem. The code may be used/expired, or your Premium is already indefinite.',
        'Kan de code niet inwisselen. De code is mogelijk al gebruikt of verlopen, of je Premium-account heeft geen einddatum.'
      ));
    }
  };

  return (
    <main className="mw-student-page-frame space-y-6" dir={ar ? 'rtl' : 'ltr'}>
      <Link href="/dashboard/upgrade" className="text-sm font-semibold text-primary hover:underline">
        {pickLocaleText(locale, 'العودة لمزايا الاشتراك', 'Back to membership benefits', 'Terug naar abonnementsvoordelen')}
      </Link>
      <StudentGridHeader
        tone="achievement"
        icon={Gift}
        title={pickLocaleText(locale,'تفعيل كود Premium','Redeem Premium code','Premium-code inwisselen')}
        description={pickLocaleText(locale,'فعّل كود الخصم بنسبة 100% لفتح مزايا Premium دون دفع.','Redeem your 100% access code for Premium benefits without payment.','Wissel je 100%-toegangscode in om Premium-voordelen zonder betaling te ontgrendelen.')}
      />
      {!student ? (
        <section className="space-y-3 rounded-2xl border p-6">
          <p>{pickLocaleText(locale, 'سجّل دخولك بحساب طالب أولاً لتفعيل الكود.', 'Sign in with a student account to redeem a code.', 'Log eerst in met een leerlingaccount om een code in te wisselen.')}</p>
          <Link href="/login" className="font-semibold text-primary underline">{pickLocaleText(locale, 'تسجيل الدخول', 'Sign in', 'Inloggen')}</Link>
        </section>
      ) : (
        <section className="space-y-5 rounded-2xl border bg-card p-5 sm:p-7">
          <form onSubmit={(event) => void submit(event)} className="space-y-4">
            <label className="block space-y-2">
              <span className="text-sm font-semibold">{pickLocaleText(locale, 'كود خصم 100%', '100% access code', '100%-toegangscode')}</span>
              <input value={code} onChange={e => setCode(e.target.value)}
                autoComplete="off" spellCheck={false} maxLength={100} required
                dir="ltr" placeholder="MW-XXXXXXXXXXXX-XXXXXXXXXXXX-XXXXXXXXXXXX"
                className="w-full rounded-xl border bg-background px-4 py-3 font-mono text-sm uppercase outline-none focus:ring-2 focus:ring-primary" />
            </label>
            <button type="submit" disabled={isLoading}
              className="w-full rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50">
              {isLoading
                ? pickLocaleText(locale, 'جارٍ التفعيل…', 'Activating…', 'Activeren…')
                : pickLocaleText(locale, 'تفعيل كود خصم 100%', 'Activate 100% Premium', '100% Premium activeren')}
            </button>
          </form>
          {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          {redemption && <div role="status" className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <h2 className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />{pickLocaleText(locale, 'تم تفعيل Premium بنجاح!', 'Premium activated!', 'Premium geactiveerd!')}
            </h2>
            <p className="text-sm">
              {pickLocaleText(locale, 'مدة الاشتراك المجاني:', 'Free membership duration:', 'Duur van het gratis abonnement:')} {redemption.GrantedDays}
              {' '}{pickLocaleText(locale, 'يوماً', 'days', 'dagen')}
            </p>
            <p className="text-sm">
              {pickLocaleText(locale, 'تاريخ انتهاء الاشتراك:', 'Membership expires:', 'Abonnement verloopt op:')}
              {' '}{new Intl.DateTimeFormat(getIntlLocale(locale), {dateStyle:'long'}).format(new Date(redemption.PremiumExpiresAtUtc))}
            </p>
            <Link href="/dashboard/categories" className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
              {pickLocaleText(locale, 'ابدأ حل المسائل', 'Start learning', 'Begin met leren')}
            </Link>
          </div>}
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true"/>
            {pickLocaleText(
              locale,
              'كود خصم 100% صالح للاستخدام مرة واحدة فقط، دون عملية دفع أو بطاقة مصرفية.',
              '100% access codes are single-use. No payment card or checkout is involved.',
              '100%-toegangscodes zijn eenmalig te gebruiken. Er is geen betaalkaart of afrekenproces nodig.'
            )}
          </p>
        </section>
      )}
      {!premium && !redemption && <section className="space-y-3 rounded-2xl border bg-card p-5 sm:p-7">
        <h2 className="text-lg font-bold">{pickLocaleText(locale, 'اشتراك Premium السنوي', 'Annual Premium subscription', 'Jaarlijks Premium-abonnement')}</h2>
        <PremiumActivationAction ar={ar}/>
      </section>}
    </main>
  );
}
