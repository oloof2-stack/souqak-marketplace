BEGIN;

CREATE TABLE marketplace.coupons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    discount_type TEXT NOT NULL
        CHECK (discount_type IN ('percentage','fixed')),
    discount_value NUMERIC(12,2) NOT NULL
        CHECK (discount_value > 0),
    min_order_amount NUMERIC(12,2) NOT NULL DEFAULT 0
        CHECK (min_order_amount >= 0),
    max_discount NUMERIC(12,2)
        CHECK (max_discount > 0),
    usage_limit INTEGER CHECK (usage_limit > 0),
    used_count INTEGER NOT NULL DEFAULT 0
        CHECK (used_count >= 0),
    starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (discount_type <> 'percentage' OR discount_value <= 100),
    CHECK (expires_at IS NULL OR expires_at > starts_at)
);

CREATE TABLE marketplace.coupon_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    coupon_id UUID NOT NULL
        REFERENCES marketplace.coupons(id),
    user_id UUID NOT NULL
        REFERENCES marketplace.profiles(id),
    order_id UUID NOT NULL UNIQUE
        REFERENCES marketplace.orders(id),
    discount_amount NUMERIC(12,2) NOT NULL
        CHECK (discount_amount > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE marketplace.reward_points (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE
        REFERENCES marketplace.profiles(id),
    points BIGINT NOT NULL DEFAULT 0
        CHECK (points >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE marketplace.reward_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL
        REFERENCES marketplace.profiles(id),
    order_id UUID REFERENCES marketplace.orders(id),
    points BIGINT NOT NULL CHECK (points <> 0),
    idempotency_key TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE marketplace.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL
        REFERENCES marketplace.profiles(id),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    notification_type TEXT NOT NULL DEFAULT 'general',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE marketplace.admin_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL
        REFERENCES marketplace.profiles(id),
    role TEXT NOT NULL
        CHECK (role IN (
            'owner','admin','manager',
            'support','finance'
        )),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, role)
);

CREATE TABLE marketplace.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES marketplace.profiles(id),
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    details JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user
ON marketplace.notifications(user_id, is_read);

CREATE INDEX idx_coupon_usage_user
ON marketplace.coupon_usage(user_id);

CREATE INDEX idx_reward_transactions_user
ON marketplace.reward_transactions(user_id);

CREATE INDEX idx_audit_logs_created
ON marketplace.audit_logs(created_at);

ALTER TABLE marketplace.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace.coupon_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace.reward_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace.reward_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace.audit_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON ALL TABLES IN SCHEMA marketplace
FROM PUBLIC, anon, authenticated;

COMMIT;