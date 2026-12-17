'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useSouqak } from '../context/SouqakContext';
import type { CouponValidation, PaymentMethod } from '../lib/types';

export function CartDrawer() {
  const router = useRouter();
  const {
    isCartOpen,
    setCartOpen,
    cart,
    cartSubtotal,
    wallet,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    validateCoupon,
    placeOrder,
  } = useSouqak();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidation | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wallet');
  const [submitting, setSubmitting] = useState(false);

  if (!isCartOpen) return null;

  const discount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const finalTotal = Math.max(0, Number((cartSubtotal - discount).toFixed(2)));

  const handleApplyCoupon = async () => {
    if (!couponInput.trim() || cartSubtotal <= 0) return;
    const result = await validateCoupon(couponInput, cartSubtotal);
    if (result) {
      setAppliedCoupon(result);
    }
  };

  const handleCheckout = async () => {
    setSubmitting(true);
    try {
      const created = await placeOrder(
        paymentMethod,
        appliedCoupon?.code,
      );
      if (created) {
        setAppliedCoupon(null);
        setCouponInput('');
        router.push('/orders');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl dark:bg-slate-950">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            سلة المشتريات وإتمام الطلب
          </h2>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
          >
            إغلاق
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-800">
              سلة التسوق فارغة حالياً. أضف منتجات من المتجر للبدء.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>عدد الأصناف: {cart.length}</span>
                <button
                  type="button"
                  onClick={() => {
                    clearCart();
                    setAppliedCoupon(null);
                  }}
                  className="text-rose-600 hover:underline"
                >
                  إفراغ السلة
                </button>
              </div>

              <div className="space-y-3">
                {cart.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-sm text-slate-900 dark:text-white">
                          {product.name_ar}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {Number(product.price).toFixed(2)} ر.س × {quantity}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        className="text-xs text-rose-600 hover:underline"
                      >
                        حذف
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQuantity(product.id, quantity - 1)
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-sm font-bold hover:bg-slate-100 dark:border-slate-700"
                        >
                          -
                        </button>
                        <span className="min-w-6 text-center text-sm font-semibold">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQuantity(product.id, quantity + 1)
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-sm font-bold hover:bg-slate-100 dark:border-slate-700"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-bold text-sm text-emerald-600">
                        {(Number(product.price) * quantity).toFixed(2)} ر.س
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon Box */}
              <div className="rounded-xl border border-slate-200 p-3.5 space-y-2.5 dark:border-slate-800">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  كوبون الخصم (جرّب: SOUQAK10 أو WELCOME25)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="أدخل كود الكوبون"
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono uppercase focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600"
                  >
                    تطبيق
                  </button>
                </div>
                {appliedCoupon && (
                  <div className="flex items-center justify-between text-xs text-emerald-600">
                    <span>تم تطبيق {appliedCoupon.code}</span>
                    <button
                      type="button"
                      onClick={() => setAppliedCoupon(null)}
                      className="text-rose-500 hover:underline"
                    >
                      إلغاء الكوبون
                    </button>
                  </div>
                )}
              </div>

              {/* Payment Method */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  اختر طريقة الدفع:
                </div>
                <div className="grid gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('wallet')}
                    className={`flex items-center justify-between rounded-xl border p-3 text-right transition ${
                      paymentMethod === 'wallet'
                        ? 'border-emerald-600 bg-emerald-500/10 font-semibold text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <span>محفظة سوقك (خصم فوري)</span>
                    <span>
                      {wallet ? `${Number(wallet.balance).toFixed(2)} ر.س` : '0.00 ر.س'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled title="بانتظار ربط بوابة الدفع"
                    className={`flex items-center justify-between rounded-xl border p-3 text-right transition ${
                      paymentMethod === 'card'
                        ? 'border-emerald-600 bg-emerald-500/10 font-semibold text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <span>بطاقة مدى / فيزا / ماستركارد</span>
                    <span>غير متاح حالياً</span>
                  </button>
                  <button
                    type="button"
                    disabled title="بانتظار ربط الشحن والتحصيل"
                    className={`flex items-center justify-between rounded-xl border p-3 text-right transition ${
                      paymentMethod === 'cod'
                        ? 'border-emerald-600 bg-emerald-500/10 font-semibold text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <span>الدفع عند الاستلام</span>
                    <span>غير متاح حالياً</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-slate-200 p-5 space-y-3 dark:border-slate-800">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>المجموع الفرعي</span>
                <span>{cartSubtotal.toFixed(2)} ر.س</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>الخصم</span>
                  <span>-{discount.toFixed(2)} ر.س</span>
                </div>
              )}
              <div className="flex justify-between pt-2 text-base font-bold text-slate-900 dark:text-white">
                <span>الإجمالي النهائي</span>
                <span>{finalTotal.toFixed(2)} ر.س</span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleCheckout}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {submitting ? 'جاري تنفيذ الطلب...' : 'تأكيد وإتمام الطلب'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
