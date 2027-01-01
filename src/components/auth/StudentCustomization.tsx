'use client';
import {useState} from 'react';
import {useLocale} from 'next-intl';
import {useSelector} from 'react-redux';
import type {RootState} from '@/store';
import {pickLocaleText} from '@/i18n/text';
import {avatarArtwork,avatarKeys,resolveAvatarKey,defaultAvatarKey,type AvatarKey} from '@/lib/math-avatar-artwork';
import {useGetStudentCustomizationQuery,useSaveStudentCustomizationMutation} from '@/store/api/usersApi';
import {Check} from 'lucide-react';

const labels:Record<AvatarKey,string>={circle:'الدائرة',cube:'المكعب',diamond:'المعين',divide:'القسمة',hexagon:'السداسي',infinity:'اللانهاية',pi:'باي',plus:'الجمع',root:'الجذر',sigma:'سيغما',square:'المربع',triangle:'المثلث'};
const labelsNl:Record<AvatarKey,string>={circle:'Cirkel',cube:'Kubus',diamond:'Ruit',divide:'Delen',hexagon:'Zeshoek',infinity:'Oneindig',pi:'Pi',plus:'Plus',root:'Wortel',sigma:'Sigma',square:'Vierkant',triangle:'Driehoek'};
export function StudentAvatar({avatarKey,className='h-10 w-10'}:{avatarKey?:string|null;className?:string}){
 const resolvedKey=resolveAvatarKey(avatarKey);
 const svg=avatarArtwork[resolvedKey];
 // Only trusted, bundled static SVG strings are rendered; the API supplies a key, never markup.
 return <span aria-hidden="true" data-avatar-key={resolvedKey} className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 text-primary [&>svg]:h-full [&>svg]:w-full ${className}`}><span className="block h-full w-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{__html:svg}}/></span>;
}
export function useCurrentStudentCustomization(){
 const user=useSelector((s:RootState)=>s.auth.user);
 return useGetStudentCustomizationQuery(user?.Id??0,{skip:user?.Role!=='Student'||!user.Id});
}
export function StudentCustomizationEditor(){
 const locale=useLocale();
 const user=useSelector((s:RootState)=>s.auth.user);
 const query=useCurrentStudentCustomization();
 if(query.isLoading)return <p role="status">{pickLocaleText(locale,'جارٍ تحميل الشخصية…','Loading your character…','Je profielfiguur laden…')}</p>;
 if(query.isError||!query.currentData||!user)return <div role="alert" className="space-y-2"><p>{pickLocaleText(locale,'تعذّر تحميل الشخصية.','Could not load your character.','Kan je profielfiguur niet laden.')}</p><button className="text-primary underline" onClick={()=>void query.refetch()}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button></div>;
 return <Editor key={user.Id} userId={user.Id} fullName={user.FullName} locale={locale} savedName={query.currentData.DisplayName??''} savedAvatar={resolveAvatarKey(query.currentData.AvatarKey)}/>;
}
function Editor({userId,fullName,locale,savedName,savedAvatar}:{userId:number;fullName:string;locale:string;savedName:string;savedAvatar:AvatarKey}){
 const [name,setName]=useState(savedName),[avatar,setAvatar]=useState(savedAvatar),[status,setStatus]=useState<'idle'|'saved'|'error'>('idle');
 const [save,{isLoading}]=useSaveStudentCustomizationMutation();
 const changed=name.trim()!==savedName||avatar!==savedAvatar;
 return <form className="space-y-5" onSubmit={async e=>{e.preventDefault();if(isLoading||!changed)return;setStatus('idle');try{await save({userId,customization:{DisplayName:name.trim()||null,AvatarKey:avatar}}).unwrap();setStatus('saved');}catch{setStatus('error');}}}>
  <div className="flex items-center gap-4"><StudentAvatar avatarKey={avatar} className="h-20 w-20"/><div><h2 className="font-bold">{pickLocaleText(locale,'خصّص شخصيتك','Customize your character','Je profiel aanpassen')}</h2><p className="text-sm text-muted-foreground">{pickLocaleText(locale,'اختر شخصيتك الرياضية واسمك المعروض.','Choose your math character and display name.','Kies je wiskundefiguur en weergavenaam.')}</p></div></div>
  <label className="block space-y-2 text-sm font-bold">{pickLocaleText(locale,'الاسم المعروض','Display name','Weergavenaam')}<input className="block w-full rounded-xl border bg-background p-3" maxLength={60} minLength={2} placeholder={fullName} value={name} onChange={e=>{setName(e.target.value);setStatus('idle');}} disabled={isLoading}/><span className="block font-normal text-muted-foreground">{pickLocaleText(locale,'الاسم المعروض والأفاتار يظهران في المتفوقين. اسمك الرسمي للشهادات يبقى كما هو.','Your display name and avatar appear in the leaderboard. Your official certificate name stays unchanged.','Je weergavenaam en avatar verschijnen op de ranglijst. Je officiële naam voor certificaten blijft ongewijzigd.')}</span></label>
  <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">{avatarKeys.map(key=>{const label=pickLocaleText(locale,labels[key],key,labelsNl[key]);return <button type="button" key={key} aria-pressed={avatar===key} aria-label={label} disabled={isLoading} onClick={()=>{setAvatar(key);setStatus('idle');}} className={`relative flex min-w-0 flex-col items-center gap-1 rounded-xl border p-2 text-xs font-medium ${avatar===key?'border-primary ring-2 ring-primary/30':'hover:border-primary/40'}`}><StudentAvatar avatarKey={key} className="h-14 w-14 max-w-full"/><span className="capitalize">{label}</span>{avatar===key&&<Check className="absolute end-1 top-1 h-4 w-4 rounded-full bg-primary text-white"/>}</button>;})}</div>
  <div className="flex flex-wrap gap-2"><button type="submit" disabled={!changed||isLoading} className="rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50">{isLoading?pickLocaleText(locale,'جارٍ الحفظ…','Saving…','Opslaan…'):pickLocaleText(locale,'حفظ التعديلات','Save changes','Wijzigingen opslaan')}</button><button type="button" disabled={isLoading} onClick={()=>{setName('');setAvatar(defaultAvatarKey);setStatus('idle');}} className="rounded-xl border px-4 py-3 text-sm font-semibold">{pickLocaleText(locale,'استعادة الافتراضي','Restore default','Standaard herstellen')}</button></div>
  {status==='saved'&&<p role="status" className="text-emerald-700 dark:text-emerald-300">{pickLocaleText(locale,'تم الحفظ.','Saved.','Opgeslagen.')}</p>}{status==='error'&&<p role="alert" className="text-destructive">{pickLocaleText(locale,'تعذّر الحفظ، تحقق من الاسم وحاول مجدداً.','Could not save. Check the name and retry.','Opslaan mislukt. Controleer de naam en probeer opnieuw.')}</p>}
 </form>;
}
