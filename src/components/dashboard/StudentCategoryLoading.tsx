import {BookOpen} from 'lucide-react';
import {StudentGridHeader} from './StudentGridHeader';
import design from '@/components/curriculum/TopicAtlas.module.css';

export function StudentCategorySkeleton({ar}:{ar:boolean}){
 return <div role="status" aria-busy="true" aria-label={ar?'جارٍ تحميل الفئات':'Loading topics'} className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
  {Array.from({length:6},(_,i)=><div key={i} aria-hidden="true" className="flex min-h-52 flex-col gap-3 rounded-2xl border border-border/70 bg-card p-5 motion-safe:animate-pulse">
   <div className="flex items-center gap-3"><div className="h-12 w-12 shrink-0 rounded-xl bg-muted"/><div className="h-5 w-2/3 rounded bg-muted"/></div>
   <div className="h-4 w-full rounded bg-muted"/><div className="h-4 w-3/4 rounded bg-muted"/>
   <div className="mt-auto h-2 w-full rounded-full bg-muted"/><div className="flex gap-2 border-t border-border/60 pt-3"><div className="h-10 flex-1 rounded-xl bg-muted"/><div className="h-10 flex-1 rounded-xl bg-muted"/></div>
  </div>)}
 </div>;
}
export function StudentCategoryLoading({ar}:{ar:boolean}){
 return <main className={design.workspace} aria-busy="true"><StudentGridHeader tone="topics" icon={BookOpen} title={ar?'الفئات':'Topics'} kicker={ar?'خريطة التعلّم':'LEARNING MAP'}/><StudentCategorySkeleton ar={ar}/></main>;
}
