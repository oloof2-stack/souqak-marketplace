BEGIN;
CREATE TABLE IF NOT EXISTS marketplace.order_requests (
 customer_id uuid NOT NULL REFERENCES marketplace.profiles(id),
 request_key text NOT NULL CHECK (length(request_key) BETWEEN 1 AND 150),
 fingerprint text NOT NULL,
 response jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (customer_id, request_key)
);
ALTER TABLE marketplace.order_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON marketplace.order_requests FROM PUBLIC, anon, authenticated;
COMMIT;
