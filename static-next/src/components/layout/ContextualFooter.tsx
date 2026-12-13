"use client";

import { usePathname } from "@/i18n/routing";
import { Footer } from "@/components/layout/Footer";

/** The public website has a marketing footer; workspaces stay task-focused. */
export function ContextualFooter() {
  const pathname = usePathname();
  const workspace = ['/dashboard', '/admin', '/supervisor', '/learning-stage', '/journey', '/daily-challenge', '/premium/report', '/social-accounts', '/notifications']
    .some(base => pathname === base || pathname.startsWith(base + '/'));
  return workspace ? null : <Footer />;
}
