'use client';
import {useLocale} from 'next-intl';
import {pickLocaleText,pickLocalizedField} from '@/i18n/text';
import {Link} from '@/i18n/routing';
import {useGetCurrentLearningSessionQuery,useGetSessionAchievementsQuery,type SessionScope} from '@/store/api/usersApi';
import {BookOpen,Trophy,Medal} from 'lucide-react';
export function LearningSessionCards({stageId,trackId,premium}:{stageId:number;trackId:number|null;premium:boolean}){
  const locale=useLocale();
  const scope:SessionScope={Kind:'daily',StageId:stageId,TrackId:trackId};
  const daily=useGetCurrentLearningSessionQuery(scope,{skip:!premium,refetchOnMountOrArgChange:true,refetchOnFocus:true,refetchOnReconnect:true});
  const data=daily.currentData;
  const matches=data?.StageId===stageId&&(data.TrackId??null)===trackId;
  const complete=matches&&data?.IsComplete;
  const button='inline-flex min-h-10 items-center rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground';
  return <section className="grid gap-3 sm:grid-cols-2">
    <article className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4">
      <div><BookOpen className="mb-2 h-5 w-5 text-primary"/><h2 className="font-bold">{pickLocaleText(locale,'جلسة تدريب','Practice session','Oefensessie')}</h2><p className="text-sm text-muted-foreground">{pickLocaleText(locale,'من 5 إلى 10 مسائل','5 to 10 questions','5 tot 10 opgaven')}</p></div>
      <Link href="/dashboard/sessions/practice" className={button}>{pickLocaleText(locale,'ابدأ أو تابع','Start or continue','Starten of doorgaan')}</Link>
    </article>
    {premium&&!complete&&<article className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4">
      <div><Trophy className="mb-2 h-5 w-5 mw-reward-icon"/><h2 className="font-bold">{pickLocaleText(locale,'تحدي اليوم','Daily challenge','Dagelijkse uitdaging')}</h2>
        <p className="text-sm text-muted-foreground">{daily.isFetching?pickLocaleText(locale,'جارٍ التحقق…','Checking…','Controleren…'):matches?data?.Completed+' / 5':pickLocaleText(locale,'5 مسائل','5 questions','5 opgaven')}</p></div>
      <Link href="/dashboard/sessions/daily" className={button}>{matches?pickLocaleText(locale,'تابع','Continue','Doorgaan'):pickLocaleText(locale,'ابدأ','Start','Starten')}</Link>
    </article>}
  </section>;
}
export function SessionBadges(){
  const locale=useLocale();
  const {currentData:data,isLoading,isError,refetch}=useGetSessionAchievementsQuery(undefined,{refetchOnMountOrArgChange:true});
  return <section className="rounded-2xl border bg-card p-4 space-y-3"><h2 className="flex items-center gap-2 font-bold"><Medal className="h-5 w-5 mw-reward-icon"/>{pickLocaleText(locale,'إنجازات التدريب والتحديات','Practice and challenge achievements','Oefen- en uitdagingsprestaties')}</h2>
    {isLoading?<p role="status">{pickLocaleText(locale,'جارٍ التحميل…','Loading…','Laden…')}</p>:isError||!data?<button className="text-primary" onClick={()=>void refetch()}>{pickLocaleText(locale,'إعادة تحميل الإنجازات','Reload achievements','Prestaties opnieuw laden')}</button>:<>
      <p className="text-sm text-muted-foreground">{pickLocaleText(locale,'جلسات مكتملة','Completed sessions','Voltooide sessies')}: {data.CompletedPracticeSessions} · {pickLocaleText(locale,'تحديات','Challenges','Uitdagingen')}: {data.CompletedDailyChallenges}</p>
      {data.Badges.length?<div className="grid grid-cols-2 gap-2">{data.Badges.map(b=><div key={b.Key} className="rounded-xl border p-3 text-sm font-semibold"><Medal className="mb-1 h-5 w-5 mw-reward-icon"/>{pickLocalizedField(locale,{ar:b.TitleAr,en:b.TitleEn,nl:(b as {TitleNl?:string|null}).TitleNl})}</div>)}</div>:<p className="text-sm text-muted-foreground">{pickLocaleText(locale,'أكمل تدريبك لتحصل على أول شارة.','Complete your practice to earn your first badge.','Voltooi een oefensessie om je eerste badge te verdienen.')}</p>}
    </>}
  </section>;
}
