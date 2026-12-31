import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { Lang } from '../../data/store';
import type { AdminUserPublic, AuthStatus } from '../../types/admin';
import { AdminAuthView } from './AdminAuthView';
import { AdminDashboard } from './AdminDashboard';

interface AdminPortalProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  onBackToStore: () => void;
  onStorefrontDataChanged: () => void;
}

export function AdminPortal({
  lang,
  onChangeLang,
  onBackToStore,
  onStorefrontDataChanged,
}: AdminPortalProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    setupRequired: false,
    envManaged: false,
    authenticated: false,
    userId: null,
    name: null,
    email: null,
    role: null,
  });
  // Keep session Bearer token strictly in React memory (never localStorage/sessionStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AdminUserPublic | null>(null);

  const checkStatus = useCallback(async (token?: string | null) => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/admin/auth/status', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (res.ok) {
        const json = (await res.json()) as AuthStatus;
        setAuthStatus(json);
      }
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    checkStatus(null);
  }, [checkStatus]);

  const handleAuthenticated = useCallback((token: string, user: AdminUserPublic) => {
    setSessionToken(token);
    setCurrentUser(user);
    setAuthStatus((prev) => ({
      ...prev,
      setupRequired: false,
      authenticated: true,
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    }));
  }, []);

  const handleLogout = useCallback(async () => {
    const current = sessionToken;
    setSessionToken(null);
    setCurrentUser(null);
    setAuthStatus((prev) => ({
      ...prev,
      authenticated: false,
      userId: null,
      name: null,
      email: null,
      role: null,
    }));
    if (current) {
      try {
        await fetch('/api/admin/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${current}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
  }, [sessionToken]);

  if (statusLoading) {
    return (
      <div className="min-h-screen bg-light-surface flex items-center justify-center p-6">
        <div className="flex items-center gap-2.5 text-light-on-surface-variant font-label text-label-lg">
          <Loader2 className="w-5 h-5 animate-spin text-light-primary" aria-hidden="true" />
          <span>{lang === 'bn' ? 'অ্যাডমিন প্যানেল লোড হচ্ছে...' : 'Loading Admin Panel...'}</span>
        </div>
      </div>
    );
  }

  if (!sessionToken || !currentUser) {
    return (
      <AdminAuthView
        lang={lang}
        onChangeLang={onChangeLang}
        setupRequired={authStatus.setupRequired}
        envManaged={authStatus.envManaged}
        onAuthenticated={handleAuthenticated}
        onBackToStore={onBackToStore}
      />
    );
  }

  return (
    <AdminDashboard
      lang={lang}
      onChangeLang={onChangeLang}
      token={sessionToken}
      initialUser={currentUser}
      onLogout={handleLogout}
      onBackToStore={onBackToStore}
      onStorefrontDataChanged={onStorefrontDataChanged}
    />
  );
}
