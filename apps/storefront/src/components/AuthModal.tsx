'use client';

import { useState } from 'react';
import { useSouqak } from '../context/SouqakContext';

export function AuthModal() {
  const {
    isAuthOpen,
    setAuthOpen,
    profile,
    login,
    register,
    forgotPassword,
    logout,
    updateProfile,
  } = useSouqak();

  const [tab, setTab] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [busy, setBusy] = useState(false);

  if (!isAuthOpen) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (tab === 'login') {
        await login(email, password);
      } else if (tab === 'register') {
        await register(email, password);
      } else {
        await forgotPassword(email);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateProfile(fullName, phone);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <h2 className="text-lg font-bold">
            {profile ? 'إعدادات الحساب الشخصي' : 'حسابك في سوقك'}
          </h2>
          <button
            type="button"
            onClick={() => setAuthOpen(false)}
            className="rounded-lg border border-slate-200 px-3 py-1 text-xs hover:bg-slate-100 dark:border-slate-700"
          >
            إغلاق
          </button>
        </div>

        {profile ? (
          <form onSubmit={handleProfileSave} className="mt-4 space-y-4">
            <div className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-900">
              <div className="text-slate-500">البريد الإلكتروني</div>
              <div className="mt-0.5 font-semibold">{profile.email || '—'}</div>
              {profile.roles.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {profile.roles.map((r) => (
                    <span
                      key={r}
                      className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                الاسم الكامل
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: أحمد العتيبي"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                رقم الجوال
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="05XXXXXXXX"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                حفظ التعديلات
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setAuthOpen(false);
                }}
                className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900"
              >
                تسجيل الخروج
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 text-xs dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setTab('login')}
                className={`rounded-lg py-2 font-semibold ${
                  tab === 'login'
                    ? 'bg-white text-emerald-600 shadow-xs dark:bg-slate-800'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                تسجيل الدخول
              </button>
              <button
                type="button"
                onClick={() => setTab('register')}
                className={`rounded-lg py-2 font-semibold ${
                  tab === 'register'
                    ? 'bg-white text-emerald-600 shadow-xs dark:bg-slate-800'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                حساب جديد
              </button>
              <button
                type="button"
                onClick={() => setTab('forgot')}
                className={`rounded-lg py-2 font-semibold ${
                  tab === 'forgot'
                    ? 'bg-white text-emerald-600 shadow-xs dark:bg-slate-800'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                نسيت كلمة المرور
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              {tab !== 'forgot' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    كلمة المرور {tab === 'register' && '(12 حرفاً على الأقل)'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={tab === 'register' ? 12 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {busy
                  ? 'جاري المعالجة...'
                  : tab === 'login'
                    ? 'دخول'
                    : tab === 'register'
                      ? 'إنشاء الحساب'
                      : 'إرسال رابط الاستعادة'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
