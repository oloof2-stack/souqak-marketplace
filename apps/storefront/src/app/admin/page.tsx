'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { useSouqak } from '../../context/SouqakContext';
import type {
  AdminDashboardStats,
  AuditLog,
  Coupon,
  Order,
  OrderStatus,
  Product,
  Seller,
} from '../../lib/types';

export default function AdminDashboardPage() {
  const {
    profile,
    token,
    categories,
    refreshCatalog,
    isDemoMode,
    setAuthOpen,
    getAdminState,
    adminUpdateSellerStatus,
    adminUpdateProductStatus,
    adminUpdateOrderStatus,
    adminCreateCategory,
    adminCreateCoupon,
    adminToggleCoupon,
  } = useSouqak();

  const [tab, setTab] = useState<'sellers' | 'products' | 'orders' | 'marketing' | 'audit'>('sellers');
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [catNameAr, setCatNameAr] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [parentId,setParentId]=useState('');

  const [cpnCode, setCpnCode] = useState('');
  const [cpnType, setCpnType] = useState<'percentage' | 'fixed'>('percentage');
  const [cpnValue, setCpnValue] = useState('15');

  const load = useCallback(async () => {
    try {
      const data = await getAdminState();
      setError(null);
      setStats(data.stats);
      setSellers(data.sellers);
      setProducts(data.products);
      setOrders(data.orders);
      setCoupons(data.coupons);
      setAuditLogs(data.auditLogs);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'صلاحيات الإدارة غير متوفرة',
      );
    }
  }, [getAdminState]);

  useEffect(() => {
    if (!isDemoMode && !profile) return;
    let cancelled = false;
    getAdminState()
      .then((data) => {
        if (cancelled) return;
        setError(null);
        setStats(data.stats);
        setSellers(data.sellers);
        setProducts(data.products);
        setOrders(data.orders);
        setCoupons(data.coupons);
        setAuditLogs(data.auditLogs);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : 'صلاحيات الإدارة غير متوفرة',
        );
      });
    return () => {
      cancelled = true;
    };
  }, [isDemoMode, profile, getAdminState]);

  if (!isDemoMode && !profile) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-4 dark:border-slate-800 dark:bg-slate-950">
        <h1 className="text-xl font-bold">لوحة تحكم الإدارة والمالك</h1>
        <p className="text-sm text-slate-500">
          سجّل الدخول بحساب يملك صلاحية Owner أو Admin للوصول إلى لوحة التحكم.
        </p>
        <button
          type="button"
          onClick={() => setAuthOpen(true)}
          className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white"
        >
          تسجيل الدخول
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">لوحة تحكم الإدارة (Owner / Admin)</h1>
          <p className="text-sm text-slate-500">
            اعتماد البائعين، مراقبة المنتجات والطلبات، إدارة الكوبونات، وسجل التدقيق.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
        >
          تحديث البيانات
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs text-slate-500">المبيعات</div>
            <div className="mt-1 text-lg font-bold text-emerald-600">
              {Number(stats.total_revenue).toFixed(2)} ر.س
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs text-slate-500">الطلبات</div>
            <div className="mt-1 text-lg font-bold">{stats.orders_count}</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs text-slate-500">بائعون نشطون</div>
            <div className="mt-1 text-lg font-bold">{stats.active_sellers}</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs text-slate-500">بانتظار الاعتماد</div>
            <div className="mt-1 text-lg font-bold text-amber-500">
              {stats.pending_sellers}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs text-slate-500">المنتجات النشطة</div>
            <div className="mt-1 text-lg font-bold">{stats.active_products}</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs text-slate-500">المستخدمون</div>
            <div className="mt-1 text-lg font-bold">{stats.users_count}</div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'sellers', label: 'البائعون' },
          { id: 'products', label: 'المنتجات' },
          { id: 'orders', label: 'الطلبات' },
          { id: 'marketing', label: 'التصنيفات والكوبونات' },
          { id: 'audit', label: 'سجل التدقيق' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === item.id
                ? 'bg-emerald-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Sellers Tab */}
      {tab === 'sellers' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-950">
          {sellers.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0 dark:border-slate-800"
            >
              <div>
                <div className="font-bold text-sm">{s.store_name}</div>
                <div className="text-xs text-slate-500">الحالة: {s.status}</div>
              </div>
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={async () => {
                    await adminUpdateSellerStatus(s.id, 'active');
                    await load();
                  }}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white"
                >
                  اعتماد
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await adminUpdateSellerStatus(s.id, 'suspended');
                    await load();
                  }}
                  className="rounded-lg border border-rose-200 px-3 py-1.5 font-semibold text-rose-600 dark:border-rose-900"
                >
                  تعليق
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Products Tab */}
      {tab === 'products' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-950">
          {products.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0 dark:border-slate-800"
            >
              <div>
                <div className="font-bold text-sm">{p.name_ar}</div>
                <div className="text-xs text-slate-500">
                  {Number(p.price).toFixed(2)} ر.س • الحالة:{' '}
                  {p.is_active ? 'نشط' : 'موقوف'}
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminUpdateProductStatus(p.id, !p.is_active);
                  await load();
                }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                  p.is_active
                    ? 'border border-rose-200 text-rose-600 dark:border-rose-900'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                {p.is_active ? 'إيقاف العرض' : 'تفعيل العرض'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-950">
          {orders.map((o) => (
            <div
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0 dark:border-slate-800"
            >
              <div>
                <div className="font-bold text-sm">
                  طلب #{o.order_number} — {Number(o.total_amount).toFixed(2)} ر.س
                </div>
                <div className="text-xs text-slate-500">
                  الحالة الحالية: {o.status}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {(o.status === 'paid' ? ['processing'] as OrderStatus[] : o.status === 'processing' ? ['completed'] as OrderStatus[] : []).map(
                  (next) => (
                    <button
                      key={next}
                      type="button"
                      onClick={async () => {
                        await adminUpdateOrderStatus(o.id, next);
                        await load();
                      }}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium hover:bg-slate-100 dark:border-slate-700"
                    >
                      تحويل إلى {next}
                    </button>
                  ),
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Marketing & Categories Tab */}
      {tab === 'marketing' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if(!await adminCreateCategory(catNameAr, catNameEn, catSlug,parentId||undefined)) return;
              setParentId('');
              setCatNameAr('');
              setCatNameEn('');
              setCatSlug('');
            }}
            className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-950"
          >
            <h2 className="font-bold text-sm">إضافة تصنيف جديد</h2>
            <input
              type="text"
              required
              value={catNameAr}
              onChange={(e) => setCatNameAr(e.target.value)}
              placeholder="الاسم بالعربية (مثال: مستلزمات السفر)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="text"
              value={catNameEn}
              onChange={(e) => setCatNameEn(e.target.value)}
              placeholder="الاسم بالإنجليزية"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="text"
              required
              value={catSlug}
              onChange={(e) => setCatSlug(e.target.value)}
              placeholder="Slug (مثال: travel-gear)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-900"
            />
            <select value={parentId} onChange={e=>setParentId(e.target.value)} className="w-full border rounded-xl p-2"><option value="">تصنيف رئيسي</option>{categories.filter(c=>!c.parent_id).map(c=><option key={c.id} value={c.id}>{c.name_ar}</option>)}</select>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white"
            >
              إضافة التصنيف
            </button>
          </form>
          <div className="rounded-2xl border bg-white p-4 space-y-2"><h2 className="font-bold">إدارة التصنيفات</h2>{categories.map(c=><div key={c.id} className="flex flex-wrap items-center justify-between border-b p-2 text-sm"><span>{c.parent_id?'↳ ':''}{c.name_ar} / {c.name_en}</span><button type="button" className="border rounded-lg p-2" onClick={async()=>{if(!token)return;const ar=window.prompt('الاسم بالعربية',c.name_ar);if(!ar?.trim())return;const en=window.prompt('الاسم بالإنجليزية',c.name_en||'');if(en===null)return;try{await api.categories.update(token,c.id,{nameAr:ar,nameEn:en});await refreshCatalog();}catch(err){setError(err instanceof Error?err.message:'تعذر تحديث التصنيف');}}}>تعديل</button></div>)}</div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-950">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await adminCreateCoupon({
                  code: cpnCode,
                  discountType: cpnType,
                  discountValue: Number(cpnValue),
                });
                setCpnCode('');
                await load();
              }}
              className="space-y-3"
            >
              <h2 className="font-bold text-sm">إنشاء كوبون خصم</h2>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={cpnCode}
                  onChange={(e) => setCpnCode(e.target.value)}
                  placeholder="الكود"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono uppercase dark:border-slate-700 dark:bg-slate-900"
                />
                <select
                  value={cpnType}
                  onChange={(e) =>
                    setCpnType(e.target.value as 'percentage' | 'fixed')
                  }
                  className="rounded-xl border border-slate-200 px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="percentage">نسبة %</option>
                  <option value="fixed">مبلغ ثابت</option>
                </select>
                <input
                  type="number"
                  min={1}
                  required
                  value={cpnValue}
                  onChange={(e) => setCpnValue(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white"
              >
                حفظ الكوبون
              </button>
            </form>

            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between text-xs"
                >
                  <span>
                    <strong className="font-mono">{c.code}</strong> —{' '}
                    {c.discount_value}{' '}
                    {c.discount_type === 'percentage' ? '%' : 'ر.س'}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminToggleCoupon(c.id, !c.is_active);
                      await load();
                    }}
                    className={`rounded-lg px-3 py-1 font-semibold ${
                      c.is_active
                        ? 'bg-emerald-500/15 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {c.is_active ? 'نشط (إيقاف)' : 'معطل (تفعيل)'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Audit Tab */}
      {tab === 'audit' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 text-xs dark:border-slate-800 dark:bg-slate-950">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-2 last:border-0 dark:border-slate-800"
            >
              <span className="font-mono font-semibold text-emerald-600">
                {log.action === 'seller.status_updated' ? 'تحديث حالة البائع' : log.action}
              </span>
              <span className="text-slate-500">
                {log.entity_type} • {JSON.stringify(log.details)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
