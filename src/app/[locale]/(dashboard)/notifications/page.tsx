'use client';
import {StudentGridHeader} from '@/components/dashboard/StudentGridHeader';
import {useSelector} from 'react-redux';
import type {RootState} from '@/store';
import { WorkspacePageHeader } from '@/components/ui/WorkspacePageHeader';
import { ManagedNotificationList } from '@/components/layout/ManagedNotificationList';
import { useLocale } from 'next-intl';
import { pickLocaleText } from '@/i18n/text';
import { BellRing } from 'lucide-react';

export default function NotificationsPage(){
  const locale=useLocale();
  const student=useSelector((s:RootState)=>s.auth.user?.Role==='Student');
  const title=pickLocaleText(locale,'الإشعارات','Notifications','Meldingen');
  return <main className={student?'mw-student-page-frame space-y-6':'container mx-auto max-w-4xl space-y-6 px-4 py-8'}>
    {student?<StudentGridHeader tone="settings" title={title} icon={BellRing}/>:<WorkspacePageHeader title={title} icon={BellRing}/>}
    <div className="overflow-hidden rounded-2xl border border-border bg-card"><ManagedNotificationList/></div>
    <p className="text-center text-xs text-muted-foreground">{pickLocaleText(locale,'سجل إشعارات آخر 30 يوماً','30-day notification history','Meldingsgeschiedenis van de afgelopen 30 dagen')}</p>
  </main>;
}
