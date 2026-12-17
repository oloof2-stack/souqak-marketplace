import type {
  AdminDashboardStats,
  AdminRole,
  AuditLog,
  Category,
  Coupon,
  CouponValidation,
  NotificationItem,
  Order,
  OrderDetail,
  OrderStatus,
  PaymentMethod,
  Product,
  RewardSummary,
  Seller,
  SellerStatus,
  UserProfile,
  Wallet,
  WalletTransaction,
} from './types';

if (process.env.NEXT_PUBLIC_SOUQAK_MODE === 'test' &&
    !/^http:\/\/(localhost|127\.0\.0\.1):3002\/?$/.test(process.env.NEXT_PUBLIC_API_URL ?? '')) {
  throw new Error('SECURITY: test storefront requires local API');
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') ||
  'http://localhost:3001';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  options: {
    method?: string;
    token?: string | null;
    body?: unknown;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: 'no-store',
  });

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    const message =
      (data as { message?: string | string[] } | null)?.message ??
      `Request failed (${res.status})`;
    throw new ApiError(
      Array.isArray(message) ? message.join('، ') : String(message),
      res.status,
    );
  }

  return data as T;
}

export const api = {
  health: () =>
    request<{ status: string; database: string; timestamp: string }>('/health'),

  auth: {
    register: (email: string, password: string) =>
      request<{
        user: { id: string; email?: string } | null;
        session: { access_token: string } | null;
      }>('/auth/register', {
        method: 'POST',
        body: { email, password },
      }),
    login: (email: string, password: string) =>
      request<{
        user: { id: string; email?: string } | null;
        session: { access_token: string } | null;
      }>('/auth/login', {
        method: 'POST',
        body: { email, password },
      }),
    resetPassword: (token: string, password: string) =>
      request<{ message: string }>('/auth/reset-password', { method: 'POST', token, body: { password } }),
    forgotPassword: (email: string) =>
      request<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: { email },
      }),
  },

  profiles: {
    getMe: (token: string) => request<UserProfile>('/profiles/me', { token }),
    updateMe: (
      token: string,
      payload: { fullName?: string; phone?: string },
    ) =>
      request<UserProfile>('/profiles/me', {
        method: 'PATCH',
        token,
        body: payload,
      }),
  },

  categories: {
    list: (includeInactive = false) =>
      request<Category[]>(
        `/categories${includeInactive ? '?includeInactive=true' : ''}`,
      ),
    create: (
      token: string,
      payload: { nameAr: string; nameEn?: string; slug: string; parentId?: string | null },
    ) =>
      request<Category>('/categories', {
        method: 'POST',
        token,
        body: payload,
      }),
    update: (
      token: string,
      id: string,
      payload: { nameAr?: string; nameEn?: string; isActive?: boolean; parentId?: string | null },
    ) =>
      request<Category>(`/categories/${id}`, {
        method: 'PATCH',
        token,
        body: payload,
      }),
  },

  sellers: {
    listPublic: () =>
      request<{ items: Seller[] }>('/sellers?limit=50').then((r) => r.items),
    apply: (token: string, storeName: string) =>
      request<Seller>('/sellers/apply', {
        method: 'POST',
        token,
        body: { storeName },
      }),
    getMine: (token: string) => request<Seller>('/sellers/me', { token }),
    updateMine: (token: string, storeName: string) =>
      request<Seller>('/sellers/me', {
        method: 'PATCH',
        token,
        body: { storeName },
      }),
    getMyProducts: (token: string) =>
      request<{ seller: Seller; items: Product[] }>('/sellers/me/products?limit=100', {
        token,
      }),
  },

  products: {
    list: (params: {
      q?: string;
      categorySlug?: string;
      sellerId?: string;
      sort?: string;
    }) => {
      const qs = new URLSearchParams();
      if (params.q) qs.set('q', params.q);
      if (params.categorySlug) qs.set('categorySlug', params.categorySlug);
      if (params.sellerId) qs.set('sellerId', params.sellerId);
      if (params.sort) qs.set('sort', params.sort);
      qs.set('limit', '60');
      return request<{ items: Product[] }>(`/products?${qs.toString()}`);
    },
    create: (
      token: string,
      payload: {
        nameAr: string;
        nameEn?: string;
        description?: string;
        categoryId?: string;
        price: number;
        stock: number;
        imageUrl?: string;
      },
    ) =>
      request<Product>('/products', {
        method: 'POST',
        token,
        body: payload,
      }),
    update: (
      token: string,
      id: string,
      payload: {
        nameAr?: string;
        nameEn?: string;
        categoryId?: string;
        description?: string;
        price?: number;
        stock?: number;
        imageUrl?: string;
        isActive?: boolean;
      },
    ) =>
      request<Product>(`/products/${id}`, {
        method: 'PATCH',
        token,
        body: payload,
      }),
    deactivate: (token: string, id: string) =>
      request<Product>(`/products/${id}`, {
        method: 'DELETE',
        token,
      }),
  },

  coupons: {
    validate: (token: string, code: string, subtotal: number) =>
      request<CouponValidation>('/coupons/validate', {
        method: 'POST',
        token,
        body: { code, subtotal },
      }),
    list: (token: string) => request<Coupon[]>('/coupons', { token }),
    create: (
      token: string,
      payload: {
        code: string;
        discountType: 'percentage' | 'fixed';
        discountValue: number;
        minOrderAmount?: number;
        maxDiscount?: number;
        usageLimit?: number;
      },
    ) =>
      request<Coupon>('/coupons', {
        method: 'POST',
        token,
        body: payload,
      }),
    update: (token: string, id: string, isActive: boolean) =>
      request<Coupon>(`/coupons/${id}`, {
        method: 'PATCH',
        token,
        body: { isActive },
      }),
  },

  orders: {
    create: (
      token: string,
      payload: {
        items: { productId: string; quantity: number }[];
        paymentMethod: PaymentMethod;
        couponCode?: string;
        idempotencyKey?: string;
      },
    ) =>
      request<{
        order: Order;
        discountAmount: number;
        subtotal: number;
      }>('/orders', {
        method: 'POST',
        token,
        body: payload,
      }),
    listMine: (token: string) =>
      request<{ items: Order[] }>('/orders?limit=50', { token }),
    getById: (token: string, id: string) =>
      request<OrderDetail>(`/orders/${id}`, { token }),
    cancel: (token: string, id: string) =>
      request<Order>(`/orders/${id}/cancel`, {
        method: 'PATCH',
        token,
      }),
  },

  payments: {
    confirm: (token: string, orderId: string, providerReference?: string) =>
      request<{ order: Order }>(`/payments/order/${orderId}/confirm`, {
        method: 'POST',
        token,
        body: { providerReference },
      }),
  },

  wallet: {
    get: (token: string) => request<Wallet>('/wallet', { token }),
    transactions: (token: string) =>
      request<{ wallet: Wallet; items: WalletTransaction[] }>(
        '/wallet/transactions?limit=50',
        { token },
      ),
    deposit: (token: string, amount: number, description?: string) =>
      request<{ wallet: Wallet; transaction: WalletTransaction }>(
        '/wallet/deposit',
        {
          method: 'POST',
          token,
          body: {
            amount,
            description,
            idempotencyKey: `ui-dep-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          },
        },
      ),
    withdraw: (token: string, amount: number, description?: string) =>
      request<{ wallet: Wallet; transaction: WalletTransaction }>(
        '/wallet/withdraw',
        {
          method: 'POST',
          token,
          body: {
            amount,
            description,
            idempotencyKey: `ui-wdr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          },
        },
      ),
  },

  rewards: {
    get: (token: string) => request<RewardSummary>('/rewards', { token }),
    redeem: (token: string, points: number) =>
      request<{
        redeemedPoints: number;
        creditedAmount: number;
        remainingPoints: number;
        wallet: Wallet;
      }>('/rewards/redeem', {
        method: 'POST',
        token,
        body: {
          points,
          idempotencyKey: `ui-rdm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        },
      }),
  },

  notifications: {
    list: (token: string) =>
      request<{ items: NotificationItem[]; unreadCount: number }>(
        '/notifications?limit=30',
        { token },
      ),
    markRead: (token: string, id: string) =>
      request<NotificationItem>(`/notifications/${id}/read`, {
        method: 'PATCH',
        token,
      }),
    markAllRead: (token: string) =>
      request<{ updated: boolean }>('/notifications/read-all', {
        method: 'PATCH',
        token,
      }),
  },

  admin: {
    dashboard: (token: string) =>
      request<AdminDashboardStats>('/admin/dashboard', { token }),
    sellers: (token: string) =>
      request<Seller[]>('/admin/sellers', { token }),
    updateSellerStatus: (token: string, id: string, status: SellerStatus) =>
      request<Seller>(`/admin/sellers/${id}/status`, {
        method: 'PATCH',
        token,
        body: { status },
      }),
    products: (token: string) =>
      request<Product[]>('/admin/products', { token }),
    updateProductStatus: (token: string, id: string, isActive: boolean) =>
      request<Product>(`/admin/products/${id}/status`, {
        method: 'PATCH',
        token,
        body: { isActive },
      }),
    orders: (token: string) =>
      request<{ items: Order[] }>('/admin/orders?limit=50', { token }),
    updateOrderStatus: (token: string, id: string, status: OrderStatus) =>
      request<Order>(`/admin/orders/${id}/status`, {
        method: 'PATCH',
        token,
        body: { status },
      }),
    roles: (token: string) =>
      request<
        { id: string; user_id: string; role: AdminRole; is_active: boolean; full_name?: string | null }[]
      >('/admin/roles', { token }),
    assignRole: (token: string, userId: string, role: AdminRole) =>
      request('/admin/roles', {
        method: 'POST',
        token,
        body: { userId, role },
      }),
    auditLogs: (token: string) =>
      request<{ items: AuditLog[] }>('/admin/audit-logs?limit=50', { token }),
  },
};
