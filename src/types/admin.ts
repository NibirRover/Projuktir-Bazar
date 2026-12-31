import type { Product } from '../data/store';

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentMethod = 'cod' | 'bkash' | 'nagad';
export type UserRole = 'owner' | 'admin' | 'manager' | 'staff';
export type AccountStatus = 'active' | 'pending' | 'suspended';

export interface OrderItem {
  productId: string;
  productNameBn: string;
  productNameEn: string;
  colorId: string;
  colorLabelBn: string;
  colorLabelEn: string;
  unitPrice: number;
  qty: number;
  img: string;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  phone: string;
  address: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
}

export interface StoreSettings {
  promoBarBn: string;
  promoBarEn: string;
  hotline: string;
  deliveryFee: number;
  supportEmail: string;
  storeAddressBn: string;
  storeAddressEn: string;
  heroBadgeBn: string;
  heroBadgeEn: string;
  heroTitleBn: string;
  heroTitleEn: string;
  heroDescBn: string;
  heroDescEn: string;
  heroImage: string;
  chatbotEnabled: boolean;
}

export interface CustomerSummary {
  phone: string;
  name: string;
  address: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt: string;
}

export interface AdminUserPublic {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  envManaged?: boolean;
  resetRequestedAt?: string;
  hasActiveResetCode?: boolean;
  totpEnabled?: boolean;
  recoveryCodesRemaining?: number;
}

export interface AdminAnalytics {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    totalProducts: number;
    inStockCount: number;
    outOfStockCount: number;
    totalCustomers: number;
  };
  salesSeries: Array<{
    dateKey: string;
    label: string;
    revenue: number;
    orders: number;
  }>;
  categoryBreakdown: Array<{
    category: string;
    revenue: number;
  }>;
  customers: CustomerSummary[];
}

export interface AdminDashboardPayload {
  products: Product[];
  orders: OrderRecord[];
  settings: StoreSettings;
  analytics: AdminAnalytics;
  currentUser: AdminUserPublic;
  pendingUsersCount: number;
  resetRequestsCount: number;
}

export interface AuthStatus {
  setupRequired: boolean;
  envManaged: boolean;
  authenticated: boolean;
  userId: string | null;
  name: string | null;
  email: string | null;
  role: UserRole | null;
}
