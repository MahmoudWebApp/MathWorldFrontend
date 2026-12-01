'use client';
import atlas from '@/components/admin/AdminAtlas.module.css';
import account from '@/components/dashboard/AccountStudio.module.css';
import {ShieldCheck} from 'lucide-react';
import {MathWorldLoading} from '@/components/ui/MathWorldLoading';

import {Tabs,TabsList,TabsTrigger,TabsContent} from '@/components/ui/Tabs';
import {SupervisorStudents,SupervisorReportsPanel} from '@/components/supervisor/SupervisorReadViews';
import { useLocale } from 'next-intl';
import { useSelector } from 'react-redux';
import type { RootState } from '@/store';
import { useGetSupervisorPermissionsQuery } from '@/store/api/platformBrandApi';
import { EditorialWorkspace } from '@/components/editorial/EditorialWorkspace';
import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';

export default function SupervisorWorkspace(){
  const ar=useLocale()==='ar';
  const staff=useSelector((s:RootState)=>s.auth.user?.Role==='Supervisor'&&s.auth.isAuthenticated);
  const {data,isFetching,isError,refetch}=useGetSupervisorPermissionsQuery(undefined,{skip:!staff,refetchOnMountOrArgChange:true,refetchOnFocus:true,refetchOnReconnect:true,pollingInterval:30000,skipPollingIfUnfocused:true});
  if(!staff)return <main className="p-6 text-center"><a className="text-primary underline" href={ar?'/ar/login':'/en/login'}>{ar?'تسجيل الدخول':'Sign in'}</a></main>;
  if(isFetching&&!data)return <MathWorldLoading className="min-h-[60vh]"/>;
  return <main data-supervisor-studio className={atlas.workspace}>
    <header className={atlas.heading}><div><p className="text-xs font-bold text-primary">{ar?'مساحة فريق المحتوى':'EDITORIAL WORKSPACE'}</p><h1 className="text-gradient-math">{ar?'مساحة المشرف':'Supervisor workspace'}</h1></div><ShieldCheck className="h-9 w-9 text-primary" aria-hidden="true"/></header>
    {isError&&<div role="alert">{ar?'تعذّر التحقق من الصلاحيات.':'Could not verify permissions.'} <button className="text-primary underline" onClick={()=>void refetch()}>{ar?'إعادة المحاولة':'Retry'}</button></div>}
    {data&&!isError&&<><Tabs dir={ar?'rtl':'ltr'} key={data.Permissions} defaultValue={(data.Permissions&1)!==0?'problems':(data.Permissions&4)!==0?'students':(data.Permissions&16)!==0?'reports':'settings'}><TabsList className={account.tabs}>{(data.Permissions&1)!==0&&<TabsTrigger value="problems">{ar?'المحتوى التعليمي':'Learning content'}</TabsTrigger>}{(data.Permissions&4)!==0&&<TabsTrigger value="students">{ar?"الطلاب":"Students"}</TabsTrigger>}{(data.Permissions&16)!==0&&<TabsTrigger value="reports">{ar?"التقارير":"Reports"}</TabsTrigger>}<TabsTrigger value="settings">{ar?'إعدادات الحساب':'Account settings'}</TabsTrigger></TabsList>{(data.Permissions&1)!==0&&<TabsContent value="problems"><EditorialWorkspace embedded admin={false} canSubmit={(data.Permissions&2)!==0}/></TabsContent>}{(data.Permissions&4)!==0&&<TabsContent value="students"><SupervisorStudents canViewActivity={(data.Permissions&8)!==0}/></TabsContent>}{(data.Permissions&16)!==0&&<TabsContent value="reports"><SupervisorReportsPanel/></TabsContent>}<TabsContent value="settings"><ChangePasswordForm/></TabsContent></Tabs></>}
  </main>;
}
