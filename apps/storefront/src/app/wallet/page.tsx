'use client';

import { useState } from 'react';
import { useSouqak } from '../../context/SouqakContext';

export default function WalletPage() {
  const {
    profile,
    isDemoMode,
    setAuthOpen,
    wallet,
    walletTransactions,
    rewards,
    depositWallet,
    withdrawWallet,
    redeemRewardPoints,
  } = useSouqak();

  const [depositAmount, setDepositAmount] = useState('250');
  const [withdrawAmount, setWithdrawAmount] = useState('100');
  const [redeemPoints, setRedeemPoints] = useState('100');
  const [busy, setBusy] = useState(false);

  if (!isDemoMode && !profile) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-4 dark:border-slate-800 dark:bg-slate-950">
        <h1 className="text-xl font-bold">المحفظة ونقاط المكافآت</h1>
        <p className="text-sm text-slate-500">
          سجّل الدخول لعرض رصيدك وسجل العمليات المالية واستبدال النقاط.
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
      <div>
        <h1 className="text-2xl font-bold">المحفظة المالية والمكافآت</h1>
        <p className="text-sm text-slate-500">
          إدارة الرصيد بالريال السعودي، سجل العمليات الموثق، وتحويل نقاط الولاء إلى رصيد فوري.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Wallet Card */}
        <div className="rounded-3xl bg-gradient-to-l from-emerald-700 to-teal-700 p-6 text-white space-y-5">
          <div>
            <div className="text-xs text-emerald-100">الرصيد المتاح حالياً</div>
            <div className="mt-1 text-3xl font-bold">
              {wallet ? `${Number(wallet.balance).toFixed(2)} ر.س` : '0.00 ر.س'}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-white/10 p-3 space-y-2">
              <label className="block text-xs text-emerald-50">
                شحن المحفظة (غير متاح حتى ربط الدفع)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={busy || !isDemoMode}
                  onClick={async () => {
                    setBusy(true);
                    await depositWallet(Number(depositAmount), 'شحن رصيد مباشر');
                    setBusy(false);
                  }}
                  className="whitespace-nowrap rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
                >
                  شحن
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 p-3 space-y-2">
              <label className="block text-xs text-emerald-50">
                سحب من المحفظة (غير متاح حتى ربط التحويلات)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={busy || !isDemoMode}
                  onClick={async () => {
                    setBusy(true);
                    await withdrawWallet(Number(withdrawAmount), 'طلب سحب بنكي');
                    setBusy(false);
                  }}
                  className="whitespace-nowrap rounded-lg bg-white/20 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/30"
                >
                  سحب
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Rewards Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs text-slate-500">
                نقاط المكافآت (كل 10 نقاط = 1 ر.س)
              </div>
              <div className="mt-1 text-3xl font-bold text-amber-500">
                {rewards ? `${rewards.points} نقطة` : '0 نقطة'}
              </div>
            </div>
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
              تساوي{' '}
              {rewards ? `${rewards.estimatedSarValue.toFixed(2)} ر.س` : '0.00 ر.س'}
            </span>
          </div>

          <div className="rounded-2xl bg-slate-50 p-4 space-y-2 dark:bg-slate-900">
            <label className="block text-xs font-semibold">
              تحويل النقاط إلى رصيد محفظة (مضاعفات 10)
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                min={10}
                step={10}
                value={redeemPoints}
                onChange={(e) => setRedeemPoints(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  await redeemRewardPoints(Number(redeemPoints));
                  setBusy(false);
                }}
                className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
              >
                استبدال بالمحفظة
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-950">
        <h2 className="text-base font-bold">سجل العمليات المالية (Ledger)</h2>
        {walletTransactions.length === 0 ? (
          <p className="text-sm text-slate-500">لا توجد عمليات مسجلة بعد.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="py-2.5 pl-3">النوع</th>
                  <th className="py-2.5 pl-3">الوصف</th>
                  <th className="py-2.5 pl-3">المبلغ</th>
                  <th className="py-2.5 pl-3">الرصيد قبل</th>
                  <th className="py-2.5">الرصيد بعد</th>
                </tr>
              </thead>
              <tbody>
                {walletTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-b border-slate-100 last:border-0 dark:border-slate-900"
                  >
                    <td className="py-3 pl-3 font-medium">{tx.transaction_type}</td>
                    <td className="py-3 pl-3 text-slate-600 dark:text-slate-300">
                      {tx.description || '—'}
                    </td>
                    <td
                      className={`py-3 pl-3 font-bold ${
                        tx.direction === 'credit'
                          ? 'text-emerald-600'
                          : 'text-rose-600'
                      }`}
                    >
                      {tx.direction === 'credit' ? '+' : '-'}
                      {Number(tx.amount).toFixed(2)} ر.س
                    </td>
                    <td className="py-3 pl-3 text-slate-500">
                      {Number(tx.balance_before).toFixed(2)}
                    </td>
                    <td className="py-3 font-semibold">
                      {Number(tx.balance_after).toFixed(2)} ر.س
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
