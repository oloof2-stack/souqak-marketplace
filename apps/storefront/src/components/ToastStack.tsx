'use client';

import { useSouqak } from '../context/SouqakContext';

export function ToastStack() {
  const { toasts } = useSouqak();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
            toast.type === 'success'
              ? 'bg-emerald-600'
              : toast.type === 'error'
                ? 'bg-rose-600'
                : 'bg-slate-900'
          }`}
        >
          {toast.text}
        </div>
      ))}
    </div>
  );
}
