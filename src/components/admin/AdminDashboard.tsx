import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Edit2,
  ExternalLink,
  Eye,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  CATEGORIES,
  formatNum,
  formatPrice,
  type Lang,
  type Product,
} from '../../data/store';
import type {
  AdminDashboardPayload,
  AdminUserPublic,
  OrderRecord,
  OrderStatus,
  StoreSettings,
  UserRole,
} from '../../types/admin';
import { SmartImage } from '../SmartImage';
import { OrderDetailModal } from './OrderDetailModal';
import { ProductFormModal } from './ProductFormModal';
import { TeamAccessPanel } from './TeamAccessPanel';
import { TwoFactorCard } from './TwoFactorCard';

type AdminTab = 'overview' | 'orders' | 'products' | 'customers' | 'access' | 'settings';

const ROLE_META: Record<UserRole, { bn: string; en: string; badgeClass: string }> = {
  owner: {
    bn: 'মালিক',
    en: 'Owner',
    badgeClass: 'bg-light-primary/10 text-light-primary border-light-primary/25',
  },
  admin: {
    bn: 'অ্যাডমিন',
    en: 'Admin',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  manager: {
    bn: 'ম্যানেজার',
    en: 'Manager',
    badgeClass: 'bg-light-secondary-container/70 text-light-secondary border-light-secondary/30',
  },
  staff: {
    bn: 'স্টাফ',
    en: 'Staff',
    badgeClass: 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant',
  },
};

interface AdminDashboardProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  token: string;
  initialUser: AdminUserPublic;
  onLogout: () => void;
  onBackToStore: () => void;
  onStorefrontDataChanged: () => void;
}

const ORDER_STATUS_META: Record<
  OrderStatus,
  { bn: string; en: string; textClass: string }
> = {
  pending: { bn: 'অপেক্ষমাণ', en: 'Pending', textClass: 'text-[#B45309]' },
  confirmed: { bn: 'নিশ্চিত', en: 'Confirmed', textClass: 'text-[#0051AF]' },
  shipped: { bn: 'পাঠানো হয়েছে', en: 'Shipped', textClass: 'text-light-primary' },
  delivered: { bn: 'ডেলিভার্ড', en: 'Delivered', textClass: 'text-light-secondary' },
  cancelled: { bn: 'বাতিল', en: 'Cancelled', textClass: 'text-light-error' },
};

const PAYMENT_LABEL = {
  cod: { bn: 'COD', en: 'COD' },
  bkash: { bn: 'বিকাশ', en: 'bKash' },
  nagad: { bn: 'নগদ', en: 'Nagad' },
};

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  // Protect against spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function AdminDashboard({
  lang,
  onChangeLang,
  token,
  initialUser,
  onLogout,
  onBackToStore,
  onStorefrontDataChanged,
}: AdminDashboardProps) {
  const isBn = lang === 'bn';

  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [data, setData] = useState<AdminDashboardPayload | null>(null);
  const [currentUser, setCurrentUser] = useState<AdminUserPublic>(initialUser);

  // Orders filters
  const [orderQuery, setOrderQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);

  // Products filters
  const [productQuery, setProductQuery] = useState('');
  const [productCatFilter, setProductCatFilter] = useState('all');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Customers filter
  const [customerQuery, setCustomerQuery] = useState('');

  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const showNotice = useCallback((msg: string) => {
    setNoticeMsg(msg);
    window.setTimeout(() => setNoticeMsg(null), 2600);
  }, []);

  const fetchDashboard = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch('/api/admin/dashboard', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          onLogout();
          return;
        }
        const json = await res.json();
        if (!res.ok) {
          setErrorMsg(typeof json?.error === 'string' ? json.error : 'Failed to load dashboard');
          return;
        }
        const payload = json as AdminDashboardPayload;
        setData(payload);
        setSettingsDraft(payload.settings);
        if (payload.currentUser) {
          setCurrentUser(payload.currentUser);
        }
      } catch {
        setErrorMsg(
          isBn ? 'ড্যাশবোর্ড তথ্য লোড করা যায়নি।' : 'Could not load dashboard data.',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, onLogout, isBn],
  );

  useEffect(() => {
    fetchDashboard(false);
  }, [fetchDashboard]);

  const filteredOrders = useMemo(() => {
    if (!data) return [];
    const q = orderQuery.trim().toLowerCase();
    return data.orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (q) {
        const hay = `${o.id} ${o.customerName} ${o.phone} ${o.address}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, orderQuery, orderStatusFilter]);

  const filteredProducts = useMemo(() => {
    if (!data) return [];
    const q = productQuery.trim().toLowerCase();
    return data.products.filter((p) => {
      if (productCatFilter !== 'all' && p.category !== productCatFilter) return false;
      if (q) {
        const hay = `${p.bn.name} ${p.en.name} ${p.sku} ${p.brandTag} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, productQuery, productCatFilter]);

  const filteredCustomers = useMemo(() => {
    if (!data) return [];
    const q = customerQuery.trim().toLowerCase();
    if (!q) return data.analytics.customers;
    return data.analytics.customers.filter((c) =>
      `${c.name} ${c.phone} ${c.address}`.toLowerCase().includes(q),
    );
  }, [data, customerQuery]);

  const categoryChartData = useMemo(() => {
    if (!data) return [];
    return data.analytics.categoryBreakdown.map((item) => {
      const catObj = CATEGORIES.find((c) => c.id === item.category);
      return {
        name: catObj ? catObj[lang] : item.category,
        revenue: item.revenue,
      };
    });
  }, [data, lang]);

  async function handleOrderStatusChange(orderId: string, status: OrderStatus) {
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (!res.ok) return;
      if (activeOrder && activeOrder.id === orderId) {
        setActiveOrder({ ...activeOrder, status });
      }
      showNotice(isBn ? 'অর্ডার স্ট্যাটাস আপডেট হয়েছে।' : 'Order status updated.');
      await fetchDashboard(true);
    } catch {
      setErrorMsg(isBn ? 'স্ট্যাটাস আপডেট ব্যর্থ হয়েছে।' : 'Failed to update status.');
    }
  }

  async function handleDeleteOrder(orderId: string) {
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (!res.ok) return;
      if (activeOrder?.id === orderId) setActiveOrder(null);
      showNotice(isBn ? 'অর্ডার মুছে ফেলা হয়েছে।' : 'Order deleted.');
      await fetchDashboard(true);
    } catch {
      setErrorMsg(isBn ? 'অর্ডার মোছা যায়নি।' : 'Failed to delete order.');
    }
  }

  async function handleToggleStock(product: Product) {
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}/stock`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ inStock: !product.inStock }),
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (!res.ok) return;
      showNotice(isBn ? 'স্টক স্ট্যাটাস আপডেট হয়েছে।' : 'Stock status updated.');
      onStorefrontDataChanged();
      await fetchDashboard(true);
    } catch {
      setErrorMsg(isBn ? 'স্টক আপডেট ব্যর্থ হয়েছে।' : 'Failed to update stock.');
    }
  }

  async function handleDeleteProduct(productId: string) {
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (!res.ok) return;
      showNotice(isBn ? 'পণ্য মুছে ফেলা হয়েছে।' : 'Product removed from catalog.');
      onStorefrontDataChanged();
      await fetchDashboard(true);
    } catch {
      setErrorMsg(isBn ? 'পণ্য মোছা যায়নি।' : 'Failed to delete product.');
    }
  }

  function handleExportOrdersCsv() {
    if (!filteredOrders.length) return;
    const headers = ['Order ID', 'Date', 'Customer', 'Phone', 'Address', 'Payment', 'Status', 'Total (BDT)'];
    const rows = filteredOrders.map((o) => [
      o.id,
      o.createdAt.slice(0, 10),
      o.customerName,
      o.phone,
      o.address,
      o.paymentMethod.toUpperCase(),
      o.status,
      o.total,
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `projukti-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (!settingsDraft || savingSettings) return;
    setSavingSettings(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settingsDraft),
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(typeof json?.error === 'string' ? json.error : 'Could not save settings');
        return;
      }
      showNotice(isBn ? 'স্টোর সেটিংস সংরক্ষিত হয়েছে।' : 'Store settings saved.');
      onStorefrontDataChanged();
      await fetchDashboard(true);
    } catch {
      setErrorMsg(isBn ? 'সেটিংস সংরক্ষণ ব্যর্থ হয়েছে।' : 'Network error saving settings.');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (changingPassword) return;
    setChangingPassword(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(typeof json?.error === 'string' ? json.error : 'Could not update password');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      showNotice(isBn ? 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।' : 'Admin password updated.');
    } catch {
      setErrorMsg(isBn ? 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে।' : 'Network error updating password.');
    } finally {
      setChangingPassword(false);
    }
  }

  const isOwnerOrAdmin = currentUser.role === 'owner' || currentUser.role === 'admin';
  const canManageProducts = isOwnerOrAdmin || currentUser.role === 'manager';
  const canViewCustomers = isOwnerOrAdmin || currentUser.role === 'manager';
  const canDeleteRecords = isOwnerOrAdmin;

  const navItems = useMemo(() => {
    const items: Array<{ id: AdminTab; bn: string; en: string; icon: typeof LayoutDashboard }> = [
      { id: 'overview', bn: 'ওভারভিউ', en: 'Overview', icon: LayoutDashboard },
      { id: 'orders', bn: 'অর্ডারসমূহ', en: 'Orders', icon: ShoppingBag },
    ];
    if (canManageProducts) {
      items.push({ id: 'products', bn: 'পণ্য তালিকা', en: 'Products', icon: Package });
    }
    if (canViewCustomers) {
      items.push({ id: 'customers', bn: 'ক্রেতারা', en: 'Customers', icon: Users });
    }
    if (isOwnerOrAdmin) {
      items.push({ id: 'access', bn: 'অ্যাক্সেস ও টিম', en: 'Team & Access', icon: ShieldCheck });
    }
    items.push({
      id: 'settings',
      bn: isOwnerOrAdmin ? 'সাইট ও সেটিংস' : 'অ্যাকাউন্ট নিরাপত্তা',
      en: isOwnerOrAdmin ? 'Site & Settings' : 'Account Security',
      icon: Settings,
    });
    return items;
  }, [canManageProducts, canViewCustomers, isOwnerOrAdmin]);

  useEffect(() => {
    if (!navItems.some((item) => item.id === tab)) {
      setTab('overview');
    }
  }, [navItems, tab]);

  const activeNav = navItems.find((n) => n.id === tab) ?? navItems[0];
  const roleInfo = ROLE_META[currentUser.role];

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between bg-light-surface-container-lowest border-r border-light-outline-variant p-4 sticky top-0 h-screen">
        <div className="flex flex-col gap-6">
          <button
            type="button"
            onClick={() => setTab('overview')}
            className="flex items-start gap-2.5 text-left px-2 cursor-pointer"
          >
            <div className="w-9 h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0 mt-0.5">
              <Zap className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-headline-sm text-light-on-surface leading-none truncate">
                {isBn ? 'প্রযুক্তি অ্যাডমিন' : 'Projukti Admin'}
              </span>
              <span className="font-body text-body-sm text-light-on-surface truncate mt-1">
                {currentUser.name}
              </span>
              <span className="font-mono text-[11px] text-light-on-surface-variant truncate">
                {currentUser.email}
              </span>
              <span
                className={`mt-1.5 inline-flex w-fit items-center px-2 py-0.5 rounded border font-label text-[11px] ${roleInfo.badgeClass}`}
              >
                {isBn ? roleInfo.bn : roleInfo.en}
              </span>
            </div>
          </button>

          <nav className="flex flex-col gap-1" aria-label="Admin navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded font-label text-label-lg transition-colors duration-120 whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                    <span>{isBn ? item.bn : item.en}</span>
                  </span>
                  {item.id === 'orders' && data && data.analytics.kpis.pendingOrders > 0 && (
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        isActive ? 'text-light-on-primary' : 'text-light-primary'
                      }`}
                    >
                      {formatNum(data.analytics.kpis.pendingOrders, lang)}
                    </span>
                  )}
                  {item.id === 'access' &&
                    data &&
                    data.pendingUsersCount + (data.resetRequestsCount ?? 0) > 0 && (
                      <span
                        className={`font-mono text-mono-sm tabular-nums ${
                          isActive ? 'text-light-on-primary' : 'text-[#B45309]'
                        }`}
                      >
                        {formatNum(data.pendingUsersCount + (data.resetRequestsCount ?? 0), lang)}
                      </span>
                    )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-4">
          <button
            type="button"
            onClick={onBackToStore}
            className="flex items-center gap-2.5 px-3 py-2 rounded font-label text-label-md text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors whitespace-nowrap cursor-pointer"
          >
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            <span>{isBn ? 'লাইভ স্টোর দেখুন' : 'View Live Store'}</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-2.5 px-3 py-2 rounded font-label text-label-md text-light-error hover:bg-light-error-container/50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>{isBn ? 'লগআউট' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-light-on-surface/40 flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="w-64 max-w-[82vw] bg-light-surface-container-lowest h-full border-r border-light-outline-variant p-4 flex flex-col justify-between">
            <div className="flex flex-col gap-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col min-w-0">
                  <span className="font-headline text-headline-sm text-light-on-surface">
                    {isBn ? 'প্রযুক্তি অ্যাডমিন' : 'Projukti Admin'}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant truncate mt-0.5">
                    {currentUser.name}
                  </span>
                  <span
                    className={`mt-1 inline-flex w-fit items-center px-2 py-0.5 rounded border font-label text-[11px] ${roleInfo.badgeClass}`}
                  >
                    {isBn ? roleInfo.bn : roleInfo.en}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-9 h-9 rounded border border-light-outline-variant flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <nav className="flex flex-col gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded font-label text-label-lg whitespace-nowrap ${
                        isActive
                          ? 'bg-light-primary text-light-on-primary'
                          : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                        <span>{isBn ? item.bn : item.en}</span>
                      </span>
                      {item.id === 'access' &&
                        data &&
                        data.pendingUsersCount + (data.resetRequestsCount ?? 0) > 0 && (
                          <span
                            className={`font-mono text-mono-sm tabular-nums ${
                              isActive ? 'text-light-on-primary' : 'text-[#B45309]'
                            }`}
                          >
                            {formatNum(
                              data.pendingUsersCount + (data.resetRequestsCount ?? 0),
                              lang,
                            )}
                          </span>
                        )}
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-4">
              <button
                type="button"
                onClick={onBackToStore}
                className="flex items-center gap-2.5 px-3 py-2 rounded font-label text-label-md text-light-on-surface-variant"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                <span>{isBn ? 'লাইভ স্টোর দেখুন' : 'View Live Store'}</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="flex items-center gap-2.5 px-3 py-2 rounded font-label text-label-md text-light-error"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>{isBn ? 'লগআউট' : 'Sign Out'}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden w-9 h-9 rounded border border-light-outline-variant flex items-center justify-center shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-body-md min-w-0">
              <span className="hidden sm:inline text-light-on-surface-variant">
                {isBn ? 'অ্যাডমিন প্যানেল' : 'Admin'}
              </span>
              <span className="hidden sm:inline text-light-outline-variant">/</span>
              <h1 className="font-headline text-headline-sm text-light-on-surface truncate">
                {isBn ? activeNav.bn : activeNav.en}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              className="inline-flex items-center bg-light-surface-container-low border border-light-outline-variant rounded-full p-gutter-xs"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => onChangeLang('bn')}
                className={`px-2.5 py-0.5 rounded-full font-label text-label-sm cursor-pointer ${
                  isBn ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface-variant'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-0.5 rounded-full font-label text-label-sm cursor-pointer ${
                  !isBn ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface-variant'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => fetchDashboard(true)}
              disabled={refreshing}
              aria-label={isBn ? 'রিফ্রেশ' : 'Refresh'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md hover:border-light-primary transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{isBn ? 'রিফ্রেশ' : 'Refresh'}</span>
            </button>
          </div>
        </header>

        {/* Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1360px] w-full mx-auto flex flex-col gap-6">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 bg-light-error-container text-light-on-error-container rounded p-3 text-body-sm"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                aria-label="Dismiss error"
                className="p-1 cursor-pointer"
              >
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

          {loading || !data ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-28 rounded-md border border-light-outline-variant bg-light-surface-container-low animate-pulse"
                />
              ))}
            </div>
          ) : (
            <>
              {/* ── OVERVIEW TAB ─────────────────────────────────────────── */}
              {tab === 'overview' && (
                <div className="flex flex-col gap-6 fade-enter">
                  {/* KPI Cards */}
                  <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col gap-2">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        {isBn ? 'মোট বিক্রয় (বাতিল ব্যতীত)' : 'Total Revenue'}
                      </span>
                      <span className="font-headline text-headline-lg text-light-primary tabular-nums">
                        {formatPrice(data.analytics.kpis.totalRevenue, lang)}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        {formatNum(data.analytics.kpis.deliveredOrders, lang)}{' '}
                        {isBn ? 'টি অর্ডার ডেলিভার্ড' : 'delivered orders'}
                      </span>
                    </div>

                    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col gap-2">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        {isBn ? 'মোট অর্ডার' : 'Total Orders'}
                      </span>
                      <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                        {formatNum(data.analytics.kpis.totalOrders, lang)}
                      </span>
                      <span className="font-body text-body-sm text-[#B45309] tabular-nums">
                        {formatNum(data.analytics.kpis.pendingOrders, lang)}{' '}
                        {isBn ? 'টি অপেক্ষমাণ' : 'pending confirmation'}
                      </span>
                    </div>

                    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col gap-2">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        {isBn ? 'সক্রিয় পণ্য' : 'Catalog Products'}
                      </span>
                      <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                        {formatNum(data.analytics.kpis.totalProducts, lang)}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        {formatNum(data.analytics.kpis.inStockCount, lang)}{' '}
                        {isBn ? 'স্টকে' : 'in stock'} ·{' '}
                        {formatNum(data.analytics.kpis.outOfStockCount, lang)}{' '}
                        {isBn ? 'স্টক শেষ' : 'out of stock'}
                      </span>
                    </div>

                    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col gap-2">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        {isBn ? 'মোট ক্রেতা' : 'Customers'}
                      </span>
                      <span className="font-headline text-headline-lg text-light-secondary tabular-nums">
                        {formatNum(data.analytics.kpis.totalCustomers, lang)}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {isBn ? 'সর্বশেষ ৭ দিনের অর্ডার অনুযায়ী' : 'Aggregated from store orders'}
                      </span>
                    </div>
                  </section>

                  {/* Charts Row */}
                  <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                    <div className="xl:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col gap-4">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-headline text-headline-sm text-light-on-surface">
                          {isBn ? 'গত ৭ দিনের বিক্রয় প্রবণতা (৳)' : '7-Day Revenue Trend (৳ BDT)'}
                        </h2>
                      </div>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={data.analytics.salesSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                            <defs>
                              <linearGradient id="projuktiRevFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#9B2F00" stopOpacity={0.22} />
                                <stop offset="95%" stopColor="#9B2F00" stopOpacity={0.0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E1BFB5" vertical={false} />
                            <XAxis
                              dataKey="label"
                              tick={{ fill: '#59413A', fontSize: 12 }}
                              axisLine={{ stroke: '#E1BFB5' }}
                              tickLine={false}
                            />
                            <YAxis
                              tick={{ fill: '#59413A', fontSize: 11 }}
                              axisLine={false}
                              tickLine={false}
                              tickFormatter={(v) => `৳${Math.round(Number(v) / 1000)}k`}
                              width={52}
                            />
                            <Tooltip
                              formatter={(value) => [
                                formatPrice(Number(value || 0), lang),
                                isBn ? 'বিক্রয়' : 'Revenue',
                              ]}
                              contentStyle={{
                                backgroundColor: '#FFFFFF',
                                borderColor: '#E1BFB5',
                                borderRadius: '8px',
                                fontSize: '12px',
                              }}
                            />
                            <Area
                              type="monotone"
                              dataKey="revenue"
                              stroke="#9B2F00"
                              strokeWidth={2}
                              fillOpacity={1}
                              fill="url(#projuktiRevFill)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="xl:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col gap-4">
                      <h2 className="font-headline text-headline-sm text-light-on-surface">
                        {isBn ? 'ক্যাটাগরি অনুযায়ী বিক্রয়' : 'Revenue by Category'}
                      </h2>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={categoryChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E1BFB5" vertical={false} />
                            <XAxis
                              dataKey="name"
                              tick={{ fill: '#59413A', fontSize: 11 }}
                              axisLine={{ stroke: '#E1BFB5' }}
                              tickLine={false}
                            />
                            <YAxis
                              tick={{ fill: '#59413A', fontSize: 11 }}
                              axisLine={false}
                              tickLine={false}
                              tickFormatter={(v) => `৳${Math.round(Number(v) / 1000)}k`}
                              width={52}
                            />
                            <Tooltip
                              formatter={(value) => [
                                formatPrice(Number(value || 0), lang),
                                isBn ? 'বিক্রয়' : 'Revenue',
                              ]}
                              contentStyle={{
                                backgroundColor: '#FFFFFF',
                                borderColor: '#E1BFB5',
                                borderRadius: '8px',
                                fontSize: '12px',
                              }}
                            />
                            <Bar dataKey="revenue" fill="#006A63" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </section>

                  {/* Recent Orders + Out of Stock */}
                  <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                    <div className="xl:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
                      <div className="px-5 py-4 border-b border-light-outline-variant flex items-center justify-between gap-2">
                        <h2 className="font-headline text-headline-sm text-light-on-surface">
                          {isBn ? 'সাম্প্রতিক অর্ডারসমূহ' : 'Recent Orders'}
                        </h2>
                        <button
                          type="button"
                          onClick={() => setTab('orders')}
                          className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
                        >
                          {isBn ? 'সব দেখুন' : 'View All'}
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant font-label text-label-sm">
                              <th className="py-2.5 px-4">{isBn ? 'অর্ডার আইডি' : 'Order ID'}</th>
                              <th className="py-2.5 px-4">{isBn ? 'ক্রেতা' : 'Customer'}</th>
                              <th className="py-2.5 px-4">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                              <th className="py-2.5 px-4 text-right">{isBn ? 'মোট' : 'Total'}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.orders.slice(0, 5).map((order) => (
                              <tr
                                key={order.id}
                                onClick={() => setActiveOrder(order)}
                                className="border-b border-light-outline-variant/60 last:border-b-0 hover:bg-light-surface-container-low/60 cursor-pointer text-body-sm"
                              >
                                <td className="py-3 px-4 font-mono text-mono-sm text-light-on-surface whitespace-nowrap">
                                  #{order.id}
                                </td>
                                <td className="py-3 px-4 text-light-on-surface">
                                  {order.customerName}
                                </td>
                                <td
                                  className={`py-3 px-4 font-label text-label-sm whitespace-nowrap ${ORDER_STATUS_META[order.status].textClass}`}
                                >
                                  {ORDER_STATUS_META[order.status][lang]}
                                </td>
                                <td className="py-3 px-4 text-right font-headline text-label-md text-light-on-surface tabular-nums whitespace-nowrap">
                                  {formatPrice(order.total, lang)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="xl:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 flex flex-col gap-4">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-headline text-headline-sm text-light-on-surface">
                          {isBn ? 'স্টক সতর্কতা' : 'Inventory Alerts'}
                        </h2>
                        {canManageProducts && (
                          <button
                            type="button"
                            onClick={() => setTab('products')}
                            className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
                          >
                            {isBn ? 'পরিচালনা' : 'Manage'}
                          </button>
                        )}
                      </div>
                      {data.products.filter((p) => !p.inStock).length === 0 ? (
                        <p className="font-body text-body-sm text-light-secondary">
                          {isBn ? 'সব পণ্য বর্তমানে স্টকে আছে।' : 'All catalog products are currently in stock.'}
                        </p>
                      ) : (
                        <div className="flex flex-col gap-3">
                          {data.products
                            .filter((p) => !p.inStock)
                            .map((prod) => (
                              <div
                                key={prod.id}
                                className="flex items-center justify-between gap-3 border-b border-light-outline-variant/60 pb-3 last:border-b-0 last:pb-0"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <SmartImage
                                    src={prod.img}
                                    fallbackSrc={prod.fallbackImg}
                                    alt={prod[lang].name}
                                    className="w-10 h-10 rounded border border-light-outline-variant object-cover shrink-0 bg-light-surface-container-low"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-headline text-label-md text-light-on-surface truncate">
                                      {prod[lang].mobileName}
                                    </p>
                                    <p className="font-body text-body-sm text-light-error">
                                      {isBn ? 'স্টক শেষ' : 'Out of Stock'}
                                    </p>
                                  </div>
                                </div>
                                {canManageProducts && (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleStock(prod)}
                                    className="px-2.5 py-1 rounded border border-light-outline-variant font-label text-label-sm hover:border-light-secondary hover:text-light-secondary whitespace-nowrap cursor-pointer"
                                  >
                                    {isBn ? 'স্টক চালু' : 'Restock'}
                                  </button>
                                )}
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  </section>
                </div>
              )}

              {/* ── ORDERS TAB ───────────────────────────────────────────── */}
              {tab === 'orders' && (
                <div className="flex flex-col gap-4 fade-enter">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                      <div className="relative flex-1 max-w-sm">
                        <Search
                          className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={orderQuery}
                          onChange={(e) => setOrderQuery(e.target.value)}
                          placeholder={isBn ? 'অর্ডার আইডি, নাম বা ফোন...' : 'Search ID, customer, phone...'}
                          className="w-full bg-light-surface-container-lowest border border-light-outline-variant rounded pl-9 pr-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                        />
                      </div>

                      <select
                        value={orderStatusFilter}
                        onChange={(e) => setOrderStatusFilter(e.target.value as 'all' | OrderStatus)}
                        className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                      >
                        <option value="all">{isBn ? 'সব স্ট্যাটাস' : 'All Statuses'}</option>
                        {(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map(
                          (st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_META[st][lang]}
                            </option>
                          ),
                        )}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={handleExportOrdersCsv}
                      disabled={filteredOrders.length === 0}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md hover:border-light-primary disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>{isBn ? 'CSV ডাউনলোড' : 'Export CSV'}</span>
                    </button>
                  </div>

                  <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant font-label text-label-sm">
                            <th className="py-3 px-4">{isBn ? 'অর্ডার' : 'Order'}</th>
                            <th className="py-3 px-4">{isBn ? 'ক্রেতা ও ঠিকানা' : 'Customer'}</th>
                            <th className="py-3 px-4">{isBn ? 'পেমেন্ট' : 'Payment'}</th>
                            <th className="py-3 px-4">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                            <th className="py-3 px-4 text-right">{isBn ? 'মোট' : 'Total'}</th>
                            <th className="py-3 px-4 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredOrders.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-10 text-center text-light-on-surface-variant text-body-md">
                                {isBn ? 'কোনো অর্ডার পাওয়া যায়নি।' : 'No matching orders found.'}
                              </td>
                            </tr>
                          ) : (
                            filteredOrders.map((order) => (
                              <tr
                                key={order.id}
                                className="border-b border-light-outline-variant/60 last:border-b-0 hover:bg-light-surface-container-low/40 text-body-sm"
                              >
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <p className="font-mono text-mono-sm text-light-on-surface">
                                    #{order.id}
                                  </p>
                                  <p className="text-light-on-surface-variant text-[12px]">
                                    {new Date(order.createdAt).toLocaleDateString(
                                      isBn ? 'bn-BD' : 'en-US',
                                    )}
                                  </p>
                                </td>
                                <td className="py-3 px-4 min-w-[200px]">
                                  <p className="font-medium text-light-on-surface">
                                    {order.customerName}
                                  </p>
                                  <p className="font-mono text-[12px] text-light-on-surface-variant">
                                    {order.phone}
                                  </p>
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap text-light-on-surface-variant">
                                  {PAYMENT_LABEL[order.paymentMethod][lang]}
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <select
                                    aria-label={`Status for order ${order.id}`}
                                    value={order.status}
                                    onChange={(e) =>
                                      handleOrderStatusChange(
                                        order.id,
                                        e.target.value as OrderStatus,
                                      )
                                    }
                                    className={`bg-light-surface-container-lowest border border-light-outline-variant rounded px-2 py-1 font-label text-label-sm focus:border-light-primary focus:outline-none ${ORDER_STATUS_META[order.status].textClass}`}
                                  >
                                    {(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map(
                                      (st) => (
                                        <option key={st} value={st} className="text-light-on-surface">
                                          {ORDER_STATUS_META[st][lang]}
                                        </option>
                                      ),
                                    )}
                                  </select>
                                </td>
                                <td className="py-3 px-4 text-right font-headline text-label-md text-light-primary tabular-nums whitespace-nowrap">
                                  {formatPrice(order.total, lang)}
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setActiveOrder(order)}
                                      aria-label="View invoice"
                                      className="w-8 h-8 rounded border border-light-outline-variant inline-flex items-center justify-center hover:border-light-primary hover:text-light-primary cursor-pointer"
                                    >
                                      <Eye className="w-4 h-4" aria-hidden="true" />
                                    </button>
                                    {canDeleteRecords && (
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteOrder(order.id)}
                                        aria-label="Delete order"
                                        className="w-8 h-8 rounded border border-light-outline-variant inline-flex items-center justify-center hover:border-light-error hover:text-light-error cursor-pointer"
                                      >
                                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ── PRODUCTS TAB ─────────────────────────────────────────── */}
              {tab === 'products' && canManageProducts && (
                <div className="flex flex-col gap-4 fade-enter">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                      <div className="relative flex-1 max-w-sm">
                        <Search
                          className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={productQuery}
                          onChange={(e) => setProductQuery(e.target.value)}
                          placeholder={isBn ? 'পণ্যের নাম বা SKU খুঁজুন...' : 'Search name or SKU...'}
                          className="w-full bg-light-surface-container-lowest border border-light-outline-variant rounded pl-9 pr-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                        />
                      </div>

                      <select
                        value={productCatFilter}
                        onChange={(e) => setProductCatFilter(e.target.value)}
                        className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat[lang]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(null);
                        setProductModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>{isBn ? 'নতুন পণ্য যোগ করুন' : 'Add Product'}</span>
                    </button>
                  </div>

                  <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant font-label text-label-sm">
                            <th className="py-3 px-4">{isBn ? 'পণ্য' : 'Product'}</th>
                            <th className="py-3 px-4">{isBn ? 'SKU' : 'SKU'}</th>
                            <th className="py-3 px-4">{isBn ? 'ক্যাটাগরি' : 'Category'}</th>
                            <th className="py-3 px-4 text-right">{isBn ? 'মূল্য' : 'Price'}</th>
                            <th className="py-3 px-4">{isBn ? 'স্টক' : 'Availability'}</th>
                            <th className="py-3 px-4 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredProducts.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-10 text-center text-light-on-surface-variant text-body-md">
                                {isBn ? 'কোনো পণ্য পাওয়া যায়নি।' : 'No matching products found.'}
                              </td>
                            </tr>
                          ) : (
                            filteredProducts.map((product) => {
                              const catObj = CATEGORIES.find((c) => c.id === product.category);
                              return (
                                <tr
                                  key={product.id}
                                  className="border-b border-light-outline-variant/60 last:border-b-0 hover:bg-light-surface-container-low/40 text-body-sm"
                                >
                                  <td className="py-3 px-4 min-w-[220px]">
                                    <div className="flex items-center gap-3">
                                      <SmartImage
                                        src={product.img}
                                        fallbackSrc={product.fallbackImg}
                                        alt={product[lang].name}
                                        className="w-11 h-11 rounded border border-light-outline-variant object-cover shrink-0 bg-light-surface-container-low"
                                      />
                                      <div className="min-w-0">
                                        <p className="font-headline text-label-md text-light-on-surface truncate">
                                          {product[lang].name}
                                        </p>
                                        <p className="text-[12px] text-light-on-surface-variant truncate">
                                          {product.brandTag}
                                        </p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3 px-4 font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap">
                                    {product.sku}
                                  </td>
                                  <td className="py-3 px-4 whitespace-nowrap text-light-on-surface-variant">
                                    {catObj ? catObj[lang] : product.category}
                                  </td>
                                  <td className="py-3 px-4 text-right font-headline text-label-md text-light-primary tabular-nums whitespace-nowrap">
                                    {formatPrice(product.price, lang)}
                                  </td>
                                  <td className="py-3 px-4 whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleStock(product)}
                                      className={`px-2.5 py-1 rounded border font-label text-label-sm transition-colors cursor-pointer ${
                                        product.inStock
                                          ? 'border-light-secondary/40 text-light-secondary bg-light-secondary-container/40 hover:bg-light-secondary-container/70'
                                          : 'border-light-error/40 text-light-error bg-light-error-container/40 hover:bg-light-error-container/70'
                                      }`}
                                    >
                                      {product.inStock
                                        ? isBn
                                          ? 'স্টকে আছে'
                                          : 'In Stock'
                                        : isBn
                                          ? 'স্টক শেষ'
                                          : 'Out of Stock'}
                                    </button>
                                  </td>
                                  <td className="py-3 px-4 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingProduct(product);
                                          setProductModalOpen(true);
                                        }}
                                        aria-label="Edit product"
                                        className="w-8 h-8 rounded border border-light-outline-variant inline-flex items-center justify-center hover:border-light-primary hover:text-light-primary cursor-pointer"
                                      >
                                        <Edit2 className="w-4 h-4" aria-hidden="true" />
                                      </button>
                                      {canDeleteRecords && (
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteProduct(product.id)}
                                          aria-label="Delete product"
                                          className="w-8 h-8 rounded border border-light-outline-variant inline-flex items-center justify-center hover:border-light-error hover:text-light-error cursor-pointer"
                                        >
                                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                                        </button>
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
                </div>
              )}

              {/* ── CUSTOMERS TAB ────────────────────────────────────────── */}
              {tab === 'customers' && canViewCustomers && (
                <div className="flex flex-col gap-4 fade-enter">
                  <div className="relative max-w-sm">
                    <Search
                      className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={customerQuery}
                      onChange={(e) => setCustomerQuery(e.target.value)}
                      placeholder={isBn ? 'ক্রেতার নাম বা ফোন খুঁজুন...' : 'Search name, phone, address...'}
                      className="w-full bg-light-surface-container-lowest border border-light-outline-variant rounded pl-9 pr-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    />
                  </div>

                  <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant font-label text-label-sm">
                            <th className="py-3 px-4">{isBn ? 'ক্রেতা' : 'Customer'}</th>
                            <th className="py-3 px-4">{isBn ? 'ফোন নম্বর' : 'Phone'}</th>
                            <th className="py-3 px-4">{isBn ? 'ঠিকানা' : 'Address'}</th>
                            <th className="py-3 px-4 text-right">{isBn ? 'অর্ডার সংখ্যা' : 'Orders'}</th>
                            <th className="py-3 px-4 text-right">{isBn ? 'মোট খরচ' : 'Total Spent'}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredCustomers.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-10 text-center text-light-on-surface-variant text-body-md">
                                {isBn ? 'কোনো ক্রেতার তথ্য পাওয়া যায়নি।' : 'No customers found.'}
                              </td>
                            </tr>
                          ) : (
                            filteredCustomers.map((cust) => (
                              <tr
                                key={cust.phone}
                                className="border-b border-light-outline-variant/60 last:border-b-0 hover:bg-light-surface-container-low/40 text-body-sm"
                              >
                                <td className="py-3 px-4 font-medium text-light-on-surface whitespace-nowrap">
                                  {cust.name}
                                </td>
                                <td className="py-3 px-4 font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap">
                                  {cust.phone}
                                </td>
                                <td className="py-3 px-4 text-light-on-surface-variant min-w-[200px]">
                                  {cust.address}
                                </td>
                                <td className="py-3 px-4 text-right font-mono text-mono-sm tabular-nums whitespace-nowrap">
                                  {formatNum(cust.totalOrders, lang)}
                                </td>
                                <td className="py-3 px-4 text-right font-headline text-label-md text-light-primary tabular-nums whitespace-nowrap">
                                  {formatPrice(cust.totalSpent, lang)}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ── TEAM & ACCESS TAB ────────────────────────────────────── */}
              {tab === 'access' && isOwnerOrAdmin && (
                <TeamAccessPanel
                  lang={lang}
                  token={token}
                  currentUser={currentUser}
                  onUnauthorized={onLogout}
                  onUsersChanged={() => {
                    void fetchDashboard(true);
                  }}
                />
              )}

              {/* ── SETTINGS & WEBSITE CONTROL TAB ───────────────────────── */}
              {tab === 'settings' && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 fade-enter">
                  {isOwnerOrAdmin && settingsDraft && (
                    <form
                      onSubmit={handleSaveSettings}
                      className="xl:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 sm:p-6 flex flex-col gap-5"
                    >
                      <div className="border-b border-light-outline-variant pb-3">
                        <h2 className="font-headline text-headline-sm text-light-on-surface">
                          {isBn ? 'সম্পূর্ণ ওয়েবসাইট ও স্টোরফ্রন্ট কন্ট্রোল' : 'Website Content & Store Settings'}
                        </h2>
                        <p className="text-body-sm text-light-on-surface-variant mt-0.5">
                          {isBn
                            ? 'এখান থেকে পরিবর্তন করলে লাইভ ওয়েবসাইটে সাথে সাথে আপডেট হবে।'
                            : 'Changes saved here update the live storefront immediately.'}
                        </p>
                      </div>

                      {/* Announcement Bar */}
                      <div className="flex flex-col gap-3">
                        <h3 className="font-label text-label-md text-light-primary">
                          {isBn ? '১. উপরের অ্যানাউন্সমেন্ট বার' : '1. Top Announcement Bar'}
                        </h3>
                        <div className="grid grid-cols-1 gap-3">
                          <div className="flex flex-col gap-1">
                            <label className="font-label text-label-sm text-light-on-surface">
                              {isBn ? 'বাংলা বার্তা' : 'Bangla Text'}
                            </label>
                            <input
                              type="text"
                              required
                              value={settingsDraft.promoBarBn}
                              onChange={(e) =>
                                setSettingsDraft({ ...settingsDraft, promoBarBn: e.target.value })
                              }
                              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="font-label text-label-sm text-light-on-surface">
                              {isBn ? 'English বার্তা' : 'English Text'}
                            </label>
                            <input
                              type="text"
                              required
                              value={settingsDraft.promoBarEn}
                              onChange={(e) =>
                                setSettingsDraft({ ...settingsDraft, promoBarEn: e.target.value })
                              }
                              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Hero Banner Section */}
                      <div className="flex flex-col gap-3 border-t border-light-outline-variant pt-4">
                        <h3 className="font-label text-label-md text-light-primary">
                          {isBn ? '২. হোমপেজ হিরো ব্যানার ও লেখা' : '2. Homepage Hero Banner & Copy'}
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <label className="font-label text-label-sm text-light-on-surface">
                              {isBn ? 'ব্যাজ (বাংলা)' : 'Hero Badge (Bangla)'}
                            </label>
                            <input
                              type="text"
                              required
                              value={settingsDraft.heroBadgeBn}
                              onChange={(e) =>
                                setSettingsDraft({ ...settingsDraft, heroBadgeBn: e.target.value })
                              }
                              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="font-label text-label-sm text-light-on-surface">
                              {isBn ? 'ব্যাজ (English)' : 'Hero Badge (English)'}
                            </label>
                            <input
                              type="text"
                              required
                              value={settingsDraft.heroBadgeEn}
                              onChange={(e) =>
                                setSettingsDraft({ ...settingsDraft, heroBadgeEn: e.target.value })
                              }
                              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <label className="font-label text-label-sm text-light-on-surface">
                              {isBn ? 'মূল শিরোনাম (বাংলা)' : 'Hero Headline (Bangla)'}
                            </label>
                            <input
                              type="text"
                              required
                              value={settingsDraft.heroTitleBn}
                              onChange={(e) =>
                                setSettingsDraft({ ...settingsDraft, heroTitleBn: e.target.value })
                              }
                              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="font-label text-label-sm text-light-on-surface">
                              {isBn ? 'মূল শিরোনাম (English)' : 'Hero Headline (English)'}
                            </label>
                            <input
                              type="text"
                              required
                              value={settingsDraft.heroTitleEn}
                              onChange={(e) =>
                                setSettingsDraft({ ...settingsDraft, heroTitleEn: e.target.value })
                              }
                              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <label className="font-label text-label-sm text-light-on-surface">
                              {isBn ? 'বিবরণ (বাংলা)' : 'Hero Description (Bangla)'}
                            </label>
                            <textarea
                              rows={3}
                              required
                              value={settingsDraft.heroDescBn}
                              onChange={(e) =>
                                setSettingsDraft({ ...settingsDraft, heroDescBn: e.target.value })
                              }
                              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="font-label text-label-sm text-light-on-surface">
                              {isBn ? 'বিবরণ (English)' : 'Hero Description (English)'}
                            </label>
                            <textarea
                              rows={3}
                              required
                              value={settingsDraft.heroDescEn}
                              onChange={(e) =>
                                setSettingsDraft({ ...settingsDraft, heroDescEn: e.target.value })
                              }
                              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col gap-2">
                          <label className="font-label text-label-sm text-light-on-surface">
                            {isBn ? 'হিরো ব্যানার ছবির লিংক (URL)' : 'Hero Banner Image URL'}
                          </label>
                          <input
                            type="text"
                            required
                            value={settingsDraft.heroImage}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, heroImage: e.target.value })
                            }
                            placeholder="https://..."
                            className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 font-mono text-body-sm focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                          />
                          {settingsDraft.heroImage && (
                            <SmartImage
                              src={settingsDraft.heroImage}
                              alt="Hero banner preview"
                              className="w-full h-36 object-cover rounded border border-light-outline-variant bg-light-surface-container-low"
                            />
                          )}
                        </div>
                      </div>

                      {/* Contact & Delivery */}
                      <div className="flex flex-col gap-3 border-t border-light-outline-variant pt-4">
                        <h3 className="font-label text-label-md text-light-primary">
                          {isBn ? '৩. যোগাযোগ, ডেলিভারি ও সাপোর্ট' : '3. Contact, Delivery & Support'}
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <label className="font-label text-label-sm text-light-on-surface">
                              {isBn ? 'হটলাইন নম্বর' : 'Hotline Number'}
                            </label>
                            <input
                              type="text"
                              required
                              value={settingsDraft.hotline}
                              onChange={(e) =>
                                setSettingsDraft({ ...settingsDraft, hotline: e.target.value })
                              }
                              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 font-mono text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="font-label text-label-sm text-light-on-surface">
                              {isBn ? 'ডেলিভারি চার্জ (৳ BDT)' : 'Delivery Fee (৳ BDT)'}
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={5000}
                              required
                              value={settingsDraft.deliveryFee}
                              onChange={(e) =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  deliveryFee: Number(e.target.value),
                                })
                              }
                              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 font-mono tabular-nums text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="font-label text-label-sm text-light-on-surface">
                            {isBn ? 'সাপোর্ট ইমেইল' : 'Support Email'}
                          </label>
                          <input
                            type="email"
                            required
                            value={settingsDraft.supportEmail}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })
                            }
                            className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 font-mono text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <label className="font-label text-label-sm text-light-on-surface">
                              {isBn ? 'ঠিকানা (বাংলা)' : 'Address (Bangla)'}
                            </label>
                            <input
                              type="text"
                              required
                              value={settingsDraft.storeAddressBn}
                              onChange={(e) =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  storeAddressBn: e.target.value,
                                })
                              }
                              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="font-label text-label-sm text-light-on-surface">
                              {isBn ? 'ঠিকানা (English)' : 'Address (English)'}
                            </label>
                            <input
                              type="text"
                              required
                              value={settingsDraft.storeAddressEn}
                              onChange={(e) =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  storeAddressEn: e.target.value,
                                })
                              }
                              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                            />
                          </div>
                        </div>

                        {/* Chatbot Toggle */}
                        <label className="flex items-center justify-between gap-4 rounded border border-light-outline-variant bg-light-surface-container-low p-3.5 cursor-pointer mt-1">
                          <div>
                            <p className="font-label text-label-md text-light-on-surface">
                              {isBn ? 'অটো রিপ্লাই সাপোর্ট চ্যাটবট' : 'Auto-Reply Support Chatbot'}
                            </p>
                            <p className="text-body-sm text-light-on-surface-variant">
                              {isBn
                                ? 'চালু থাকলে কাস্টমাররা পণ্য ও অর্ডারের তথ্য সরাসরি চ্যাটে জানতে পারবে।'
                                : 'When enabled, customers can ask about products and track orders live.'}
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={settingsDraft.chatbotEnabled}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                chatbotEnabled: e.target.checked,
                              })
                            }
                            className="w-5 h-5 accent-light-primary shrink-0 cursor-pointer"
                          />
                        </label>
                      </div>

                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={savingSettings}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
                        >
                          {savingSettings && (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          )}
                          <span>{isBn ? 'সব পরিবর্তন সংরক্ষণ করুন' : 'Save Website Settings'}</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Account Security Card */}
                  <div
                    className={`${
                      isOwnerOrAdmin ? 'xl:col-span-5' : 'xl:col-span-6'
                    } bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 sm:p-6 flex flex-col gap-4 h-fit`}
                  >
                    <h2 className="font-headline text-headline-sm text-light-on-surface border-b border-light-outline-variant pb-3">
                      {isBn ? 'অ্যাকাউন্ট নিরাপত্তা' : 'Account Security'}
                    </h2>
                    <div className="text-body-sm flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-light-on-surface-variant">
                          {isBn ? 'নাম:' : 'Name:'}
                        </span>
                        <span className="text-light-on-surface font-medium">{currentUser.name}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-light-on-surface-variant">
                          {isBn ? 'ইমেইল:' : 'Email:'}
                        </span>
                        <span className="font-mono text-light-on-surface font-medium">
                          {currentUser.email}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-light-on-surface-variant">
                          {isBn ? 'রোল:' : 'Role:'}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded border font-label text-[11px] ${roleInfo.badgeClass}`}
                        >
                          {isBn ? roleInfo.bn : roleInfo.en}
                        </span>
                      </div>
                    </div>

                    {currentUser.envManaged ? (
                      <p className="text-body-sm text-light-on-surface-variant bg-light-surface-container-low rounded p-3">
                        {isBn
                          ? 'পাসওয়ার্ড এনভায়রনমেন্ট সেটিংস (ADMIN_PASSWORD) থেকে পরিচালিত হচ্ছে। পরিবর্তন করতে Settings → Secrets আপডেট করুন।'
                          : 'Password is managed via ADMIN_PASSWORD in Settings → Secrets.'}
                      </p>
                    ) : (
                      <form onSubmit={handleChangePassword} className="flex flex-col gap-3">
                        <div className="flex flex-col gap-1">
                          <label className="font-label text-label-md text-light-on-surface">
                            {isBn ? 'বর্তমান পাসওয়ার্ড' : 'Current Password'}
                          </label>
                          <input
                            type="password"
                            required
                            minLength={6}
                            autoComplete="current-password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 font-mono text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="font-label text-label-md text-light-on-surface">
                            {isBn ? 'নতুন পাসওয়ার্ড' : 'New Password'}
                          </label>
                          <input
                            type="password"
                            required
                            minLength={6}
                            autoComplete="new-password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 font-mono text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={changingPassword}
                          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded border border-light-primary text-light-primary font-label text-label-md hover:bg-light-primary hover:text-light-on-primary transition-colors disabled:opacity-60 cursor-pointer"
                        >
                          {changingPassword && (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          )}
                          <span>{isBn ? 'পাসওয়ার্ড পরিবর্তন করুন' : 'Update Password'}</span>
                        </button>
                      </form>
                    )}

                    <TwoFactorCard
                      lang={lang}
                      token={token}
                      currentUser={currentUser}
                      onUserUpdated={setCurrentUser}
                      onUnauthorized={onLogout}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Modals */}
      <ProductFormModal
        open={productModalOpen}
        lang={lang}
        product={editingProduct}
        token={token}
        onClose={() => setProductModalOpen(false)}
        onSaved={(_prod, isNew) => {
          showNotice(
            isNew
              ? isBn
                ? 'নতুন পণ্য যোগ হয়েছে।'
                : 'New product added to catalog.'
              : isBn
                ? 'পণ্য আপডেট হয়েছে।'
                : 'Product updated successfully.',
          );
          onStorefrontDataChanged();
          fetchDashboard(true);
        }}
      />

      <OrderDetailModal
        order={activeOrder}
        lang={lang}
        onClose={() => setActiveOrder(null)}
        onChangeStatus={handleOrderStatusChange}
      />
    </div>
  );
}
