"use client";

import { useState, useEffect, Suspense } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useTheme } from 'next-themes';
import { Link, usePathname, useRouter } from '@/i18n/routing';
import { appLocales } from '@/i18n/localePolicy';
import { pickLocaleText } from '@/i18n/text';
import { useSelector, useDispatch } from 'react-redux';
import type { AppDispatch, RootState } from '@/store';
import { logout } from '@/store/slices/authSlice';
import { setLocale } from '@/store/slices/localeSlice';
 import { useGetStudentSubscriptionQuery } from '@/store/api/categoriesApi';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion'; 
import { 
  CloseCircle, User, Logout, ArrowDown2, Element3,
} from 'iconsax-reactjs';
import {
  BookMarked,
   CircleCheckBig,
  Heart,
  Route,
  Menu,
  NotebookTabs,
  Sun,
  Moon,
  Monitor,
  Settings2,
  Crown,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { MathWorldLoading } from '@/components/ui/MathWorldLoading';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { NotificationRealtimeSync } from '@/components/layout/NotificationRealtimeSync';
import { StudentPresenceHeartbeat } from '@/components/layout/StudentPresenceHeartbeat';
import { notificationsApi } from '@/store/api/notificationsApi';
import { AdminNavMobile } from '@/components/admin/AdminNavigation';
import {StudentAvatar,useCurrentStudentCustomization} from '@/components/auth/StudentCustomization';
import { StudentWorkspaceNavigation } from '@/components/dashboard/StudentWorkspaceNavigation';
import { cn } from '@/lib/utils';
import { authApi } from '@/store/api/authApi';
import { platformBrandApi } from '@/store/api/platformBrandApi';
import { categoriesApi } from '@/store/api/categoriesApi';
import { problemsApi } from '@/store/api/problemsApi';
import { stagesApi } from '@/store/api/stagesApi';
import { statsApi } from '@/store/api/statsApi';
import { usersApi } from '@/store/api/usersApi';
import { clearAuthSession } from '@/lib/authSession';
import { API_BASE_URL } from '@/store/api/baseQuery';

  
function NavbarContent() {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const dispatch = useDispatch<AppDispatch>();
  const { resolvedTheme, setTheme } = useTheme();

  const { user, isAuthenticated, isLoading, sessionUnavailable, token } = useSelector((state: RootState) => state.auth);
   const { data: subscription, isLoading: planLoading, isFetching: planFetching,
     isError: planError, refetch: retryPlan } = useGetStudentSubscriptionQuery(undefined, {
    skip: !isAuthenticated || user?.Role !== 'Student',
    refetchOnMountOrArgChange: true,
  });
  const hasUpgraded = subscription?.IsPremium === true;
  const customization=useCurrentStudentCustomization().currentData;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
 
  // Scroll Progress Bar
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    setMounted(true);
    dispatch(setLocale(locale));
  }, [dispatch, locale]);

  useEffect(() => {
     setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setUserMenuOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [userMenuOpen]);

  const handleLogout = async () => {
    // Explicit sign-out audit is best-effort. Local session removal must
    // always work even if offline or if the server endpoint is not deployed.
    try {
      if (token) {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 1200);
        try {
          await fetch(`${API_BASE_URL}/users/session/sign-out`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
            signal: controller.signal,
          });
        } finally {
          window.clearTimeout(timer);
        }
      }
    } catch {
      // Closing a browser is never described as a verified server logout.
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
    setUserMenuOpen(false);
    router.push('/');
  };

  const nextLocale = appLocales[(appLocales.findIndex(value => value === locale) + 1) % appLocales.length];
  const toggleLocale = () => {
    const newLocale = nextLocale;
    
    // FIX: Set the NEXT_LOCALE cookie explicitly BEFORE calling window.location.assign.
    // This ensures that when the page reloads, the new API calls read the correct language cookie immediately.
    document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;
    
    dispatch(setLocale(newLocale));

    // Clear localized API responses before loading the other language.
    // This prevents Arabic API data from appearing on English pages and vice versa.
    dispatch(problemsApi.util.resetApiState());
    dispatch(categoriesApi.util.resetApiState());
    dispatch(stagesApi.util.resetApiState());
    dispatch(statsApi.util.resetApiState());
    dispatch(usersApi.util.resetApiState());
    dispatch(notificationsApi.util.resetApiState());

    // Read the query only on the click; do not suspend the shared navbar during initial hydration.
    const newPath = `${pathname}${window.location.search}${window.location.hash}`;
    
    // Hard refresh to the new locale URL
    window.location.assign(`/${newLocale}${newPath}`);
  };

  // The public website and the learner/admin workspaces share this one domain,
  // but expose purpose-built navigation instead of one mixed list of links.
  const adminArea = pathname === '/admin' || pathname.startsWith('/admin/');
  const learnerArea = pathname === '/dashboard' || pathname.startsWith('/dashboard/') ||
    pathname === '/learning-stage' || pathname.startsWith('/journey') ||
    pathname.startsWith('/social-accounts') ||
    (user?.Role === 'Student' && pathname === '/notifications');
  const supervisorArea = pathname === '/supervisor' || pathname.startsWith('/supervisor/');
  const portalArea = adminArea || learnerArea || supervisorArea;
  const portalLanding = user?.Role === 'Admin' ? '/admin' : user?.Role === 'Supervisor' ? '/supervisor' : '/dashboard';
  // Admin navigation lives in the desktop sidebar (or mobile drawer),
  // not in a second horizontal menu across the top.
  const navItems = portalArea ? [] : [
    { href: '/', ar: 'الرئيسية', en: 'Home', nl: 'Home' },
    { href: '/stages', ar: 'المراحل التعليمية', en: 'Educational Stages', nl: 'Onderwijsniveaus' },
    { href: '/premium', ar: 'الباقات', en: 'Plans', nl: 'Abonnementen' },
    { href: '/about', ar: 'عن المنصة', en: 'About', nl: 'Over ons' },
  ];

  return (
    <>
      {mounted && isAuthenticated && token && user?.Role === 'Student' &&
        <StudentPresenceHeartbeat token={token} />}
      {mounted && isAuthenticated && token && user?.Role !== 'Supervisor' && <NotificationRealtimeSync token={token} />}
      {/* Scroll Progress Bar at the absolute top */}
      <motion.div 
        className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-primary via-brand-primary-light to-brand-secondary z-[60] origin-left shadow-[0_0_18px_rgba(92,36,255,0.38)]"
        style={{ scaleX, transformOrigin: locale === 'ar' ? 'right' : 'left' }} 
      />

      <header data-architecture-nav={!portalArea?true:undefined} className={cn("sticky top-0 z-50 w-full border-b bg-background",portalArea?"border-brand-primary/10 dark:border-brand-primary/20":"border-border")}>
        <nav className="mx-auto flex h-16 w-full max-w-[1920px] min-w-0 items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
          
          <Link
            href="/"
            className="group flex shrink-0 items-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="MathSuper"
          >
            <BrandLogo compact className="transition-transform duration-300 group-hover:scale-[1.025]" />
          </Link>

          {/* Public, learner and admin have independent menu choices. */}
          <div className={cn("hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex", learnerArea && "lg:hidden")}>
            {navItems.map((item) => (
              <Link key={item.href} href={item.href}
                aria-current={pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href + '/'))?'page':undefined}
                className={cn('relative whitespace-nowrap px-4 py-3 text-sm font-bold transition-colors after:absolute after:inset-x-4 after:bottom-1 after:h-px after:origin-left after:bg-primary after:transition-transform',
                  pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href + '/'))
                    ? 'text-primary after:scale-x-100' : 'text-muted-foreground hover:text-foreground after:scale-x-0 hover:after:scale-x-100')}>
                {pickLocaleText(locale, item.ar, item.en, item.nl)}
              </Link>
            ))}
            {/* Admin dashboard is already in the profile dropdown; do not
                duplicate 'Visit website' or a dashboard action in the header. */}
            {mounted && isAuthenticated && user?.Role === 'Student' && !portalArea && (
              <Link href="/dashboard"
                className="whitespace-nowrap rounded-xl border border-primary/25 px-3 py-2 text-sm font-bold text-primary hover:bg-primary/10">
                {pickLocaleText(locale, 'لوحة التحكم', 'Dashboard', 'Dashboard')}
              </Link>
            )}
          </div>

          {/* Account actions, theme, language and notifications. Public search is intentionally removed. */}
          <div className="flex min-w-0 shrink-0 items-center gap-1 sm:gap-2">
            <Button variant="ghost" size="sm" aria-label={nextLocale === 'nl' ? 'Overschakelen naar Nederlands (QA)' : nextLocale === 'en' ? 'Switch to English' : 'التبديل إلى العربية'} className="h-9 shrink-0 rounded-full px-2 font-bold hover:bg-primary/10 hover:text-primary sm:px-3" onClick={toggleLocale}>
              {nextLocale === 'nl' ? 'NL (QA)' : nextLocale === 'en' ? 'EN' : 'عربي'}
            </Button>

            {/* Follow the browser theme automatically until the user taps the icon.
                After that, respect the explicit Light/Dark preference. */}
            <button
              type="button"
              disabled={!mounted}
              aria-label={mounted && resolvedTheme === 'dark'
                ? pickLocaleText(locale, 'تفعيل الوضع الفاتح', 'Use light mode', 'Lichte modus gebruiken')
                : pickLocaleText(locale, 'تفعيل الوضع الداكن', 'Use dark mode', 'Donkere modus gebruiken')}
              title={pickLocaleText(locale, 'تغيير مظهر الموقع', 'Toggle appearance', 'Weergave wijzigen')}
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 sm:h-10 sm:w-10"
            >
              {mounted && resolvedTheme === 'dark'
                ? <Sun aria-hidden="true" className="h-5 w-5 text-foreground" />
                : mounted
                  ? <Moon aria-hidden="true" className="h-5 w-5 text-foreground" />
                  : <Monitor aria-hidden="true" className="h-5 w-5 text-muted-foreground" />}
            </button>

            {mounted && isAuthenticated && user?.Role !== 'Supervisor' && <NotificationBell isAuthenticated={isAuthenticated} />}

            {/* Auth Section */}
            {!mounted || isLoading || sessionUnavailable ? (
              <div className="hidden h-9 w-24 animate-pulse rounded-full bg-muted md:block" />
            ) : isAuthenticated && user ? (
              <div className="relative hidden md:block">
                <Button variant="outline" className="flex h-9 items-center gap-1 rounded-full border-primary/20 px-2 hover:bg-primary/5 hover:border-primary/50 sm:h-10 sm:gap-2 sm:px-4" aria-expanded={userMenuOpen} aria-label={pickLocaleText(locale, 'قائمة الحساب', 'Account menu', 'Accountmenu')} onClick={() => {setMobileMenuOpen(false); setUserMenuOpen(!userMenuOpen);}}>
                  {user.Role==='Student'?<StudentAvatar avatarKey={customization?.AvatarKey} className="h-7 w-7"/>:<div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20"><User className="h-3.5 w-3.5 text-primary" /></div>}
                  <span className="hidden max-w-36 truncate text-sm font-semibold sm:inline">
                    {(user.Role==='Student'?customization?.DisplayName:undefined) || user.FullName || user.Email?.split('@')[0] || t('nav.user')}
                  </span>
                  {user.Role === "Student" && hasUpgraded && <Crown className="h-4 w-4 shrink-0 fill-amber-300 text-amber-600 dark:text-amber-300" aria-label="Premium" />}
                  <ArrowDown2 className="hidden h-4 w-4 text-muted-foreground sm:block" />
                </Button>
                <AnimatePresence>
                  {userMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                      <motion.div 
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className={cn("absolute end-0 top-full z-20 mt-2 max-h-[min(75vh,680px)] overflow-y-auto overscroll-contain rounded-2xl border bg-popover/95 backdrop-blur-xl p-2 shadow-xl", (user.Role === 'Admin' || user.Role === 'Supervisor') ? "w-[min(90vw,360px)]" : "w-56")}
                      >
                        <div className="space-y-2 border-b px-3 py-2.5 mb-2 text-xs text-muted-foreground">
                          <p className="break-all">{user.Email}</p>
                          {user.Role === 'Student' && subscription && <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 font-bold", hasUpgraded ? "bg-amber-500/10 text-amber-700 dark:text-amber-300" : "bg-muted text-foreground")}>{hasUpgraded && <Crown className="h-3.5 w-3.5" aria-hidden="true" />}{hasUpgraded ? "Premium" : "Free"}</span>}
                        </div>
                        {user.Role === 'Admin' && (
                          <Link href="/admin"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-primary/10 hover:text-primary">
                            <Element3 className="h-4 w-4 text-primary" aria-hidden="true" />
                            {pickLocaleText(locale, 'لوحة الإدارة', 'Admin dashboard', 'Beheerdashboard')}
                          </Link>
                        )}
                        {user.Role === 'Supervisor' && (
                          <Link href="/supervisor" onClick={() => setUserMenuOpen(false)}
                            className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-primary/10 hover:text-primary">
                            <Element3 className="h-4 w-4 text-primary" aria-hidden="true" />
                            {pickLocaleText(locale, 'لوحة المشرف', 'Supervisor dashboard', 'Begeleidersdashboard')}
                          </Link>
                        )}
                        {user.Role === 'Student' && learnerArea && (
                          <Link href="/dashboard/settings" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-primary/10 hover:text-primary" onClick={() => setUserMenuOpen(false)}><Settings2 className="h-4 w-4" />{pickLocaleText(locale, 'الملف الشخصي والإعدادات', 'Profile & settings', 'Profiel & instellingen')}</Link>
                        )}
                        {user.Role === 'Student' && !learnerArea && (
                          <>

                        <Link href="/dashboard" className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium rounded-xl hover:bg-primary/10 hover:text-primary transition-colors" onClick={() => setUserMenuOpen(false)}>
                          <Element3 className="h-4 w-4" />{t('nav.dashboard')}
                        </Link>
                        <Link href="/dashboard/favorites" className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium rounded-xl hover:bg-primary/10 hover:text-primary transition-colors" onClick={() => setUserMenuOpen(false)}>
                          <Heart className="h-4 w-4" />{t('nav.favorites')}
                        </Link>
                        <Link href="/dashboard/solved" className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium rounded-xl hover:bg-primary/10 hover:text-primary transition-colors" onClick={() => setUserMenuOpen(false)}>
                          <CircleCheckBig className="h-4 w-4" />{t('nav.solved')}
                        </Link>
                        <Link href="/dashboard/error-notebook" className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium rounded-xl hover:bg-primary/10 hover:text-primary transition-colors" onClick={() => setUserMenuOpen(false)}>
                          <NotebookTabs className="h-4 w-4" />{t('nav.errorNotebook')}
                        </Link>
                        {hasUpgraded && <Link href="/dashboard/daily-challenge" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-primary/10 hover:text-primary transition-colors" onClick={() => setUserMenuOpen(false)}>
                          <CircleCheckBig className="h-4 w-4" />
                          {pickLocaleText(locale, 'تحدي اليوم', 'Daily challenge', 'Dagelijkse uitdaging')}
                        </Link>}
                        <Link href="/dashboard/analytics" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-primary/10 hover:text-primary transition-colors" onClick={() => setUserMenuOpen(false)}>
                          <Route className="h-4 w-4" />
                          {pickLocaleText(locale, 'رحلتي التعليمية', 'My Learning Journey', 'Mijn leertraject')}
                        </Link>
                        <Link href="/dashboard/upgrade" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-primary/10 hover:text-primary transition-colors" onClick={() => setUserMenuOpen(false)}>
                          <BookMarked className="h-4 w-4" />
                          {pickLocaleText(locale, 'ترقية الحساب ومميزاته', 'Account benefits & upgrade', 'Accountvoordelen & upgraden')}
                        </Link>
                        <Link href="/dashboard/settings" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-primary/10 hover:text-primary" onClick={() => setUserMenuOpen(false)}>
                          <Settings2 className="h-4 w-4" />
                          {pickLocaleText(locale, 'إعدادات الحساب', 'Account settings', 'Accountinstellingen')}
                        </Link>
                          </>
                        )}
                        <button onClick={handleLogout} className="flex w-full items-center gap-2 px-3 py-2.5 mt-1 text-sm font-medium rounded-xl hover:bg-destructive/10 text-destructive transition-colors">
                          <Logout className="h-4 w-4" />{t('nav.logout')}
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Button variant="outline" className="font-semibold" asChild><Link href="/login">{t('nav.login')}</Link></Button>
                <Button className="mw-button-wave px-5 font-bold" asChild><Link href="/register">{pickLocaleText(locale, 'انضم لنا', 'Join us', 'Doe mee')}</Link></Button>
              </div>
            )}

            <Button variant="ghost" size="icon" aria-label={mobileMenuOpen
              ? pickLocaleText(locale, 'إغلاق القائمة', 'Close menu', 'Menu sluiten')
              : pickLocaleText(locale, 'فتح القائمة', 'Open menu', 'Menu openen')} aria-controls="mathworld-mobile-menu" aria-expanded={mobileMenuOpen} className="h-9 w-9 shrink-0 rounded-full lg:hidden" onClick={() => {setUserMenuOpen(false);setMobileMenuOpen(!mobileMenuOpen);}}>
              {mobileMenuOpen ? <CloseCircle className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </nav>

        {/* Compact navigation stays within the current public/learner/admin space. */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }} id="mathworld-mobile-menu"
              className="max-h-[calc(100dvh-4rem)] space-y-2 overflow-y-auto overscroll-contain border-t bg-background/95 px-4 py-4 backdrop-blur-xl lg:hidden">
              <p className="px-3 text-xs font-bold text-muted-foreground">
                {adminArea ? pickLocaleText(locale, 'قائمة الإدارة', 'Admin menu', 'Beheermenu')
                  : supervisorArea ? pickLocaleText(locale, 'مساحة المشرف', 'Supervisor workspace', 'Begeleidersruimte')
                  : learnerArea ? pickLocaleText(locale, 'قائمة الطالب', 'Learner menu', 'Leerlingmenu')
                    : pickLocaleText(locale, 'الموقع العام', 'Public website', 'Openbare website')}
              </p>
              {!portalArea && navItems.map(item => (
                <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)}
                  className={cn('flex min-h-11 items-center rounded-xl px-4 py-3 text-sm font-semibold',
                    pathname === item.href ? 'bg-primary/10 text-primary' : 'text-foreground hover:bg-muted')}>
                  {pickLocaleText(locale, item.ar, item.en, item.nl)}
                </Link>
              ))}
              {learnerArea && isAuthenticated && user?.Role === 'Student' && (
                 planLoading || (planFetching && !subscription) ? (
                   <MathWorldLoading compact />
                 ) : planError || !subscription ? (
                   <div role="alert" className="space-y-2 rounded-xl border border-destructive/20 p-3 text-sm">
                     <p>{pickLocaleText(locale, 'تعذّر التحقق من اشتراكك.', 'Could not verify your plan.', 'Kan je abonnement niet verifiëren.')}</p>
                     <button type="button" onClick={() => void retryPlan()}
                       className="font-bold text-primary underline">
                       {pickLocaleText(locale, 'إعادة المحاولة', 'Retry', 'Opnieuw proberen')}
                     </button>
                   </div>
                 ) : <StudentWorkspaceNavigation isPremium={subscription.IsPremium} onNavigate={() => setMobileMenuOpen(false)} />
               )}
              {adminArea && isAuthenticated && user?.Role === 'Admin' && <AdminNavMobile onNavigate={() => setMobileMenuOpen(false)} />}
              {user?.Role !== 'Supervisor' && (portalArea || (mounted && isAuthenticated)) && <Link href={portalArea ? '/' : portalLanding} onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 items-center rounded-xl border border-primary/25 px-4 py-3 text-sm font-bold text-primary">
                {portalArea ? pickLocaleText(locale, 'العودة إلى الموقع', 'Back to website', 'Terug naar website')
                  : pickLocaleText(locale, 'الذهاب إلى لوحة التحكم', 'Go to dashboard', 'Naar dashboard')}
              </Link>}
              {!mounted || isLoading || sessionUnavailable ? (
                <MathWorldLoading compact />
              ) : isAuthenticated && user ? (
                <>
                  <div className="mt-2 min-w-0 space-y-2 border-t px-4 py-3">
                    <div className="flex items-center gap-2">{user.Role==='Student'&&<StudentAvatar avatarKey={customization?.AvatarKey} className="h-8 w-8"/>}<span className="min-w-0 break-words text-sm font-bold">{(user.Role==='Student'?customization?.DisplayName:undefined) || user.FullName || user.Email?.split('@')[0] || t('nav.user')}</span>{user.Role==='Student'&&hasUpgraded&&<Crown className="h-4 w-4 shrink-0 fill-amber-300 text-amber-600 dark:text-amber-300" aria-label="Premium"/>}</div>
                    <p className="break-all text-xs text-muted-foreground">{user.Email}</p>
                    {user.Role==='Student'&&subscription&&<span className={cn("inline-flex rounded-full px-2 py-1 text-xs font-bold",hasUpgraded?"bg-amber-500/10 text-amber-700 dark:text-amber-300":"bg-muted text-foreground")}>{hasUpgraded?'Premium':'Free'}</span>}
                  </div>
                  {user.Role==='Student'&&<Link href="/dashboard/settings" onClick={()=>setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold hover:bg-muted"><Settings2 className="h-5 w-5"/>{pickLocaleText(locale,'الملف الشخصي والإعدادات','Profile & settings','Profiel & instellingen')}</Link>}
                  <button type="button" onClick={() => { setMobileMenuOpen(false); void handleLogout(); }}
                    className="flex w-full items-center gap-3 rounded-xl px-4 py-3 font-semibold text-destructive hover:bg-destructive/10">
                    <Logout className="h-5 w-5" />{t('nav.logout')}
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-3 border-t pt-3">
                  <Button variant="outline" asChild><Link href="/login" onClick={() => setMobileMenuOpen(false)}>{t('nav.login')}</Link></Button>
                  <Button className="mw-button-wave" asChild><Link href="/register" onClick={() => setMobileMenuOpen(false)}>{pickLocaleText(locale, 'انضم لنا', 'Join us', 'Doe mee')}</Link></Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}

export function Navbar() {
  return (
    <Suspense 
      fallback={<header className="sticky top-0 z-50 w-full h-16 border-b bg-background" />}
    >
      <NavbarContent />
    </Suspense>
  );
}