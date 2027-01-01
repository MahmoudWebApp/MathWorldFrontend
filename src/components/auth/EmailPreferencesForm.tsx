'use client';

import {useState} from 'react';
import {useLocale} from 'next-intl';
import {pickLocaleText} from '@/i18n/text';
import {useSelector} from 'react-redux';
import type {RootState} from '@/store';
import {useGetEmailPreferencesQuery,useSaveEmailPreferencesMutation,useRequestEmailVerificationMutation,type EmailPreferenceInput,type EmailPreferences} from '@/store/api/usersApi';

export function EmailPreferencesForm() {
  const user=useSelector((s:RootState)=>s.auth.user);
  return user?.Role==='Student'?<Preferences key={user.Id} userId={user.Id}/>:null;
}
function Preferences({userId}:{userId:number}) {
  const locale=useLocale();
  const {currentData:data,isFetching,isError,refetch}=useGetEmailPreferencesQuery(userId,{refetchOnMountOrArgChange:true,refetchOnFocus:true});
  const [status,setStatus]=useState<{text:string;error:boolean}|null>(null);
  const [request,{isLoading:requesting}]=useRequestEmailVerificationMutation();
  async function verify(){
    setStatus(null);
    try{
      const result=await request(locale==='ar'?'ar':'en').unwrap();
      if(result.AlreadyVerified){await refetch().unwrap();setStatus({text:pickLocaleText(locale,'بريدك مؤكّد.','Your email is verified.','Je e-mailadres is bevestigd.'),error:false});}
      else if(result.Queued)setStatus({text:pickLocaleText(locale,'تمت إضافة رسالة التأكيد إلى طابور الإرسال. افتح الرابط عند وصوله ثم حدّث هذه الصفحة.','Verification email queued. Open its link when received, then refresh this page.','Verificatie-e-mail in wachtrij gezet. Open de link wanneer je deze ontvangt en vernieuw deze pagina.'),error:false});
      else throw new Error('Unexpected response');
    }catch(e){
      const limited=(e as {status?:number})?.status===429;
      setStatus({text:limited?pickLocaleText(locale,'انتظر قليلاً قبل طلب رابط آخر.','Wait before requesting another link.','Wacht even voordat je een nieuwe link aanvraagt.'):pickLocaleText(locale,'تعذّر طلب رسالة التأكيد.','Could not request verification email.','Kan geen verificatie-e-mail aanvragen.'),error:true});
    }
  }
  return <section className="space-y-3 rounded-2xl border bg-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-bold">{pickLocaleText(locale,'تفضيلات البريد الإلكتروني','Email preferences','E-mailvoorkeuren')}</h2>
    </div>
    <p className="text-sm text-muted-foreground">{pickLocaleText(locale,'إشعارات المنصة تبقى متاحة داخل حسابك. هذه الخيارات للرسائل الإضافية فقط ولا تؤثر على رسائل الأمان.','In-app notifications remain available. These choices apply only to optional emails, not security messages.','Meldingen in de app blijven beschikbaar. Deze keuzes gelden alleen voor optionele e-mails, niet voor beveiligingsberichten.')}</p>
    {isError?<div role="alert"><p>{pickLocaleText(locale,'تعذّر تحميل التفضيلات.','Could not load preferences.','Kan voorkeuren niet laden.')}</p><button type="button" className="mt-2 underline" onClick={()=>void refetch()}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button></div>
      :!data?<p role="status">{pickLocaleText(locale,'جارٍ التحميل…','Loading…','Laden…')}</p>
      :<>
        <p className="text-sm">{data.EmailVerified?pickLocaleText(locale,'بريد الحساب مؤكّد.','Account email verified.','E-mailadres van account is bevestigd.'):pickLocaleText(locale,'بريد الحساب غير مؤكّد.','Account email not verified.','E-mailadres van account is nog niet bevestigd.')}</p>
        {!data.EmailVerified&&data.VerificationAvailable===true&&<button type="button" disabled={requesting||isFetching} onClick={()=>void verify()} className="rounded-lg border border-primary px-3 py-2 text-sm text-primary disabled:opacity-50">{requesting?pickLocaleText(locale,'جارٍ الطلب…','Requesting…','Aanvragen…'):pickLocaleText(locale,'إرسال رابط التأكيد','Send verification link','Verificatielink verzenden')}</button>}
        {!data.EmailVerified&&data.VerificationAvailable!==true&&<p className="text-sm text-muted-foreground">{pickLocaleText(locale,'إرسال رابط التأكيد غير متاح حالياً.','Email verification is currently unavailable.','E-mailverificatie is tijdelijk niet beschikbaar.')}</p>}
        <Editor key={JSON.stringify(data)} userId={userId} initial={data} refreshing={isFetching||requesting} onSaved={async()=>{await refetch().unwrap();setStatus({text:pickLocaleText(locale,'تم حفظ التفضيلات.','Preferences saved.','Voorkeuren opgeslagen.'),error:false});}} onError={()=>setStatus({text:pickLocaleText(locale,'تعذّر حفظ التفضيلات. حاول مجدداً.','Could not save preferences. Try again.','Kan voorkeuren niet opslaan. Probeer het opnieuw.'),error:true})}/>
      </>}
    {status&&<p role={status.error?'alert':'status'} className="text-sm">{status.text}</p>}
  </section>;
}
function Editor({userId,initial,refreshing,onSaved,onError}:{userId:number;initial:EmailPreferences;refreshing:boolean;onSaved:()=>Promise<void>;onError:()=>void}) {
  const locale=useLocale();
  const [draft,setDraft]=useState<EmailPreferenceInput>({EmailLearningUpdates:initial.EmailLearningUpdates,EmailSubscriptionUpdates:initial.EmailSubscriptionUpdates,EmailImportantAnnouncements:initial.EmailImportantAnnouncements,Locale:initial.Locale});
  const [save,{isLoading}]=useSaveEmailPreferencesMutation();
  const busy=isLoading||refreshing;
  const options=[
    ['EmailLearningUpdates','الشهادات والإنجازات التعليمية','Certificates and learning achievements','Certificaten en leerprestaties'],
    ['EmailSubscriptionUpdates','تحديثات الاشتراك','Subscription updates','Abonnementsupdates'],
    ['EmailImportantAnnouncements','الإشعارات المهمة','Important notices','Belangrijke meldingen'],
  ] as const;
  async function submit(){
    if(busy)return;
    try{await save({userId,preferences:draft}).unwrap();await onSaved();}
    catch{onError();}
  }
  return <form className="space-y-3" onSubmit={e=>{e.preventDefault();void submit();}}>
    {!initial.EmailVerified&&<p className="text-sm text-muted-foreground">{pickLocaleText(locale,'يلزم تأكيد بريد الحساب قبل الاشتراك في الرسائل الاختيارية.','Verify your account email before opting into optional emails.','Bevestig eerst je e-mailadres voordat je optionele e-mails inschakelt.')}</p>}
    {!initial.OptionalDeliveryEnabled&&<p className="text-sm text-muted-foreground">{pickLocaleText(locale,'الإرسال الاختياري غير مفعّل حالياً.','Optional delivery is currently disabled.','Optionele e-mailbezorging is momenteel uitgeschakeld.')}</p>}
    {options.map(([key,a,e,n])=><label key={key} className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={draft[key]} disabled={busy||(!initial.EmailVerified&&!draft[key])} onChange={ev=>setDraft(p=>({...p,[key]:ev.target.checked}))}/>{pickLocaleText(locale,a,e,n)}
    </label>)}
    <label className="flex flex-wrap items-center gap-2 text-sm">{pickLocaleText(locale,'لغة الرسائل','Email language','E-mailtaal')}
      <select className="rounded-lg border bg-background p-2" disabled={busy} value={draft.Locale} onChange={e=>setDraft(p=>({...p,Locale:e.target.value==='en'?'en':'ar'}))}><option value="ar">العربية</option><option value="en">English</option></select>
    </label>
    <button type="submit" disabled={busy} className="rounded-xl bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">{isLoading?pickLocaleText(locale,'جارٍ الحفظ…','Saving…','Opslaan…'):pickLocaleText(locale,'حفظ التفضيلات','Save preferences','Voorkeuren opslaan')}</button>
  </form>;
}
