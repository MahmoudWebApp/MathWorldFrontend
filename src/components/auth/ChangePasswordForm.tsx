'use client';

import { useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { pickLocaleText } from '@/i18n/text';
import { useDispatch } from 'react-redux';
import { LockKeyhole } from 'lucide-react';
import { API_BASE_URL } from '@/store/api/baseQuery';
import { clearAuthSession, getClientCookie } from '@/lib/authSession';
import { logout } from '@/store/slices/authSlice';

export function ChangePasswordForm() {
  const locale = useLocale();
  const dispatch = useDispatch();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const reset = () => { setCurrent(''); setNext(''); setConfirm(''); };
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    setError('');
    if (next !== confirm || next.length < 12 || new TextEncoder().encode(next).length > 72) {
      setError(pickLocaleText(locale, 'تأكد من التطابق ومن أن كلمة المرور 12 حرفاً على الأقل وبحد أقصى 72 بايت.', 'Use matching passwords with at least 12 characters and at most 72 UTF-8 bytes.', 'Gebruik identieke wachtwoorden van minimaal 12 tekens en maximaal 72 UTF-8-bytes.'));
      return;
    }
    const token = getClientCookie('token');
    if (!token) { setError(pickLocaleText(locale, 'سجّل الدخول مجدداً.', 'Please sign in again.', 'Log opnieuw in.')); return; }
    pending.current = true; setBusy(true);
    try {
      // Do not put password fields in Redux actions or caches.
      const response = await fetch(API_BASE_URL + '/auth/change-password', {
        method:'POST', cache:'no-store', credentials:'omit',
        headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','Accept-Language':locale,'X-Language':locale},
        body:JSON.stringify({CurrentPassword:current,NewPassword:next,ConfirmPassword:confirm}),
      });
      if (response.status===401 || response.status===409) {
        reset();
        if (getClientCookie('token')===token) { clearAuthSession(); dispatch(logout()); window.location.replace('/'+locale+'/login'); }
        return;
      }
      const result = await response.json().catch(()=>null);
      if (!response.ok || result?.Success!==true || result?.Data?.RequiresSignIn!==true) {
        setError(typeof result?.Message==='string'?result.Message:pickLocaleText(locale,'تعذّر تغيير كلمة المرور.','Could not change the password.','Kan het wachtwoord niet wijzigen.'));
        return;
      }
      reset();
      if (getClientCookie('token')===token) {
        clearAuthSession(); dispatch(logout()); window.location.replace('/'+locale+'/login?passwordChanged=1');
      }
    } catch { setError(pickLocaleText(locale,'تعذّر التأكد من نتيجة العملية. تحقق من تسجيل الدخول قبل إعادة المحاولة.','Could not confirm the result. Check your sign-in before retrying.','Kan het resultaat niet bevestigen. Controleer je sessie voordat je het opnieuw probeert.')); }
    finally { pending.current=false; setBusy(false); }
  }
  const fields = [
    {label:pickLocaleText(locale,'كلمة المرور الحالية','Current password','Huidig wachtwoord'), value:current,set:setCurrent,auto:'current-password'},
    {label:pickLocaleText(locale,'كلمة المرور الجديدة','New password','Nieuw wachtwoord'),value:next,set:setNext,auto:'new-password'},
    {label:pickLocaleText(locale,'تأكيد كلمة المرور','Confirm new password','Nieuw wachtwoord bevestigen'),value:confirm,set:setConfirm,auto:'new-password'},
  ];
  return <section className="space-y-4 rounded-2xl border bg-card p-5">
    <h2 className="flex items-center gap-2 text-lg font-bold"><LockKeyhole className="h-5 w-5 text-primary"/>{pickLocaleText(locale,'تغيير كلمة المرور','Change password','Wachtwoord wijzigen')}</h2>
    <p className="text-sm text-muted-foreground">{pickLocaleText(locale,'لحسابات كلمة المرور المحلية. يتم تسجيل خروج الأجهزة بعد النجاح. حسابات Google فقط تدير كلمة المرور عبر Google.','For local passwords. Your devices sign out after success. Google-only accounts manage passwords through Google.','Voor lokale wachtwoorden. Na het wijzigen worden je apparaten uitgelogd. Alleen-Google-accounts beheren hun wachtwoord via Google.')}</p>
    <form onSubmit={submit} className="space-y-3">{fields.map(field=><label key={field.label} className="block space-y-1 text-sm font-medium">{field.label}<input required maxLength={128} type="password" autoComplete={field.auto} value={field.value} disabled={busy} onChange={e=>field.set(e.target.value)} className="block w-full rounded-xl border bg-background p-2.5"/></label>)}
      {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
      <button disabled={busy} type="submit" className="mw-button-standard mw-button-primary px-4 py-2.5 font-semibold text-white disabled:opacity-60">{busy?pickLocaleText(locale,'جارٍ الحفظ…','Saving…','Opslaan…'):pickLocaleText(locale,'تغيير كلمة المرور','Change password','Wachtwoord wijzigen')}</button>
    </form>
  </section>;
}
