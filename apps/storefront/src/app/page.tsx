'use client';

import { useLanguage } from '../lib/language';
import Link from 'next/link';
import { useSouqak } from '../context/SouqakContext';

export default function HomePage() {
  const {lang,t}=useLanguage();
  const {
    categories,
    products,
    sellers,
    selectedCategorySlug,
    setSelectedCategorySlug,
    sortBy,
    setSortBy,
    addToCart,
    setActiveProduct,
    setCartOpen,
    searchQuery,
    setSearchQuery,
  } = useSouqak();

  const scrollToCatalog = () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-8 souq-home">
      <div className="flex gap-2 overflow-x-auto pb-2"><button onClick={()=>setSelectedCategorySlug('')} className="rounded-full bg-black text-white px-4 py-2 whitespace-nowrap">{t('لك خصيصاً','For you')}</button>{categories.slice(0,8).map(c=><button key={c.id} onClick={()=>{setSelectedCategorySlug(c.slug);scrollToCatalog();}} className="rounded-full bg-white border px-4 py-2 whitespace-nowrap">{lang==='en'?c.name_en||c.name_ar:c.name_ar}</button>)}</div>
      {/* Hero Banner */}
      <section className="rounded-[32px] bg-gradient-to-l from-[#111111] via-[#202020] to-[#383838] p-6 text-white shadow-sm sm:p-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl space-y-3">
            <span className="inline-block rounded-full bg-[#ffd83d] text-black px-3 py-1 text-xs font-semibold">
              {t("منصة سوقك متعددة التجار • SAR","SOUQAK multi-vendor marketplace • SAR")}
            </span>
            <h1 className="text-4xl font-black leading-tight sm:text-6xl">
              {t("كل ما تبحث عنه، في سوق واحد.","Everything you need, in one marketplace.")}
            </h1>
            <p className="text-sm leading-relaxed text-emerald-50/90 sm:text-base">
              {t("تصفّح المنتجات المتوفرة فعلياً من المتاجر، وتابع طلباتك من حسابك.","Browse real products from stores and track orders in your account.")}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="rounded-xl bg-[#ff5a36] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#e74b2c]"
              >
                {t("ابدأ التسوق","Start shopping")}
              </button>
              <Link
                href="/seller"
                className="rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                {t("انضم كبائع","Become a seller")}
              </Link>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                {t("فتح السلة","Open cart")}
              </button>
            </div>
          </div>

          <div className="relative min-h-[270px] min-w-[240px] overflow-hidden rounded-3xl grid place-items-center md:flex-1"><div aria-hidden="true" className="absolute w-60 h-60 bg-[#ffd83d] rounded-full -left-6 top-3"/><div aria-hidden="true" className="absolute w-36 h-36 rounded-full bg-[#ff5a36] -bottom-10 right-8"/><div aria-hidden="true" className="relative rotate-[-5deg] mt-8 w-40 h-44 bg-white text-black rounded-2xl grid place-items-center font-black text-5xl shadow-2xl"><div className="absolute -top-10 w-20 h-12 border-[10px] border-white rounded-t-full border-b-0"/>MK</div><div className="absolute top-4 right-3 rounded-xl bg-white text-black p-3 text-sm font-bold">{t('متاجر معتمدة','Approved stores')}: {sellers.filter(s=>s.status==='active').length}</div></div><div className="hidden">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <div className="text-emerald-100">متاجر معتمدة</div>
              <div className="mt-1 text-2xl font-bold">
                {sellers.filter((s) => s.status === 'active').length}
              </div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <div className="text-emerald-100">منتجات متوفرة</div>
              <div className="mt-1 text-2xl font-bold">{products.length}</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <div className="text-emerald-100">نقاط المكافآت</div>
              <div className="mt-1 text-base font-bold">استرداد نقدي</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <div className="text-emerald-100">حماية المحفظة</div>
              <div className="mt-1 text-base font-bold">سجل موثق</div>
            </div>
          </div>
        </div>
      </section>

      <section><h2 className="text-2xl font-black mb-3">{t('تسوّق حسب الفئة','Shop by category')}</h2><div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">{categories.filter(c=>!c.parent_id).slice(0,8).map((c,i)=><button key={c.id} onClick={()=>{setSelectedCategorySlug(c.slug);scrollToCatalog();}} className="rounded-3xl border border-neutral-200 bg-white p-4 text-black font-bold text-sm"><span aria-hidden="true" className="block text-3xl mb-2">{['📱','📲','💻','🏠','👕','👔','👗','👜'][i]}</span>{lang==='en'?c.name_en||c.name_ar:c.name_ar}</button>)}</div></section>
      {/* Filters & Sort */}
      <section id="catalog" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs sm:text-sm">
            <button
              type="button"
              onClick={() => setSelectedCategorySlug('')}
              className={`whitespace-nowrap rounded-full px-4 py-2 font-medium transition ${
                selectedCategorySlug === ''
                  ? 'bg-[#111111] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              {t("جميع التصنيفات","All categories")}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategorySlug(cat.slug)}
                className={`whitespace-nowrap rounded-full px-4 py-2 font-medium transition ${
                  selectedCategorySlug === cat.slug
                    ? 'bg-[#111111] text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {lang==='en'?cat.name_en||cat.name_ar:cat.name_ar}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <label htmlFor="sort-select" className="text-slate-500">
              {t("الترتيب:","Sort:")}
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-800 dark:bg-slate-900"
            >
              <option value="newest">{t("الأحدث","Newest")}</option>
              <option value="price_asc">{t("السعر: من الأقل للأعلى","Price: low to high")}</option>
              <option value="price_desc">{t("السعر: من الأعلى للأقل","Price: high to low")}</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-sm text-slate-500">
              {t("لا توجد منتجات مطابقة لخيارات البحث الحالية.","No matching products.")}
            </p>
            {(searchQuery || selectedCategorySlug) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategorySlug('');
                }}
                className="rounded-xl bg-[#111111] px-4 py-2 text-xs font-semibold text-white"
              >
                {t("إعادة ضبط الفلاتر","Reset filters")}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {products.map((product) => (
              <article
                key={product.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => setActiveProduct(product)}
                    className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-neutral-100 to-neutral-200 text-xs text-slate-500 transition hover:opacity-90"
                  >
                    {product.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.image_url}
                        alt={product.name_ar}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="px-3 text-center">
                        {product.name_en || product.name_ar}
                      </span>
                    )}
                  </button>

                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{product.seller_store_name || 'سوقك'}</span>
                    <span
                      className={
                        product.stock > 5
                          ? 'text-emerald-600 font-medium'
                          : product.stock > 0
                            ? 'text-amber-600 font-medium'
                            : 'text-rose-600 font-medium'
                      }
                    >
                      {product.stock > 0
                        ? `${t("متوفر","In stock")} (${product.stock})`
                        : t('نفدت الكمية','Out of stock')}
                    </span>
                  </div>

                  <h2 className="font-bold text-sm text-slate-900 dark:text-white">
                    {lang==='en'?product.name_en||product.name_ar:product.name_ar}
                  </h2>

                  {product.description && (
                    <p className="line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      {product.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <span className="text-base font-bold text-emerald-600">
                    {Number(product.price).toFixed(2)} ر.س
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveProduct(product)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      {t("التفاصيل","Details")}
                    </button>
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => addToCart(product, 1)}
                      className="rounded-lg bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-40"
                    >
                      {t("أضف للسلة","Add to cart")}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
