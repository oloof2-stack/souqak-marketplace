BEGIN;

CREATE TABLE marketplace.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE,
    customer_id UUID NOT NULL
        REFERENCES marketplace.profiles(id),
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending','paid','processing',
            'completed','cancelled','refunded'
        )),
    total_amount NUMERIC(12,2) NOT NULL
        CHECK (total_amount >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'SAR',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE marketplace.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL
        REFERENCES marketplace.orders(id),
    product_id UUID NOT NULL
        REFERENCES marketplace.products(id),
    product_name TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12,2) NOT NULL
        CHECK (unit_price >= 0),
    total_price NUMERIC(12,2)
        GENERATED ALWAYS AS (quantity * unit_price) STORED,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE marketplace.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL
        REFERENCES marketplace.orders(id),
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    currency CHAR(3) NOT NULL DEFAULT 'SAR',
    payment_method TEXT NOT NULL,
    provider TEXT,
    provider_reference TEXT,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending','successful','failed','refunded'
        )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    paid_at TIMESTAMPTZ,
    UNIQUE (provider, provider_reference)
);

CREATE INDEX idx_orders_customer
ON marketplace.orders(customer_id);

CREATE INDEX idx_order_items_order
ON marketplace.order_items(order_id);

CREATE INDEX idx_payments_order
ON marketplace.payments(order_id);

ALTER TABLE marketplace.orders
ENABLE ROW LEVEL SECURITY;

ALTER TABLE marketplace.order_items
ENABLE ROW LEVEL SECURITY;

ALTER TABLE marketplace.payments
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON ALL TABLES IN SCHEMA marketplace
FROM PUBLIC, anon, authenticated;

COMMIT;