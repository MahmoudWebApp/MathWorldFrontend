'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocale } from 'next-intl';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Crown, Ticket } from 'lucide-react';
import { getPremiumBenefits } from '@/lib/premium-benefits';
import { Link, usePathname } from '@/i18n/routing';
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
import { motion, useReducedMotion } from 'framer-motion';

export default function PremiumBenefitsPage() {
  const ar = useLocale() === 'ar';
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
  const reduceMotion = useReducedMotion();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const premiumFeatures = getPremiumBenefits(exams?.Enabled===true);
  const freeFeatures = [
    ar ? 'فئتان مفتوحتان من كل مرحلة' : 'Two unlocked categories per stage',
    ar ? 'حل عدد غير محدود من المسائل المتاحة' : 'Unlimited problems in your open categories',
    ar ? 'الاحتفاظ بالنقاط والتقدم في كل مرحلة' : 'Stage points and progress are preserved',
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
    dispatch(usersApi.util.resetApiState());
    dispatch(stagesApi.util.invalidateTags(['LearningTrack','LearningJourney','DailyChallenge','TrackPracticeState']));
    setRefreshNeeded(false);
    setCode('');
    setCelebrate(true);
    setMessage(ar?'تم تفعيل Premium على حسابك.':'Premium is now active on your account.');
  }
  async function redeem(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(!user||!token||locked.current||!code.trim())return;
    locked.current=true;setRedeeming(true);setError('');setMessage('');
    let accepted=refreshNeeded;
    try{
      if(!accepted){
        const response=await fetch(`${API_BASE_URL}/users/premium-codes/redeem`,{
          method:'POST',cache:'no-store',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},
          body:JSON.stringify({Code:code.trim()})
        });
        if(!response.ok)throw Error(response.status===404||response.status===503?(ar?'خدمة التفعيل غير متاحة حالياً.':'Activation service unavailable.'):(ar?'الرمز غير صالح أو سبق استخدامه.':'Invalid or previously used code.'));
        accepted=true;
      }
      await refreshUpgrade();
    }catch(caught){
      if(getClientCookie('token')!==token)return;
      if(accepted){setRefreshNeeded(true);setError(ar?'تم قبول الكود. أعد محاولة تحديث صلاحيات الحساب دون استخدام الكود مجدداً.':'Code accepted. Retry refreshing account access without redeeming again.');}
      else setError(caught instanceof Error?caught.message:(ar?'تعذّر تفعيل الرمز.':'Unable to redeem code.'));
    }finally{locked.current=false;setRedeeming(false);}
  }

  return (
    <main className="container mx-auto max-w-5xl px-4 py-8 md:px-8">
      <Link href={inStudentWorkspace ? "/dashboard" : "/"} className="mb-5 inline-block text-sm font-semibold text-primary hover:underline">
        {inStudentWorkspace ? (ar ? 'العودة لحسابي' : 'Back to dashboard') : (ar ? 'العودة للرئيسية' : 'Back to home')}
      </Link>
      <Dialog open={celebrate} onOpenChange={setCelebrate}>
        <DialogContent className="overflow-hidden max-w-md text-center">
          {!reduceMotion&&<div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">{Array.from({length:28},(_,i)=><motion.span key={i} className="absolute top-0 h-3 w-1.5 rounded-sm" style={{left:`${(i*37)%100}%`,background:['#5c24ff','#ff2399','#eab308'][i%3]}} initial={{y:-20,opacity:1,rotate:0}} animate={{y:380,opacity:0,rotate:360}} transition={{duration:1.7+(i%4)*.2,delay:(i%7)*.07}}/>)}</div>}
          <Crown className="mx-auto h-12 w-12 fill-amber-300 text-amber-600" aria-hidden="true"/>
          <DialogTitle>{ar?'مبارك! تم تفعيل اشتراكك بنجاح':'Congratulations! Your subscription is active'}</DialogTitle>
          <DialogDescription>{ar?'استمتع الآن بجميع مزايا Premium.':'Enjoy all your Premium benefits.'}</DialogDescription>
          <ul className="space-y-2 text-start">{premiumFeatures.map(feature=><li key={feature.en} className="flex items-center gap-2 text-sm"><CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600"/>{ar?feature.ar:feature.en}</li>)}</ul>
          <Link href="/dashboard/categories" onClick={()=>setCelebrate(false)} className="rounded-xl bg-primary p-3 font-bold text-primary-foreground">{ar?'ابدأ الاستكشاف الآن':'Start exploring'}</Link>
        </DialogContent>
      </Dialog>
      <header className="mb-6">
        <h1 className="brand-display-title text-gradient-math text-3xl font-black md:text-4xl">
          {ar ? 'الباقات' : 'Plans'}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {ar
            ? 'مميزات حساب Free وحساب Premium'
            : 'Free and Premium benefits'}
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <section className={`math-card rounded-2xl border p-5 md:p-6 ${inStudentWorkspace && student && !premium ? 'border-primary' : 'border-border'}`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold">Free</h2>
            {inStudentWorkspace && student && !premium && <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              {ar ? 'خطتك الحالية' : 'Current plan'}</span>}
          </div>
          <ul className="mt-5 space-y-3">
            {freeFeatures.map(feature => <li key={feature} className="flex items-start gap-2 text-sm">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
              {feature}</li>)}
          </ul>
        </section>

        <section className={`math-card rounded-2xl border p-5 md:p-6 ${inStudentWorkspace && student && premium ? 'border-primary' : 'border-border'}`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="inline-flex items-center gap-2 text-2xl font-extrabold">
              <Crown className="h-6 w-6 text-primary" aria-hidden /> Premium</h2>
            {inStudentWorkspace && student && premium && <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              {ar ? 'خطتك الحالية' : 'Current plan'}</span>}
          </div>
          <ul className="mt-5 space-y-3">
            {premiumFeatures.map(({icon: Icon, ar: titleAr, en: titleEn}) => <li
              key={titleEn} className="flex items-start gap-2 text-sm">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
              {ar ? titleAr : titleEn}</li>)}
          </ul>
          {inStudentWorkspace && student && premium && <Link href="/dashboard/analytics"
            className="mt-6 inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">
            {ar ? 'عرض تقريري' : 'Open my report'}</Link>}
        </section>
      </div>

      {inStudentWorkspace && !premium && user?.Role === 'Student' && (
        <section id="activate-premium" className="math-card mt-6 rounded-2xl border border-border p-5 md:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Ticket className="h-5 w-5 text-primary" aria-hidden />
            {ar ? 'تفعيل Premium بكود خصم 100%' : 'Activate Premium with a 100% discount code'}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {ar
              ? 'كود خصم 100% تصدره إدارة MathSuper لتفعيل Premium بالكامل دون دفع. صالح للاستخدام مرة واحدة.'
              : 'An administrator-issued single-use 100% code activates full Premium without payment.'}
          </p>
          <form onSubmit={redeem} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <label className="sr-only" htmlFor="premium-free-code">
              {ar ? 'كود خصم 100%' : '100% access code'}</label>
            <input id="premium-free-code" type="text" value={code}
              disabled={refreshNeeded || redeeming} onChange={event => { setCode(event.target.value); setError(''); }}
              maxLength={100} autoCapitalize="characters" autoComplete="off"
              dir="ltr" placeholder="MW-XXXXXXXXXXXX-XXXXXXXXXXXX-XXXXXXXXXXXX"
              className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3 text-sm"
            />
            <button type="submit" disabled={redeeming || !code.trim()}
              className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground disabled:opacity-50">
              {redeeming ? (ar ? 'جارٍ التفعيل…' : 'Activating…') : (refreshNeeded?(ar?'تحديث الصلاحيات':'Refresh access'):(ar ? 'تفعيل الرمز' : 'Activate code'))}
            </button>
          </form>
          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          {message && <p role="status" className="mt-3 text-sm text-primary">{message}</p>}
        </section>
      )}
      {!user && (
        <section className="mt-7 rounded-2xl border border-primary/20 bg-primary/5 p-5">
          <p className="text-sm font-semibold">{ar ? 'استكشف مميزات Free وPremium، واختر الحساب الأنسب لتعلمك.' : 'Start with Free and explore the benefits before upgrading.'}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/register" className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">
              {ar ? 'إنشاء حساب' : 'Create an account'}
            </Link>
            <Link href="/login" className="rounded-xl border border-primary/20 px-5 py-3 text-sm font-bold text-primary">
              {ar ? 'لديّ حساب' : 'I have an account'}
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
