'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../../lib/api';
import type { Product } from '../../lib/types';
import { useLanguage } from '../../lib/language';
import { uploadProductImage } from '../../lib/product-image';
import { useSouqak } from '../../context/SouqakContext';

export default function SellerPortalPage() {
  const {
    profile,
    token,
    isDemoMode,
    setAuthOpen,
    categories,
    products,
    applyAsSeller,
    updateStoreName,
    createProduct,
    updateProduct,
    deactivateProduct,
  } = useSouqak();

  const [storeNameInput, setStoreNameInput] = useState(
    profile?.seller?.store_name ?? '',
  );
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [price, setPrice] = useState('199');
  const [stock, setStock] = useState('10');
  const [busy, setBusy] = useState(false);
  const {lang,t} = useLanguage();
  const fileInput=useRef<HTMLInputElement>(null);
  const [file,setFile] = useState<File|null>(null);
  const [editing,setEditing] = useState<Product|null>(null);
  const [search,setSearch] = useState('');
  const [filter,setFilter] = useState('all');
  const [preview,setPreview] = useState('');
  const [tab,setTab] = useState('overview');
  useEffect(()=>{if(!file){setPreview('');return;} const url=URL.createObjectURL(file);setPreview(url);return ()=>URL.revokeObjectURL(url);},[file]);
  const chooseFile=(f?:File)=>{if(!f)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>3*1024*1024||!f.size){setMessage('اختر صورة صالحة لا تتجاوز 3 MB');return;}setFile(f);setMessage('');};
  const resetForm=()=>{setEditing(null);setNameAr('');setNameEn('');setDescription('');setCategoryId('');setPrice('199');setStock('10');setFile(null);if(fileInput.current)fileInput.current.value='';};
  const [message,setMessage] = useState('');
  const [owned,setOwned] = useState<Product[]>([]);
  const sellerId = profile?.seller?.id;
  const refreshOwned = useCallback(async () => {
    if (!token || !sellerId) return;
    try {setOwned((await api.sellers.getMyProducts(token)).items);} catch {setMessage('تعذر تحميل منتجات المتجر');}
  },[token,sellerId]);
  useEffect(() => { void Promise.resolve().then(refreshOwned); },[refreshOwned]);

  if (!isDemoMode && !profile) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-4 dark:border-slate-800 dark:bg-slate-950">
        <h1 className="text-xl font-bold">بوابة البائع</h1>
        <p className="text-sm text-slate-500">
          سجّل الدخول للتقديم كبائع أو إدارة متجرك ومنتجاتك.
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

  const seller = profile?.seller ?? null;
  const myProducts = seller
    ? (isDemoMode ? products.filter((p) => p.seller_id === seller.id) : owned.filter(p=>p.seller_id===seller.id))
    : [];

  if (!seller) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-950">
        <h1 className="text-2xl font-bold">افتح متجرك في سوقك</h1>
        <p className="text-sm text-slate-500">
          أرسل طلب إنشاء متجر جديد، وبعد موافقة الإدارة يمكنك إضافة منتجاتك والبدء بالبيع فوراً.
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            await applyAsSeller(storeNameInput);
            setBusy(false);
          }}
          className="space-y-4"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold">
              اسم المتجر التجاري
            </label>
            <input
              type="text"
              required
              value={storeNameInput}
              onChange={(e) => setStoreNameInput(e.target.value)}
              placeholder="مثال: متجر الإبداع الرقمي"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            تقديم طلب فتح المتجر
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]" dir="rtl">
      <aside className="h-fit rounded-3xl bg-slate-900 p-5 text-white lg:sticky lg:top-4">
        <p className="text-xs text-emerald-300">سوقك | مركز التاجر</p><h2 className="mt-2 text-xl font-bold">{seller.store_name}</h2>
        <nav className="mt-6 grid gap-2" aria-label="أقسام المتجر">{[['overview','نظرة عامة'],['products','المنتجات والمخزون'],['settings','إعدادات المتجر']].map(([key,label])=><button key={key} type="button" onClick={()=>setTab(key)} className={`rounded-xl px-4 py-3 text-start text-sm ${tab===key?'bg-emerald-600 font-bold':'hover:bg-slate-800'}`}>{label}</button>)}</nav>
        <button type="button" disabled={busy||seller.status!=='active'} onClick={()=>{resetForm();setTab('products');}} className="mt-6 w-full rounded-xl bg-white px-3 py-3 font-bold text-slate-900 disabled:opacity-50">+ إضافة منتج</button>
      </aside>
      <main className="min-w-0 space-y-6">
      <div className="rounded-3xl bg-gradient-to-l from-slate-900 to-emerald-800 p-7 text-white"><p className="text-sm text-emerald-200">لوحة تحكم البائع · v0.3.2</p><h1 className="mt-2 text-2xl font-bold">أهلاً بك في مركز متجرك</h1><p className="mt-2 text-sm text-slate-200">إدارة منتجاتك ومخزونك من مكان واحد</p></div>
      {tab==='settings' && <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold">{seller.store_name}</h1>
            <span
              className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                seller.status === 'active'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : seller.status === 'pending'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'bg-rose-500/15 text-rose-700'
              }`}
            >
              {seller.status === 'active'
                ? 'نشط ومعتمد'
                : seller.status === 'pending'
                  ? 'بانتظار موافقة الإدارة'
                  : 'موقوف'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            إدارة اسم المتجر وإضافة المنتجات وتعديل الأسعار والمخزون.
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!storeNameInput.trim()) return;
            setBusy(true);
            await updateStoreName(storeNameInput);
            setBusy(false);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={storeNameInput || seller.store_name}
            onChange={(e) => setStoreNameInput(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600"
          >
            تحديث الاسم
          </button>
        </form>
      </div>}

      {tab==='overview' && <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["إجمالي المنتجات",myProducts.length],["المنتجات المنشورة",myProducts.filter(p=>p.is_active).length],["مخزون منخفض (≤5)",myProducts.filter(p=>p.stock<=5).length],["إجمالي وحدات المخزون",myProducts.reduce((n,p)=>n+Number(p.stock),0)]].map(([label,value])=><div key={label} className="rounded-2xl border bg-white p-5 dark:bg-slate-950 dark:border-slate-800"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold text-emerald-600">{value}</p></div>)}
      </div>}
      {tab==='overview' && <div className="rounded-2xl border p-5"><h2 className="font-bold">إدارة متجرك</h2><p className="mt-2 text-sm text-slate-500">إحصاءات الطلبات والمبيعات والمستحقات غير متاحة حتى ربط خدمات البائع المالية.</p><button type="button" onClick={()=>setTab('products')} className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-white">إدارة المنتجات</button></div>}
      {tab==='products' && <>
      {/* Add Product Form */}
      <form id="product-editor"
        onSubmit={async (e) => {
          e.preventDefault();
          if(busy || seller.status!=='active')return;
          setBusy(true);
          setMessage('');
          try {
          const imageUrl = file && token ? await uploadProductImage(token,file) : undefined;
          const payload = {
            imageUrl,
            nameAr,
            nameEn: nameEn || undefined,
            description: description || undefined,
            categoryId: categoryId || categories[0]?.id || undefined,
            price: Number(price),
            stock: Number(stock),
          };
          const ok = editing ? await updateProduct(editing.id,payload) : await createProduct(payload);
          if (ok) {
            resetForm();
            setMessage('تم حفظ المنتج بنجاح');
            await refreshOwned();
          } else {setMessage('تعذر حفظ المنتج');}
          } catch(err) {setMessage(err instanceof Error ? err.message : 'تعذر رفع الصورة');} finally {setBusy(false);}
        }}
        className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-950"
      >
        <div className="flex justify-between items-center"><h2 className="text-xl font-bold">{editing ? `تعديل ${editing.name_ar}` : "إضافة منتج جديد"}</h2>{editing && <button type="button" disabled={busy} onClick={resetForm} className="rounded-lg border px-3 py-2">إلغاء التعديل</button>}</div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            required
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            placeholder="اسم المنتج بالعربية *"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <input
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="اسم المنتج بالإنجليزية"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <select
            value={categoryId || categories[0]?.id || ''}
            onChange={(e) => setCategoryId(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.parent_id ? '↳ ' : ''}{lang==='en' ? c.name_en || c.name_ar : c.name_ar}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              step="0.01"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="السعر (ر.س)"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="number"
              min={0}
              required
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="الكمية"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
        </div>
        <div onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy && seller.status==='active')chooseFile(e.dataTransfer.files[0]);}} className="rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 p-5 text-center dark:bg-slate-900">
          {(preview || editing?.image_url) && <img src={preview || editing?.image_url || ''} alt="معاينة المنتج" className="mx-auto mb-4 h-40 w-40 rounded-xl object-contain bg-white"/>}
          <button type="button" disabled={busy || seller.status!=='active'} onClick={()=>fileInput.current?.click()} className="rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white">{preview || editing?.image_url ? 'تغيير الصورة' : '+ إضافة صورة المنتج'}</button>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>chooseFile(e.target.files?.[0])} className="hidden" />
          <p className="mt-2 text-xs text-slate-500">اسحب الصورة هنا أو اخترها من جهازك · JPG / PNG / WebP · 3 MB</p>
          {file && <button type="button" disabled={busy} onClick={()=>{setFile(null);if(fileInput.current)fileInput.current.value='';}} className="mt-2 text-sm text-rose-600">إلغاء الصورة المختارة</button>}
        </div>
        <p role="status" className="text-sm text-rose-600">{message}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="وصف مختصر للمنتج ومواصفاته..."
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <button
            type="submit"
            disabled={busy || seller.status !== 'active'}
            className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {busy ? 'جارٍ الحفظ...' : editing ? 'حفظ التعديلات' : '+ نشر المنتج'}
          </button>
        </div>
      </form>

      {/* Seller Products */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-950">
        <h2 className="text-base font-bold">
          منتجات متجري ({myProducts.length})
        </h2>
        <div className="flex flex-wrap gap-3"><input aria-label="بحث المنتجات" value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث عن منتج..." className="flex-1 rounded-xl border p-3 dark:bg-slate-900"/><select aria-label="حالة المنتج" value={filter} onChange={e=>setFilter(e.target.value)} className="rounded-xl border p-3 dark:bg-slate-900"><option value="all">جميع المنتجات</option><option value="active">منشورة</option><option value="inactive">موقوفة</option><option value="low">مخزون منخفض</option></select></div>
        <div className="space-y-2.5">
          {myProducts.filter(p=>(p.name_ar+' '+(p.name_en??'')).toLowerCase().includes(search.toLowerCase()) && (filter==='all'||(filter==='active'&&p.is_active)||(filter==='inactive'&&!p.is_active)||(filter==='low'&&p.stock<=5))).map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3.5 text-xs sm:text-sm dark:border-slate-800"
            >
              <div>
                <div className="flex items-center gap-3">{p.image_url && <img src={p.image_url} alt="" className="h-14 w-14 rounded-lg object-contain"/>}<div className="font-bold">{p.name_ar} <span className="text-xs text-slate-500">{p.is_active ? "منشور" : "موقوف"}</span></div></div>
                <div className="text-xs text-slate-500">
                  السعر: {Number(p.price).toFixed(2)} ر.س • المخزون: {p.stock}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" disabled={busy || seller.status!=='active'} className="rounded-lg bg-slate-900 text-white px-4 py-2" onClick={()=>{setEditing(p);setNameAr(p.name_ar);setNameEn(p.name_en??'');setDescription(p.description??'');setCategoryId(p.category_id??'');setPrice(String(p.price));setStock(String(p.stock));setFile(null);if(fileInput.current)fileInput.current.value='';document.getElementById('product-editor')?.scrollIntoView({behavior:'smooth'});}}>تعديل المنتج</button>
                <label className="rounded-lg border p-2 cursor-pointer">{p.image_url ? t('تغيير الصورة','Change image') : t('إضافة صورة','Add image')}<input type="file" className="hidden" disabled={busy || seller.status!=='active'} accept="image/jpeg,image/png,image/webp" onChange={async e=>{const f=e.target.files?.[0]; if(!f||!token)return; setBusy(true); try {const url=await uploadProductImage(token,f); await updateProduct(p.id,{imageUrl:url}); await refreshOwned();}catch(err){setMessage(err instanceof Error?err.message:'Upload failed');}finally{setBusy(false);}}}/></label>
                <button type="button" disabled={busy || seller.status!=='active'} className="rounded-lg border p-2" onClick={async()=>{const value=window.prompt(t('السعر الجديد','New price'),String(p.price)); if(value!==null && value.trim() && Number.isFinite(Number(value)) && Number(value)>=0){await updateProduct(p.id,{price:Number(value)});await refreshOwned();}}}>{t('تعديل السعر','Edit price')}</button>
                <button
                  type="button"
                  disabled={busy || seller.status!=='active'}
                  onClick={() =>
                    void updateProduct(p.id, { stock: p.stock + 5 }).then(refreshOwned)
                  }
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700"
                >
                  +5 للمخزون
                </button>
                <button
                  type="button"
                  disabled={busy || seller.status!=='active'}
                  onClick={() => void (p.is_active ? deactivateProduct(p.id) : updateProduct(p.id,{isActive:true})).then(refreshOwned)}
                  className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900"
                >
                  {p.is_active ? t("إيقاف","Deactivate") : t("إعادة النشر","Republish")}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      </>}
      </main>
    </div>
  );
}
