'use client';

import { useState, useRef, useEffect } from 'react';
import { AuthCaptcha, useAuthCaptcha } from '@/components/auth/AuthCaptcha';
import { useLocale, useTranslations } from 'next-intl';
import { useDispatch } from 'react-redux';
import { DirectionalArrow } from '@/components/ui/DirectionalNavigation';
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User as UserIcon,
} from 'lucide-react';

import { Link } from '@/i18n/routing';
import { pickLocaleText } from '@/i18n/text';
import type { AppDispatch } from '@/store';
import { useRegisterMutation } from '@/store/api/authApi';
import { setCredentials } from '@/store/slices/authSlice';
import { Button } from '@/components/ui/Button';
import { SocialAuthButtons } from '@/components/auth/SocialAuthButtons';
import {
  getApiErrorMessage,
  getApiErrorCode,
  persistAuthSession,
} from '@/lib/authSession';

interface RegisterFormState {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

const initialFormState: RegisterFormState = {
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
};

function isChallengeCode(code: string | null) {
  return code === 'CAPTCHA_REQUIRED' || code === 'CAPTCHA_INVALID';
}

export default function RegisterPage() {
  const t = useTranslations();
  const locale = useLocale();
  const dispatch = useDispatch<AppDispatch>();
  const [register, { isLoading }] = useRegisterMutation();

  const [formData, setFormData] =
    useState<RegisterFormState>(initialFormState);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [challenge, setChallenge] = useState(false);
  // v002: busy mirrors the pending ref for RENDERING — a ref change alone
  // never re-renders, so the v001 disabled expression could go stale.
  const [busy, setBusy] = useState(false);
  const captcha = useAuthCaptcha();
  const pending = useRef(false);
  const retriedOnce = useRef(false);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  }

  async function attemptRegister(captchaToken?: string) {
    const user = await register({
      FullName: formData.fullName.trim(),
      Email: formData.email.trim(),
      Password: formData.password,
      CaptchaToken: captchaToken || undefined,
    }).unwrap();

    if (!user.Token) {
      setError(t('auth.register.generalError'));
      return;
    }

    dispatch(setCredentials({ user, token: user.Token }));
    persistAuthSession(user);

    const destination = user.Role === 'Admin' ? 'admin' : 'learning-stage';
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

  function handleRegisterFailure(registerError: unknown) {
    const code = getApiErrorCode(registerError);
    if (isChallengeCode(code) && !retriedOnce.current) {
      // Server-demanded verification on the first attempt. The entered
      // values stay untouched so the student never retypes anything. The
      // single retry fires when the solved token arrives (same semantics as
      // the login page: retriedOnce only flips once the retry actually ran).
      setChallenge(true);
      if (code === 'CAPTCHA_INVALID') {
        setError(pickLocaleText(locale, 'انتهت صلاحية التحقق الأمني أو أنه غير صالح. أعد المحاولة.', 'Security verification expired or invalid. Please try again.', 'De beveiligingscontrole is verlopen of ongeldig. Probeer het opnieuw.'));
      }
      return;
    }
    endChallengeCycle();
    setError(
      getApiErrorMessage(registerError, t('auth.register.generalError')),
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError(t('errors.passwordMismatch'));
      return;
    }

    // v002: every explicit submit starts a clean cycle. A token left over
    // from a previous cycle is discarded here — manual submissions never
    // reuse it, which also prevents duplicate token submissions.
    endChallengeCycle();

    pending.current = true;
    setBusy(true);
    try {
      await attemptRegister();
    } catch (registerError) {
      handleRegisterFailure(registerError);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  // Retry the original registration exactly once within this cycle after the
  // demanded challenge produces a token. Repeated CAPTCHA errors never loop:
  // after the retry ends the cycle is over either way, and the form recovers
  // without a reload (v002).
  useEffect(() => {
    if (!challenge || !captcha.token || retriedOnce.current || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    const solvedToken = captcha.token;
    (async () => {
      try {
        await attemptRegister(solvedToken);
      } catch (retryError) {
        const code = getApiErrorCode(retryError);
        if (isChallengeCode(code)) {
          // The retry was rejected as a challenge problem. End the cycle
          // (fresh state, no token reuse) and tell the student to try again.
          endChallengeCycle();
          setError(pickLocaleText(locale, 'تعذّر إتمام التحقق الأمني. أعد المحاولة.', 'Security verification could not be completed. Please try again.', 'De beveiligingscontrole kon niet worden voltooid. Probeer het opnieuw.'));
        } else {
          // v002: the challenge SUCCEEDED but the retry failed for another
          // reason. Recover without a reload: drop the challenge state and
          // consumed token, re-enable the button, show the real error.
          endChallengeCycle();
          setError(getApiErrorMessage(retryError, t('auth.register.generalError')));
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
              <UserIcon className="h-6 w-6 text-primary" />
            </div>
            <h1 className="brand-display-title text-gradient-math mb-2 text-2xl font-bold">
              {t('auth.register.title')}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t('auth.register.subtitle')}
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
                {t('auth.register.fullName')}
              </label>
              <div className="relative">
                <UserIcon className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-brand-primary/15 bg-card/70 px-10 py-2.5 text-sm outline-none transition-all focus:border-brand-secondary/50 focus:ring-4 focus:ring-primary/10"
                  placeholder={t('auth.register.fullNamePlaceholder')}
                  autoComplete="name"
                  minLength={2}
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t('auth.register.email')}
              </label>
              <div className="relative">
                <Mail className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-brand-primary/15 bg-card/70 px-10 py-2.5 text-sm outline-none transition-all focus:border-brand-secondary/50 focus:ring-4 focus:ring-primary/10"
                  placeholder={t('auth.register.emailPlaceholder')}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t('auth.register.password')}
              </label>
              <div className="relative">
                <Lock className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-brand-primary/15 bg-card/70 px-10 py-2.5 text-sm outline-none transition-all focus:border-brand-secondary/50 focus:ring-4 focus:ring-primary/10"
                  placeholder="••••••••"
                  autoComplete="new-password"
                  minLength={6}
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
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t('auth.register.confirmPassword')}
              </label>
              <div className="relative">
                <Lock className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-brand-primary/15 bg-card/70 px-10 py-2.5 text-sm outline-none transition-all focus:border-brand-secondary/50 focus:ring-4 focus:ring-primary/10"
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((value) => !value)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showConfirmPassword
                    ? pickLocaleText(locale, 'إخفاء كلمة المرور', 'Hide password', 'Wachtwoord verbergen')
                    : pickLocaleText(locale, 'إظهار كلمة المرور', 'Show password', 'Wachtwoord tonen')}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {challenge && (
              captcha.tokenReady ? (
                <p className="text-sm text-muted-foreground" role="status">
                  {pickLocaleText(locale, 'تم التحقق. جارٍ إنشاء الحساب…', 'Verified. Creating the account…', 'Geverifieerd. Account aanmaken…')}
                </p>
              ) : captcha.scriptAvailable ? (
                <AuthCaptcha action="register" locale={locale} onToken={captcha.setToken} revision={captcha.revision}/>
              ) : (
                <p role="alert" className="text-sm text-destructive">
                  {pickLocaleText(locale, 'التحقق الأمني غير متاح حالياً. حاول بعد قليل.', 'Security verification is currently unavailable. Try again shortly.', 'De beveiligingscontrole is momenteel niet beschikbaar. Probeer het zo opnieuw.')}
                </p>
              )
            )}
            <Button
              type="submit"
              className="mt-2 w-full gap-2 rounded-xl py-2.5"
              // v002: disabled from rendered state (busy), not from the ref.
              disabled={isLoading || busy || (challenge && !captcha.ready)}
            >
              {isLoading || busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  {t('auth.register.submit')}
                  <DirectionalArrow direction="forward" />
                </>
              )}
            </Button>
          </form>

          <SocialAuthButtons mode="login" />

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t('auth.register.hasAccount')}{' '}
            <Link
              href="/login"
              className="font-medium text-primary hover:underline"
            >
              {t('auth.register.loginNow')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
