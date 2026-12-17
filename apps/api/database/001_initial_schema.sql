BEGIN;

CREATE SCHEMA IF NOT EXISTS marketplace;

CREATE TABLE marketplace.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id),
    full_name TEXT,
    phone TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE marketplace.sellers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES marketplace.profiles(id),
    store_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','active','suspended')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE marketplace.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name_ar TEXT NOT NULL,
    name_en TEXT,
    slug TEXT NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE marketplace.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID REFERENCES marketplace.sellers(id),
    category_id UUID REFERENCES marketplace.categories(id),
    name_ar TEXT NOT NULL,
    name_en TEXT,
    description TEXT,
    price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'SAR',
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    image_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE marketplace.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace.sellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace.products ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON SCHEMA marketplace FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA marketplace
FROM PUBLIC, anon, authenticated;

COMMIT;