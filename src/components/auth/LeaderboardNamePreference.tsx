'use client';
import {useState} from 'react';
import {useLocale} from 'next-intl';
import {pickLocaleText} from '@/i18n/text';
import {useSelector} from 'react-redux';
import type {RootState} from '@/store';
import {useGetLeaderboardNamePreferenceQuery,useSaveLeaderboardNamePreferenceMutation} from '@/store/api/usersApi';
export function LeaderboardNamePreference(){
 const user=useSelector((s:RootState)=>s.auth.user);
 return user?.Role==='Student'?<Preference key={user.Id} id={user.Id}/>:null;
}
function Preference({id}:{id:number}){
 const locale=useLocale();const q=useGetLeaderboardNamePreferenceQuery(id,{refetchOnMountOrArgChange:true,refetchOnFocus:true});
 const [save,{isLoading}]=useSaveLeaderboardNamePreferenceMutation();
 const [error,setError]=useState(false);
 if(q.isError)return <p role="alert">{pickLocaleText(locale,'تعذّر تحميل الخصوصية.','Could not load privacy settings.','Kan privacy-instellingen niet laden.')} <button className="underline" onClick={()=>void q.refetch()}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button></p>;
 if(!q.currentData)return <p role="status">{pickLocaleText(locale,'جارٍ التحميل…','Loading…','Laden…')}</p>;
 return <section className="space-y-3 rounded-2xl border bg-card p-4">
 <h2 className="font-bold">{pickLocaleText(locale,'الظهور في المتفوقين','Leaderboard visibility','Zichtbaarheid op ranglijst')}</h2>
 <label className="flex items-center justify-between gap-3"><span>{pickLocaleText(locale,'عرض اسمي الكامل للطلاب في مرحلتي','Show my full name to students in my stage','Mijn volledige naam tonen aan leerlingen in mijn niveau')}</span><input type="checkbox" checked={q.currentData.ShareLeaderboardFullName} disabled={isLoading||q.isFetching} onChange={async e=>{setError(false);try{await save({userId:id,ShareLeaderboardFullName:e.target.checked}).unwrap();await q.refetch().unwrap();}catch{setError(true);}}}/></label>
 {error&&<p role="alert">{pickLocaleText(locale,'تعذّر حفظ الاختيار.','Could not save preference.','Kan voorkeur niet opslaan.')}</p>}
 </section>;
}
