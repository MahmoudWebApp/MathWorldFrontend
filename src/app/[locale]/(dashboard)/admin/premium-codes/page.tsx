'use client';
import { Pagination } from '@/components/ui/Pagination';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/Dialog';
import atlas from '@/components/admin/AdminAtlas.module.css';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { CheckCheck, Copy, Gift, ShieldCheck, Trash2 } from 'lucide-react';
import {
  useGetAdminPremiumCodesQuery,
  useCreateAdminPremiumCodeMutation,
  useRevokeAdminPremiumCodeMutation,
  useDeleteAdminPremiumCodesMutation,
  type NewlyCreatedPremiumGift,
} from '@/store/api/usersApi';

export default function AdminPremiumGiftCodesPage() {
  const ar = useLocale() === 'ar';
  const [page, setPage] = useState(1);
  const [label, setLabel] = useState('');
  const [premiumDays, setPremiumDays] = useState(365);
  const [expiresInDays, setExpiresInDays] = useState(30);
  const [isTestCode,setIsTestCode]=useState(false);
  const [revealed, setRevealed] = useState<NewlyCreatedPremiumGift | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [revokeId, setRevokeId] = useState<number | null>(null);
  const [status,setStatus]=useState('All');
  const [selected,setSelected]=useState<number[]>([]);
  const [deleteRequest,setDeleteRequest]=useState<{ids:number[];cleanup:boolean;test?:boolean}|null>(null);
  const { currentData:data, isFetching:isLoading, isError } = useGetAdminPremiumCodesQuery({page,status});
  const [deleteCodes,{isLoading:deleting}]=useDeleteAdminPremiumCodesMutation();
  useEffect(()=>{if(data&&page>Math.max(1,Math.ceil(data.Total/20)))setPage(Math.max(1,Math.ceil(data.Total/20)));},[data,page]);
  const statusLabels:Record<string,string>=ar?{All:'الكل',Available:'نشط',Redeemed:'مستخدم',Expired:'منتهي الصلاحية',Revoked:'معطّل',Orphaned:'تم حذف الطالب',Test:'أكواد تجريبية'}:{All:'All',Available:'Active',Redeemed:'Redeemed',Expired:'Expired',Revoked:'Revoked',Orphaned:'Student deleted',Test:'Test codes'};
  async function confirmDelete(){
    if(!deleteRequest||deleting)return;
    setError('');setMessage('');
    try{
      const result=await deleteCodes({Ids:deleteRequest.ids,CleanupExpired:deleteRequest.cleanup,CleanupTest:deleteRequest.test===true,Confirm:true}).unwrap();
      setSelected([]);setDeleteRequest(null);
      setMessage(ar?`تم حذف ${result.Deleted} كود.`:`Deleted ${result.Deleted} codes.`);
    }catch{setError(ar?'تعذّر الحذف. قد يكون الكود مرتبطاً باشتراك نشط أو تغيرت حالته.':'Deletion failed: a code may have an active subscription or changed state.');setDeleteRequest(null);}
  }
  const [create, { isLoading: creating }] = useCreateAdminPremiumCodeMutation();
  const [revoke, { isLoading: revoking }] = useRevokeAdminPremiumCodeMutation();

  const issue = async () => {
    setError('');
    setMessage('');
    setRevealed(null);
    if (label.trim().length < 3 || label.trim().length > 80 ||
      ![30,60,90,180,365].includes(premiumDays) ||
      !Number.isInteger(expiresInDays) || expiresInDays < 1 || expiresInDays > 365) {
      setError(ar ? 'تحقق من الاسم والمدة: من يوم إلى 365 يوماً.'
        : 'Check the label and durations: 1 to 365 days.');
      return;
    }
    try {
      const response = await create({
        Label: label.trim(), PremiumDays: premiumDays, ExpiresInDays: expiresInDays, IsTestCode:isTestCode,
      }).unwrap();
      setRevealed(response);
      setLabel('');
      setIsTestCode(false);
      setStatus('All');
      setSelected([]);
      setPage(1);
    } catch {
      setError(ar ? 'لم يتم إنشاء الكود. تحقق من صلاحية الأدمن.'
        : 'Could not create the gift code. Check administrator access.');
    }
  };

  const confirmRevoke = async () => {
    if (revokeId == null) return;
    setError('');
    setMessage('');
    try {
      await revoke(revokeId).unwrap();
      setRevokeId(null);
      setMessage(ar ? 'تم تعطيل الكود غير المستخدم.' : 'The unused code has been revoked.');
    } catch {
      setError(ar ? 'تعذر التعطيل. ربما استُخدم الكود بالفعل.'
        : 'Unable to revoke: the code may already be redeemed.');
      setRevokeId(null);
    }
  };

  return (
    <main data-admin-operations="codes" className={atlas.workspace}>
      
      <header className="space-y-3"><div className={atlas.heading}><div><p className="text-xs font-bold text-primary">{ar?"إدارة الاشتراكات":"SUBSCRIPTION OPERATIONS"}</p><h1 className="text-gradient-math">{ar?"أكواد Premium":"Premium codes"}</h1></div><Gift className="h-9 w-9 text-primary" aria-hidden="true"/></div>
        
        <div className="flex gap-2 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm">
          <ShieldCheck className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <p>
            {ar
              ? 'الكود الكامل يظهر مرة واحدة فقط عند الإنشاء. انسخه واحفظه بشكل آمن؛ لن يُعرض مرة ثانية. هذا ليس كوبون خصم على عملية دفع.'
              : 'The full code is shown only once. Copy it securely now; it cannot be retrieved later. This is not a checkout discount.'}
          </p>
        </div>
      </header>

      <section className={`${atlas.editor} space-y-4`}>
        <h2 className="text-lg font-bold">{ar ? 'إنشاء كود Premium ترويجي' : 'Create a promotional Premium code'}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-2 sm:col-span-3">
            <span className="block text-sm font-semibold">{ar ? 'وصف داخلي للكود' : 'Internal code label'}</span>
            <input value={label} onChange={e => setLabel(e.target.value)} maxLength={80}
              placeholder={ar ? 'كود تجربة إطلاق MathSuper' : 'MathSuper launch promotion'}
              className="w-full rounded-xl border bg-background px-3 py-2.5 outline-none focus:ring-2 focus:ring-primary" />
          </label>
          <label className="space-y-2">
            <span className="block text-sm font-semibold">{ar ? 'مدة اشتراك Premium' : 'Premium subscription duration'}</span>
            <select value={premiumDays} onChange={e=>setPremiumDays(Number(e.target.value))} className="w-full rounded-xl border bg-background px-3 py-2.5">
              <option value={30}>{ar?'شهر واحد (30 يوماً)':'1 month (30 days)'}</option>
              <option value={60}>{ar?'شهران (60 يوماً)':'2 months (60 days)'}</option>
              <option value={90}>{ar?'3 أشهر (90 يوماً)':'3 months (90 days)'}</option>
              <option value={180}>{ar?'6 أشهر (180 يوماً)':'6 months (180 days)'}</option>
              <option value={365}>{ar?'سنة كاملة (365 يوماً)':'1 year (365 days)'}</option>
            </select>
          </label>
          <label className="space-y-2">
            <span className="block text-sm font-semibold">{ar ? 'صلاحية استعمال الكود بالأيام' : 'Redeem within days'}</span>
            <input type="number" value={expiresInDays} min={1} max={365}
              onChange={e=>setExpiresInDays(Number(e.target.value))}
              className="w-full rounded-xl border bg-background px-3 py-2.5" />
          </label>
          <label className="flex items-center gap-2 rounded-xl border bg-background p-3 text-sm sm:col-span-3"><input type="checkbox" checked={isTestCode} onChange={e=>setIsTestCode(e.target.checked)}/>{ar?'كود تجريبي (للاختبارات فقط)':'Test code (for testing only)'}</label>
          <div className="flex items-end">
            <button disabled={creating} type="button" onClick={() => void issue()}
              className="w-full mw-button-standard mw-button-primary px-4 py-2.5 font-semibold text-primary-foreground disabled:opacity-50">
              {creating ? (ar ? 'جارٍ الإنشاء…' : 'Creating…') : (ar ? 'إنشاء الكود' : 'Generate code')}
            </button>
          </div>
        </div>
        {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        {message && <p role="status" className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">{message}</p>}
        {revealed && (
          <div role="status" className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <strong className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-300">
              <CheckCheck className="h-5 w-5" />{ar ? 'تم الإنشاء — احفظ الكود الآن' : 'Created — copy this code now'}
            </strong>
            <div className="flex flex-wrap items-center gap-2">
              <code dir="ltr" className="max-w-full break-all rounded-lg border bg-background p-3 text-sm font-bold">{revealed.Code}</code>
              <button type="button" onClick={() => void navigator.clipboard.writeText(revealed.Code)}
                className="inline-flex items-center gap-2 mw-button-standard mw-button-secondary border px-3 py-2 text-sm font-semibold">
                <Copy className="h-4 w-4"/>{ar ? 'نسخ' : 'Copy'}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              {ar ? 'مدة التفعيل:' : 'Premium duration:'} {revealed.PremiumDays}
              {' '}{ar ? 'يوماً. صالح للتفعيل حتى:' : 'days. Redeem by:'}
              {' '}{new Intl.DateTimeFormat(ar ? 'ar' : 'en', {dateStyle:'medium'}).format(new Date(revealed.ExpiresAtUtc))}
            </p>
          </div>
        )}
      </section>

      <section className={`${atlas.editor} space-y-4`}>
        <h2 className="text-lg font-bold">{ar ? 'سجل الأكواد (بدون إظهار النص السري)' : 'Code history (no plaintext codes)'}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label={ar?'حالة الكود':'Code status'} value={status} onChange={e=>{setStatus(e.target.value);setPage(1);setSelected([]);}} className="rounded-xl border bg-background p-2 text-sm">{Object.entries(statusLabels).map(([key,label])=><option value={key} key={key}>{label}</option>)}</select>
          <button type="button" disabled={!selected.length||deleting} onClick={()=>setDeleteRequest({ids:selected,cleanup:false})} className="mw-button-standard mw-button-semantic border border-destructive/30 px-3 py-2 text-sm font-bold text-destructive disabled:opacity-50">{ar?'حذف المحدد':'Delete selected'} ({selected.length})</button>
          {status==='Test'&&<button type="button" disabled={deleting} onClick={()=>setDeleteRequest({ids:[],cleanup:false,test:true})} className="mw-button-standard mw-button-semantic border px-3 py-2 text-sm font-bold text-destructive">{ar?'تنظيف الأكواد التجريبية':'Clean test codes'}</button>}
          <button type="button" disabled={deleting} onClick={()=>setDeleteRequest({ids:[],cleanup:true})} className="mw-button-standard mw-button-semantic border px-3 py-2 text-sm font-bold text-destructive">{ar?'تنظيف الأكواد المنتهية':'Clean expired codes'}</button>
        </div>
        {isLoading ? <p className="text-sm text-muted-foreground">{ar ? 'جارٍ التحميل…' : 'Loading…'}</p>
          : isError ? <p role="alert" className="text-sm text-destructive">{ar ? 'تعذر تحميل الأكواد' : 'Could not load codes'}</p>
          : !data?.Codes.length ? <p className="text-sm text-muted-foreground">{ar ? 'ما في أكواد بعد.' : 'No codes yet.'}</p>
          : <div className="space-y-2">
            {data.Codes.map(code => (
              <div key={code.Id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
                <div>
                  <div className="flex items-center gap-2">{code.CanDelete&&<input type="checkbox" aria-label={(ar?"تحديد ":"Select ")+code.Label} checked={selected.includes(code.Id)} onChange={e=>setSelected(prev=>e.target.checked?[...prev,code.Id]:prev.filter(id=>id!==code.Id))}/>}<strong>{code.Label}</strong>{code.IsTestCode&&<span className="rounded bg-amber-500/10 px-2 py-1 text-xs text-amber-700 dark:text-amber-300">{ar?'تجريبي':'Test'}</span>}</div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    #{code.Id} · {code.PremiumDays} {ar ? 'يوم' : 'days'}
                    {' · '}{new Intl.DateTimeFormat(ar ? 'ar' : 'en', {dateStyle:'medium'}).format(new Date(code.CreatedAtUtc))}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-lg bg-muted px-2.5 py-1 text-xs font-semibold">{statusLabels[code.Status]??code.Status}</span>
                  {code.CanDelete&&<button type="button" title={ar?'حذف نهائي':'Delete permanently'} aria-label={ar?'حذف نهائي':'Delete permanently'} disabled={deleting} onClick={()=>setDeleteRequest({ids:[code.Id],cleanup:false})} className="rounded-lg border p-2 text-destructive"><Trash2 className="h-4 w-4"/></button>}
                  {code.Status === 'Available' &&
                    <button type="button" disabled={revoking} onClick={() => setRevokeId(code.Id)}
                      aria-label={ar ? 'تعطيل كود غير مستخدم' : 'Revoke unused code'}
                      className="rounded-lg border p-2 text-destructive hover:bg-destructive/10 disabled:opacity-50">
                      <Trash2 className="h-4 w-4"/>
                    </button>}
                </div>
              </div>
            ))}
          </div>}
        <Pagination page={page} pageSize={20} total={data?.Total ?? 0} onPageChange={next=>{setPage(next);setSelected([]);}} disabled={isLoading}/>
      </section>
      <Dialog open={deleteRequest!==null} onOpenChange={open=>{if(!open&&!deleting)setDeleteRequest(null);}}>
        <DialogContent className="max-w-sm">
          <DialogTitle>{ar?'تأكيد حذف الأكواد':'Confirm code deletion'}</DialogTitle>
          <DialogDescription>{deleteRequest?.test?(ar?'ستُحذف الأكواد التجريبية المؤهلة فقط، دون الأكواد العادية أو الاشتراكات النشطة.':'Only eligible test codes will be deleted. Normal codes and active subscriptions are protected.'):deleteRequest?.cleanup?(ar?'ستُحذف الأكواد المنتهية المؤهلة والمرتبطة بحسابات محذوفة. لن يُلغى اشتراك نشط.':'Eligible expired and orphaned codes will be deleted. Active subscriptions are preserved.'):(ar?'سيُحذف المحدد نهائياً إذا بقي مؤهلاً للحذف.':'Selected codes will be permanently deleted if still eligible.')}</DialogDescription>
          <DialogFooter><button disabled={deleting} className="mw-button-standard mw-button-secondary border px-3 py-2" onClick={()=>setDeleteRequest(null)}>{ar?'إلغاء':'Cancel'}</button><button disabled={deleting} className="mw-button-standard mw-button-semantic bg-destructive px-3 py-2 text-destructive-foreground" onClick={()=>void confirmDelete()}>{deleting?(ar?'جارٍ الحذف…':'Deleting…'):(ar?'تأكيد الحذف':'Confirm deletion')}</button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={revokeId !== null} onOpenChange={open => { if (!open && !revoking) setRevokeId(null); }}>
        <DialogContent className="max-w-sm">
          <DialogTitle>{ar ? 'تأكيد إلغاء الكود' : 'Revoke this code?'}</DialogTitle>
          <DialogDescription>{ar ? 'الكود غير المستخدم لن يعود قابلاً للتفعيل.' : 'This unused code will no longer be redeemable.'}</DialogDescription>
          <DialogFooter>
            <button disabled={revoking} className="mw-button-standard mw-button-secondary border px-3 py-2" onClick={()=>setRevokeId(null)}>{ar ? 'إلغاء' : 'Cancel'}</button>
            <button disabled={revoking} className="mw-button-standard mw-button-semantic bg-destructive px-3 py-2 text-destructive-foreground"
              onClick={() => void confirmRevoke()}>{ar ? 'تأكيد التعطيل' : 'Confirm revoke'}</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
