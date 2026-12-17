'use client';

import { useState } from 'react';
import { useSouqak } from '../context/SouqakContext';

export function ProductModal() {
  const { activeProduct, setActiveProduct, addToCart } = useSouqak();
  const [qty, setQty] = useState(1);

  if (!activeProduct) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3 dark:border-slate-800">
          <div>
            <span className="text-xs font-medium text-emerald-600">
              {activeProduct.category_name_ar || 'منتج مميز'} •{' '}
              {activeProduct.seller_store_name || 'سوقك'}
            </span>
            <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
              {activeProduct.name_ar}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveProduct(null);
              setQty(1);
            }}
            className="rounded-lg border border-slate-200 px-3 py-1 text-xs hover:bg-slate-100 dark:border-slate-700"
          >
            إغلاق
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="flex h-44 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-emerald-500/10 to-amber-500/10 text-sm text-slate-500">
            {activeProduct.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeProduct.image_url}
                alt={activeProduct.name_ar}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{activeProduct.name_en || activeProduct.name_ar}</span>
            )}
          </div>

          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {activeProduct.description || 'لا يوجد وصف إضافي لهذا المنتج.'}
          </p>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-900">
            <div>
              <div className="text-xs text-slate-500">السعر</div>
              <div className="text-xl font-bold text-emerald-600">
                {Number(activeProduct.price).toFixed(2)} ر.س
              </div>
            </div>
            <div className="text-left">
              <div className="text-xs text-slate-500">المخزون المتاح</div>
              <div className="font-semibold">
                {activeProduct.stock > 0
                  ? `${activeProduct.stock} قطعة`
                  : 'نفدت الكمية'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-2 py-1.5 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="h-7 w-7 rounded-lg font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                -
              </button>
              <span className="min-w-6 text-center text-sm font-semibold">
                {qty}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQty((q) => Math.min(Math.max(1, activeProduct.stock), q + 1))
                }
                className="h-7 w-7 rounded-lg font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={activeProduct.stock <= 0}
              onClick={() => {
                addToCart(activeProduct, qty);
                setActiveProduct(null);
                setQty(1);
              }}
              className="flex-1 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              أضف إلى السلة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
