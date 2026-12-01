'use client';
import studio from '@/components/dashboard/AccountStudio.module.css';
import {WorkspacePageHeader} from '@/components/ui/WorkspacePageHeader';

import { Tabs,TabsList,TabsTrigger,TabsContent } from '@/components/ui/Tabs';
import { useLocale } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { Crown, LockKeyhole, ShieldCheck } from 'lucide-react';
import {useSelector} from 'react-redux';
import type {RootState} from '@/store';
import {useGetStudentSubscriptionQuery} from '@/store/api/categoriesApi';
import {StudentAvatar,StudentCustomizationEditor,useCurrentStudentCustomization} from '@/components/auth/StudentCustomization';
import { LeaderboardNamePreference } from '@/components/auth/LeaderboardNamePreference';
import { MathWorldLoading } from '@/components/ui/MathWorldLoading';
import { SocialAuthButtons } from '@/components/auth/SocialAuthButtons';
import { EmailPreferencesForm } from '@/components/auth/EmailPreferencesForm';
import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';
import { useGetSocialLinkStatusQuery } from '@/store/api/authApi';

const localized = {
  ar: {
    title: 'إعدادات الحساب',
    description:
      'اربط Google بنفس حساب MathSuper لتحافظ على نقاطك وتقدّمك. إذا كان حساب Google مربوطاً مسبقاً، يختفي زر الربط.',
    note: 'إذا كان حساب اجتماعي مربوطًا بحساب MathSuper آخر، لا يمكن نقله تلقائيًا.',
    inactive: 'سيظهر ربط Google بعد تفعيل إعداداته الرسمية.',
    back: 'العودة إلى لوحة الطالب',
  },
  en: {
    title: 'Account settings',
    description:
      'Connect Google to your existing MathSuper account without losing points or progress. The button disappears once connected.',
    note: 'An identity already linked to a different MathSuper account cannot be moved automatically.',
    inactive: 'Google linking becomes available when its official configuration is enabled.',
    back: 'Return to dashboard',
  },
};

export default function SocialAccountsPage() {
  const locale = useLocale();
  const withinSettings = usePathname() === '/dashboard/settings';
  const user=useSelector((s:RootState)=>s.auth.user);
  const subscription=useGetStudentSubscriptionQuery(undefined,{skip:!withinSettings||user?.Role!=='Student'});
  const premium=subscription.currentData?.IsPremium===true;
  const customization=useCurrentStudentCustomization().currentData;
  const copy = locale === 'en' ? localized.en : localized.ar;
  const enabled = process.env.NEXT_PUBLIC_SOCIAL_LOGIN_ENABLED === 'true';
  const { data: linkStatus, isLoading: checkingLink, isError: linkError, refetch: retryLink } = useGetSocialLinkStatusQuery(undefined, {
    skip: !enabled,
    refetchOnMountOrArgChange: true,
  });
  const alreadyLinked = linkStatus?.GoogleLinked === true;

  return (
    <main data-account-studio={withinSettings?"settings":undefined} className={withinSettings?studio.workspace:"mx-auto w-full min-h-[70vh] max-w-3xl px-4 sm:px-6 py-6"}>
      <section className={withinSettings?"min-w-0":"brand-surface math-card rounded-3xl p-6 md:p-10"}>
        {withinSettings?<header className={studio.header}><div className="min-w-0"><p className={studio.kicker}>{locale==="ar"?"مساحة الحساب":"ACCOUNT STUDIO"}</p><h1 className={`${studio.title} text-gradient-math`}>{copy.title}</h1></div><ShieldCheck className="h-9 w-9 shrink-0 text-primary" aria-hidden="true"/></header>:<WorkspacePageHeader title={copy.title} icon={ShieldCheck}/>}
        {withinSettings&&user?.Role==='Student'&&<div className={studio.profile}><StudentAvatar avatarKey={customization?.AvatarKey} className="h-14 w-14"/><div className="min-w-0 flex-1"><div className="flex min-w-0 items-center gap-2"><span className="min-w-0 break-words font-bold">{customization?.DisplayName||user.FullName||user.Email}</span>{premium&&<Crown className="h-5 w-5 shrink-0 fill-amber-300 text-amber-600 dark:text-amber-300" aria-label="Premium"/>}</div><p className="break-all text-sm text-muted-foreground">{user.Email}</p>{subscription.currentData&&<span className={premium?'text-sm font-bold text-amber-700 dark:text-amber-300':'text-sm text-muted-foreground'}>{premium?'Premium':'Free'}</span>}</div></div>}
        <Tabs defaultValue={withinSettings?"profile":"connections"} dir={locale==="ar"?"rtl":"ltr"}><TabsList className={withinSettings?studio.tabs:"mb-5 flex h-auto w-full flex-wrap justify-start gap-1"}>{withinSettings&&<TabsTrigger value="profile">{locale==="ar"?"تخصيص الشخصية":"Customize profile"}</TabsTrigger>}{withinSettings&&<TabsTrigger value="stage">{locale==="ar"?"المرحلة التعليمية":"Learning stage"}</TabsTrigger>}<TabsTrigger value="connections">{locale==="ar"?"ربط الحساب":"Connections"}</TabsTrigger>{withinSettings&&<><TabsTrigger value="password">{locale==="ar"?"كلمة المرور":"Password"}</TabsTrigger><TabsTrigger value="email">{locale==="ar"?"البريد الإلكتروني":"Email"}</TabsTrigger><TabsTrigger value="privacy">{locale==="ar"?"الخصوصية":"Privacy"}</TabsTrigger></>}</TabsList>
        {withinSettings&&<TabsContent value="profile" className={studio.panel}><StudentCustomizationEditor/></TabsContent>}
        {withinSettings&&<TabsContent value="stage" className={studio.panel}>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/15 bg-card p-4">
            <div>
              <h2 className="font-bold">{locale === 'ar' ? 'المرحلة والصف الدراسي' : 'Learning stage and grade'}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{locale === 'ar' ? 'يمكنك تغيير المرحلة أو الصف دون حذف تقدمك السابق.' : 'Change your stage or grade without losing earlier progress.'}</p>
            </div>
            <Link href="/learning-stage" className="rounded-xl border border-primary/25 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/10">
              {locale === 'ar' ? 'تغيير المرحلة أو الصف' : 'Change stage or grade'}
            </Link>
          </div>
        </TabsContent>}
        <TabsContent value="connections" className={withinSettings?studio.panel:undefined}>
        <div className="rounded-2xl border border-primary/15 bg-primary/5 p-4 text-sm">
          <div className="flex items-start gap-2">
            <LockKeyhole size={18} className="shrink-0 text-primary" />
            <p>{copy.note}</p>
          </div>
        </div>
        {enabled ? (
          checkingLink ? <MathWorldLoading compact /> :
          linkError || !linkStatus ? (
            <div role="alert" className="mt-6 space-y-3 rounded-xl border border-destructive/25 bg-card p-4">
              <p>{locale === 'ar' ? 'تعذّر التحقق من ربط Google. ما رح نظهر زر الربط قبل التأكد من حالة حسابك.'
                : 'Google link status could not be verified. The connect action is hidden until verified.'}</p>
              <button type="button" onClick={() => void retryLink()}
                className="rounded-xl bg-primary px-4 py-2 font-semibold text-primary-foreground">
                {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
              </button>
            </div>
          ) : alreadyLinked ? (
            <p role="status" className="mt-6 text-sm text-muted-foreground">
              {locale === 'ar' ? 'حسابك مرتبط بـ Google.' : 'Your Google account is connected.'}
            </p>
          ) : (
            <div className="mt-6">
              <h2 className="text-gradient-math text-lg font-bold">{locale === 'ar' ? 'ربط حساب Google' : 'Connect your Google account'}</h2>
              <SocialAuthButtons mode="link" />
            </div>
          )
        ) : (
          <p className="mt-6 text-sm text-muted-foreground">{copy.inactive}</p>
        )}
        </TabsContent>{withinSettings&&<><TabsContent value="password" className={studio.panel}><ChangePasswordForm/></TabsContent><TabsContent value="email" className={studio.panel}><EmailPreferencesForm/></TabsContent><TabsContent value="privacy" className={studio.panel}><LeaderboardNamePreference/></TabsContent></>}</Tabs>
      </section>
    </main>
  );
}
