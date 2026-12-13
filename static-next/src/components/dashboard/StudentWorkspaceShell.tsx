'use client';

import { useEffect, useState } from 'react';

import { useLocale } from 'next-intl';
import { usePathname, useRouter, Link } from '@/i18n/routing';
import { useDispatch, useSelector } from 'react-redux';
import { Globe, LogOut, PanelRightClose, PanelRightOpen } from 'lucide-react';
import type { AppDispatch, RootState } from '@/store';
import { logout } from '@/store/slices/authSlice';
import { clearAuthSession } from '@/lib/authSession';
import { API_BASE_URL } from '@/store/api/baseQuery';
import { authApi } from '@/store/api/authApi';
import { platformBrandApi } from '@/store/api/platformBrandApi';
import { categoriesApi, useGetStudentSubscriptionQuery } from '@/store/api/categoriesApi';
import { problemsApi } from '@/store/api/problemsApi';
import { stagesApi } from '@/store/api/stagesApi';
import { statsApi } from '@/store/api/statsApi';
import { usersApi, useGetStudentOnboardingQuery, useRequestEmailVerificationMutation } from '@/store/api/usersApi';
import { notificationsApi } from '@/store/api/notificationsApi';
import { WorkspaceBreadcrumbs } from '@/components/ui/WorkspaceBreadcrumbs';
import { StudentWorkspaceNavigation } from './StudentWorkspaceNavigation';
import { MathWorldLoading } from '@/components/ui/MathWorldLoading';
import { StudentCategoryLoading } from '@/components/dashboard/StudentCategoryLoading';

export function StudentWorkspaceShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const dispatch = useDispatch<AppDispatch>();
  const token = useSelector((state: RootState) => state.auth.token);
  const sessionLoading = useSelector((state: RootState) => state.auth.isLoading);
  const sessionUnavailable = useSelector((state: RootState) => state.auth.sessionUnavailable);
  const isStudent = useSelector((state: RootState) => state.auth.isAuthenticated && state.auth.user?.Role === 'Student');
  const learnerRoute = pathname === '/dashboard' || pathname.startsWith('/dashboard/') ||
    pathname === '/learning-stage' || pathname === '/social-accounts' || pathname === '/notifications';
  const securedRoute = learnerRoute || pathname === '/admin' || pathname.startsWith('/admin/') ||
    pathname === '/supervisor' || pathname.startsWith('/supervisor/');
  const onboarding = useGetStudentOnboardingQuery(undefined,{skip:!isStudent||!learnerRoute,refetchOnMountOrArgChange:true,pollingInterval:15000,skipPollingIfUnfocused:true});
  const [resend,{isLoading:resending}]=useRequestEmailVerificationMutation();
  const [emailNotice,setEmailNotice]=useState('');
  const [verificationCode,setVerificationCode]=useState('');
  const [confirming,setConfirming]=useState(false);
  const [resendUntil,setResendUntil]=useState(0);
  const [now,setNow]=useState(0);
  const remaining=Math.max(0,Math.ceil((resendUntil-now)/1000));
  useEffect(()=>{
    if(!resendUntil)return;
    const interval=window.setInterval(()=>setNow(Date.now()),1000);
    return ()=>window.clearInterval(interval);
  },[resendUntil]);
  const startCooldown=()=>{const current=Date.now();setNow(current);setResendUntil(current+120000);};
  async function confirmCode(e:React.FormEvent){
    e.preventDefault();
    if(confirming||!token||!/^\d{6}$/.test(verificationCode))return;
    setConfirming(true);setEmailNotice('');
    const ar=locale==='ar';
    try{
      const response=await fetch(API_BASE_URL+'/auth/email-verification/confirm-code',{
        method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','Accept-Language':locale},
        body:JSON.stringify({Code:verificationCode})
      });
      const result=await response.json().catch(()=>null);
      if(response.ok&&result?.EmailVerified===true){window.location.reload();return;}
      setEmailNotice(response.status===429?(ar?'محاولات كثيرة. حاول لاحقاً.':'Too many attempts. Try later.'):(ar?'رمز غير صالح أو منتهٍ.':'Invalid or expired code.'));
    }catch{setEmailNotice(ar?'تعذّر الاتصال بالخادم.':'Could not reach the server.');}
    finally{setConfirming(false);}
  }
  async function resendCode(){
    if(resending||remaining>0)return;
    const ar=locale==='ar';
    try{
      const result=await resend(ar?'ar':'en').unwrap();
      if(result.AlreadyVerified){window.location.reload();return;}
      startCooldown();setEmailNotice(ar?'تم طلب إرسال رابط ورمز التحقق.':'Verification link and code requested.');
    }catch(e){
      if((e as {status?:number}).status===429){startCooldown();setEmailNotice(ar?'انتظر قبل إعادة الإرسال.':'Wait before requesting another code.');}
      else setEmailNotice(ar?'تعذّر إرسال الرمز حالياً.':'Unable to request a code.');
    }
  }
  const step=onboarding.data?.NextStep;
  const refreshOnboarding=onboarding.refetch;
  useEffect(()=>{
    if(step!=='VerifyEmail'||!isStudent||!learnerRoute)return;
    const refresh=()=>{void refreshOnboarding();};
    const onStorage=(event:StorageEvent)=>{if(event.key==='mathworld:email-verified')refresh();};
    window.addEventListener('mathworld:email-verified',refresh);
    window.addEventListener('storage',onStorage);
    return ()=>{window.removeEventListener('mathworld:email-verified',refresh);window.removeEventListener('storage',onStorage);};
  },[step,isStudent,learnerRoute,refreshOnboarding]);
  const complete=step==='Complete';
  useEffect(()=>{if(isStudent&&learnerRoute&&(step==='SelectStage'||step==='SelectTrack')&&pathname!=='/learning-stage')router.replace('/learning-stage');},[isStudent,learnerRoute,step,pathname,router]);
  const { data: subscription, isLoading: membershipLoading, isFetching: membershipFetching,
    isError: membershipError, refetch: reloadMembership } =
    useGetStudentSubscriptionQuery(undefined, { skip: !isStudent || !learnerRoute || !complete });

  const signOut = async () => {
    try {
      if (token) {
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 1200);
        try {
          await fetch(`${API_BASE_URL}/users/session/sign-out`, {
            method: 'POST', headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store', signal: controller.signal,
          });
        } finally {
          window.clearTimeout(timeout);
        }
      }
    } catch {
      // Always clear the local session even if the server is unavailable.
    }
    dispatch(logout());
    clearAuthSession();
    dispatch(authApi.util.resetApiState());
    dispatch(platformBrandApi.util.resetApiState());
    dispatch(problemsApi.util.resetApiState());
    dispatch(categoriesApi.util.resetApiState());
    dispatch(stagesApi.util.resetApiState());
    dispatch(statsApi.util.resetApiState());
    dispatch(usersApi.util.resetApiState());
    dispatch(notificationsApi.util.resetApiState());
    router.push('/');
  };

  // AuthProvider restores the cookie session asynchronously. Until the API
  // confirms it, never render temporary "Sign in" or fake account data.
  if (securedRoute && sessionLoading) {
    if(pathname==='/dashboard/categories')return <StudentCategoryLoading ar={locale==='ar'}/>;
    return <main className="mx-auto max-w-6xl px-4 py-8"><MathWorldLoading skeleton /></main>;
  }
  if (securedRoute && sessionUnavailable) {
    return (
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-10 text-center">
        <MathWorldLoading compact message={locale === 'ar'
          ? 'تعذّر الاتصال بالخادم للتحقق من الجلسة'
          : 'Could not verify your session with the server'} />
        <button type="button"
          onClick={() => window.dispatchEvent(new Event('mathworld:retry-auth'))}
          className="min-h-11 rounded-xl bg-primary px-5 py-2 font-semibold text-primary-foreground">
          {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </main>
    );
  }
  if (!isStudent || !learnerRoute) return <>{children}</>;
  if (!complete) {
    const ar=locale==='ar';
    const exit=<button type="button" className="text-sm font-semibold text-destructive underline" onClick={()=>void signOut()}>{ar?'تسجيل الخروج':'Sign out'}</button>;
    if(step==='VerifyEmail')return <main className="mx-auto max-w-lg space-y-5 rounded-2xl border bg-card p-6 my-10">
      <h1 className="text-2xl font-bold">{ar?'أكد بريدك الإلكتروني أولاً':'Verify your email first'}</h1>
      <p>{ar?'افتح رابط التفعيل في بريدك أو أدخل رمز التحقق المكوّن من ستة أرقام.':'Open the verification link in your email or enter the six-digit verification code.'}</p>
      <form className="space-y-3" onSubmit={confirmCode}>
        <label className="block text-sm font-semibold" htmlFor="student-email-code">{ar?'رمز التحقق':'Verification code'}</label>
        <input id="student-email-code" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={verificationCode} onChange={e=>setVerificationCode(e.target.value.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c<='٩'?0x660:0x6f0))).replace(/[^0-9]/g,''))} className="w-full rounded-xl border bg-background p-3 text-center text-lg tracking-[.35em]" />
        <button type="submit" disabled={confirming||verificationCode.length!==6} className="w-full rounded-xl bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">{confirming?(ar?'جارٍ التحقق…':'Verifying…'):(ar?'تأكيد الرمز':'Verify code')}</button>
      </form>
      <button type="button" className="rounded-xl border px-4 py-2" onClick={async()=>{const r=await onboarding.refetch();if(r.data&&r.data.NextStep!=='VerifyEmail'){window.location.reload();return;}setEmailNotice(ar?'لم يُؤكّد البريد بعد.':'Email is not verified yet.');}}>{ar?'تحقق من التأكيد وتابع':'Check verification and continue'}</button>
      <button type="button" disabled={resending||remaining>0} className="block rounded-xl border px-4 py-2 disabled:opacity-50" onClick={()=>void resendCode()}>{ar?'إعادة إرسال الرابط والرمز':'Resend link and code'}{remaining>0&&(' ('+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0')+')')}</button>
      {emailNotice&&<p role="status">{emailNotice}</p>}{exit}
    </main>;
    if(step==='SelectStage'||step==='SelectTrack')return <><div className="mx-auto max-w-5xl px-4 pt-4 text-end">{exit}</div>{pathname==='/learning-stage'?children:<MathWorldLoading compact/>}</>;
    if(pathname==='/dashboard/categories'&&!onboarding.isError)return <StudentCategoryLoading ar={ar}/>;
    return <main className="mx-auto max-w-lg space-y-4 px-4 py-10">{onboarding.isError?<><p role="alert">{ar?'تعذّر التحقق من جاهزية حسابك.':'Could not check your account setup.'}</p><button type="button" onClick={()=>void onboarding.refetch()}>{ar?'إعادة المحاولة':'Retry'}</button>{exit}</>:<MathWorldLoading compact/>}</main>;
  }

  return (
    <div data-student-workspace={pathname==='/dashboard'?'home':'study'} className="mx-auto flex w-full max-w-[1920px] items-start">
      <aside data-student-sidebar className={`sticky top-16 hidden h-[calc(100dvh-4rem)] shrink-0 flex-col overflow-y-auto overscroll-contain border-e border-border bg-card py-3 transition-[width,padding] duration-200 motion-reduce:transition-none lg:flex ${collapsed ? 'w-[76px] px-2' : 'w-64 px-3'}`}>
        <div className={`mb-2 flex items-center gap-3 border-t-[3px] border-primary pt-2 ${collapsed ? 'justify-center' : 'px-2'}`}>
          <svg aria-hidden="true" viewBox="0 0 40 40" className="h-9 w-9 shrink-0 text-primary" fill="none" stroke="currentColor"><circle cx="20" cy="20" r="15"/><ellipse cx="20" cy="20" rx="8" ry="15" transform="rotate(45 20 20)"/><ellipse cx="20" cy="20" rx="8" ry="15" transform="rotate(-45 20 20)"/><path d="M5 20h30M20 5v30" opacity=".45"/></svg>
          {!collapsed && <div className="min-w-0"><span className="block text-xs font-bold text-muted-foreground">MathSuper</span><span className="block text-sm font-black">{locale==='ar'?'فهرس التعلّم':'Learning index'}</span></div>}
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(value => !value)}
          aria-expanded={!collapsed}
          aria-label={locale === 'ar' ? (collapsed ? 'فتح القائمة الجانبية' : 'طي القائمة الجانبية') : (collapsed ? 'Expand sidebar' : 'Collapse sidebar')}
          title={locale === 'ar' ? (collapsed ? 'فتح القائمة' : 'طي القائمة') : (collapsed ? 'Expand menu' : 'Collapse menu')}
          className="mb-2 flex min-h-11 w-full items-center justify-center gap-2 border border-border text-muted-foreground transition-colors hover:border-primary hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none"
        >
          {collapsed ? <PanelRightOpen className="h-5 w-5 ltr:rotate-180" /> : <PanelRightClose className="h-5 w-5 ltr:rotate-180" />}
          {!collapsed && <span className="text-xs font-bold">{locale === 'ar' ? 'طي القائمة' : 'Collapse'}</span>}
        </button>
        {membershipLoading || (membershipFetching && !subscription) ? (
          <div className="space-y-2 border-t border-border pt-3" role="status" aria-label={locale === 'ar' ? 'جارٍ تحميل صلاحيات القائمة' : 'Loading navigation access'}>
            <MathWorldLoading compact />
            {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-11 animate-pulse border-s-2 border-border bg-muted motion-reduce:animate-none" />)}
          </div>
        ) : membershipError || !subscription ? (
          <div role="alert" className="space-y-3 border border-destructive/30 p-3 text-sm break-words">
            <p>{locale === 'ar' ? 'تعذّر التحقق من صلاحيات حسابك.' : 'Could not verify account permissions.'}</p>
            <button type="button" onClick={() => void reloadMembership()}
              className="font-semibold text-primary underline">
              {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
            </button>
          </div>
        ) : <StudentWorkspaceNavigation isPremium={subscription.IsPremium} collapsed={collapsed} />}
        <div className="mt-auto space-y-1 border-t border-border pt-4">
          <Link href="/" title={locale === "ar" ? "الموقع العام" : "Public website"} aria-label={locale === "ar" ? "الموقع العام" : "Public website"} className={`flex min-h-11 items-center gap-3 border-s-2 border-transparent px-3 text-sm font-semibold text-muted-foreground hover:border-s-primary hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${collapsed ? "justify-center px-2" : ""}`}>
            <Globe className="h-5 w-5 shrink-0" /><span className={collapsed ? "sr-only" : ""}>{locale === 'ar' ? 'الموقع العام' : 'Public website'}</span>
          </Link>
          <button type="button" onClick={() => void signOut()} title={locale === "ar" ? "تسجيل الخروج" : "Sign out"} aria-label={locale === "ar" ? "تسجيل الخروج" : "Sign out"} className={`flex min-h-11 w-full items-center gap-3 border-s-2 border-transparent px-3 text-start text-sm font-semibold text-destructive hover:border-s-destructive hover:bg-destructive/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-destructive ${collapsed ? "justify-center px-2" : ""}`}>
            <LogOut className="h-5 w-5 shrink-0" /><span className={collapsed ? "sr-only" : ""}>{locale === 'ar' ? 'تسجيل الخروج' : 'Sign out'}</span>
          </button>
        </div>
      </aside>
      <div className="mw-student-workspace min-w-0 flex-1" data-student-workspace-content><WorkspaceBreadcrumbs/>{children}</div>
    </div>
  );
}
