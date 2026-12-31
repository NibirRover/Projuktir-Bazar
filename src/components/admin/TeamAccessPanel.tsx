import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  Shield,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { formatNum, type Lang } from '../../data/store';
import type { AccountStatus, AdminUserPublic, UserRole } from '../../types/admin';

interface TeamAccessPanelProps {
  lang: Lang;
  token: string;
  currentUser: AdminUserPublic;
  onUnauthorized: () => void;
  onUsersChanged: () => void;
}

const ROLE_LABELS: Record<UserRole, { bn: string; en: string; tone: string }> = {
  owner: {
    bn: 'মালিক (Owner)',
    en: 'Owner',
    tone: 'bg-light-primary/10 text-light-primary border-light-primary/25',
  },
  admin: {
    bn: 'অ্যাডমিন',
    en: 'Admin',
    tone: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  manager: {
    bn: 'ম্যানেজার',
    en: 'Manager',
    tone: 'bg-light-secondary-container/70 text-light-secondary border-light-secondary/30',
  },
  staff: {
    bn: 'স্টাফ',
    en: 'Staff',
    tone: 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant',
  },
};

const STATUS_LABELS: Record<AccountStatus, { bn: string; en: string; tone: string }> = {
  active: {
    bn: 'সক্রিয়',
    en: 'Active',
    tone: 'text-light-secondary',
  },
  pending: {
    bn: 'অনুমোদন বাকি',
    en: 'Pending',
    tone: 'text-[#B45309]',
  },
  suspended: {
    bn: 'স্থগিত',
    en: 'Suspended',
    tone: 'text-light-error',
  },
};

export function TeamAccessPanel({
  lang,
  token,
  currentUser,
  onUnauthorized,
  onUsersChanged,
}: TeamAccessPanelProps) {
  const isBn = lang === 'bn';
  const [users, setUsers] = useState<AdminUserPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Add member modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('staff');
  const [creating, setCreating] = useState(false);
  const [issuedReset, setIssuedReset] = useState<{
    email: string;
    name: string;
    code: string;
    expiresAt: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const showNotice = useCallback((msg: string) => {
    setNoticeMsg(msg);
    window.setTimeout(() => setNoticeMsg(null), 2600);
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(typeof json?.error === 'string' ? json.error : 'Failed to load team list');
        return;
      }
      setUsers(Array.isArray(json.users) ? (json.users as AdminUserPublic[]) : []);
    } catch {
      setErrorMsg(isBn ? 'টিম তালিকা লোড করা যায়নি।' : 'Could not load team accounts.');
    } finally {
      setLoading(false);
    }
  }, [token, onUnauthorized, isBn]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function updateUser(
    userId: string,
    patch: { role?: UserRole; status?: AccountStatus },
    successText: string,
  ) {
    setBusyId(userId);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(typeof json?.error === 'string' ? json.error : 'Update failed');
        return;
      }
      showNotice(successText);
      await loadUsers();
      onUsersChanged();
    } catch {
      setErrorMsg(isBn ? 'আপডেট ব্যর্থ হয়েছে।' : 'Failed to update account.');
    } finally {
      setBusyId(null);
    }
  }

  async function deleteUser(userId: string) {
    setBusyId(userId);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(typeof json?.error === 'string' ? json.error : 'Delete failed');
        return;
      }
      showNotice(isBn ? 'অ্যাকাউন্ট মুছে ফেলা হয়েছে।' : 'Account removed.');
      await loadUsers();
      onUsersChanged();
    } catch {
      setErrorMsg(isBn ? 'অ্যাকাউন্ট মোছা যায়নি।' : 'Failed to delete account.');
    } finally {
      setBusyId(null);
    }
  }

  async function generateResetCode(user: AdminUserPublic) {
    setBusyId(user.id);
    setErrorMsg(null);
    setCopiedCode(false);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}/reset-code`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(typeof json?.error === 'string' ? json.error : 'Could not generate reset code');
        return;
      }
      setIssuedReset({
        email: user.email,
        name: user.name,
        code: String(json.code),
        expiresAt: String(json.expiresAt),
      });
      showNotice(
        isBn
          ? `${user.name}-এর জন্য ১৫ মিনিট মেয়াদী রিসেট কোড তৈরি হয়েছে।`
          : `15-minute reset code generated for ${user.name}.`,
      );
      await loadUsers();
      onUsersChanged();
    } catch {
      setErrorMsg(isBn ? 'রিসেট কোড তৈরি করা যায়নি।' : 'Network error generating reset code.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateMember(e: FormEvent) {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim(),
          password: newPassword,
          role: newRole,
          status: 'active',
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(typeof json?.error === 'string' ? json.error : 'Could not create user');
        return;
      }
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('staff');
      setAddOpen(false);
      showNotice(isBn ? 'নতুন টিম সদস্য যুক্ত হয়েছে।' : 'Team member created and activated.');
      await loadUsers();
      onUsersChanged();
    } catch {
      setErrorMsg(isBn ? 'নতুন সদস্য যুক্ত করা যায়নি।' : 'Network error creating user.');
    } finally {
      setCreating(false);
    }
  }

  const totalCount = users.length;
  const activeCount = users.filter((u) => u.status === 'active').length;
  const pendingCount = users.filter((u) => u.status === 'pending').length;
  const elevatedCount = users.filter((u) => u.role === 'owner' || u.role === 'admin').length;

  return (
    <div className="flex flex-col gap-5 fade-enter">
      {/* KPI strip */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4">
          <p className="font-label text-label-sm text-light-on-surface-variant">
            {isBn ? 'মোট অ্যাকাউন্ট' : 'Total Accounts'}
          </p>
          <p className="font-headline text-headline-md text-light-on-surface tabular-nums mt-1">
            {formatNum(totalCount, lang)}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4">
          <p className="font-label text-label-sm text-light-on-surface-variant">
            {isBn ? 'সক্রিয় সদস্য' : 'Active Members'}
          </p>
          <p className="font-headline text-headline-md text-light-secondary tabular-nums mt-1">
            {formatNum(activeCount, lang)}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4">
          <p className="font-label text-label-sm text-light-on-surface-variant">
            {isBn ? 'অনুমোদন অপেক্ষমাণ' : 'Pending Approval'}
          </p>
          <p className="font-headline text-headline-md text-[#B45309] tabular-nums mt-1">
            {formatNum(pendingCount, lang)}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4">
          <p className="font-label text-label-sm text-light-on-surface-variant">
            {isBn ? 'মালিক ও অ্যাডমিন' : 'Owners & Admins'}
          </p>
          <p className="font-headline text-headline-md text-light-primary tabular-nums mt-1">
            {formatNum(elevatedCount, lang)}
          </p>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 bg-light-error-container text-light-on-error-container rounded p-3 text-body-sm"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <button type="button" onClick={() => setErrorMsg(null)} className="p-1 cursor-pointer">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {noticeMsg && (
        <div
          role="status"
          className="flex items-center gap-2 bg-light-secondary-container text-light-on-secondary-container rounded p-3 font-label text-label-md"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{noticeMsg}</span>
        </div>
      )}

      {issuedReset && (
        <div
          role="status"
          className="bg-amber-50 border border-amber-300 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex flex-col gap-1">
            <p className="font-label text-label-md text-amber-900">
              {isBn
                ? `${issuedReset.name} (${issuedReset.email})-এর পাসওয়ার্ড রিসেট কোড:`
                : `One-time reset code for ${issuedReset.name} (${issuedReset.email}):`}
            </p>
            <p className="text-body-sm text-amber-800">
              {isBn
                ? `মেয়াদ ১৫ মিনিট (শেষ হবে ${new Date(issuedReset.expiresAt).toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })})। এটি ব্যবহারকারীকে দিন, লগইন পেজের "পাসওয়ার্ড ভুলে গেছেন?" থেকে রিসেট করতে পারবেন।`
                : `Valid for 15 minutes (expires at ${new Date(issuedReset.expiresAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}). Share securely so they can reset from "Forgot password?".`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <code className="px-3 py-1.5 rounded bg-white border border-amber-300 font-mono text-headline-sm tracking-widest text-amber-950 select-all">
              {issuedReset.code}
            </code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(issuedReset.code);
                setCopiedCode(true);
                window.setTimeout(() => setCopiedCode(false), 1800);
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded bg-amber-900 text-white font-label text-label-sm hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              {copiedCode ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedCode ? (isBn ? 'কপি হয়েছে' : 'Copied') : isBn ? 'কপি' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIssuedReset(null)}
              aria-label="Close reset code notice"
              className="p-1.5 text-amber-900 hover:opacity-70 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-headline-sm text-light-on-surface">
            {isBn ? 'অ্যাকাউন্ট ও অ্যাক্সেস কন্ট্রোল' : 'Team Accounts & Access Control'}
          </h2>
          <p className="text-body-sm text-light-on-surface-variant">
            {isBn
              ? 'নতুন রেজিস্ট্রেশন অনুমোদন করুন, রোল পরিবর্তন করুন অথবা অ্যাক্সেস স্থগিত করুন।'
              : 'Approve new registrations, assign roles, or suspend access immediately.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>{isBn ? 'নতুন সদস্য যুক্ত করুন' : 'Add Member'}</span>
        </button>
      </div>

      {/* Inline Create Member Form */}
      {addOpen && (
        <form
          onSubmit={handleCreateMember}
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
        >
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm text-light-on-surface">
              {isBn ? 'নাম' : 'Full Name'}
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={isBn ? 'সদস্যের নাম' : 'Member name'}
              className="bg-light-surface border border-light-outline-variant rounded px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm text-light-on-surface">
              {isBn ? 'ইমেইল' : 'Email'}
            </label>
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="staff@projukti.bd"
              className="bg-light-surface border border-light-outline-variant rounded px-3 py-2 font-mono text-body-sm focus:border-light-primary focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm text-light-on-surface">
              {isBn ? 'পাসওয়ার্ড (৬+ অক্ষর)' : 'Password (6+ chars)'}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="bg-light-surface border border-light-outline-variant rounded px-3 py-2 font-mono text-body-sm focus:border-light-primary focus:outline-none"
            />
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1 flex flex-col gap-1">
              <label className="font-label text-label-sm text-light-on-surface">
                {isBn ? 'রোল' : 'Role'}
              </label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="bg-light-surface border border-light-outline-variant rounded px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
              >
                <option value="staff">{isBn ? 'স্টাফ' : 'Staff'}</option>
                <option value="manager">{isBn ? 'ম্যানেজার' : 'Manager'}</option>
                {currentUser.role === 'owner' && (
                  <option value="admin">{isBn ? 'অ্যাডমিন' : 'Admin'}</option>
                )}
              </select>
            </div>
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 rounded bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-95 disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5"
            >
              {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
              <span>{isBn ? 'যুক্ত করুন' : 'Create'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Users Table */}
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant font-label text-label-sm">
                <th className="py-3 px-4">{isBn ? 'সদস্য' : 'Member'}</th>
                <th className="py-3 px-4">{isBn ? 'রোল / অ্যাক্সেস' : 'Role'}</th>
                <th className="py-3 px-4">{isBn ? 'অবস্থা' : 'Status'}</th>
                <th className="py-3 px-4">{isBn ? 'সর্বশেষ লগইন' : 'Last Login'}</th>
                <th className="py-3 px-4 text-right">{isBn ? 'নিয়ন্ত্রণ' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-light-on-surface-variant">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-light-primary" aria-hidden="true" />
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-light-on-surface-variant text-body-md">
                    {isBn ? 'কোনো অ্যাকাউন্ট পাওয়া যায়নি।' : 'No accounts found.'}
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.id === currentUser.id;
                  const isImmutable = u.role === 'owner' || Boolean(u.envManaged);
                  const canEditAdmin = currentUser.role === 'owner' || u.role !== 'admin';
                  const canManageRow = !isSelf && !isImmutable && canEditAdmin;
                  const isBusy = busyId === u.id;

                  return (
                    <tr
                      key={u.id}
                      className="border-b border-light-outline-variant/60 last:border-b-0 hover:bg-light-surface-container-low/40 text-body-sm"
                    >
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className="font-medium text-light-on-surface">
                            {u.name}
                            {isSelf && (
                              <span className="ml-1.5 text-[11px] font-label text-light-primary">
                                ({isBn ? 'আপনি' : 'You'})
                              </span>
                            )}
                          </span>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant">
                            {u.email}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {canManageRow ? (
                          <select
                            aria-label={`Role for ${u.email}`}
                            disabled={isBusy}
                            value={u.role}
                            onChange={(e) =>
                              void updateUser(
                                u.id,
                                { role: e.target.value as UserRole },
                                isBn ? 'রোল আপডেট হয়েছে।' : 'User role updated.',
                              )
                            }
                            className="bg-light-surface border border-light-outline-variant rounded px-2.5 py-1 text-body-sm focus:border-light-primary focus:outline-none"
                          >
                            <option value="staff">{isBn ? 'স্টাফ' : 'Staff'}</option>
                            <option value="manager">{isBn ? 'ম্যানেজার' : 'Manager'}</option>
                            {currentUser.role === 'owner' && (
                              <option value="admin">{isBn ? 'অ্যাডমিন' : 'Admin'}</option>
                            )}
                          </select>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded border text-[11px] font-semibold ${ROLE_LABELS[u.role].tone}`}
                          >
                            <Shield className="w-3 h-3" aria-hidden="true" />
                            {isBn ? ROLE_LABELS[u.role].bn : ROLE_LABELS[u.role].en}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex flex-col gap-0.5">
                          <span className={`font-label text-label-sm ${STATUS_LABELS[u.status].tone}`}>
                            {isBn ? STATUS_LABELS[u.status].bn : STATUS_LABELS[u.status].en}
                          </span>
                          {u.resetRequestedAt && (
                            <span className="font-label text-[11px] text-[#B45309]">
                              {isBn ? 'রিসেট অনুরোধ' : 'Reset requested'}
                            </span>
                          )}
                          {!u.resetRequestedAt && u.hasActiveResetCode && (
                            <span className="font-label text-[11px] text-indigo-700">
                              {isBn ? 'কোড সক্রিয়' : 'Code active'}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap">
                        {u.lastLoginAt
                          ? new Date(u.lastLoginAt).toLocaleString(isBn ? 'bn-BD' : 'en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {canManageRow ? (
                            <>
                              {u.status !== 'active' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void updateUser(
                                      u.id,
                                      { status: 'active' },
                                      isBn ? 'অ্যাকাউন্ট অনুমোদন করা হয়েছে।' : 'Account approved & activated.',
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-light-secondary text-light-on-secondary font-label text-label-sm hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                                >
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{isBn ? 'অনুমোদন' : 'Approve'}</span>
                                </button>
                              )}
                              {u.status === 'active' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void updateUser(
                                      u.id,
                                      { status: 'suspended' },
                                      isBn ? 'অ্যাক্সেস স্থগিত করা হয়েছে।' : 'Account suspended.',
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant text-light-on-surface-variant font-label text-label-sm hover:border-light-error hover:text-light-error disabled:opacity-50 cursor-pointer whitespace-nowrap"
                                >
                                  <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{isBn ? 'স্থগিত' : 'Suspend'}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void generateResetCode(u)}
                                title={isBn ? 'পাসওয়ার্ড রিসেট কোড তৈরি করুন' : 'Issue password reset code'}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border font-label text-label-sm disabled:opacity-50 cursor-pointer whitespace-nowrap ${
                                  u.resetRequestedAt
                                    ? 'border-amber-500 bg-amber-50 text-amber-900 hover:bg-amber-100'
                                    : 'border-light-outline-variant text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
                                }`}
                              >
                                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{isBn ? 'রিসেট কোড' : 'Reset'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void deleteUser(u.id)}
                                aria-label={`Delete ${u.email}`}
                                className="w-8 h-8 rounded border border-light-outline-variant inline-flex items-center justify-center hover:border-light-error hover:text-light-error disabled:opacity-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </>
                          ) : (
                            <span className="text-[11px] text-light-on-surface-variant">
                              {u.envManaged
                                ? isBn
                                  ? 'ENV সুরক্ষিত'
                                  : 'Env-managed'
                                : isBn
                                  ? 'সুরক্ষিত'
                                  : 'Protected'}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role Permissions Reference */}
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col gap-3">
        <h3 className="font-headline text-headline-sm text-light-on-surface">
          {isBn ? 'রোল-ভিত্তিক অ্যাক্সেস অনুমতি' : 'Role Permission Levels'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-body-sm">
          <div className="rounded border border-light-outline-variant p-3.5 bg-light-surface">
            <p className="font-label text-label-md text-light-primary">
              {isBn ? 'মালিক / অ্যাডমিন' : 'Owner / Admin'}
            </p>
            <p className="text-light-on-surface-variant mt-1">
              {isBn
                ? 'সম্পূর্ণ নিয়ন্ত্রণ: অর্ডার, পণ্য যোগ/এডিট/ডিলিট, ক্রেতা, হিরো ব্যানার, চ্যাটবট, সেটিংস এবং টিম অ্যাক্সেস।'
                : 'Full control: orders, products CRUD, customers, hero banner, chatbot toggle, settings, and team access.'}
            </p>
          </div>
          <div className="rounded border border-light-outline-variant p-3.5 bg-light-surface">
            <p className="font-label text-label-md text-light-secondary">
              {isBn ? 'ম্যানেজার' : 'Manager'}
            </p>
            <p className="text-light-on-surface-variant mt-1">
              {isBn
                ? 'অর্ডার স্ট্যাটাস আপডেট, পণ্য যোগ/এডিট/স্টক পরিবর্তন এবং ক্রেতাদের তালিকা দেখা (ডিলিট বা সেটিংস নয়)।'
                : 'Manage order statuses, add/edit products & stock, and view customers (no deletes or site settings).'}
            </p>
          </div>
          <div className="rounded border border-light-outline-variant p-3.5 bg-light-surface">
            <p className="font-label text-label-md text-light-on-surface">
              {isBn ? 'স্টাফ' : 'Staff'}
            </p>
            <p className="text-light-on-surface-variant mt-1">
              {isBn
                ? 'ড্যাশবোর্ড ওভারভিউ ও অর্ডার স্ট্যাটাস আপডেট করতে পারবেন (পণ্য, ক্রেতা PII ও সেটিংস সীমাবদ্ধ)।'
                : 'View dashboard overview and update order statuses only (products, customer PII, and settings restricted).'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
