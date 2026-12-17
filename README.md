> **Security candidate 0.1.0:** See [PROJECT_STATUS.md](PROJECT_STATUS.md) first. Demo activation and unverified payment/funding operations are disabled. Not production-ready.

# Souqak Marketplace (سوقك)

منصة تجارة إلكترونية متعددة التجار مبنية بـ **NestJS** (`apps/api`) و **Next.js** (`apps/storefront`) مع قاعدة بيانات **Supabase PostgreSQL** (`marketplace` schema).

## الهيكلة

- `apps/api`: واجهة برمجة التطبيقات (NestJS 12 + `postgres` + `@supabase/supabase-js`)
  - `database/001..004.sql`: جداول قاعدة البيانات، المحفظة، الطلبات، المدفوعات، الكوبونات، المكافآت، الإشعارات، والصلاحيات.
  - الوحدات البرمجية: `auth`, `health`, `profiles`, `categories`, `sellers`, `products`, `coupons`, `orders`, `payments`, `wallet`, `rewards`, `notifications`, `admin`.
- `apps/storefront`: واجهة المتجر العربية RTL (Next.js 16 + Tailwind CSS v4)
  - الصفحات: المتجر (`/`), الطلبات (`/orders`), المحفظة والمكافآت (`/wallet`), بوابة البائع (`/seller`), لوحة الإدارة (`/admin`).

## التشغيل المحلي

### 1. Backend API (`apps/api`)
1. انسخ `apps/api/.env.example` إلى `apps/api/.env` وأضف بيانات Supabase و`DATABASE_URL`.
2. شغّل:
```bash
cd apps/api
npm ci
npm run start:dev
```
يعمل الـ API افتراضياً على `http://localhost:3001`.

### 2. Storefront (`apps/storefront`)
1. انسخ `apps/storefront/.env.example` إلى `apps/storefront/.env.local`.
2. شغّل:
```bash
cd apps/storefront
npm ci
npm run dev
```
تعمل الواجهة افتراضياً على `http://localhost:3000`.

## النشر أونلاين

- **الواجهة (`apps/storefront`)**: جاهزة للنشر على **Vercel** بتعيين Root Directory إلى `apps/storefront` وإضافة متغير `NEXT_PUBLIC_API_URL`.
- **الـ API (`apps/api`)**: جاهز للنشر عبر `apps/api/Dockerfile` على **Railway** أو **Render** أو **Fly.io** مع إضافة متغيرات البيئة (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `DATABASE_URL`, `PASSWORD_RESET_URL`, `CORS_ORIGIN`).
