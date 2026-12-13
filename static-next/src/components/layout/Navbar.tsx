'use client';
import {useState,useEffect} from 'react';
import {useLocale} from 'next-intl';
import {useTheme} from 'next-themes';
import {Link,usePathname} from '@/i18n/routing';
import {motion,AnimatePresence,useScroll,useSpring} from 'framer-motion';
import {CloseCircle} from 'iconsax-reactjs';
import {Menu,Sun,Moon,Monitor} from 'lucide-react';
import {Button} from '@/components/ui/Button';
import {BrandLogo} from '@/components/layout/BrandLogo';
import {cn} from '@/lib/utils';
const navItems=[{href:'/',ar:'الرئيسية',en:'Home'},{href:'/stages',ar:'المراحل التعليمية',en:'Educational Stages'},{href:'/premium',ar:'الباقات',en:'Plans'},{href:'/about',ar:'عن المنصة',en:'About'}];
export function Navbar(){
 const locale=useLocale(),pathname=usePathname();const {resolvedTheme,setTheme}=useTheme();
 const [mounted,setMounted]=useState(false),[mobileMenuOpen,setMobileMenuOpen]=useState(false);
 const {scrollYProgress}=useScroll();const scaleX=useSpring(scrollYProgress,{stiffness:100,damping:30,restDelta:.001});
 useEffect(()=>setMounted(true),[]);useEffect(()=>setMobileMenuOpen(false),[pathname]);
 useEffect(()=>{const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setMobileMenuOpen(false)};window.addEventListener('keydown',close);return ()=>window.removeEventListener('keydown',close)},[]);
 const toggleLocale=()=>{const next=locale==='ar'?'en':'ar';window.location.assign('/'+next+(pathname==='/'?'/':pathname.replace(/\/$/,'')+'/')+window.location.search+window.location.hash)};
 return <>
      {/* Scroll Progress Bar at the absolute top */}
      <motion.div 
        className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-primary via-brand-primary-light to-brand-secondary z-[60] origin-left shadow-[0_0_18px_rgba(92,36,255,0.38)]"
        style={{ scaleX, transformOrigin: locale === 'ar' ? 'right' : 'left' }} 
      />


 <header data-architecture-nav className="sticky top-0 z-50 w-full border-b bg-background border-border"><nav className="mx-auto flex h-16 w-full max-w-[1920px] min-w-0 items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="group flex shrink-0 items-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="MathSuper"
          >
            <BrandLogo compact className="transition-transform duration-300 group-hover:scale-[1.025]" />
          </Link>


 <div className="hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href}
                aria-current={pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href + '/'))?'page':undefined}
                className={cn('relative whitespace-nowrap px-4 py-3 text-sm font-bold transition-colors after:absolute after:inset-x-4 after:bottom-1 after:h-px after:origin-left after:bg-primary after:transition-transform',
                  pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href + '/'))
                    ? 'text-primary after:scale-x-100' : 'text-muted-foreground hover:text-foreground after:scale-x-0 hover:after:scale-x-100')}>
                {locale === 'ar' ? item.ar : item.en}
              </Link>
            ))}

 </div><div className="flex min-w-0 shrink-0 items-center gap-1 sm:gap-2">
            <Button variant="ghost" size="sm" aria-label={locale === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'} className="h-9 shrink-0 rounded-full px-2 font-bold hover:bg-primary/10 hover:text-primary sm:px-3" onClick={toggleLocale}>
              {locale === 'ar' ? 'EN' : 'عربي'}
            </Button>

            {/* Follow the browser theme automatically until the user taps the icon.
                After that, respect the explicit Light/Dark preference. */}
            <button
              type="button"
              disabled={!mounted}
              aria-label={locale === 'ar'
                ? (mounted && resolvedTheme === 'dark' ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن')
                : (mounted && resolvedTheme === 'dark' ? 'Use light mode' : 'Use dark mode')}
              title={locale === 'ar' ? 'تغيير مظهر الموقع' : 'Toggle appearance'}
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 sm:h-10 sm:w-10"
            >
              {mounted && resolvedTheme === 'dark'
                ? <Sun aria-hidden="true" className="h-5 w-5 text-foreground" />
                : mounted
                  ? <Moon aria-hidden="true" className="h-5 w-5 text-foreground" />
                  : <Monitor aria-hidden="true" className="h-5 w-5 text-muted-foreground" />}
            </button>


            <Button variant="ghost" size="icon" aria-label={locale === 'ar' ? (mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة') : (mobileMenuOpen ? 'Close menu' : 'Open menu')} aria-controls="mathworld-mobile-menu" aria-expanded={mobileMenuOpen} className="h-9 w-9 shrink-0 rounded-full lg:hidden" onClick={() => {setMobileMenuOpen(!mobileMenuOpen);}}>
              {mobileMenuOpen ? <CloseCircle className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>

 </div></nav>
 <AnimatePresence>{mobileMenuOpen&&<motion.div initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} id="mathworld-mobile-menu" className="max-h-[calc(100dvh-4rem)] space-y-2 overflow-y-auto overscroll-contain border-t bg-background/95 px-4 py-4 backdrop-blur-xl lg:hidden"><p className="px-3 text-xs font-bold text-muted-foreground">{locale==='ar'?'الموقع العام':'Public website'}</p>
              {navItems.map(item => (
                <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)}
                  className={cn('flex min-h-11 items-center rounded-xl px-4 py-3 text-sm font-semibold',
                    pathname === item.href ? 'bg-primary/10 text-primary' : 'text-foreground hover:bg-muted')}>
                  {locale === 'ar' ? item.ar : item.en}
                </Link>
              ))}

 </motion.div>}</AnimatePresence></header></>;
}
