'use client';

import { useEffect } from 'react';
import { useLanguage } from '../lib/language';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSouqak } from '../context/SouqakContext';

const NAV_LINKS = [
  { href: '/', label: 'المتجر', en:'Shop' },
  { href: '/orders', label: 'الطلبات', en:'Orders' },
  { href: '/wallet', label: 'المحفظة والمكافآت', en:'Wallet & rewards' },
  { href: '/seller', label: 'بوابة البائع', en:'Seller' },
  { href: '/admin', label: 'لوحة الإدارة', en:'Admin' },
];

export function Navbar() {
  const pathname = usePathname();
  const {lang,t,setLanguage} = useLanguage();
  useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';},[lang]);
  const {
    profile,
    wallet,
    rewards,
    cartCount,
    unreadCount,
    searchQuery,
    setSearchQuery,
    setCartOpen,
    setAuthOpen,
    setNotificationsOpen,
    isDemoMode,
    apiConnected,
  } = useSouqak();

  return (
    <>
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111111] text-base font-bold text-white shadow-[3px_3px_0_#ffd83d]">
                س
              </span>
              <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                {t("سوقك","SOUQAK")}
              </span>
            </Link>

            <button
              type="button"
              disabled
              title="حالة اتصال الخادم"
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                isDemoMode
                  ? 'bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 dark:text-amber-300'
                  : apiConnected
                    ? 'bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {isDemoMode
                ? t('وضع تفاعلي تجريبي','Demo mode')
                : apiConnected
                  ? t('متصل بالخادم الحي','Connected')
                  : t('الخادم غير متصل','Server offline')}
            </button>
          </div>

          <div className="order-last w-full md:order-none md:w-auto md:flex-1 md:max-w-md">
            <div className="relative flex items-center">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("ابحث عن منتج أو متجر أو فئة...","Search products, stores or categories...")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute left-3 text-xs text-slate-400 hover:text-slate-600"
                >
                  مسح
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <button type="button" onClick={()=>setLanguage(lang==='ar'?'en':'ar')} className="rounded-xl border px-3 py-2 font-bold" aria-label="Change language">{lang==='ar'?'EN':'عربي'}</button>
            <Link
              href="/wallet"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-medium text-slate-700 transition hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 sm:flex"
            >
              <span>المحفظة:</span>
              <strong className="text-emerald-600 dark:text-emerald-400">
                {wallet ? `${Number(wallet.balance).toFixed(2)} ر.س` : '0.00 ر.س'}
              </strong>
            </Link>

            <Link
              href="/wallet"
              className="hidden items-center rounded-xl bg-amber-500/15 px-3 py-2 font-semibold text-amber-700 transition hover:bg-amber-500/25 dark:text-amber-300 md:flex"
            >
              {rewards ? `${rewards.points} نقطة` : '0 نقطة'}
            </Link>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              className="relative rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {t("الإشعارات","Notifications")}
              {unreadCount > 0 && (
                <span className="mr-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[11px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <span>{t("السلة","Cart")}</span>
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-700 transition hover:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {profile ? profile.full_name || profile.email || 'حسابي' : t('دخول / تسجيل','Sign in / Register')}
            </button>
          </div>
        </div>

        <nav className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs sm:text-sm">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 font-medium transition ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {t(link.label,link.en)}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t z-40 grid grid-cols-5 md:hidden text-xs text-black">{NAV_LINKS.map(link=><Link key={link.href} href={link.href} className={`text-center py-4 ${pathname===link.href?'font-bold border-t-2 border-[#ff5a36]':''}`}>{t(link.label,link.en)}</Link>)}</nav>
    </>
  );
}
