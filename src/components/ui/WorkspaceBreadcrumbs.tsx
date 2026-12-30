'use client';
import {usePathname} from '@/i18n/routing';
import {useLocale} from 'next-intl';
import {pickLocaleText} from '@/i18n/text';
import {Breadcrumbs,type BreadcrumbItem} from './Breadcrumbs';
import {ADMIN_NAV_ITEMS} from '@/components/admin/AdminNavigation';
import {STUDENT_NAV_ITEMS} from '@/components/dashboard/StudentWorkspaceNavigation';
export function WorkspaceBreadcrumbs(){
 const path=usePathname(),locale=useLocale(),ar=locale==='ar';
 const admin=path.startsWith('/admin/'),student=path.startsWith('/dashboard/');
 if(['/admin/learning-tracks','/admin/categories','/admin/editorial'].includes(path))return null;
 if(!admin&&!student||/^\/dashboard\/problems\/[^/]+$/.test(path))return null;
 const root=admin?'/admin':'/dashboard';
 const items=admin?ADMIN_NAV_ITEMS.map(x=>({href:x.href,label:ar?x.labelAr:x.labelEn})):STUDENT_NAV_ITEMS.map(x=>({href:x.href,label:pickLocaleText(locale,x.ar,x.en,x.nl)}));
 const selected=items.filter(x=>x.href!==root&&(path===x.href||path.startsWith(x.href+'/'))).sort((a,b)=>b.href.length-a.href.length)[0];
 if(!selected)return null;
 const trail:BreadcrumbItem[]=[{label:pickLocaleText(locale,'الرئيسية','Home','Home'),href:root},{label:selected.label,...(path!==selected.href?{href:selected.href}:{})}];
 if(path!==selected.href)trail.push({label:pickLocaleText(locale,'التفاصيل','Details','Details')});
 return <div className={student?"mw-student-breadcrumbs":"mw-staff-breadcrumbs"}><Breadcrumbs items={trail}/></div>;
}
