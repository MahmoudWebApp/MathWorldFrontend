'use client';
import {useState,type FormEvent} from 'react';
import {useLocale} from 'next-intl';
import {Smartphone,History,Save} from 'lucide-react';
import {Button} from '@/components/ui/Button';
import {useConfirmDialog} from '@/components/ui/useConfirmDialog';
import {useGetMobileReleaseQuery,useSaveMobileReleaseMutation,type MobilePlatform,type MobileReleaseView,type MobileReleasePolicy} from '@/store/api/notificationsApi';

export function MobileReleaseSettings(){
  const ar=useLocale()==='ar';
  const [platform,setPlatform]=useState<MobilePlatform>('android');
  const query=useGetMobileReleaseQuery(platform);
  return <section className="space-y-4 rounded-2xl border bg-card p-5 sm:p-6">
    <h2 className="flex items-center gap-2 text-lg font-semibold"><Smartphone className="h-5 w-5"/>{ar?'إدارة إصدارات التطبيق':'Mobile release management'}</h2>
    <p className="text-sm text-muted-foreground">{ar?'اضبط إصدار كل متجر بشكل مستقل. لا تفعّل التحديث قبل توفر النسخة فعلياً لجميع المستخدمين.':'Manage each store independently. Enable updates only once the release is available to all users.'}</p>
    <div className="flex gap-2" role="group" aria-label={ar?'المنصة':'Platform'}>
      {(['android','ios'] as const).map(p=><Button key={p} type="button" aria-pressed={p===platform} variant={p===platform?'default':'outline'} onClick={()=>setPlatform(p)}>{p==='android'?'Google Play':'App Store'}</Button>)}
    </div>
    {query.isLoading||query.isFetching&&!query.currentData?<p role="status">{ar?'جارٍ تحميل الإعدادات…':'Loading settings…'}</p>:query.isError||!query.currentData?<div role="alert" className="space-y-2"><p>{ar?'إعدادات التحديث غير متاحة حالياً.':'Release settings are unavailable.'}</p><Button variant="outline" type="button" onClick={()=>void query.refetch()}>{ar?'إعادة المحاولة':'Retry'}</Button></div>:
      <ReleaseEditor key={platform+':'+query.currentData.Revision} platform={platform} view={query.currentData} ar={ar}/>}
  </section>;
}
function ReleaseEditor({platform,view,ar}:{platform:MobilePlatform;view:MobileReleaseView;ar:boolean}){
  const [draft,setDraft]=useState<MobileReleasePolicy>(view.Policy);
  const [save,{isLoading}]=useSaveMobileReleaseMutation();
  const confirm=useConfirmDialog();
  const [error,setError]=useState('');
  function change<K extends keyof MobileReleasePolicy>(key:K,value:MobileReleasePolicy[K]){
    setDraft(old=>({...old,[key]:value,...(['LatestVersion','LatestBuild','StoreUrl'].includes(key)?{StoreConfirmed:false,Enabled:false}:{})}));
  }
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setError('');
    if(!Number.isSafeInteger(draft.LatestBuild)||!Number.isSafeInteger(draft.MinimumBuild)||draft.MinimumBuild<0||draft.LatestBuild<draft.MinimumBuild||
      (draft.Enabled&&(!draft.StoreConfirmed||draft.LatestBuild<=0||!draft.LatestVersion||!draft.StoreUrl||!draft.NotesAr.trim()||!draft.NotesEn.trim()))){
      setError(ar?'تحقق من أرقام البناء، رابط المتجر، تأكيد النشر ونصوص التحديث.':'Check build numbers, store link, availability confirmation and release notes.');return;
    }
    const accepted=await confirm.ask(ar?'حفظ سياسة إصدار التطبيق؟ تسري على الأجهزة عند الفحص التالي.':'Save release policy? Devices will apply it on their next check.');
    if(!accepted)return;
    try{await save({platform,Revision:view.Revision,Policy:draft}).unwrap();}
    catch(e){setError((e as {status?:number})?.status===409?(ar?'تغيّرت الإعدادات. أعد تحميل الصفحة قبل الحفظ.':'Settings changed. Reload before saving.'):(ar?'تعذّر الحفظ. تحقق من جميع القيم.':'Could not save. Check all values.'));}
  }
  const input='w-full rounded-xl border bg-background p-3 outline-none focus:ring-2 focus:ring-primary';
  return <>
    {confirm.dialog}
    <form className="space-y-4" onSubmit={e=>void submit(e)}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1"><span>{ar?'رقم الإصدار المعروض':'Version label'}</span><input className={input} dir="ltr" maxLength={40} placeholder="1.4.0" value={draft.LatestVersion} onChange={e=>change('LatestVersion',e.target.value)}/></label>
        <label className="space-y-1"><span>{ar?'أحدث رقم بناء':'Latest build'}</span><input className={input} type="number" min={0} max={2147483647} step={1} value={draft.LatestBuild} onChange={e=>change('LatestBuild',Number(e.target.value))}/></label>
        <label className="space-y-1"><span>{ar?'أقل رقم بناء مدعوم':'Minimum supported build'}</span><input className={input} type="number" min={0} max={draft.LatestBuild} step={1} value={draft.MinimumBuild} onChange={e=>change('MinimumBuild',Number(e.target.value))}/></label>
        <label className="space-y-1"><span>{ar?'رابط المتجر الرسمي':'Official store URL'}</span><input className={input} type="url" dir="ltr" maxLength={500} value={draft.StoreUrl} onChange={e=>change('StoreUrl',e.target.value)}/></label>
      </div>
      <p className="text-xs text-muted-foreground">{ar?'الإصدارات دون الحد الأدنى تحتاج تحديثاً إجبارياً. الإصدارات الأقل من الأحدث والمدعومة تحصل على تحديث اختياري. ضع الحد الأدنى 0 لتعطيل الإجبار.':'Builds below the minimum require an update; supported builds below the latest receive an optional update. Set minimum to 0 to disable forced updates.'}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>{ar?'ملاحظات الإصدار بالعربية':'Arabic release notes'}<textarea className={input} dir="rtl" rows={3} maxLength={1000} value={draft.NotesAr} onChange={e=>change('NotesAr',e.target.value)}/></label>
        <label>{ar?'ملاحظات الإصدار بالإنجليزية':'English release notes'}<textarea className={input} dir="ltr" rows={3} maxLength={1000} value={draft.NotesEn} onChange={e=>change('NotesEn',e.target.value)}/></label>
      </div>
      <label className="flex items-center gap-2"><input type="checkbox" checked={draft.StoreConfirmed} onChange={e=>setDraft(old=>({...old,StoreConfirmed:e.target.checked,Enabled:e.target.checked?old.Enabled:false}))}/>{ar?'تأكدت من توفر النسخة في المتجر لجميع المستخدمين':'I verified the release is available to all store users'}</label>
      <label className="flex items-center gap-2"><input type="checkbox" disabled={!draft.StoreConfirmed} checked={draft.Enabled} onChange={e=>change('Enabled',e.target.checked)}/>{ar?'تفعيل تنبيهات التحديث':'Enable update prompts'}</label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={draft.Maintenance} onChange={e=>change('Maintenance',e.target.checked)}/>{ar?'وضع الصيانة للتطبيق':'Mobile maintenance mode'}</label>
      {draft.Maintenance&&<div className="grid gap-3 sm:grid-cols-2">
        <label>{ar?'رسالة الصيانة العربية':'Arabic maintenance message'}<textarea className={input} dir="rtl" required maxLength={500} value={draft.MaintenanceAr} onChange={e=>change('MaintenanceAr',e.target.value)}/></label>
        <label>{ar?'رسالة الصيانة الإنجليزية':'English maintenance message'}<textarea className={input} dir="ltr" required maxLength={500} value={draft.MaintenanceEn} onChange={e=>change('MaintenanceEn',e.target.value)}/></label>
      </div>}
      {error&&<p role="alert" className="text-destructive text-sm">{error}</p>}
      <Button type="submit" disabled={isLoading||JSON.stringify(view.Policy)===JSON.stringify(draft)}><Save className="me-2 h-4 w-4"/>{isLoading?(ar?'جارٍ الحفظ…':'Saving…'):(ar?'حفظ سياسة التحديث':'Save release policy')}</Button>
    </form>
    <details className="border-t pt-3"><summary className="flex cursor-pointer items-center gap-2 font-semibold"><History className="h-4 w-4"/>{ar?'سجل التعديلات':'Revision history'}</summary>
      <div className="mt-3 space-y-2">{view.History.map(h=><div key={h.Revision} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2 text-sm"><span>#{h.Revision} · {h.Policy.LatestVersion||'—'} · {h.Policy.LatestBuild}</span><span>{new Date(h.CreatedAtUtc).toLocaleString(ar?'ar':'en')}</span><span>{h.Policy.Enabled?(ar?'مفعّل':'Enabled'):(ar?'معطّل':'Disabled')}</span><Button type="button" variant="outline" onClick={()=>setDraft({...h.Policy,Enabled:false,StoreConfirmed:false,Maintenance:false})}>{ar?'تحميل كمسودة':'Load draft'}</Button></div>)}</div>
    </details>
  </>;
}
