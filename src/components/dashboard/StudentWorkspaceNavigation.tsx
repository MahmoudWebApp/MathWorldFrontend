'use client';

import { useLocale } from 'next-intl';
import { usePathname, Link } from '@/i18n/routing';
import {
  BookOpen, ChartNoAxesCombined, Heart, House, LockKeyhole,
  Medal, NotebookPen, Settings, Trophy, CheckCheck, Crown, CalendarCheck, GraduationCap
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { LockedPremiumDialog } from '@/components/premium/LockedPremiumDialog';

export const STUDENT_NAV_ITEMS = [
  { href: '/dashboard', ar: 'الرئيسية', en: 'Home', icon: House },
  { href: '/dashboard/categories', ar: 'الفئات', en: 'Topics', icon: BookOpen },
  { href: '/dashboard/solved', ar: 'المسائل المحلولة', en: 'Solved problems', icon: CheckCheck },
  { href: '/dashboard/favorites', ar: 'المفضلة', en: 'Favorites', icon: Heart },
  { href: '/dashboard/error-notebook', ar: 'دفتر الأخطاء', en: 'Error notebook', icon: NotebookPen },
  { href: '/dashboard/leaderboard', ar: 'المتفوقون', en: 'Leaderboard', icon: Trophy },
  { href: '/dashboard/achievements', ar: 'الشارات والإنجازات', en: 'Badges', icon: Medal },
  { href: '/dashboard/daily-challenge', ar: 'تحدي اليوم', en: 'Daily challenge', icon: CalendarCheck, premium: true },
  { href: '/dashboard/exams', ar: 'الامتحانات المخصصة', en: 'Custom exams', icon: GraduationCap, premium: true },
  { href: '/dashboard/analytics', ar: 'التقارير والإحصائيات', en: 'Reports & analytics', icon: ChartNoAxesCombined, premium: true },
  { href: '/dashboard/settings', ar: 'الإعدادات', en: 'Settings', icon: Settings },
  { href: '/dashboard/upgrade', ar: 'ترقية الحساب', en: 'Upgrade', icon: Crown },
] as const;

const NAV_GROUPS = [
  { start: 0, end: 5, ar: 'مسارات التعلم', en: 'Learning paths' },
  { start: 5, end: 10, ar: 'الإنجاز والتقييم', en: 'Achievement & assessment' },
  { start: 10, end: 12, ar: 'الحساب', en: 'Account' },
] as const;

export function StudentWorkspaceNavigation({ onNavigate, isPremium = false, collapsed = false }: { onNavigate?: () => void; isPremium?: boolean; collapsed?: boolean }) {
  const locale = useLocale();
  const pathname = usePathname();
  const ar = locale === 'ar';
  return (
    <nav aria-label={ar ? 'قائمة الطالب' : 'Student navigation'} className="space-y-2" data-student-navigation>
      {NAV_GROUPS.map((group, index) => (
        <section key={group.start} aria-label={ar ? group.ar : group.en} className="min-w-0 border-t border-border pt-1">
          {!collapsed && <div className="mb-1 flex items-center justify-between gap-2 px-2 py-1 text-[11px] font-bold text-muted-foreground">
            <span>{ar ? group.ar : group.en}</span><span aria-hidden="true" dir="ltr" className="font-mono tabular-nums text-primary">0{index + 1}</span>
          </div>}
          {STUDENT_NAV_ITEMS.slice(group.start, group.end).map(item => {
        const active = pathname === item.href ||
          (item.href !== '/dashboard' && pathname.startsWith(item.href + '/'));
        const locked = 'premium' in item && item.premium && !isPremium;
        const classes = cn('group relative flex min-h-11 w-full min-w-0 items-center gap-3 border-s-2 border-transparent px-3 py-2 text-start text-sm font-semibold transition-colors motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary focus-visible:-outline-offset-2',
          collapsed && 'justify-center px-2',
          active ? 'border-s-primary bg-primary/10 text-primary' : 'text-muted-foreground hover:border-s-primary/50 hover:bg-muted hover:text-foreground');
        const title = ar ? item.ar : item.en;
        const content = (
          <>
            <item.icon className="h-5 w-5 shrink-0 transition-transform group-hover:scale-110 motion-reduce:transform-none motion-reduce:transition-none" aria-hidden="true" />
            <span className={collapsed ? "sr-only" : "min-w-0 flex-1 break-words"}>{title}</span>
            {locked && !collapsed && (item.href === '/dashboard/exams' ? <Crown className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" /> : <LockKeyhole className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />)}
          </>
        );
        return locked ? (
          <LockedPremiumDialog key={item.href} featureName={title}>
            <button type="button" className={classes} title={title} aria-label={ar ? `${title} — Premium مقفولة` : `${title} — Premium locked`}>
              {content}
            </button>
          </LockedPremiumDialog>
        ) : (
          <Link key={item.href} href={item.href} onClick={onNavigate} title={title} aria-label={title}
            aria-current={active ? 'page' : undefined} className={classes}>
            {content}
          </Link>
        );
          })}
        </section>
      ))}
    </nav>
  );
}
