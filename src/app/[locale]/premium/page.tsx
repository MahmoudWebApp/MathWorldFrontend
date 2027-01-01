'use client';
import {StudentGridHeader} from '@/components/dashboard/StudentGridHeader';
import { Crown } from 'lucide-react';
import { AccentHeadingText } from '@/components/ui/AccentHeadingText';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocale } from 'next-intl';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Ticket } from 'lucide-react';
import { getPremiumBenefits } from '@/lib/premium-benefits';
import { PlanComparison } from '@/components/premium/PlanComparison';
import { PremiumActivationAction } from '@/components/premium/PremiumActivationAction';
import { Link, usePathname } from '@/i18n/routing';
import { pickLocaleText } from '@/i18n/text';
import type { RootState, AppDispatch } from '@/store';
import { setCredentials } from '@/store/slices/authSlice';
import { API_BASE_URL } from '@/store/api/baseQuery';
import { getClientCookie } from '@/lib/authSession';
import { stagesApi } from '@/store/api/stagesApi';
import { categoriesApi } from '@/store/api/categoriesApi';
import { usersApi, useGetCustomExamAvailabilityQuery } from '@/store/api/usersApi';
import { authApi } from '@/store/api/authApi';
import { problemsApi } from '@/store/api/problemsApi';
import { statsApi } from '@/store/api/statsApi';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/Dialog';
import { CelebrationSeal, CelebrationSoundToggle, useCelebrationSound } from '@/components/ui/Celebration';

export default function PremiumBenefitsPage() {
  const locale = useLocale();
  const ar = locale === 'ar';
  const inStudentWorkspace = usePathname() === '/dashboard/upgrade';
  const dispatch = useDispatch<AppDispatch>();
  const sessionUser = useSelector((state: RootState) => state.auth.user);
  const token = useSelector((state: RootState) => state.auth.token);
  // Public plan content must render identically during SSR and hydration.
  // Show account-specific actions only once this boundary has mounted.
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const user = mounted ? sessionUser : null;
  const premium = user?.SubscriptionType?.toLowerCase() === 'premium';
  const student = user?.Role === 'Student';
  const {currentData:exams}=useGetCustomExamAvailabilityQuery(undefined,{skip:!student,refetchOnMountOrArgChange:true});
  const [code, setCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [refreshNeeded, setRefreshNeeded] = useState(false);
  const locked = useRef(false);
  const celebrationSound = useCelebrationSound();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // The comparison is a stable catalog, not a grant of account permissions.
  const premiumFeatures = getPremiumBenefits(exams?.Enabled===true);
  const comparisonFeatures = getPremiumBenefits(true);
  const freeFeatures = [
    pickLocaleText(locale, 'فئتان مفتوحتان من كل مرحلة', 'Two unlocked categories per stage', 'Twee ontgrendelde onderwerpen per niveau'),
    pickLocaleText(locale, 'حل عدد غير محدود من المسائل المتاحة', 'Unlimited problems in your open categories', 'Onbeperkt opgaven oplossen in je open onderwerpen'),
    pickLocaleText(locale, 'الاحتفاظ بالنقاط والتقدم في كل مرحلة', 'Stage points and progress are preserved', 'Punten en voortgang blijven per niveau behouden'),
  ];

  async function refreshUpgrade() {
    if (!user || !token || getClientCookie('token')!==token) throw Error('Account changed');
    dispatch(categoriesApi.util.invalidateTags(['Category','StageAccess','Subscription']));
    const profile = await dispatch(authApi.endpoints.getMe.initiate(undefined,{subscribe:false,forceRefetch:true})).unwrap();
    if(getClientCookie('token')!==token || profile.Id!==user.Id) throw Error('Account changed');
    if(profile.SubscriptionType?.toLowerCase() !== 'premium') throw Error('Premium not yet confirmed');
    dispatch(setCredentials({user:{...user,...profile,Token:token},token}));
    dispatch(problemsApi.util.resetApiState());
    dispatch(statsApi.util.resetApiState());
    // This is an entitlement change for the same verified account, not logout.
    // Resetting usersApi also deletes onboarding, causing AuthGuard to unmount
    // this page and discard its confirmed-success dialog and audio context.
    dispatch(usersApi.util.invalidateTags([
      'Subscription','User','Dashboard','DailyQuota','LearningJourney','PremiumAnalytics',
      'Achievements','SessionAchievements','Certificates','Leaderboard','Favorite','Solved','ErrorNotebook','Problem',
    ]));
    dispatch(stagesApi.util.invalidateTags(['LearningTrack','LearningJourney','DailyChallenge','TrackPracticeState']));
    setRefreshNeeded(false);
    setCode('');
    setCelebrate(true);
    setMessage(pickLocaleText(locale,'تم تفعيل Premium على حسابك.','Premium is now active on your account.','Premium is nu actief op je account.'));
  }
  async function redeem(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(!user||!token||locked.current||!code.trim())return;
    locked.current=true;setRedeeming(true);setError('');setMessage('');
    celebrationSound.prepare();
    let accepted=refreshNeeded;
    try{
      if(!accepted){
        const response=await fetch(`${API_BASE_URL}/users/premium-codes/redeem`,{
          method:'POST',cache:'no-store',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json','Accept-Language':locale,'X-Language':locale},
          body:JSON.stringify({Code:code.trim()})
        });
        if(!response.ok)throw Error(response.status===404||response.status===503?pickLocaleText(locale,'خدمة التفعيل غير متاحة حالياً.','Activation service unavailable.','Activeringsservice is momenteel niet beschikbaar.'):pickLocaleText(locale,'الرمز غير صالح أو سبق استخدامه.','Invalid or previously used code.','Ongeldige of al gebruikte code.'));
        accepted=true;
      }
      await refreshUpgrade();
      celebrationSound.finish('premium');
    }catch(caught){
      celebrationSound.finish(null);
      if(getClientCookie('token')!==token)return;
      if(accepted){setRefreshNeeded(true);setError(pickLocaleText(locale,'تم قبول الكود. أعد محاولة تحديث صلاحيات الحساب دون استخدام الكود مجدداً.','Code accepted. Retry refreshing account access without redeeming again.','Code geaccepteerd. Vernieuw je accounttoegang zonder de code opnieuw in te wisselen.'));}
      else setError(caught instanceof Error?caught.message:pickLocaleText(locale,'تعذّر تفعيل الرمز.','Unable to redeem code.','Kan de code niet activeren.'));
    }finally{locked.current=false;setRedeeming(false);}
  }

  return (
    <main className={inStudentWorkspace?"mw-student-page-frame space-y-6":"mx-auto w-full max-w-[1160px] min-w-0 px-4 py-8 md:px-8"}>
      <Link href={inStudentWorkspace ? "/dashboard" : "/"} className="mb-5 inline-block text-sm font-semibold text-primary hover:underline">
        {inStudentWorkspace ? pickLocaleText(locale, 'العودة لحسابي', 'Back to dashboard', 'Terug naar dashboard') : pickLocaleText(locale, 'العودة للرئيسية', 'Back to home', 'Terug naar home')}
      </Link>
      <Dialog open={celebrate} onOpenChange={setCelebrate}>
        <DialogContent data-premium-celebration className="max-w-md text-center">
          <CelebrationSeal kind="premium" ar={ar}/>
          <DialogTitle>{pickLocaleText(locale,'مبارك! تم تفعيل اشتراكك بنجاح','Congratulations! Your subscription is active','Gefeliciteerd! Je abonnement is actief')}</DialogTitle>
          <DialogDescription>{pickLocaleText(locale,'استمتع الآن بجميع مزايا Premium.','Enjoy all your Premium benefits.','Geniet nu van alle Premium-voordelen.')}</DialogDescription>
          <ul className="space-y-2 text-start">{premiumFeatures.map(feature=><li key={feature.en} className="flex items-center gap-2 text-sm"><CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600"/>{pickLocaleText(locale,feature.ar,feature.en,feature.nl)}</li>)}</ul>
          <Link href="/dashboard/categories" onClick={()=>setCelebrate(false)} className="mw-button-primary mw-button-standard p-3 font-bold text-primary-foreground">{pickLocaleText(locale,'ابدأ الاستكشاف الآن','Start exploring','Begin met verkennen')}</Link>
        </DialogContent>
      </Dialog>
      {inStudentWorkspace?<StudentGridHeader tone="achievement" icon={Crown} title={pickLocaleText(locale,'ترقية الحساب','Account upgrade','Account upgraden')} description={pickLocaleText(locale,'مميزات حساب Free وحساب Premium','Free and Premium benefits','Voordelen van Gratis en Premium')}/>:<header className="mb-6 border-t-2 border-b border-t-primary border-b-border pb-6 pt-4">
        <h1 className="brand-display-title text-3xl font-black md:text-4xl">
          <AccentHeadingText accent={inStudentWorkspace ? 'all' : 'last'} text={inStudentWorkspace ? pickLocaleText(locale, 'ترقية الحساب', 'Account upgrade', 'Account upgraden') : pickLocaleText(locale, 'الباقات', 'Plans', 'Abonnementen')}/>
        </h1>
        <p className="mt-3 text-muted-foreground">
          {pickLocaleText(locale, 'مميزات حساب Free وحساب Premium', 'Free and Premium benefits', 'Voordelen van Gratis en Premium')}
        </p>
      </header>}

      <PlanComparison ar={ar} freeFeatures={freeFeatures} premiumFeatures={comparisonFeatures}
        currentPlan={inStudentWorkspace && student ? (premium ? 'premium' : 'free') : undefined}
        premiumAction={premium
          ? (inStudentWorkspace && student ? <Link href="/dashboard/analytics"
              className="inline-flex min-h-11 items-center mw-button-primary mw-button-standard px-4 py-2.5 text-sm font-bold text-primary-foreground">
              {pickLocaleText(locale, 'تقدم رحلتك', 'Your journey progress', 'Jouw voortgang')}</Link> : undefined)
          : <PremiumActivationAction ar={ar} showPrice={false}/>}/>

      {inStudentWorkspace && !premium && user?.Role === 'Student' && (
        <section id="activate-premium" className="math-card mt-6 rounded-2xl border border-border p-5 md:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Ticket className="h-5 w-5 text-primary" aria-hidden />
            {pickLocaleText(locale, 'تفعيل Premium بكود خصم 100%', 'Activate Premium with a 100% discount code', 'Premium activeren met een 100%-kortingscode')}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {pickLocaleText(
              locale,
              'كود خصم 100% تصدره إدارة MathSuper لتفعيل Premium بالكامل دون دفع. صالح للاستخدام مرة واحدة.',
              'An administrator-issued single-use 100% code activates full Premium without payment.',
              'Een eenmalige 100%-code van MathSuper activeert volledig Premium zonder betaling.'
            )}
          </p>
          <form onSubmit={redeem} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <label className="sr-only" htmlFor="premium-free-code">
              {pickLocaleText(locale, 'كود خصم 100%', '100% access code', '100%-toegangscode')}</label>
            <input id="premium-free-code" type="text" value={code}
              disabled={refreshNeeded || redeeming} onChange={event => { setCode(event.target.value); setError(''); }}
              maxLength={100} autoCapitalize="characters" autoComplete="off"
              dir="ltr" placeholder="MW-XXXXXXXXXXXX-XXXXXXXXXXXX-XXXXXXXXXXXX"
              className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3 text-sm"
            />
            <CelebrationSoundToggle ar={ar} enabled={celebrationSound.enabled} onToggle={celebrationSound.toggle} disabled={redeeming}/>
            <button type="submit" data-premium-redeem disabled={redeeming || !code.trim()}
              className="mw-button-primary mw-button-standard px-5 py-3 text-sm font-bold text-primary-foreground disabled:opacity-50">
              {redeeming
                ? pickLocaleText(locale, 'جارٍ التفعيل…', 'Activating…', 'Activeren…')
                : refreshNeeded
                  ? pickLocaleText(locale,'تحديث الصلاحيات','Refresh access','Toegang vernieuwen')
                  : pickLocaleText(locale, 'تفعيل الرمز', 'Activate code', 'Code activeren')}
            </button>
          </form>
          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          {message && <p role="status" className="mt-3 text-sm text-primary">{message}</p>}
        </section>
      )}
      {!user && (
        <section className="mt-7 rounded-2xl border border-primary/20 bg-primary/5 p-5">
          <p className="text-sm font-semibold">{pickLocaleText(locale, 'استكشف مميزات Free وPremium، واختر الحساب الأنسب لتعلمك.', 'Start with Free and explore the benefits before upgrading.', 'Begin gratis en ontdek de voordelen voordat je upgradet.')}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/register" className="mw-button-primary mw-button-standard px-5 py-3 text-sm font-bold text-primary-foreground">
              {pickLocaleText(locale, 'انضم لنا', 'Join us', 'Doe mee')}
            </Link>
            <Link href="/login" className="mw-button-secondary mw-button-standard border border-primary/20 px-5 py-3 text-sm font-bold text-primary">
              {pickLocaleText(locale, 'لديّ حساب', 'I have an account', 'Ik heb al een account')}
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
