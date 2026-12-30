'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { pickLocaleText } from '@/i18n/text';
import { Link } from '@/i18n/routing';
import { LockKeyhole, Mail } from 'lucide-react';
import { API_BASE_URL } from '@/store/api/baseQuery';
import { clearAuthSession } from '@/lib/authSession';
import { AuthCaptcha, useAuthCaptcha } from './AuthCaptcha';

const inputClass = 'block w-full rounded-xl border border-brand-primary/20 bg-background p-3';
const buttonClass = 'mw-button-primary mw-button-standard w-full p-3 font-semibold disabled:opacity-60';
async function requestRecovery(path: string, body: object, locale: string, captchaToken: string) {
  // Passwords and bearer recovery secrets never enter Redux, analytics,
  // browser storage or query-string URLs.
  const result = await fetch(API_BASE_URL + '/auth/' + path, {
    method: 'POST', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json', 'Accept-Language': locale, 'X-Language': locale, ...(captchaToken ? {'X-MathWorld-Captcha':captchaToken} : {}) },
    body: JSON.stringify(body),
  });
  const payload = await result.json().catch(() => null);
  // Captcha error detection covers both the legacy CaptchaVerificationFailed
  // code and the adaptive CAPTCHA_REQUIRED / CAPTCHA_INVALID / CAPTCHA_UNAVAILABLE
  // contract. The Errors field keeps the message key of the failing check.
  const captchaKeys = ['CaptchaVerificationFailed', 'CaptchaRequired', 'CaptchaInvalid', 'CaptchaUnavailable'];
  return { ok: result.ok && payload?.Success === true, data: payload?.Data, status: result.status, emailNotRegistered: payload?.Errors?.Email?.includes('RecoveryEmailNotRegistered') === true, invalidEmail: payload?.Errors?.Email?.includes('RecoveryInvalidEmail') === true, captchaFailed: captchaKeys.some((key) => payload?.Errors?.Captcha?.includes(key) === true) };
}

export function ForgotPasswordForm() {
  const locale = useLocale();
  const [email, setEmail] = useState('');
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const captcha = useAuthCaptcha();
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mounted || pending.current || !captcha.ready) return;
    // Read the submitted field, not a potentially stale render snapshot.
    const submittedEmail = String(new FormData(event.currentTarget).get('email') ?? '').trim();
    if (!submittedEmail) return;
    pending.current = true; setBusy(true); setError('');
    try {
      const result = await requestRecovery('forgot-password', { Email: submittedEmail }, locale, captcha.token);
      if (result.ok && result.data?.Accepted === true) { setAccepted(true); }
      else if (result.emailNotRegistered) setError(pickLocaleText(locale, 'البريد الإلكتروني غير مستخدم في المنصة.', 'This email is not registered on the platform.', 'Dit e-mailadres is niet geregistreerd op het platform.'));
      else if (result.invalidEmail) setError(pickLocaleText(locale, 'أدخل بريداً إلكترونياً صالحاً.', 'Enter a valid email address.', 'Voer een geldig e-mailadres in.'));
      else if (result.status === 503) setError(pickLocaleText(locale, 'استعادة كلمة المرور غير متاحة حالياً. حاول لاحقاً.', 'Password recovery is temporarily unavailable. Try again later.', 'Wachtwoordherstel is tijdelijk niet beschikbaar. Probeer het later opnieuw.'));
      else if (result.captchaFailed) setError(pickLocaleText(locale, 'تعذّر التحقق الأمني. أعد المحاولة.', 'Security verification failed. Try again.', 'Beveiligingsverificatie mislukt. Probeer het opnieuw.'));
      else setError(result.status === 429
        ? pickLocaleText(locale, 'محاولات كثيرة. حاول بعد دقيقة.', 'Too many requests. Try again in a minute.', 'Te veel verzoeken. Probeer het over een minuut opnieuw.')
        : pickLocaleText(locale, 'تعذّر إرسال الطلب. حاول مجدداً.', 'Could not submit the request. Try again.', 'Kan het verzoek niet verzenden. Probeer het opnieuw.'));
    } catch { setError(pickLocaleText(locale, 'تعذّر الاتصال بالخادم.', 'Could not reach the server.', 'Kan de server niet bereiken.')); }
    finally { pending.current = false; setBusy(false); captcha.reset(); }
  }
  return <div className="mw-auth-shell" data-password-recovery>
    <section className="mw-auth-panel max-w-md space-y-5">
      <Mail className="h-8 w-8 text-primary" aria-hidden />
      <h1 className="brand-display-title text-gradient-math text-2xl font-bold">{pickLocaleText(locale, 'استعادة كلمة المرور', 'Recover your password', 'Wachtwoord herstellen')}</h1>
      {accepted ? <div className="space-y-3"><p role="status" className="rounded-xl border bg-card p-4 text-sm leading-relaxed">{pickLocaleText(
        locale,
        'تم استلام الطلب فقط. هذا لا يعني أن البريد مسجل أو أن رسالة أُرسلت. إذا كان البريد مرتبطاً بحساب مؤهل، ستصلك رسالة الاستعادة. تأكد من كتابة البريد الصحيح وافحص البريد غير المرغوب. إذا كنت تستخدم Google فجرّب تسجيل الدخول به.',
        'Request received only. This does not confirm that the email is registered or that a message was sent. If the email belongs to an eligible account, you will receive a recovery message. Check the address and spam folder. If you use Google, try signing in with Google.',
        'Verzoek ontvangen. Dit bevestigt niet dat het e-mailadres geregistreerd is of dat er een bericht is verzonden. Als het e-mailadres bij een geldig account hoort, ontvang je een herstelbericht. Controleer het adres en je spammap. Gebruik je Google? Probeer dan in te loggen met Google.',
      )}</p><button type="button" className="mw-button-secondary mw-button-standard w-full border p-3 font-semibold text-primary" onClick={()=>{setAccepted(false);setError('');captcha.reset();}}>{pickLocaleText(locale,'تعديل البريد وإعادة المحاولة','Edit email and try again','E-mailadres wijzigen en opnieuw proberen')}</button></div> :
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-muted-foreground">{pickLocaleText(locale, 'أدخل البريد المرتبط بحسابك المحلي.', 'Enter the email associated with your local account.', 'Voer het e-mailadres van je account in.')}</p>
          <label className="block space-y-1 text-sm font-medium">{pickLocaleText(locale, 'البريد الإلكتروني', 'Email', 'E-mailadres')}<input className={inputClass} type="email" name="email" autoComplete="email" maxLength={254} required value={email} onChange={e=>setEmail(e.target.value)} disabled={!mounted || busy}/></label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <AuthCaptcha action="forgot-password" locale={locale === 'ar' ? 'ar' : 'en'} onToken={captcha.setToken} revision={captcha.revision}/>
          <button type="submit" disabled={!mounted || busy || !captcha.ready} className={buttonClass}>{busy ? pickLocaleText(locale,'جارٍ الإرسال…','Submitting…','Verzenden…') : pickLocaleText(locale,'طلب رابط الاستعادة','Request recovery link','Herstellink aanvragen')}</button>
        </form>}
      <Link href="/login" className="block text-center text-sm font-semibold text-primary hover:underline">{pickLocaleText(locale, 'العودة إلى تسجيل الدخول', 'Back to sign in', 'Terug naar inloggen')}</Link>
    </section>
  </div>;
}

export function ResetPasswordForm() {
  const locale = useLocale();
  const [ready, setReady] = useState(false);
  const secret = useRef<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const captcha = useAuthCaptcha();
  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const value = new URLSearchParams(hash.slice(1)).get('token');
      secret.current = value && /^[0-9a-f]{64}$/.test(value) ? value : null;
      // Remove the bearer secret from visible history before any user action.
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }
    setReady(true);
  }, []);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !secret.current || !captcha.ready) return;
    setError('');
    if (password !== confirmation || password.length < 12 || password.trim().length === 0 ||
      /[\u0000-\u001f\u007f-\u009f]/.test(password) || new TextEncoder().encode(password).length > 72) {
      setError(pickLocaleText(locale, 'استخدم كلمتين متطابقتين، 12 حرفاً على الأقل و72 بايت كحد أقصى.', 'Use matching passwords, at least 12 characters and at most 72 UTF-8 bytes.', 'Gebruik identieke wachtwoorden van minimaal 12 tekens en maximaal 72 UTF-8-bytes.'));
      return;
    }
    pending.current = true; setBusy(true);
    try {
      const result = await requestRecovery('reset-password', { Token: secret.current, NewPassword: password, ConfirmPassword: confirmation }, locale, captcha.token);
      if (result.ok && result.data?.RequiresSignIn === true) {
        secret.current = null; setPassword(''); setConfirmation(''); clearAuthSession(); setSuccess(true);
      } else if (result.captchaFailed) {
        setError(pickLocaleText(locale,'تعذّر التحقق. حاول مجدداً.','Verification failed. Try again.','Verificatie mislukt. Probeer het opnieuw.'));
      } else if (result.status === 400) {
        secret.current = null; setPassword(''); setConfirmation(''); setInvalid(true);
      } else setError(result.status === 429
        ? pickLocaleText(locale,'محاولات كثيرة. حاول بعد دقيقة.','Too many attempts. Try again in a minute.','Te veel pogingen. Probeer het over een minuut opnieuw.')
        : pickLocaleText(locale,'تعذّر التأكد من النتيجة. حاول مجدداً.','Could not confirm the result. Try again.','Kan het resultaat niet bevestigen. Probeer het opnieuw.'));
    } catch { setError(pickLocaleText(locale,'تعذّر الاتصال. إذا انتهت صلاحية الرابط فاطلب رابطاً جديداً.','Connection failed. Request a new link if this one has expired.','Verbinding mislukt. Vraag een nieuwe link aan als deze is verlopen.')); }
    finally { pending.current = false; setBusy(false); captcha.reset(); }
  }
  return <div className="mw-auth-shell" data-password-recovery>
    <section className="mw-auth-panel max-w-md space-y-5">
      <LockKeyhole className="h-8 w-8 text-primary" aria-hidden />
      <h1 className="brand-display-title text-gradient-math text-2xl font-bold">{pickLocaleText(locale, 'تعيين كلمة مرور جديدة', 'Set a new password', 'Nieuw wachtwoord instellen')}</h1>
      {!ready ? <p role="status">{pickLocaleText(locale,'جارٍ التحقق…','Checking…','Controleren…')}</p> : success ?
        <><p role="status" className="text-sm text-primary">{pickLocaleText(locale,'تم تغيير كلمة المرور وإبطال الجلسات السابقة.','Password reset. Previous sessions have been revoked.','Wachtwoord gewijzigd. Vorige sessies zijn ingetrokken.')}</p>
        <a href={`/${locale}/login`} className="block text-center font-semibold text-primary underline">{pickLocaleText(locale,'تسجيل الدخول','Sign in','Inloggen')}</a></>
        : invalid || !secret.current ? <><p role="alert">{pickLocaleText(locale,'رابط الاستعادة غير صالح أو منتهي.','The recovery link is invalid or expired.','De herstellink is ongeldig of verlopen.')}</p><Link href="/forgot-password" className="text-primary underline">{pickLocaleText(locale,'طلب رابط جديد','Request a new link','Nieuwe link aanvragen')}</Link></>
        : <form onSubmit={submit} className="space-y-4">
          <label className="block space-y-1 text-sm font-medium">{pickLocaleText(locale,'كلمة المرور الجديدة','New password','Nieuw wachtwoord')}<input type="password" autoComplete="new-password" className={inputClass} required maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} disabled={busy}/></label>
          <label className="block space-y-1 text-sm font-medium">{pickLocaleText(locale,'تأكيد كلمة المرور','Confirm password','Wachtwoord bevestigen')}<input type="password" autoComplete="new-password" className={inputClass} required maxLength={128} value={confirmation} onChange={e=>setConfirmation(e.target.value)} disabled={busy}/></label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <AuthCaptcha action="reset-password" locale={locale === 'ar' ? 'ar' : 'en'} onToken={captcha.setToken} revision={captcha.revision}/>
          <button type="submit" disabled={busy || !captcha.ready} className={buttonClass}>{busy?pickLocaleText(locale,'جارٍ الحفظ…','Saving…','Opslaan…'):pickLocaleText(locale,'تعيين كلمة المرور','Reset password','Wachtwoord opnieuw instellen')}</button>
        </form>}
    </section>
  </div>;
}
