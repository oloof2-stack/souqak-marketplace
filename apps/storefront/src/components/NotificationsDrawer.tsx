'use client';

import { useSouqak } from '../context/SouqakContext';

export function NotificationsDrawer() {
  const {
    isNotificationsOpen,
    setNotificationsOpen,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useSouqak();

  if (!isNotificationsOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl dark:bg-slate-950">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-lg font-bold">مركز الإشعارات</h2>
          <div className="flex items-center gap-2">
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={() => void markAllNotificationsRead()}
                className="text-xs font-medium text-emerald-600 hover:underline"
              >
                تحديد الكل كمقروء
              </button>
            )}
            <button
              type="button"
              onClick={() => setNotificationsOpen(false)}
              className="rounded-lg border border-slate-200 px-3 py-1 text-xs hover:bg-slate-100 dark:border-slate-700"
            >
              إغلاق
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {notifications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-800">
              لا توجد إشعارات حالياً.
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border p-3.5 transition ${
                  item.is_read
                    ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950'
                    : 'border-emerald-500/40 bg-emerald-500/5'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-sm">{item.title}</div>
                  {!item.is_read && (
                    <button
                      type="button"
                      onClick={() => void markNotificationRead(item.id)}
                      className="text-[11px] font-medium text-emerald-600 hover:underline"
                    >
                      تمت القراءة
                    </button>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {item.message}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
