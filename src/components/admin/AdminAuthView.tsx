import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  Zap,
} from 'lucide-react';
import type { Lang } from '../../data/store';
import type { AdminUserPublic } from '../../types/admin';

type AuthMode = 'login' | 'register' | 'forgot';
type ForgotStep = 'request' | 'verify';

interface AdminAuthViewProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  setupRequired: boolean;
  envManaged: boolean;
  onAuthenticated: (token: string, user: AdminUserPublic) => void;
  onBackToStore: () => void;
}

export function AdminAuthView({
  lang,
  onChangeLang,
  setupRequired,
  envManaged,
  onAuthenticated,
  onBackToStore,
}: AdminAuthViewProps) {
  const isBn = lang === 'bn';
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(setupRequired ? 'diunahid@gmail.com' : '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [registeredPendingEmail, setRegisteredPendingEmail] = useState<string | null>(null);
  const [forgotStep, setForgotStep] = useState<ForgotStep>('request');
  const [resetCode, setResetCode] = useState('');

  // Server-verified SVG CAPTCHA state
  const [captchaId, setCaptchaId] = useState('');
  const [captchaSvgUrl, setCaptchaSvgUrl] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaLoading, setCaptchaLoading] = useState(false);

  // 2-Step Authenticator OTP challenge state
  const [otpChallengeId, setOtpChallengeId] = useState<string | null>(null);
  const [otpTargetEmail, setOtpTargetEmail] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');

  const isRegisterView = !setupRequired && mode === 'register';
  const isForgotView = !setupRequired && mode === 'forgot';
  const isOtpStep = Boolean(otpChallengeId);
  const needsConfirm = setupRequired || isRegisterView;
  const needsName = setupRequired || isRegisterView;
  const needsCaptcha = !setupRequired && !isOtpStep && (!isForgotView || forgotStep === 'request');

  const refreshCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    try {
      const res = await fetch('/api/admin/auth/captcha', { cache: 'no-store' });
      if (!res.ok) return;
      const json = (await res.json()) as { captchaId?: string; svgDataUrl?: string };
      if (json.captchaId && json.svgDataUrl) {
        setCaptchaId(json.captchaId);
        setCaptchaSvgUrl(json.svgDataUrl);
        setCaptchaAnswer('');
      }
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    if (needsCaptcha) {
      void refreshCaptcha();
    }
  }, [needsCaptcha, mode, forgotStep, refreshCaptcha]);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMsg(null);
    setSuccessMsg(null);
    setRegisteredPendingEmail(null);
    setPassword('');
    setConfirmPassword('');
    setResetCode('');
    setOtpChallengeId(null);
    setOtpTargetEmail(null);
    setOtpCode('');
    if (nextMode === 'forgot') {
      setForgotStep('request');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setRegisteredPendingEmail(null);

    if (isOtpStep && otpChallengeId) {
      setLoading(true);
      try {
        const res = await fetch('/api/admin/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ otpChallengeId, code: otpCode.trim() }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(
            typeof data?.error === 'string'
              ? data.error
              : isBn
                ? 'OTP কোডটি সঠিক নয় বা মেয়াদ শেষ।'
                : 'Invalid or expired OTP code.',
          );
          if (res.status === 401 && String(data?.error || '').toLowerCase().includes('sign in again')) {
            setOtpChallengeId(null);
            setOtpTargetEmail(null);
            setOtpCode('');
            void refreshCaptcha();
          }
          return;
        }
        onAuthenticated(data.token as string, data.user as AdminUserPublic);
      } catch {
        setErrorMsg(
          isBn
            ? 'সার্ভারের সাথে সংযোগ করা যায়নি। আবার চেষ্টা করুন।'
            : 'Could not reach the server. Please try again.',
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    if (isForgotView) {
      setLoading(true);
      try {
        if (forgotStep === 'request') {
          const res = await fetch('/api/admin/auth/forgot-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: email.trim(),
              captchaId,
              captchaAnswer: captchaAnswer.trim(),
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            setErrorMsg(
              typeof data?.error === 'string'
                ? data.error
                : isBn
                  ? 'অনুরোধটি পাঠানো যায়নি।'
                  : 'Could not submit reset request.',
            );
            void refreshCaptcha();
            return;
          }
          setSuccessMsg(
            isBn
              ? 'যদি এই ইমেইলে কোনো অ্যাকাউন্ট থাকে, তবে অ্যাডমিনের কাছে রিসেট অনুরোধ পাঠানো হয়েছে। অ্যাডমিন আপনাকে ১৫ মিনিট মেয়াদী একটি রিসেট কোড দেবেন।'
              : 'If an account exists for this email, a reset request has been sent to the administrator. They can issue a 15-minute reset code for you.',
          );
          setForgotStep('verify');
          return;
        }

        if (password !== confirmPassword) {
          setErrorMsg(
            isBn ? 'দুটি পাসওয়ার্ড এক নয়। আবার যাচাই করুন।' : 'Passwords do not match.',
          );
          return;
        }

        const res = await fetch('/api/admin/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            code: resetCode.trim(),
            newPassword: password,
            confirmPassword,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(
            typeof data?.error === 'string'
              ? data.error
              : isBn
                ? 'রিসেট কোড সঠিক নয় বা মেয়াদ শেষ হয়ে গেছে।'
                : 'Invalid or expired reset code.',
          );
          return;
        }
        setMode('login');
        setPassword('');
        setConfirmPassword('');
        setResetCode('');
        setForgotStep('request');
        setSuccessMsg(
          isBn
            ? 'পাসওয়ার্ড সফলভাবে রিসেট হয়েছে। এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন।'
            : 'Password reset successfully. Please sign in with your new password.',
        );
      } catch {
        setErrorMsg(
          isBn
            ? 'সার্ভারের সাথে সংযোগ করা যায়নি। আবার চেষ্টা করুন।'
            : 'Could not reach the server. Please try again.',
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    if (needsConfirm && password !== confirmPassword) {
      setErrorMsg(
        isBn ? 'দুটি পাসওয়ার্ড এক নয়। আবার যাচাই করুন।' : 'Passwords do not match.',
      );
      return;
    }

    setLoading(true);
    try {
      const endpoint = setupRequired
        ? '/api/admin/auth/setup'
        : isRegisterView
          ? '/api/admin/auth/register'
          : '/api/admin/auth/login';

      const bodyPayload = setupRequired
        ? { name: name.trim() || 'Store Owner', email: email.trim(), password, confirmPassword }
        : isRegisterView
          ? {
              name: name.trim(),
              email: email.trim(),
              password,
              confirmPassword,
              captchaId,
              captchaAnswer: captchaAnswer.trim(),
            }
          : {
              email: email.trim(),
              password,
              captchaId,
              captchaAnswer: captchaAnswer.trim(),
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          typeof data?.error === 'string'
            ? data.error
            : isBn
              ? 'অনুরোধটি সম্পন্ন হয়নি। তথ্য যাচাই করুন।'
              : 'Authentication failed. Please check your details.',
        );
        if (needsCaptcha) void refreshCaptcha();
        return;
      }

      if (data?.otpRequired && data?.otpChallengeId) {
        setOtpChallengeId(String(data.otpChallengeId));
        setOtpTargetEmail(String(data.email || email.trim()));
        setOtpCode('');
        setPassword('');
        setCaptchaAnswer('');
        return;
      }

      if (isRegisterView && data?.pendingApproval) {
        setRegisteredPendingEmail(email.trim());
        setName('');
        setPassword('');
        setConfirmPassword('');
        void refreshCaptcha();
        return;
      }

      const user: AdminUserPublic = data.user;
      onAuthenticated(data.token as string, user);
    } catch {
      setErrorMsg(
        isBn
          ? 'সার্ভারের সাথে সংযোগ করা যায়নি। আবার চেষ্টা করুন।'
          : 'Could not reach the server. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex flex-col">
      {/* Top minimal bar */}
      <header className="border-b border-light-outline-variant bg-light-surface-container-lowest">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 font-label text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{isBn ? 'স্টোরে ফিরে যান' : 'Back to Store'}</span>
          </button>

          <div
            className="inline-flex items-center bg-light-surface-container-low border border-light-outline-variant rounded-full p-gutter-xs"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              onClick={() => onChangeLang('bn')}
              className={`px-2.5 py-0.5 rounded-full font-label text-label-sm transition-colors cursor-pointer ${
                isBn
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-2.5 py-0.5 rounded-full font-label text-label-sm transition-colors cursor-pointer ${
                !isBn
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      {/* Main Centered Auth Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 sm:p-8 flex flex-col gap-5 fade-enter">
          <div className="flex flex-col items-start gap-3">
            <div className="w-11 h-11 rounded bg-light-primary text-light-on-primary flex items-center justify-center">
              {setupRequired || isOtpStep ? (
                <ShieldCheck className="w-6 h-6" aria-hidden="true" />
              ) : isRegisterView ? (
                <UserPlus className="w-6 h-6" aria-hidden="true" />
              ) : isForgotView ? (
                <KeyRound className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Zap className="w-6 h-6" aria-hidden="true" />
              )}
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-headline-md text-light-on-surface">
                {setupRequired
                  ? isBn
                    ? 'মালিক অ্যাকাউন্ট সেটআপ'
                    : 'Owner Account Setup'
                  : isOtpStep
                    ? isBn
                      ? 'OTP যাচাইকরণ (২-ধাপ)'
                      : 'Two-Factor OTP Verification'
                    : isRegisterView
                      ? isBn
                        ? 'নতুন অ্যাকাউন্ট রেজিস্ট্রেশন'
                        : 'Request Panel Access'
                      : isForgotView
                        ? isBn
                          ? 'পাসওয়ার্ড রিসেট করুন'
                          : 'Reset Password'
                        : isBn
                          ? 'প্রযুক্তি অ্যাডমিন লগইন'
                          : 'Projukti Admin Sign In'}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {setupRequired
                  ? isBn
                    ? 'প্রথমবার ওয়েবসাইট কন্ট্রোল প্যানেল সুরক্ষিত করতে আপনার নাম, ইমেইল ও পাসওয়ার্ড সেট করুন।'
                    : 'Set your owner name, email, and password once to secure the control panel.'
                  : isOtpStep
                    ? isBn
                      ? `${otpTargetEmail}-এর জন্য আপনার Authenticator অ্যাপে দেখানো ৬ ডিজিটের OTP অথবা এককালীন রিকভারি কোড দিন।`
                      : `Enter the 6-digit OTP from your Authenticator app or a recovery code for ${otpTargetEmail}.`
                    : isRegisterView
                      ? isBn
                        ? 'রেজিস্ট্রেশনের পর মালিক/অ্যাডমিন আপনার অ্যাক্সেস অনুমোদন ও রোল নির্ধারণ করবেন।'
                        : 'After registering, the owner or an admin will approve your account and assign a role.'
                      : isForgotView
                        ? isBn
                          ? 'রিসেট অনুরোধ পাঠাতে আপনার ইমেইল লিখুন। অ্যাডমিন কোড দিলে নতুন পাসওয়ার্ড সেট করতে পারবেন।'
                          : 'Enter your email to notify the administrator, then use the reset code to set a new password.'
                        : isBn
                          ? 'অর্ডার, পণ্য, ওয়েবসাইট কন্টেন্ট ও টিম অ্যাক্সেস পরিচালনা করতে সাইন ইন করুন।'
                          : 'Sign in to manage orders, products, site content, and team access.'}
              </p>
            </div>
          </div>

          {/* Login / Register Toggle */}
          {!setupRequired && !isForgotView && !isOtpStep && (
            <div
              className="grid grid-cols-2 gap-1 p-1 rounded bg-light-surface-container-low border border-light-outline-variant"
              role="tablist"
              aria-label={isBn ? 'লগইন বা রেজিস্ট্রেশন' : 'Sign in or Register'}
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`py-2 rounded font-label text-label-md transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant/80 shadow-xs'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {isBn ? 'লগইন' : 'Sign In'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`py-2 rounded font-label text-label-md transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant/80 shadow-xs'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {isBn ? 'রেজিস্ট্রেশন' : 'Register'}
              </button>
            </div>
          )}

          {isForgotView && (
            <div
              className="grid grid-cols-2 gap-1 p-1 rounded bg-light-surface-container-low border border-light-outline-variant"
              role="tablist"
              aria-label={isBn ? 'পাসওয়ার্ড রিসেট ধাপ' : 'Password reset step'}
            >
              <button
                type="button"
                role="tab"
                aria-selected={forgotStep === 'request'}
                onClick={() => {
                  setForgotStep('request');
                  setErrorMsg(null);
                }}
                className={`py-2 rounded font-label text-label-sm transition-colors cursor-pointer ${
                  forgotStep === 'request'
                    ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant/80 shadow-xs'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {isBn ? '১. অনুরোধ পাঠান' : '1. Request Code'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={forgotStep === 'verify'}
                onClick={() => {
                  setForgotStep('verify');
                  setErrorMsg(null);
                }}
                className={`py-2 rounded font-label text-label-sm transition-colors cursor-pointer ${
                  forgotStep === 'verify'
                    ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant/80 shadow-xs'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {isBn ? '২. কোড দিয়ে রিসেট' : '2. Enter Code'}
              </button>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 bg-light-error-container text-light-on-error-container rounded p-3 text-body-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-start gap-2 bg-light-secondary-container text-light-on-secondary-container rounded p-3 text-body-sm"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          {registeredPendingEmail && (
            <div
              role="status"
              className="flex items-start gap-2.5 bg-light-secondary-container text-light-on-secondary-container rounded p-3.5 text-body-sm"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">
                  {isBn ? 'রেজিস্ট্রেশন সম্পন্ন হয়েছে!' : 'Registration submitted!'}
                </p>
                <p>
                  {isBn
                    ? `${registeredPendingEmail} অ্যাকাউন্টটি অনুমোদনের অপেক্ষায় আছে। অ্যাডমিন প্যানেলের "অ্যাক্সেস ও টিম" ট্যাব থেকে অনুমোদন পেলে লগইন করতে পারবেন।`
                    : `${registeredPendingEmail} is awaiting approval. You can sign in once an owner or admin activates your account from Access & Team.`}
                </p>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-label text-label-sm underline cursor-pointer pt-1"
                >
                  {isBn ? 'লগইন স্ক্রিনে যান' : 'Go to Sign In'}
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {isOtpStep ? (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-otp-code"
                  className="font-label text-label-md text-light-on-surface"
                >
                  {isBn ? '৬ ডিজিটের OTP অথবা রিকভারি কোড' : '6-digit OTP or Recovery Code'}
                </label>
                <input
                  id="admin-otp-code"
                  type="text"
                  required
                  autoFocus
                  autoComplete="one-time-code"
                  minLength={6}
                  maxLength={16}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3.5 py-2.5 font-mono tracking-widest text-center text-headline-sm text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                />
              </div>
            ) : (
              <>
            {needsName && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-name"
                  className="font-label text-label-md text-light-on-surface"
                >
                  {isBn ? 'পূর্ণ নাম' : 'Full Name'}
                </label>
                <input
                  id="admin-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isBn ? 'আপনার নাম লিখুন' : 'Enter your name'}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3.5 py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-email"
                className="font-label text-label-md text-light-on-surface"
              >
                {isBn ? 'ইমেইল ঠিকানা' : 'Email Address'}
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3.5 py-2.5 font-mono text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </div>

            {isForgotView && forgotStep === 'verify' && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-reset-code"
                  className="font-label text-label-md text-light-on-surface"
                >
                  {isBn ? 'রিসেট কোড (৮ অক্ষর)' : 'Reset Code (8 characters)'}
                </label>
                <input
                  id="admin-reset-code"
                  type="text"
                  required
                  minLength={6}
                  maxLength={16}
                  autoComplete="one-time-code"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.toUpperCase())}
                  placeholder="ABCD2345"
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3.5 py-2.5 font-mono tracking-widest text-body-md uppercase text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                />
              </div>
            )}

            {(!isForgotView || forgotStep === 'verify') && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="admin-password"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    {needsConfirm || (isForgotView && forgotStep === 'verify')
                      ? isBn
                        ? 'নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)'
                        : 'New Password (min 6 characters)'
                      : isBn
                        ? 'পাসওয়ার্ড'
                        : 'Password'}
                  </label>
                  {!setupRequired && !isRegisterView && !isForgotView && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="font-label text-label-sm text-light-primary hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {isBn ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot password?'}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={
                      needsConfirm || isForgotView ? 'new-password' : 'current-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-light-surface-container-lowest border border-light-outline-variant rounded pl-3.5 pr-10 py-2.5 font-mono text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-primary p-1 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {(needsConfirm || (isForgotView && forgotStep === 'verify')) && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-confirm-password"
                  className="font-label text-label-md text-light-on-surface"
                >
                  {isBn ? 'পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm Password'}
                </label>
                <input
                  id="admin-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3.5 py-2.5 font-mono text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                />
              </div>
            )}

            {needsCaptcha && (
              <div className="flex flex-col gap-2 bg-light-surface-container-low border border-light-outline-variant rounded-md p-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="admin-captcha"
                    className="font-label text-label-sm text-light-on-surface"
                  >
                    {isBn ? 'নিরাপত্তা ক্যাপচা (ছবির অক্ষর লিখুন)' : 'Security Captcha'}
                  </label>
                  <button
                    type="button"
                    disabled={captchaLoading}
                    onClick={() => void refreshCaptcha()}
                    className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${captchaLoading ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{isBn ? 'নতুন কোড' : 'Refresh'}</span>
                  </button>
                </div>
                <div className="flex items-center gap-2.5">
                  {captchaSvgUrl ? (
                    <img
                      src={captchaSvgUrl}
                      alt={isBn ? 'নিরাপত্তা ক্যাপচা ছবি' : 'Security captcha image'}
                      width={180}
                      height={54}
                      className="w-[150px] h-[45px] rounded border border-light-outline-variant bg-[#F9EFEA] shrink-0 select-none"
                    />
                  ) : (
                    <div className="w-[150px] h-[45px] rounded border border-light-outline-variant bg-light-surface-container animate-pulse shrink-0" />
                  )}
                  <input
                    id="admin-captcha"
                    type="text"
                    required
                    minLength={5}
                    maxLength={8}
                    autoComplete="off"
                    value={captchaAnswer}
                    onChange={(e) => setCaptchaAnswer(e.target.value.toUpperCase())}
                    placeholder="AB234"
                    className="flex-1 min-w-0 bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2.5 font-mono tracking-widest uppercase text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                  />
                </div>
              </div>
            )}
              </>
            )}

            <button
              type="submit"
              disabled={loading || (needsCaptcha && !captchaId)}
              className="w-full inline-flex items-center justify-center gap-2 bg-light-primary text-light-on-primary font-label text-label-lg px-4 py-3 rounded hover:bg-light-primary-container transition-colors duration-120 disabled:opacity-60 cursor-pointer mt-1"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : isOtpStep ? (
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              ) : isRegisterView ? (
                <UserPlus className="w-4 h-4" aria-hidden="true" />
              ) : isForgotView ? (
                <KeyRound className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Lock className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {setupRequired
                  ? isBn
                    ? 'মালিক অ্যাকাউন্ট তৈরি করুন'
                    : 'Claim Owner & Continue'
                  : isOtpStep
                    ? isBn
                      ? 'OTP যাচাই করে প্রবেশ করুন'
                      : 'Verify OTP & Sign In'
                    : isRegisterView
                      ? isBn
                        ? 'রেজিস্ট্রেশন জমা দিন'
                        : 'Submit Registration'
                      : isForgotView
                        ? forgotStep === 'request'
                          ? isBn
                            ? 'রিসেট অনুরোধ পাঠান'
                            : 'Send Reset Request'
                          : isBn
                            ? 'নতুন পাসওয়ার্ড সেট করুন'
                            : 'Update Password'
                        : isBn
                          ? 'লগইন করুন'
                          : 'Sign In'}
              </span>
            </button>

            {(isForgotView || isOtpStep) && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full text-center font-label text-label-md text-light-on-surface-variant hover:text-light-primary cursor-pointer py-1"
              >
                {isBn ? '← লগইন পাতায় ফিরে যান' : '← Back to Sign In'}
              </button>
            )}
          </form>

          <p className="font-body text-body-sm text-light-on-surface-variant border-t border-light-outline-variant pt-4">
            {isForgotView
              ? envManaged
                ? isBn
                  ? 'প্রধান মালিক অ্যাকাউন্টের পাসওয়ার্ড ভুলে গেলে Settings → Secrets থেকে ADMIN_PASSWORD পরিবর্তন করুন। টিম সদস্যদের জন্য মালিক/অ্যাডমিন "অ্যাক্সেস ও টিম" ট্যাব থেকে ১৫ মিনিট মেয়াদী রিসেট কোড দিতে পারবেন।'
                  : 'For the primary owner account, update ADMIN_PASSWORD in Settings → Secrets. For team members, an owner or admin can issue a 15-minute reset code from Team & Access.'
                : isBn
                  ? 'রিসেট অনুরোধ পাঠানোর পর মালিক/অ্যাডমিন "অ্যাক্সেস ও টিম" ট্যাব থেকে ১৫ মিনিট মেয়াদী ওয়ান-টাইম রিসেট কোড দেবেন।'
                  : 'After requesting a reset, an owner or admin can generate a single-use 15-minute reset code from Team & Access.'
              : envManaged && !isRegisterView
                ? isBn
                  ? 'প্রধান মালিক অ্যাকাউন্টটি ADMIN_EMAIL / ADMIN_PASSWORD দ্বারা পরিচালিত; টিমের নতুন সদস্যরা "রেজিস্ট্রেশন" ট্যাব থেকে অনুরোধ পাঠাতে পারবেন।'
                  : 'Primary owner is managed via environment secrets (ADMIN_EMAIL / ADMIN_PASSWORD). New staff can request access via Register.'
                : isRegisterView
                  ? isBn
                    ? 'নিরাপত্তার জন্য নতুন অ্যাকাউন্টগুলো অনুমোদন না হওয়া পর্যন্ত "অপেক্ষমাণ" থাকে।'
                    : 'For security, newly registered accounts remain pending until approved by an owner or admin.'
                  : setupRequired
                    ? isBn
                      ? 'মালিক সেটআপের পর থেকে টিমের অন্য সদস্যদের জন্য রেজিস্ট্রেশন ও রোল-ভিত্তিক অ্যাক্সেস চালু থাকবে।'
                      : 'After owner setup, team registration and role-based access control will be available.'
                    : isBn
                      ? 'পাসওয়ার্ড সার্ভারে এনক্রিপ্টেড scrypt হ্যাশ হিসেবে থাকে এবং সেশন কেবল মেমোরিতে সংরক্ষিত হয়।'
                      : 'Passwords are stored as salted scrypt hashes and sessions remain securely in memory.'}
          </p>
        </div>
      </main>
    </div>
  );
}
