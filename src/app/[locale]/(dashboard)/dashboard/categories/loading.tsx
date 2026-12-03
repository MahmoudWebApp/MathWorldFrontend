'use client';
import {useLocale} from 'next-intl';
import {usePathname} from '@/i18n/routing';
import {StudentCategoryLoading} from '@/components/dashboard/StudentCategoryLoading';
import {MathWorldSkeleton} from '@/components/ui/MathWorldLoading';
import design from '@/components/curriculum/TopicAtlas.module.css';
export default function Loading(){
 const ar=useLocale()==='ar';
 const pathname=usePathname();
 // A nested category name is not known yet. Never flash the parent page heading.
 return pathname==='/dashboard/categories'?<StudentCategoryLoading ar={ar}/>:<main className={design.practiceWorkspace} aria-busy="true"><MathWorldSkeleton kind="problem" count={5}/></main>;
}
