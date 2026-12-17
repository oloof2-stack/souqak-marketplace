export type SellerStatus = 'pending' | 'active' | 'suspended';
export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'processing'
  | 'completed'
  | 'cancelled'
  | 'refunded';
export type PaymentMethod = 'wallet' | 'card' | 'cod';
export type AdminRole = 'owner' | 'admin' | 'manager' | 'support' | 'finance';

export interface Category {
  id: string;
  name_ar: string;
  name_en: string | null;
  slug: string;
  parent_id?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Seller {
  id: string;
  user_id: string;
  store_name: string;
  status: SellerStatus;
  created_at: string;
  full_name?: string | null;
  phone?: string | null;
}

export interface Product {
  id: string;
  seller_id: string | null;
  category_id: string | null;
  name_ar: string;
  name_en: string | null;
  description: string | null;
  price: string | number;
  currency: string;
  stock: number;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
  category_name_ar?: string | null;
  category_name_en?: string | null;
  category_slug?: string | null;
  seller_store_name?: string | null;
}

export interface UserProfile {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  roles: string[];
  seller: {
    id: string;
    store_name: string;
    status: SellerStatus;
  } | null;
}

export interface Wallet {
  id: string;
  user_id: string;
  balance: string;
  pending_balance: string;
  currency: string;
  status: 'active' | 'frozen' | 'closed';
  created_at: string;
  updated_at: string;
}

export interface WalletTransaction {
  id: string;
  wallet_id: string;
  order_id: string | null;
  transaction_type:
    | 'deposit'
    | 'purchase'
    | 'refund'
    | 'withdrawal'
    | 'reward'
    | 'adjustment';
  direction: 'credit' | 'debit';
  amount: string;
  balance_before: string;
  balance_after: string;
  reference_number: string;
  idempotency_key: string;
  description: string | null;
  created_at: string;
}

export interface RewardSummary {
  id: string;
  user_id: string;
  points: number;
  estimatedSarValue: number;
  conversionRate: string;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type: string;
  is_read: boolean;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id: string;
  status: OrderStatus;
  total_amount: string;
  currency: string;
  created_at: string;
  updated_at: string;
  customer_name?: string | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: string;
  total_price: string;
}

export interface PaymentRecord {
  id: string;
  order_id: string;
  amount: string;
  currency: string;
  payment_method: string;
  provider: string | null;
  provider_reference: string | null;
  status: 'pending' | 'successful' | 'failed' | 'refunded';
  created_at: string;
  paid_at: string | null;
}

export interface OrderDetail {
  order: Order;
  items: OrderItem[];
  payments: PaymentRecord[];
  couponUsage: { code: string; discount_amount: string } | null;
}

export interface Coupon {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: string;
  min_order_amount: string;
  max_discount: string | null;
  usage_limit: number | null;
  used_count: number;
  starts_at: string;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface CouponValidation {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountAmount: number;
  finalTotal: number;
}

export interface AdminDashboardStats {
  users_count: number;
  active_sellers: number;
  pending_sellers: number;
  active_products: number;
  orders_count: number;
  total_revenue: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
