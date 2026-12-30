'use client';

import { useEffect, useRef, useState } from 'react';
import { AuthCaptcha, useAuthCaptcha } from '@/components/auth/AuthCaptcha';
import { useLocale, useTranslations } from 'next-intl';
import { useDispatch } from 'react-redux';
import { Eye, EyeSlash, Lock, Refresh2, Sms } from 'iconsax-reactjs';
import { DirectionalArrow } from '@/components/ui/DirectionalNavigation';

import { Link } from '@/i18n/routing';
import { pickLocaleText } from '@/i18n/text';
import type { AppDispatch } from '@/store';
import { useLoginMutation } from '@/store/api/authApi';
import { setCredentials } from '@/store/slices/authSlice';
import { Button } from '@/components/ui/Button';
import { SocialAuthButtons } from '@/components/auth/SocialAuthButtons';
import {
  getApiErrorMessage,
  getApiErrorCode,
  persistAuthSession,
} from '@/lib/authSession';

/// Adaptive authentication contract: the backend decides when a challenge is
/// required. Ordinary sign-in submits credentials directly and never loads
/// the Turnstile script; the widget mounts only after CAPTCHA_REQUIRED /
/// CAPTCHA_INVALID, and the original request is retried exactly once.
function isChallengeCode(code: string | null) {
  return code === 'CAPTCHA_REQUIRED' || code === 'CAPTCHA_INVALID';
}

export default function LoginPage() {
  const t = useTranslations();
  const locale = useLocale();
  const dispatch = useDispatch<AppDispatch>();
  const [login, { isLoading }] = useLoginMutation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [challenge, setChallenge] = useState(false);
  // v002: busy mirrors the pending ref for RENDERING — a ref change alone
  // never re-renders, so the v001 disabled expression could go stale.
  const [busy, setBusy] = useState(false);
  const captcha = useAuthCaptcha();
  const pending = useRef(false);
  const retriedOnce = useRef(false);

  async function attemptLogin(captchaToken?: string) {
    const user = await login({
      Email: email.trim(),
      Password: password,
      CaptchaToken: captchaToken || undefined,
    }).unwrap();

    if (!user.Token) {
      setError(t('common.error'));
      return;
    }

    dispatch(setCredentials({ user, token: user.Token }));
    persistAuthSession(user);

    const destination =
      user.Role === 'Admin'
        ? 'admin'
        : user.Role === 'Supervisor'
          ? 'supervisor'
          : user.CurrentStageId == null
          ? 'learning-stage'
          : 'dashboard';
    // The public stage guide is not the learner's post-login destination.
    window.location.assign(`/${locale}/${destination}`);
  }

  /// Ends the challenge cycle after a failed attempt: the leftover token is
  /// dropped (it was consumed by the retry or is stale and must never be
  /// reused), the widget unmounts, the submit button re-enables, and the
  /// next explicit submission starts a fresh single-retry cycle. This is the
  /// v002 fix for the stuck-button / stale-token state after a solved
  /// challenge followed by invalid credentials or any other failure.
  function endChallengeCycle() {
    retriedOnce.current = false;
    setChallenge(false);
    captcha.reset();
  }

  function handleLoginFailure(loginError: unknown) {
    const code = getApiErrorCode(loginError);
    if (isChallengeCode(code) && !retriedOnce.current) {
      // Server-demanded verification on the first attempt. Form values stay
      // untouched so the student never retypes anything.
      setChallenge(true);
      if (code === 'CAPTCHA_INVALID') {
        setError(pickLocaleText(locale, 'انتهت صلاحية التحقق الأمني أو أنه غير صالح. أعد المحاولة.', 'Security verification expired or invalid. Please try again.', 'De beveiligingscontrole is verlopen of ongeldig. Probeer het opnieuw.'));
      }
      return;
    }
    endChallengeCycle();
    setError(getApiErrorMessage(loginError, t('common.error')));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    setError('');
    // v002: every explicit submit starts a clean cycle. A token left over
    // from a previous cycle is discarded here — manual submissions never
    // reuse it, which also prevents duplicate token submissions.
    endChallengeCycle();

    pending.current = true;
    setBusy(true);
    try {
      await attemptLogin();
    } catch (loginError) {
      handleLoginFailure(loginError);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  // When the demanded challenge yields a token, retry the original request
  // exactly once within this cycle. Repeated CAPTCHA errors can never loop
  // submissions: after the retry ends, the cycle is over either way.
  useEffect(() => {
    if (!challenge || !captcha.token || retriedOnce.current || pending.current) return;
    retriedOnce.current = true;
    pending.current = true;
    setBusy(true);
    setError('');
    const solvedToken = captcha.token;
    (async () => {
      try {
        await attemptLogin(solvedToken);
      } catch (retryError) {
        const code = getApiErrorCode(retryError);
        if (isChallengeCode(code)) {
          // The retry was rejected as a challenge problem. End the cycle
          // (fresh state, no token reuse) and tell the student to try again.
          endChallengeCycle();
          setError(pickLocaleText(locale, 'تعذّر إتمام التحقق الأمني. أعد المحاولة.', 'Security verification could not be completed. Please try again.', 'De beveiligingscontrole kon niet worden voltooid. Probeer het opnieuw.'));
        } else {
          // v002: the challenge SUCCEEDED but the retry failed for another
          // reason (e.g. invalid credentials). Recover without a reload:
          // drop the challenge state and consumed token, re-enable the
          // button, show the real error. Subsequent legitimate attempts work.
          endChallengeCycle();
          setError(getApiErrorMessage(retryError, t('common.error')));
        }
      } finally {
        pending.current = false;
        setBusy(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challenge, captcha.token]);

  return (
    <div className="mw-auth-shell">
      <div className="w-full max-w-md">
        <div className="mw-auth-panel">
          <div className="mb-6 text-center border-b border-border pb-5">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Sms className="h-6 w-6 text-primary" variant="Bold" />
            </div>
            <h1 className="brand-display-title text-gradient-math mb-2 text-2xl font-bold">
              {t('auth.login.title')}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t('auth.login.subtitle')}
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-lg bg-destructive/10 p-3 text-center text-sm text-destructive">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t('auth.login.email')}
              </label>
              <div className="relative">
                <Sms className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="w-full rounded-xl border border-brand-primary/15 bg-card/70 px-10 py-2.5 text-sm outline-none transition-all focus:border-brand-secondary/50 focus:ring-4 focus:ring-primary/10"
                  placeholder="example@email.com"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t('auth.login.password')}
              </label>
              <div className="relative">
                <Lock className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-brand-primary/15 bg-card/70 px-10 py-2.5 text-sm outline-none transition-all focus:border-brand-secondary/50 focus:ring-4 focus:ring-primary/10"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword
                    ? pickLocaleText(locale, 'إخفاء كلمة المرور', 'Hide password', 'Wachtwoord verbergen')
                    : pickLocaleText(locale, 'إظهار كلمة المرور', 'Show password', 'Wachtwoord tonen')}
                >
                  {showPassword ? (
                    <EyeSlash className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <Link href="/forgot-password" className="text-sm font-semibold text-primary hover:underline">
                {pickLocaleText(locale, 'نسيت كلمة المرور؟', 'Forgot password?', 'Wachtwoord vergeten?')}
              </Link>
            </div>
            {challenge && (
              captcha.tokenReady ? (
                <p className="text-sm text-muted-foreground" role="status">
                  {pickLocaleText(locale, 'تم التحقق. جارٍ إكمال تسجيل الدخول…', 'Verified. Completing sign-in…', 'Geverifieerd. Inloggen voltooien…')}
                </p>
              ) : captcha.scriptAvailable ? (
                <AuthCaptcha action="login" locale={locale} onToken={captcha.setToken} revision={captcha.revision} />
              ) : (
                <p role="alert" className="text-sm text-destructive">
                  {pickLocaleText(locale, 'التحقق الأمني غير متاح حالياً. حاول بعد قليل.', 'Security verification is currently unavailable. Try again shortly.', 'De beveiligingscontrole is momenteel niet beschikbaar. Probeer het zo opnieuw.')}
                </p>
              )
            )}
            <Button
              type="submit"
              className="w-full gap-2 rounded-xl py-2.5"
              // v002: disabled from rendered state (busy), not from the ref —
              // the ref never triggers a re-render, so the v001 button could
              // stay visually stuck after a failed challenge cycle.
              disabled={isLoading || busy || (challenge && captcha.tokenReady)}
            >
              {isLoading || busy ? (
                <Refresh2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  {t('auth.login.submit')}
                  <DirectionalArrow direction="forward" />
                </>
              )}
            </Button>
          </form>

          <SocialAuthButtons mode="login" />

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t('auth.login.noAccount')}{' '}
            <Link
              href="/register"
              className="font-medium text-primary hover:underline"
            >
              {t('auth.login.registerNow')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
