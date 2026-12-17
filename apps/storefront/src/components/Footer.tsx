import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white py-6 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-800 dark:text-slate-200">
            منصة سوقك (Souqak Marketplace)
          </span>
          <span>•</span>
          <span>متاجر متعددة التجار بالريال السعودي</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/" className="hover:text-emerald-600">
            المتجر
          </Link>
          <Link href="/orders" className="hover:text-emerald-600">
            الطلبات
          </Link>
          <Link href="/wallet" className="hover:text-emerald-600">
            المحفظة
          </Link>
          <Link href="/seller" className="hover:text-emerald-600">
            بوابة البائع
          </Link>
          <Link href="/admin" className="hover:text-emerald-600">
            الإدارة
          </Link>
        </div>
      </div>
    </footer>
  );
}
