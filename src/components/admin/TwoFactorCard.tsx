import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { formatNum, type Lang } from '../../data/store';
import type { AdminUserPublic } from '../../types/admin';

interface TwoFactorCardProps {
  lang: Lang;
  token: string;
  currentUser: AdminUserPublic;
  onUserUpdated: (user: AdminUserPublic) => void;
  onUnauthorized: () => void;
}

export function TwoFactorCard({
  lang,
  token,
  currentUser,
  onUserUpdated,
  onUnauthorized,
}: TwoFactorCardProps) {
  const isBn = lang === 'bn';
  const [setupData, setSetupData] = useState<{ secret: string; qrDataUrl: string } | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [disableOpen, setDisableOpen] = useState(false);
  const [disableCode, setDisableCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedRecovery, setCopiedRecovery] = useState(false);

  async function handleStartSetup() {
    setBusy(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    setRecoveryCodes(null);
    try {
      const res = await fetch('/api/admin/auth/2fa/setup', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(typeof json?.error === 'string' ? json.error : 'Could not start 2FA setup.');
        return;
      }
      setSetupData({
        secret: String(json.secret),
        qrDataUrl: String(json.qrDataUrl),
      });
      setVerifyCode('');
    } catch {
      setErrorMsg(isBn ? '২-ধাপ সেটআপ শুরু করা যায়নি।' : 'Network error starting 2FA setup.');
    } finally {
      setBusy(false);
    }
  }

  async function handleEnable(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await fetch('/api/admin/auth/2fa/enable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ code: verifyCode.trim() }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(
          typeof json?.error === 'string'
            ? json.error
            : isBn
              ? 'OTP কোডটি সঠিক নয়।'
              : 'Invalid OTP code.',
        );
        return;
      }
      setSetupData(null);
      setVerifyCode('');
      setRecoveryCodes(Array.isArray(json.recoveryCodes) ? (json.recoveryCodes as string[]) : []);
      if (json.user) onUserUpdated(json.user as AdminUserPublic);
      setNoticeMsg(
        isBn
          ? 'OTP (২-ধাপ যাচাইকরণ) সফলভাবে চালু হয়েছে। নিচের রিকভারি কোডগুলো নিরাপদ জায়গায় সংরক্ষণ করুন।'
          : '2FA OTP enabled! Save your one-time recovery codes in a safe place.',
      );
    } catch {
      setErrorMsg(isBn ? 'OTP চালু করা যায়নি।' : 'Could not enable 2FA OTP.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDisable(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await fetch('/api/admin/auth/2fa/disable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ code: disableCode.trim() }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(
          typeof json?.error === 'string'
            ? json.error
            : isBn
              ? 'সঠিক OTP বা রিকভারি কোড দিন।'
              : 'Invalid OTP or recovery code.',
        );
        return;
      }
      setDisableOpen(false);
      setDisableCode('');
      setRecoveryCodes(null);
      if (json.user) onUserUpdated(json.user as AdminUserPublic);
      setNoticeMsg(isBn ? 'OTP (২-ধাপ যাচাইকরণ) বন্ধ করা হয়েছে।' : '2FA OTP has been disabled.');
    } catch {
      setErrorMsg(isBn ? 'OTP বন্ধ করা যায়নি।' : 'Could not disable 2FA OTP.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border-t border-light-outline-variant pt-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
          <h3 className="font-headline text-label-lg text-light-on-surface">
            {isBn ? 'লগইন OTP (Authenticator 2FA)' : 'Login OTP (Authenticator 2FA)'}
          </h3>
        </div>
        <span
          className={`px-2 py-0.5 rounded border font-label text-[11px] whitespace-nowrap ${
            currentUser.totpEnabled
              ? 'bg-light-secondary-container/70 text-light-secondary border-light-secondary/30'
              : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant'
          }`}
        >
          {currentUser.totpEnabled
            ? isBn
              ? 'চালু'
              : 'Active'
            : isBn
              ? 'বন্ধ'
              : 'Off'}
        </span>
      </div>

      <p className="text-body-sm text-light-on-surface-variant">
        {isBn
          ? 'Google Authenticator বা Authy অ্যাপ দিয়ে চালু করলে প্রতিবার লগইনে পাসওয়ার্ড ও ক্যাপচার পর ৬ ডিজিটের OTP কোড চাইবে।'
          : 'When enabled with Google Authenticator or Authy, every sign-in requires a 6-digit OTP code after your password and captcha.'}
      </p>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 bg-light-error-container text-light-on-error-container rounded p-2.5 text-body-sm"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {noticeMsg && (
        <div
          role="status"
          className="flex items-start gap-2 bg-light-secondary-container text-light-on-secondary-container rounded p-2.5 text-body-sm"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{noticeMsg}</span>
        </div>
      )}

      {recoveryCodes && recoveryCodes.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded p-3.5 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm text-amber-950">
              {isBn ? 'এককালীন রিকভারি কোড (একবারই দেখানো হবে)' : 'One-time recovery codes (shown once)'}
            </span>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(recoveryCodes.join('\n'));
                setCopiedRecovery(true);
                window.setTimeout(() => setCopiedRecovery(false), 1800);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-900 text-white font-label text-[11px] cursor-pointer"
            >
              {copiedRecovery ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedRecovery ? (isBn ? 'কপি হয়েছে' : 'Copied') : isBn ? 'সব কপি' : 'Copy All'}</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 font-mono text-body-sm text-amber-950">
            {recoveryCodes.map((rc) => (
              <code
                key={rc}
                className="bg-white border border-amber-200 rounded px-2 py-1 text-center select-all"
              >
                {rc}
              </code>
            ))}
          </div>
        </div>
      )}

      {!currentUser.totpEnabled && !setupData && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleStartSetup()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-95 disabled:opacity-60 cursor-pointer"
        >
          {busy ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          )}
          <span>{isBn ? 'OTP (২-ধাপ নিরাপত্তা) চালু করুন' : 'Enable 2FA OTP'}</span>
        </button>
      )}

      {!currentUser.totpEnabled && setupData && (
        <form
          onSubmit={handleEnable}
          className="bg-light-surface border border-light-outline-variant rounded-md p-3.5 flex flex-col gap-3"
        >
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <img
              src={setupData.qrDataUrl}
              alt="2FA Authenticator QR code"
              className="w-32 h-32 rounded border border-light-outline-variant bg-white p-1 shrink-0"
            />
            <div className="flex flex-col gap-1.5 min-w-0 w-full">
              <p className="font-label text-label-sm text-light-on-surface">
                {isBn
                  ? '১. Authenticator অ্যাপ দিয়ে QR কোড স্ক্যান করুন অথবা নিচের কী যোগ করুন:'
                  : '1. Scan the QR code or enter this key in your Authenticator app:'}
              </p>
              <div className="flex items-center gap-1.5">
                <code className="flex-1 truncate bg-white border border-light-outline-variant rounded px-2 py-1 font-mono text-[12px] select-all">
                  {setupData.secret}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(setupData.secret);
                    setCopiedSecret(true);
                    window.setTimeout(() => setCopiedSecret(false), 1800);
                  }}
                  aria-label="Copy setup key"
                  className="p-1.5 rounded border border-light-outline-variant bg-white hover:border-light-primary cursor-pointer shrink-0"
                >
                  {copiedSecret ? (
                    <Check className="w-3.5 h-3.5 text-light-secondary" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-sm text-light-on-surface">
              {isBn ? '২. অ্যাপে দেখানো ৬ ডিজিটের OTP কোড দিন:' : '2. Enter the 6-digit OTP code to activate:'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                required
                minLength={6}
                maxLength={8}
                autoComplete="one-time-code"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="123456"
                className="flex-1 bg-white border border-light-outline-variant rounded px-3 py-2 font-mono tracking-widest text-body-md focus:border-light-primary focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : isBn ? 'চালু করুন' : 'Activate'}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSetupData(null);
              setVerifyCode('');
            }}
            className="text-left font-label text-label-sm text-light-on-surface-variant hover:text-light-primary cursor-pointer"
          >
            {isBn ? 'বাতিল করুন' : 'Cancel setup'}
          </button>
        </form>
      )}

      {currentUser.totpEnabled && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-body-sm bg-light-surface-container-low rounded px-3 py-2">
            <span className="text-light-on-surface-variant">
              {isBn ? 'অবশিষ্ট রিকভারি কোড:' : 'Recovery codes left:'}
            </span>
            <span className="font-mono font-medium text-light-on-surface">
              {formatNum(currentUser.recoveryCodesRemaining ?? 0, lang)}
            </span>
          </div>

          {!disableOpen ? (
            <button
              type="button"
              onClick={() => {
                setDisableOpen(true);
                setErrorMsg(null);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-light-outline-variant text-light-error font-label text-label-sm hover:border-light-error cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isBn ? 'OTP বন্ধ করুন' : 'Disable 2FA OTP'}</span>
            </button>
          ) : (
            <form onSubmit={handleDisable} className="flex flex-col gap-2">
              <input
                type="text"
                required
                minLength={6}
                maxLength={16}
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value)}
                placeholder={isBn ? '৬ ডিজিট OTP বা রিকভারি কোড' : '6-digit OTP or recovery code'}
                className="bg-light-surface border border-light-outline-variant rounded px-3 py-2 font-mono text-body-sm focus:border-light-primary focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 px-3 py-2 rounded bg-light-error text-white font-label text-label-sm disabled:opacity-60 cursor-pointer"
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : isBn ? 'নিশ্চিত করে বন্ধ করুন' : 'Confirm Disable'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDisableOpen(false);
                    setDisableCode('');
                  }}
                  className="px-3 py-2 rounded border border-light-outline-variant font-label text-label-sm cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
