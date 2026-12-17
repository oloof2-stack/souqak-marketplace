'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useSouqak } from '../../context/SouqakContext';

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: 'بانتظار الدفع', color: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
  paid: { label: 'مدفوع', color: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
  processing: { label: 'قيد التجهيز', color: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' },
  completed: { label: 'مكتمل', color: 'bg-emerald-600 text-white' },
  cancelled: { label: 'ملغى', color: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  refunded: { label: 'مسترد للمحفظة', color: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' },
};

export default function OrdersPage() {
  const {
    profile,
    orders,
    isDemoMode,
    setAuthOpen,
    confirmCardPayment,
    cancelOrder,
  } = useSouqak();
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!isDemoMode && !profile) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-4 dark:border-slate-800 dark:bg-slate-950">
        <h1 className="text-xl font-bold">سجل الطلبات</h1>
        <p className="text-sm text-slate-500">
          سجّل الدخول لعرض طلباتك وتتبعها وإدارتها.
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
          <h1 className="text-2xl font-bold">طلباتي ({orders.length})</h1>
          <p className="text-sm text-slate-500">
            تتبع الطلبات، أو الإلغاء والاسترداد للمدفوعات المؤهلة.
          </p>
        </div>
        <Link
          href="/"
          className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
        >
          متابعة التسوق
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950">
          لم تقم بأي طلبات حتى الآن.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(({ order, items, payments, couponUsage }) => {
            const badge = STATUS_LABELS[order.status] ?? {
              label: order.status,
              color: 'bg-slate-100 text-slate-700',
            };
            const canPay = isDemoMode && order.status === 'pending';
            const canCancel =
              order.status === 'pending' || order.status === 'paid';

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <span className="text-base font-bold">
                      طلب #{order.order_number}
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.color}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <div className="text-base font-bold text-emerald-600">
                    {Number(order.total_amount).toFixed(2)} ر.س
                  </div>
                </div>

                <div className="space-y-2 text-xs sm:text-sm">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2 dark:bg-slate-900"
                    >
                      <span>
                        {item.product_name} × {item.quantity}
                      </span>
                      <span className="font-semibold">
                        {Number(item.total_price).toFixed(2)} ر.س
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <div className="flex flex-wrap gap-3">
                    {payments[0] && (
                      <span>
                        طريقة الدفع: <strong>{payments[0].payment_method}</strong> (
                        {payments[0].status})
                      </span>
                    )}
                    {couponUsage && (
                      <span className="text-emerald-600">
                        كوبون: <strong>{couponUsage.code}</strong> (-
                        {Number(couponUsage.discount_amount).toFixed(2)} ر.س)
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {canPay && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={async () => {
                          setBusyId(order.id);
                          await confirmCardPayment(order.id);
                          setBusyId(null);
                        }}
                        className="rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        تأكيد الدفع الآن
                      </button>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={async () => {
                          setBusyId(order.id);
                          await cancelOrder(order.id);
                          setBusyId(null);
                        }}
                        className="rounded-xl border border-rose-200 px-4 py-2 font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900"
                      >
                        {order.status === 'paid'
                          ? 'إلغاء واسترداد للمحفظة'
                          : 'إلغاء الطلب'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
