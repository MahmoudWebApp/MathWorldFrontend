'use client';

import { useLocale, useTranslations } from 'next-intl';
import { FileText, Database, Settings, Share2, Lock, Cookie, UserCheck, Mail } from 'lucide-react';

const sectionIcons = [FileText, Database, Settings, Share2, Lock, Cookie, UserCheck, Mail];
const sections = ['introduction', 'information', 'usage', 'sharing', 'security', 'cookies', 'rights', 'contact'] as const;

export function PrivacyContent() {
  const t = useTranslations('privacy');
  const locale = useLocale();

  return (
    <section data-privacy-ledger className="relative bg-background py-10 sm:py-14 lg:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-8">
        <div className="border-t border-border">
          {sections.map((sectionKey, index) => {
            const Icon = sectionIcons[index];
            const section = t.raw(`sections.${sectionKey}`) as { title: string; content: string; items?: string[] };
            return (
              <article key={sectionKey} className="grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] items-start gap-3 border-b border-border py-6 sm:grid-cols-[4rem_minmax(0,1fr)] sm:gap-6 sm:py-8">
                <div aria-hidden="true" className="flex flex-col items-center gap-2 text-primary">
                  <span dir="ltr" className="text-xs font-bold tabular-nums text-muted-foreground">{String(index + 1).padStart(2, '0')}</span>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="mb-3 text-lg font-extrabold leading-snug text-foreground sm:text-xl">{section.title}</h2>
                  <p className="break-words text-sm leading-7 text-muted-foreground sm:text-base">{section.content}</p>
                  {section.items && (
                    <ul className="mt-3 list-disc space-y-2 ps-5 text-sm leading-7 text-muted-foreground marker:text-primary sm:text-base">
                      {section.items.map((item, itemIndex) => <li key={itemIndex} className="break-words">{item}</li>)}
                    </ul>
                  )}
                  {sectionKey === 'cookies' && (
                    <p className="mt-3 text-sm leading-7 text-muted-foreground">
                      {locale === 'ar' ? 'قياس الزيارات التسويقي اختياري ومحدود بالصفحات العامة إذا تم اعتماده؛ لا يُستخدم في مساحات الطلاب أو تسجيل الدخول. لا يؤثر الرفض على الخدمة.' : 'Marketing audience measurement, if approved, is optional and restricted to public pages; it is not used in student workspaces or sign-in. Declining does not affect the service.'}
                    </p>
                  )}
                  {sectionKey === 'contact' && (
                    <a href={`/${locale}/contact`} className="mt-3 inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
                      <Mail aria-hidden="true" className="h-4 w-4" />
                      {locale === 'nl' ? 'Officiële contactpagina' : locale === 'ar' ? 'صفحة التواصل الرسمية' : 'Official contact page'}
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
