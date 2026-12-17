'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useRef,
} from 'react';
import { api, ApiError } from '../lib/api';
import {
  DEMO_AUDIT_LOGS,
  DEMO_CATEGORIES,
  DEMO_COUPONS,
  DEMO_NOTIFICATIONS,
  DEMO_ORDERS,
  DEMO_PRODUCTS,
  DEMO_PROFILE,
  DEMO_REWARDS,
  DEMO_SELLERS,
  DEMO_WALLET,
  DEMO_WALLET_TXS,
} from '../lib/demo-data';
import type {
  AdminDashboardStats,
  AuditLog,
  CartItem,
  Category,
  Coupon,
  CouponValidation,
  NotificationItem,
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
} from '../lib/types';

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
}

interface SouqakContextValue {
  token: string | null;
  isDemoMode: boolean;
  apiConnected: boolean;
  loading: boolean;
  profile: UserProfile | null;
  categories: Category[];
  products: Product[];
  sellers: Seller[];
  wallet: Wallet | null;
  walletTransactions: WalletTransaction[];
  rewards: RewardSummary | null;
  notifications: NotificationItem[];
  unreadCount: number;
  orders: OrderDetail[];
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  searchQuery: string;
  selectedCategorySlug: string;
  sortBy: string;
  isCartOpen: boolean;
  isAuthOpen: boolean;
  isNotificationsOpen: boolean;
  activeProduct: Product | null;
  toasts: ToastMessage[];
  setSearchQuery: (q: string) => void;
  setSelectedCategorySlug: (slug: string) => void;
  setSortBy: (sort: string) => void;
  setCartOpen: (open: boolean) => void;
  setAuthOpen: (open: boolean) => void;
  setNotificationsOpen: (open: boolean) => void;
  setActiveProduct: (product: Product | null) => void;
  toggleDemoMode: (enabled: boolean) => void;
  notify: (text: string, type?: ToastMessage['type']) => void;
  addToCart: (product: Product, quantity?: number) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  login: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string) => Promise<boolean>;
  forgotPassword: (email: string) => Promise<boolean>;
  logout: () => void;
  updateProfile: (fullName: string, phone: string) => Promise<boolean>;
  validateCoupon: (code: string, subtotal: number) => Promise<CouponValidation | null>;
  placeOrder: (
    paymentMethod: PaymentMethod,
    couponCode?: string,
  ) => Promise<OrderDetail | null>;
  confirmCardPayment: (orderId: string) => Promise<boolean>;
  cancelOrder: (orderId: string) => Promise<boolean>;
  depositWallet: (amount: number, description?: string) => Promise<boolean>;
  withdrawWallet: (amount: number, description?: string) => Promise<boolean>;
  redeemRewardPoints: (points: number) => Promise<boolean>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  applyAsSeller: (storeName: string) => Promise<boolean>;
  updateStoreName: (storeName: string) => Promise<boolean>;
  createProduct: (payload: {
    nameAr: string;
    nameEn?: string;
    description?: string;
    categoryId?: string;
    price: number;
    stock: number;
    imageUrl?: string;
  }) => Promise<boolean>;
  updateProduct: (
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
  ) => Promise<boolean>;
  deactivateProduct: (id: string) => Promise<boolean>;
  getAdminState: () => Promise<{
    stats: AdminDashboardStats;
    sellers: Seller[];
    products: Product[];
    orders: OrderDetail['order'][];
    coupons: Coupon[];
    auditLogs: AuditLog[];
  }>;
  adminUpdateSellerStatus: (id: string, status: SellerStatus) => Promise<boolean>;
  adminUpdateProductStatus: (id: string, isActive: boolean) => Promise<boolean>;
  adminUpdateOrderStatus: (id: string, status: OrderStatus) => Promise<boolean>;
  adminCreateCategory: (
    nameAr: string,
    nameEn: string,
    slug: string,
    parentId?: string,
  ) => Promise<boolean>;
  adminCreateCoupon: (payload: {
    code: string;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    minOrderAmount?: number;
    maxDiscount?: number;
    usageLimit?: number;
  }) => Promise<boolean>;
  adminToggleCoupon: (id: string, isActive: boolean) => Promise<boolean>;
  refreshCatalog: () => Promise<void>;
  refreshAccount: () => Promise<void>;
}

const SouqakContext = createContext<SouqakContextValue | null>(null);

const TOKEN_STORAGE_KEY = process.env.NEXT_PUBLIC_SOUQAK_MODE === 'test' ? 'souqak_test_access_token' : 'souqak_access_token';
const CART_STORAGE_KEY = process.env.NEXT_PUBLIC_SOUQAK_MODE === 'test' ? 'souqak_test_cart_v1' : 'souqak_live_cart_v1';

export function SouqakProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [apiConnected, setApiConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [walletTransactions, setWalletTransactions] =
    useState<WalletTransaction[]>([]);
  const [rewards, setRewards] = useState<RewardSummary | null>(null);
  const [notifications, setNotifications] =
    useState<NotificationItem[]>([]);
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategorySlug, setSelectedCategorySlug] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [isCartOpen, setCartOpen] = useState(false);
  const [isAuthOpen, setAuthOpen] = useState(false);
  const [isNotificationsOpen, setNotificationsOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (text: string, type: ToastMessage['type'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const translations: Record<string,string> = {'Insufficient wallet balance':'رصيد المحفظة غير كافٍ','Insufficient administrative permissions':'لا توجد صلاحيات إدارية كافية','Invalid email or password':'البريد الإلكتروني أو كلمة المرور غير صحيحة'};
      const localized = typeof window !== 'undefined' && localStorage.getItem('souqak-language') !== 'en' ? translations[text] ?? text : text;
      setToasts((prev) => [...prev, { id, text:localized, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    [],
  );

  const refreshCatalog = useCallback(async () => {
    if (isDemoMode) return;
    try {
      const [cats, prods, pubSellers] = await Promise.all([
        api.categories.list(),
        api.products.list({
          q: searchQuery || undefined,
          categorySlug: selectedCategorySlug || undefined,
          sort: sortBy,
        }),
        api.sellers.listPublic(),
      ]);
      setCategories(cats);
      setProducts(prods.items);
      setSellers(pubSellers);
    } catch {
      setProducts([]);
      setCategories([]);
      setSellers([]);
    }
  }, [isDemoMode, searchQuery, selectedCategorySlug, sortBy]);

  const refreshAccount = useCallback(async () => {
    if (isDemoMode || !token) return;
    try {
      const [prof, walData, rew, notifs, ordList] = await Promise.all([
        api.profiles.getMe(token),
        api.wallet.transactions(token),
        api.rewards.get(token),
        api.notifications.list(token),
        api.orders.listMine(token),
      ]);
      setProfile(prof);
      setWallet(walData.wallet);
      setWalletTransactions(walData.items);
      setRewards(rew);
      setNotifications(notifs.items);

      const detailedOrders = await Promise.all(
        ordList.items.map((o) => api.orders.getById(token, o.id)),
      );
      setOrders(detailedOrders);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
        setProfile(null);
      }
    }
  }, [isDemoMode, token]);

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        try {
          setCart(JSON.parse(savedCart) as CartItem[]);
        } catch {
          localStorage.removeItem(CART_STORAGE_KEY);
        }
      }

      const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (savedToken) {
        setToken(savedToken);
      }
    });

    api
      .health()
      .then((h) => {
        if (!active) return;
        const connected = h.status === 'ok' && h.database === 'connected';
        setApiConnected(connected);
        if (connected) {
          setIsDemoMode(false);
        }
      })
      .catch(() => {
        if (!active) return;
        setApiConnected(false);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) void refreshCatalog();
    });
    return () => {
      active = false;
    };
  }, [isDemoMode, refreshCatalog]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      if (!isDemoMode && token) {
        void refreshAccount();
      } else if (!isDemoMode && !token) {
        setProfile(null);
        setWallet(null);
        setWalletTransactions([]);
        setRewards(null);
        setNotifications([]);
        setOrders([]);
      }
    });
    return () => {
      active = false;
    };
  }, [isDemoMode, token, refreshAccount]);

  const toggleDemoMode = useCallback(
    (enabled: boolean) => {
      if (enabled) {
        notify("الوضع التجريبي معطّل في هذه النسخة", "info");
        return;
      }
      setIsDemoMode(false);
      if (enabled) {
        setProfile(DEMO_PROFILE);
        setCategories(DEMO_CATEGORIES);
        setProducts(DEMO_PRODUCTS);
        setSellers(DEMO_SELLERS);
        setWallet(DEMO_WALLET);
        setWalletTransactions(DEMO_WALLET_TXS);
        setRewards(DEMO_REWARDS);
        setNotifications(DEMO_NOTIFICATIONS);
        setOrders(DEMO_ORDERS);
        setCoupons(DEMO_COUPONS);
        setAuditLogs(DEMO_AUDIT_LOGS);
        notify('تم تفعيل الوضع التفاعلي التجريبي — جميع الأزرار تعمل مباشرة.', 'info');
      } else {
        if (!apiConnected) {
          notify('الخادم غير متصل بقاعدة البيانات حالياً، قد تحتاج لتشغيل الـ API مع Supabase.', 'info');
        }
        void refreshCatalog();
        void refreshAccount();
      }
    },
    [apiConnected, notify, refreshAccount, refreshCatalog],
  );

  const addToCart = useCallback(
    (product: Product, quantity = 1) => {
      if (product.stock <= 0) {
        notify('المنتج غير متوفر في المخزون حالياً', 'error');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((item) => item.product.id === product.id);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + quantity);
          return prev.map((item) =>
            item.product.id === product.id
              ? { ...item, product, quantity: nextQty }
              : item,
          );
        }
        return [...prev, { product, quantity: Math.min(product.stock, quantity) }];
      });
      notify(`تمت إضافة "${product.name_ar}" إلى السلة`, 'success');
    },
    [notify],
  );

  const updateCartQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: Math.min(item.product.stock, quantity) }
          : item,
      ),
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      if (isDemoMode) {
        setProfile({ ...DEMO_PROFILE, email });
        notify('تم تسجيل الدخول في الوضع التجريبي بنجاح', 'success');
        setAuthOpen(false);
        return true;
      }
      try {
        const res = await api.auth.login(email, password);
        if (!res.session?.access_token) {
          notify('يرجى تأكيد بريدك الإلكتروني أولاً', 'info');
          return false;
        }
        localStorage.setItem(TOKEN_STORAGE_KEY, res.session.access_token);
        setToken(res.session.access_token);
        setAuthOpen(false);
        notify('تم تسجيل الدخول بنجاح', 'success');
        return true;
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'فشل تسجيل الدخول',
          'error',
        );
        return false;
      }
    },
    [isDemoMode, notify],
  );

  const register = useCallback(
    async (email: string, password: string) => {
      if (password.length < 12) {
        notify('كلمة المرور يجب أن تكون 12 حرفاً على الأقل', 'error');
        return false;
      }
      if (isDemoMode) {
        setProfile({ ...DEMO_PROFILE, email });
        notify('تم إنشاء الحساب وتفعيله بنجاح', 'success');
        setAuthOpen(false);
        return true;
      }
      try {
        const res = await api.auth.register(email, password);
        if (res.session?.access_token) {
          localStorage.setItem(TOKEN_STORAGE_KEY, res.session.access_token);
          setToken(res.session.access_token);
          setAuthOpen(false);
          notify('تم إنشاء الحساب وتسجيل الدخول بنجاح', 'success');
        } else {
          notify('تم إنشاء الحساب! يرجى تفعيله من رسالة البريد الإلكتروني.', 'success');
        }
        return true;
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'فشل إنشاء الحساب',
          'error',
        );
        return false;
      }
    },
    [isDemoMode, notify],
  );

  const forgotPassword = useCallback(
    async (email: string) => {
      if (isDemoMode) {
        notify(`تم إرسال رابط استعادة كلمة المرور إلى ${email}`, 'success');
        return true;
      }
      try {
        const res = await api.auth.forgotPassword(email);
        notify(res.message, 'success');
        return true;
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'تعذر إرسال رابط الاستعادة',
          'error',
        );
        return false;
      }
    },
    [isDemoMode, notify],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    if (isDemoMode) {
      setProfile(null);
    }
    notify('تم تسجيل الخروج', 'info');
  }, [isDemoMode, notify]);

  const updateProfile = useCallback(
    async (fullName: string, phone: string) => {
      if (isDemoMode) {
        setProfile((prev) =>
          prev ? { ...prev, full_name: fullName, phone } : null,
        );
        notify('تم تحديث الملف الشخصي', 'success');
        return true;
      }
      if (!token) return false;
      try {
        const updated = await api.profiles.updateMe(token, { fullName, phone });
        setProfile((prev) =>
          prev
            ? { ...prev, full_name: updated.full_name, phone: updated.phone }
            : updated,
        );
        notify('تم حفظ بيانات الملف الشخصي', 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'فشل التحديث', 'error');
        return false;
      }
    },
    [isDemoMode, notify, token],
  );

  const validateCoupon = useCallback(
    async (code: string, subtotal: number): Promise<CouponValidation | null> => {
      const normalized = code.trim().toUpperCase();
      if (!normalized) return null;

      if (isDemoMode) {
        const cpn = coupons.find((c) => c.code === normalized && c.is_active);
        if (!cpn) {
          notify('كود الكوبون غير صالح أو غير نشط', 'error');
          return null;
        }
        const minOrder = Number(cpn.min_order_amount);
        if (subtotal < minOrder) {
          notify(`الحد الأدنى للطلب لاستخدام الكوبون هو ${minOrder} ر.س`, 'error');
          return null;
        }
        let discount =
          cpn.discount_type === 'percentage'
            ? Number(((subtotal * Number(cpn.discount_value)) / 100).toFixed(2))
            : Number(cpn.discount_value);
        if (cpn.max_discount !== null) {
          discount = Math.min(discount, Number(cpn.max_discount));
        }
        discount = Math.min(discount, subtotal);
        notify(`تم تطبيق الكوبون ${cpn.code} بخصم ${discount} ر.س`, 'success');
        return {
          code: cpn.code,
          discountType: cpn.discount_type,
          discountAmount: discount,
          finalTotal: Number((subtotal - discount).toFixed(2)),
        };
      }

      if (!token) {
        setAuthOpen(true);
        notify('يرجى تسجيل الدخول أولاً لتطبيق الكوبون', 'info');
        return null;
      }

      try {
        const res = await api.coupons.validate(token, normalized, subtotal);
        notify(`تم تطبيق الكوبون ${res.code} بخصم ${res.discountAmount} ر.س`, 'success');
        return res;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'كوبون غير صالح', 'error');
        return null;
      }
    },
    [coupons, isDemoMode, notify, token],
  );

  const pendingOrder = useRef<{ signature: string; key: string } | null>(null);
  const orderBusy = useRef(false);
  const placeOrder = useCallback(
    async (
      paymentMethod: PaymentMethod,
      couponCode?: string,
    ): Promise<OrderDetail | null> => {
      if (cart.length === 0) {
        notify('السلة فارغة', 'error');
        return null;
      }

      if (isDemoMode) {
        let subtotal = cart.reduce(
          (sum, item) => sum + Number(item.product.price) * item.quantity,
          0,
        );
        subtotal = Number(subtotal.toFixed(2));
        let discountAmount = 0;
        let usedCode: string | null = null;

        if (couponCode?.trim()) {
          const check = await validateCoupon(couponCode, subtotal);
          if (!check) return null;
          discountAmount = check.discountAmount;
          usedCode = check.code;
        }

        const total = Number(Math.max(0, subtotal - discountAmount).toFixed(2));
        if (paymentMethod === 'wallet') {
          const currentBalance = Number(wallet?.balance ?? 0);
          if (currentBalance < total) {
            notify('رصيد المحفظة غير كافٍ لإتمام الطلب', 'error');
            return null;
          }
          const nextBalance = Number((currentBalance - total).toFixed(2));
          setWallet((prev) =>
            prev ? { ...prev, balance: nextBalance.toFixed(2) } : prev,
          );
          setWalletTransactions((prev) => [
            {
              id: `wtx-${Date.now()}`,
              wallet_id: wallet?.id ?? 'wal-1',
              order_id: `ord-${Date.now()}`,
              transaction_type: 'purchase',
              direction: 'debit',
              amount: total.toFixed(2),
              balance_before: currentBalance.toFixed(2),
              balance_after: nextBalance.toFixed(2),
              reference_number: `REF-${Math.floor(1000 + Math.random() * 9000)}`,
              idempotency_key: `demo-ord-${Date.now()}`,
              description: `دفع طلب جديد بقيمة ${total.toFixed(2)} ر.س`,
              created_at: new Date().toISOString(),
            },
            ...prev,
          ]);
        }

        setProducts((prev) =>
          prev.map((p) => {
            const ordered = cart.find((c) => c.product.id === p.id);
            return ordered
              ? { ...p, stock: Math.max(0, p.stock - ordered.quantity) }
              : p;
          }),
        );

        const orderId = `ord-${Date.now()}`;
        const orderNumber = String(1001 + orders.length);
        const status: OrderStatus =
          paymentMethod === 'wallet' || total === 0 ? 'paid' : 'pending';

        const created: OrderDetail = {
          order: {
            id: orderId,
            order_number: orderNumber,
            customer_id: profile?.id ?? 'demo',
            status,
            total_amount: total.toFixed(2),
            currency: 'SAR',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            customer_name: profile?.full_name ?? 'عميل سوقك',
          },
          items: cart.map((c, idx) => ({
            id: `oi-${Date.now()}-${idx}`,
            order_id: orderId,
            product_id: c.product.id,
            product_name: c.product.name_ar,
            quantity: c.quantity,
            unit_price: Number(c.product.price).toFixed(2),
            total_price: (Number(c.product.price) * c.quantity).toFixed(2),
          })),
          payments: [
            {
              id: `pay-${Date.now()}`,
              order_id: orderId,
              amount: total.toFixed(2),
              currency: 'SAR',
              payment_method: paymentMethod,
              provider:
                paymentMethod === 'wallet'
                  ? 'souqak_wallet'
                  : paymentMethod === 'card'
                    ? 'card_gateway'
                    : 'cash_on_delivery',
              provider_reference: `REF-${orderNumber}`,
              status: status === 'paid' ? 'successful' : 'pending',
              created_at: new Date().toISOString(),
              paid_at: status === 'paid' ? new Date().toISOString() : null,
            },
          ],
          couponUsage: usedCode
            ? { code: usedCode, discount_amount: discountAmount.toFixed(2) }
            : null,
        };

        if (status === 'paid') {
          const earned = Math.floor(total / 10);
          if (earned > 0) {
            setRewards((prev) =>
              prev
                ? {
                    ...prev,
                    points: prev.points + earned,
                    estimatedSarValue: Number(
                      ((prev.points + earned) / 10).toFixed(2),
                    ),
                  }
                : prev,
            );
          }
        }

        setNotifications((prev) => [
          {
            id: `not-${Date.now()}`,
            user_id: profile?.id ?? 'demo',
            title: `تم إنشاء الطلب #${orderNumber}`,
            message: `الإجمالي: ${total.toFixed(2)} ر.س (${status === 'paid' ? 'مدفوع' : 'قيد الدفع'})`,
            notification_type: 'order',
            is_read: false,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);

        setOrders((prev) => [created, ...prev]);
        setCart([]);
        setCartOpen(false);
        notify(`تم إنشاء الطلب #${orderNumber} بنجاح!`, 'success');
        return created;
      }

      if (!token) {
        setAuthOpen(true);
        notify('يرجى تسجيل الدخول لإتمام الطلب', 'info');
        return null;
      }

      if (orderBusy.current) return null;
      const signature = JSON.stringify([profile?.id, paymentMethod, couponCode?.trim() || '',
        cart.map(c => [c.product.id, c.quantity]).sort()]);
      if (pendingOrder.current?.signature !== signature) {
        pendingOrder.current = { signature, key: crypto.randomUUID() };
      }
      orderBusy.current = true;
      try {
        const res = await api.orders.create(token, {
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
          })),
          paymentMethod,
          couponCode: couponCode?.trim() || undefined,
          idempotencyKey: pendingOrder.current.key,
        });
        const detail = await api.orders.getById(token, res.order.id);
        pendingOrder.current = null;
        setCart([]);
        setCartOpen(false);
        await Promise.all([refreshCatalog(), refreshAccount()]);
        notify(`تم إنشاء الطلب #${res.order.order_number} بنجاح!`, 'success');
        return detail;
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'تعذر إتمام الطلب',
          'error',
        );
        return null;
      } finally {
        orderBusy.current = false;
      }
    },
    [
      cart,
      isDemoMode,
      notify,
      orders.length,
      profile?.full_name,
      profile?.id,
      refreshAccount,
      refreshCatalog,
      token,
      validateCoupon,
      wallet?.balance,
      wallet?.id,
    ],
  );

  const confirmCardPayment = useCallback(
    async (orderId: string) => {
      if (isDemoMode) {
        let total = 0;
        setOrders((prev) =>
          prev.map((d) => {
            if (d.order.id !== orderId) return d;
            total = Number(d.order.total_amount);
            return {
              ...d,
              order: { ...d.order, status: 'paid' },
              payments: d.payments.map((p) => ({
                ...p,
                status: 'successful',
                paid_at: new Date().toISOString(),
              })),
            };
          }),
        );
        const earned = Math.floor(total / 10);
        if (earned > 0) {
          setRewards((prev) =>
            prev
              ? {
                  ...prev,
                  points: prev.points + earned,
                  estimatedSarValue: Number(((prev.points + earned) / 10).toFixed(2)),
                }
              : prev,
          );
        }
        notify('تم تأكيد الدفع بنجاح وإضافة نقاط المكافأة', 'success');
        return true;
      }
      if (!token) return false;
      try {
        await api.payments.confirm(token, orderId, `CARD-${Date.now()}`);
        await refreshAccount();
        notify('تم تأكيد الدفع بنجاح', 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'فشل تأكيد الدفع', 'error');
        return false;
      }
    },
    [isDemoMode, notify, refreshAccount, token],
  );

  const cancelOrder = useCallback(
    async (orderId: string) => {
      if (isDemoMode) {
        const target = orders.find((o) => o.order.id === orderId);
        if (!target) return false;
        const wasPaid = target.order.status === 'paid';
        const refundAmt = Number(target.order.total_amount);

        if (wasPaid && refundAmt > 0) {
          const curBal = Number(wallet?.balance ?? 0);
          const nextBal = Number((curBal + refundAmt).toFixed(2));
          setWallet((prev) =>
            prev ? { ...prev, balance: nextBal.toFixed(2) } : prev,
          );
          setWalletTransactions((prev) => [
            {
              id: `wtx-${Date.now()}`,
              wallet_id: wallet?.id ?? 'wal-1',
              order_id: orderId,
              transaction_type: 'refund',
              direction: 'credit',
              amount: refundAmt.toFixed(2),
              balance_before: curBal.toFixed(2),
              balance_after: nextBal.toFixed(2),
              reference_number: `REF-${Math.floor(1000 + Math.random() * 9000)}`,
              idempotency_key: `demo-ref-${Date.now()}`,
              description: `استرداد قيمة الطلب #${target.order.order_number}`,
              created_at: new Date().toISOString(),
            },
            ...prev,
          ]);
        }

        setOrders((prev) =>
          prev.map((d) =>
            d.order.id === orderId
              ? {
                  ...d,
                  order: {
                    ...d.order,
                    status: wasPaid ? 'refunded' : 'cancelled',
                  },
                }
              : d,
          ),
        );
        notify(
          wasPaid
            ? 'تم إلغاء الطلب واسترداد المبلغ إلى المحفظة'
            : 'تم إلغاء الطلب بنجاح',
          'success',
        );
        return true;
      }
      if (!token) return false;
      try {
        await api.orders.cancel(token, orderId);
        await Promise.all([refreshCatalog(), refreshAccount()]);
        notify('تم إلغاء الطلب وتحديث الرصيد والمخزون', 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'تعذر إلغاء الطلب', 'error');
        return false;
      }
    },
    [
      isDemoMode,
      notify,
      orders,
      refreshAccount,
      refreshCatalog,
      token,
      wallet?.balance,
      wallet?.id,
    ],
  );

  const depositWallet = useCallback(
    async (amount: number, description?: string) => {
      if (amount <= 0) {
        notify('أدخل مبلغاً صحيحاً أكبر من صفر', 'error');
        return false;
      }
      if (isDemoMode) {
        const cur = Number(wallet?.balance ?? 0);
        const next = Number((cur + amount).toFixed(2));
        setWallet((prev) => (prev ? { ...prev, balance: next.toFixed(2) } : prev));
        setWalletTransactions((prev) => [
          {
            id: `wtx-${Date.now()}`,
            wallet_id: wallet?.id ?? 'wal-1',
            order_id: null,
            transaction_type: 'deposit',
            direction: 'credit',
            amount: amount.toFixed(2),
            balance_before: cur.toFixed(2),
            balance_after: next.toFixed(2),
            reference_number: `DEP-${Math.floor(1000 + Math.random() * 9000)}`,
            idempotency_key: `demo-dep-${Date.now()}`,
            description: description || 'إيداع في المحفظة',
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        notify(`تم شحن ${amount.toFixed(2)} ر.س في محفظتك`, 'success');
        return true;
      }
      if (!token) {
        setAuthOpen(true);
        return false;
      }
      try {
        await api.wallet.deposit(token, amount, description);
        await refreshAccount();
        notify(`تم إيداع ${amount.toFixed(2)} ر.س بنجاح`, 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'فشل الإيداع', 'error');
        return false;
      }
    },
    [isDemoMode, notify, refreshAccount, token, wallet?.balance, wallet?.id],
  );

  const withdrawWallet = useCallback(
    async (amount: number, description?: string) => {
      if (amount <= 0) {
        notify('أدخل مبلغاً صحيحاً أكبر من صفر', 'error');
        return false;
      }
      if (isDemoMode) {
        const cur = Number(wallet?.balance ?? 0);
        if (cur < amount) {
          notify('الرصيد الحالي غير كافٍ للسحب', 'error');
          return false;
        }
        const next = Number((cur - amount).toFixed(2));
        setWallet((prev) => (prev ? { ...prev, balance: next.toFixed(2) } : prev));
        setWalletTransactions((prev) => [
          {
            id: `wtx-${Date.now()}`,
            wallet_id: wallet?.id ?? 'wal-1',
            order_id: null,
            transaction_type: 'withdrawal',
            direction: 'debit',
            amount: amount.toFixed(2),
            balance_before: cur.toFixed(2),
            balance_after: next.toFixed(2),
            reference_number: `WDR-${Math.floor(1000 + Math.random() * 9000)}`,
            idempotency_key: `demo-wdr-${Date.now()}`,
            description: description || 'سحب من المحفظة',
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        notify(`تم سحب ${amount.toFixed(2)} ر.س من محفظتك`, 'success');
        return true;
      }
      if (!token) {
        setAuthOpen(true);
        return false;
      }
      try {
        await api.wallet.withdraw(token, amount, description);
        await refreshAccount();
        notify(`تم سحب ${amount.toFixed(2)} ر.س بنجاح`, 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'فشل السحب', 'error');
        return false;
      }
    },
    [isDemoMode, notify, refreshAccount, token, wallet?.balance, wallet?.id],
  );

  const redeemRewardPoints = useCallback(
    async (points: number) => {
      if (points < 10 || points % 10 !== 0) {
        notify('يجب أن تكون النقاط من مضاعفات 10 (الحد الأدنى 10 نقاط)', 'error');
        return false;
      }
      if (isDemoMode) {
        if (!rewards || rewards.points < points) {
          notify('رصيد نقاط المكافآت غير كافٍ', 'error');
          return false;
        }
        const sar = Number((points / 10).toFixed(2));
        const nextPts = rewards.points - points;
        setRewards({
          ...rewards,
          points: nextPts,
          estimatedSarValue: Number((nextPts / 10).toFixed(2)),
        });
        const cur = Number(wallet?.balance ?? 0);
        const nextBal = Number((cur + sar).toFixed(2));
        setWallet((prev) => (prev ? { ...prev, balance: nextBal.toFixed(2) } : prev));
        setWalletTransactions((prev) => [
          {
            id: `wtx-${Date.now()}`,
            wallet_id: wallet?.id ?? 'wal-1',
            order_id: null,
            transaction_type: 'reward',
            direction: 'credit',
            amount: sar.toFixed(2),
            balance_before: cur.toFixed(2),
            balance_after: nextBal.toFixed(2),
            reference_number: `RWD-${Math.floor(1000 + Math.random() * 9000)}`,
            idempotency_key: `demo-rwd-${Date.now()}`,
            description: `تحويل ${points} نقطة إلى المحفظة`,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        notify(`تم تحويل ${points} نقطة إلى ${sar} ر.س في محفظتك`, 'success');
        return true;
      }
      if (!token) {
        setAuthOpen(true);
        return false;
      }
      try {
        const res = await api.rewards.redeem(token, points);
        await refreshAccount();
        notify(`تم استبدال ${res.redeemedPoints} نقطة برصيد ${res.creditedAmount} ر.س`, 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'فشل استبدال النقاط', 'error');
        return false;
      }
    },
    [isDemoMode, notify, refreshAccount, rewards, token, wallet?.balance, wallet?.id],
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (isDemoMode) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
        );
        return;
      }
      if (!token) return;
      await api.notifications.markRead(token, id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
      );
    },
    [isDemoMode, token],
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (isDemoMode) {
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      notify('تم تحديد جميع الإشعارات كمقروءة', 'info');
      return;
    }
    if (!token) return;
    await api.notifications.markAllRead(token);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    notify('تم تحديد جميع الإشعارات كمقروءة', 'info');
  }, [isDemoMode, notify, token]);

  const applyAsSeller = useCallback(
    async (storeName: string) => {
      if (isDemoMode) {
        const newSeller: Seller = {
          id: `sel-${Date.now()}`,
          user_id: profile?.id ?? 'demo',
          store_name: storeName,
          status: 'pending',
          created_at: new Date().toISOString(),
          full_name: profile?.full_name,
        };
        setSellers((prev) => [newSeller, ...prev]);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                seller: {
                  id: newSeller.id,
                  store_name: storeName,
                  status: 'pending',
                },
              }
            : prev,
        );
        notify('تم تقديم طلب فتح المتجر بنجاح (قيد المراجعة)', 'success');
        return true;
      }
      if (!token) {
        setAuthOpen(true);
        return false;
      }
      try {
        await api.sellers.apply(token, storeName);
        await refreshAccount();
        notify('تم تقديم طلب فتح المتجر بنجاح', 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'فشل تقديم الطلب', 'error');
        return false;
      }
    },
    [isDemoMode, notify, profile?.full_name, profile?.id, refreshAccount, token],
  );

  const updateStoreName = useCallback(
    async (storeName: string) => {
      if (isDemoMode) {
        setProfile((prev) =>
          prev?.seller
            ? { ...prev, seller: { ...prev.seller, store_name: storeName } }
            : prev,
        );
        setSellers((prev) =>
          prev.map((s) =>
            s.id === profile?.seller?.id ? { ...s, store_name: storeName } : s,
          ),
        );
        notify('تم تحديث اسم المتجر', 'success');
        return true;
      }
      if (!token) return false;
      try {
        await api.sellers.updateMine(token, storeName);
        await refreshAccount();
        notify('تم تحديث اسم المتجر', 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'فشل تحديث المتجر', 'error');
        return false;
      }
    },
    [isDemoMode, notify, profile?.seller?.id, refreshAccount, token],
  );

  const createProduct = useCallback(
    async (payload: {
      nameAr: string;
      nameEn?: string;
      description?: string;
      categoryId?: string;
      price: number;
      stock: number;
      imageUrl?: string;
    }) => {
      if (isDemoMode) {
        const cat = categories.find((c) => c.id === payload.categoryId);
        const created: Product = {
          id: `prod-${Date.now()}`,
          seller_id: profile?.seller?.id ?? 'sel-tech',
          category_id: payload.categoryId ?? null,
          name_ar: payload.nameAr,
          name_en: payload.nameEn ?? null,
          description: payload.description ?? null,
          price: payload.price,
          currency: 'SAR',
          stock: payload.stock,
          image_url: payload.imageUrl ?? null,
          is_active: true,
          created_at: new Date().toISOString(),
          category_name_ar: cat?.name_ar ?? null,
          category_slug: cat?.slug ?? null,
          seller_store_name: profile?.seller?.store_name ?? 'متجري',
        };
        setProducts((prev) => [created, ...prev]);
        notify('تم نشر المنتج في المتجر بنجاح', 'success');
        return true;
      }
      if (!token) return false;
      try {
        await api.products.create(token, payload);
        await refreshCatalog();
        notify('تمت إضافة المنتج بنجاح', 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'تعذر إضافة المنتج', 'error');
        return false;
      }
    },
    [categories, isDemoMode, notify, profile?.seller, refreshCatalog, token],
  );

  const updateProduct = useCallback(
    async (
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
    ) => {
      if (isDemoMode) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === id
              ? {
                  ...p,
                  name_ar: payload.nameAr ?? p.name_ar,
                  name_en: payload.nameEn ?? p.name_en,
                  category_id: payload.categoryId ?? p.category_id,
                  description: payload.description ?? p.description,
                  price: payload.price ?? p.price,
                  stock: payload.stock ?? p.stock,
                  image_url: payload.imageUrl ?? p.image_url,
                  is_active: payload.isActive ?? p.is_active,
                }
              : p,
          ),
        );
        notify('تم تحديث بيانات المنتج', 'success');
        return true;
      }
      if (!token) return false;
      try {
        await api.products.update(token, id, payload);
        await refreshCatalog();
        notify('تم تحديث المنتج بنجاح', 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'فشل تحديث المنتج', 'error');
        return false;
      }
    },
    [isDemoMode, notify, refreshCatalog, token],
  );

  const deactivateProduct = useCallback(
    async (id: string) => {
      if (isDemoMode) {
        setProducts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, is_active: false } : p)),
        );
        notify('تم إيقاف المنتج وإخفاؤه من المتجر', 'info');
        return true;
      }
      if (!token) return false;
      try {
        await api.products.deactivate(token, id);
        await refreshCatalog();
        notify('تم إيقاف المنتج', 'info');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'تعذر إيقاف المنتج', 'error');
        return false;
      }
    },
    [isDemoMode, notify, refreshCatalog, token],
  );

  const getAdminState = useCallback(async () => {
    if (isDemoMode) {
      const revenue = orders
        .filter((o) =>
          ['paid', 'processing', 'completed'].includes(o.order.status),
        )
        .reduce((sum, o) => sum + Number(o.order.total_amount), 0);
      return {
        stats: {
          users_count: 1,
          active_sellers: sellers.filter((s) => s.status === 'active').length,
          pending_sellers: sellers.filter((s) => s.status === 'pending').length,
          active_products: products.filter((p) => p.is_active).length,
          orders_count: orders.length,
          total_revenue: revenue.toFixed(2),
        },
        sellers,
        products,
        orders: orders.map((o) => o.order),
        coupons,
        auditLogs,
      };
    }
    if (!token) {
      throw new Error('Authentication required');
    }
    const [stats, admSellers, admProducts, admOrders, admCoupons, admLogs] =
      await Promise.all([
        api.admin.dashboard(token),
        api.admin.sellers(token),
        api.admin.products(token),
        api.admin.orders(token),
        api.coupons.list(token),
        api.admin.auditLogs(token),
      ]);
    return {
      stats,
      sellers: admSellers,
      products: admProducts,
      orders: admOrders.items,
      coupons: admCoupons,
      auditLogs: admLogs.items,
    };
  }, [auditLogs, coupons, isDemoMode, orders, products, sellers, token]);

  const adminUpdateSellerStatus = useCallback(
    async (id: string, status: SellerStatus) => {
      if (isDemoMode) {
        setSellers((prev) =>
          prev.map((s) => (s.id === id ? { ...s, status } : s)),
        );
        if (profile?.seller?.id === id) {
          setProfile((prev) =>
            prev?.seller ? { ...prev, seller: { ...prev.seller, status } } : prev,
          );
        }
        setAuditLogs((prev) => [
          {
            id: `aud-${Date.now()}`,
            actor_id: profile?.id ?? null,
            action: 'seller.status_updated',
            entity_type: 'seller',
            entity_id: id,
            details: { status },
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        notify(`تم تحديث حالة المتجر إلى ${status}`, 'success');
        return true;
      }
      if (!token) return false;
      try {
        await api.admin.updateSellerStatus(token, id, status);
        await refreshCatalog();
        notify('تم تحديث حالة البائع', 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'فشل التحديث', 'error');
        return false;
      }
    },
    [isDemoMode, notify, profile?.id, profile?.seller?.id, refreshCatalog, token],
  );

  const adminUpdateProductStatus = useCallback(
    async (id: string, isActive: boolean) => {
      if (isDemoMode) {
        setProducts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, is_active: isActive } : p)),
        );
        setAuditLogs((prev) => [
          {
            id: `aud-${Date.now()}`,
            actor_id: profile?.id ?? null,
            action: 'product.status_updated',
            entity_type: 'product',
            entity_id: id,
            details: { isActive },
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        notify(isActive ? 'تم تفعيل المنتج' : 'تم إيقاف المنتج', 'success');
        return true;
      }
      if (!token) return false;
      try {
        await api.admin.updateProductStatus(token, id, isActive);
        await refreshCatalog();
        notify('تم تحديث حالة المنتج', 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'فشل التحديث', 'error');
        return false;
      }
    },
    [isDemoMode, notify, profile?.id, refreshCatalog, token],
  );

  const adminUpdateOrderStatus = useCallback(
    async (id: string, status: OrderStatus) => {
      if (isDemoMode) {
        setOrders((prev) =>
          prev.map((o) =>
            o.order.id === id ? { ...o, order: { ...o.order, status } } : o,
          ),
        );
        setAuditLogs((prev) => [
          {
            id: `aud-${Date.now()}`,
            actor_id: profile?.id ?? null,
            action: 'order.status_updated',
            entity_type: 'order',
            entity_id: id,
            details: { status },
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        notify(`تم تحديث حالة الطلب إلى ${status}`, 'success');
        return true;
      }
      if (!token) return false;
      try {
        await api.admin.updateOrderStatus(token, id, status);
        await refreshAccount();
        notify('تم تحديث حالة الطلب', 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'فشل التحديث', 'error');
        return false;
      }
    },
    [isDemoMode, notify, profile?.id, refreshAccount, token],
  );

  const adminCreateCategory = useCallback(
    async (nameAr: string, nameEn: string, slug: string, parentId?: string) => {
      if (isDemoMode) {
        const created: Category = {
          id: `cat-${Date.now()}`,
          name_ar: nameAr,
          name_en: nameEn || null,
          slug: slug.toLowerCase().replace(/\s+/g, '-'),
          parent_id: parentId ?? null,
          is_active: true,
          created_at: new Date().toISOString(),
        };
        setCategories((prev) => [...prev, created]);
        notify('تمت إضافة التصنيف بنجاح', 'success');
        return true;
      }
      if (!token) return false;
      try {
        await api.categories.create(token, { nameAr, nameEn, slug, parentId });
        await refreshCatalog();
        notify('تمت إضافة التصنيف بنجاح', 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'فشل إضافة التصنيف', 'error');
        return false;
      }
    },
    [isDemoMode, notify, refreshCatalog, token],
  );

  const adminCreateCoupon = useCallback(
    async (payload: {
      code: string;
      discountType: 'percentage' | 'fixed';
      discountValue: number;
      minOrderAmount?: number;
      maxDiscount?: number;
      usageLimit?: number;
    }) => {
      if (isDemoMode) {
        const created: Coupon = {
          id: `cpn-${Date.now()}`,
          code: payload.code.trim().toUpperCase(),
          discount_type: payload.discountType,
          discount_value: String(payload.discountValue),
          min_order_amount: String(payload.minOrderAmount ?? 0),
          max_discount:
            payload.maxDiscount !== undefined ? String(payload.maxDiscount) : null,
          usage_limit: payload.usageLimit ?? null,
          used_count: 0,
          starts_at: new Date().toISOString(),
          expires_at: null,
          is_active: true,
          created_at: new Date().toISOString(),
        };
        setCoupons((prev) => [created, ...prev]);
        notify(`تم إنشاء الكوبون ${created.code}`, 'success');
        return true;
      }
      if (!token) return false;
      try {
        await api.coupons.create(token, payload);
        notify('تم إنشاء الكوبون بنجاح', 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'فشل إنشاء الكوبون', 'error');
        return false;
      }
    },
    [isDemoMode, notify, token],
  );

  const adminToggleCoupon = useCallback(
    async (id: string, isActive: boolean) => {
      if (isDemoMode) {
        setCoupons((prev) =>
          prev.map((c) => (c.id === id ? { ...c, is_active: isActive } : c)),
        );
        notify(isActive ? 'تم تفعيل الكوبون' : 'تم إيقاف الكوبون', 'info');
        return true;
      }
      if (!token) return false;
      try {
        await api.coupons.update(token, id, isActive);
        notify('تم تحديث حالة الكوبون', 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'فشل تحديث الكوبون', 'error');
        return false;
      }
    },
    [isDemoMode, notify, token],
  );

  const filteredProducts = useMemo(() => {
    if (!isDemoMode) return products;
    let list = products.filter((p) => p.is_active);
    if (selectedCategorySlug) {
      list = list.filter((p) => p.category_slug === selectedCategorySlug);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name_ar.toLowerCase().includes(q) ||
          (p.name_en ?? '').toLowerCase().includes(q) ||
          (p.description ?? '').toLowerCase().includes(q),
      );
    }
    if (sortBy === 'price_asc') {
      list = [...list].sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'price_desc') {
      list = [...list].sort((a, b) => Number(b.price) - Number(a.price));
    }
    return list;
  }, [isDemoMode, products, searchQuery, selectedCategorySlug, sortBy]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const cartSubtotal = useMemo(
    () =>
      Number(
        cart
          .reduce(
            (sum, item) => sum + Number(item.product.price) * item.quantity,
            0,
          )
          .toFixed(2),
      ),
    [cart],
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications],
  );

  const value: SouqakContextValue = {
    token,
    isDemoMode,
    apiConnected,
    loading,
    profile,
    categories,
    products: filteredProducts,
    sellers,
    wallet,
    walletTransactions,
    rewards,
    notifications,
    unreadCount,
    orders,
    cart,
    cartCount,
    cartSubtotal,
    searchQuery,
    selectedCategorySlug,
    sortBy,
    isCartOpen,
    isAuthOpen,
    isNotificationsOpen,
    activeProduct,
    toasts,
    setSearchQuery,
    setSelectedCategorySlug,
    setSortBy,
    setCartOpen,
    setAuthOpen,
    setNotificationsOpen,
    setActiveProduct,
    toggleDemoMode,
    notify,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    login,
    register,
    forgotPassword,
    logout,
    updateProfile,
    validateCoupon,
    placeOrder,
    confirmCardPayment,
    cancelOrder,
    depositWallet,
    withdrawWallet,
    redeemRewardPoints,
    markNotificationRead,
    markAllNotificationsRead,
    applyAsSeller,
    updateStoreName,
    createProduct,
    updateProduct,
    deactivateProduct,
    getAdminState,
    adminUpdateSellerStatus,
    adminUpdateProductStatus,
    adminUpdateOrderStatus,
    adminCreateCategory,
    adminCreateCoupon,
    adminToggleCoupon,
    refreshCatalog,
    refreshAccount,
  };

  return (
    <SouqakContext.Provider value={value}>{children}</SouqakContext.Provider>
  );
}

export function useSouqak() {
  const ctx = useContext(SouqakContext);
  if (!ctx) {
    throw new Error('useSouqak must be used within SouqakProvider');
  }
  return ctx;
}
