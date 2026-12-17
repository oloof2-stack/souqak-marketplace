BEGIN;

CREATE TABLE marketplace.wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE
        REFERENCES marketplace.profiles(id),
    balance NUMERIC(14,2) NOT NULL DEFAULT 0
        CHECK (balance >= 0),
    pending_balance NUMERIC(14,2) NOT NULL DEFAULT 0
        CHECK (pending_balance >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'SAR',
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','frozen','closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE marketplace.wallet_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID NOT NULL
        REFERENCES marketplace.wallets(id),
    order_id UUID REFERENCES marketplace.orders(id),
    transaction_type TEXT NOT NULL
        CHECK (transaction_type IN (
            'deposit','purchase','refund',
            'withdrawal','reward','adjustment'
        )),
    direction TEXT NOT NULL
        CHECK (direction IN ('credit','debit')),
    amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    balance_before NUMERIC(14,2) NOT NULL
        CHECK (balance_before >= 0),
    balance_after NUMERIC(14,2) NOT NULL
        CHECK (balance_after >= 0),
    reference_number UUID NOT NULL UNIQUE
        DEFAULT gen_random_uuid(),
    idempotency_key TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (
        (direction = 'credit' AND
         balance_after = balance_before + amount)
        OR
        (direction = 'debit' AND
         balance_after = balance_before - amount)
    )
);

CREATE INDEX idx_wallet_transactions_wallet
ON marketplace.wallet_transactions(wallet_id);

CREATE INDEX idx_wallet_transactions_order
ON marketplace.wallet_transactions(order_id);

ALTER TABLE marketplace.wallets
ENABLE ROW LEVEL SECURITY;

ALTER TABLE marketplace.wallet_transactions
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON ALL TABLES IN SCHEMA marketplace
FROM PUBLIC, anon, authenticated;

COMMIT;