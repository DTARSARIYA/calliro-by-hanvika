-- Allow local non-live payment providers ('cod', 'test_online') alongside 'razorpay'
-- Preserves all existing payment rows safely.

CREATE TABLE IF NOT EXISTS payments_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'razorpay' CHECK (provider IN ('razorpay', 'cod', 'test_online')),
  razorpay_order_id TEXT NOT NULL UNIQUE,
  razorpay_payment_id TEXT UNIQUE,
  razorpay_signature TEXT,
  method TEXT CHECK (method IN ('upi', 'card', 'netbanking', 'wallet', 'emi', 'cod', 'test_online')),
  amount_paise INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  status TEXT NOT NULL DEFAULT 'created'
    CHECK (status IN ('created', 'pending', 'authorized', 'captured', 'failed', 'refunded')),
  raw_payload_json TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT INTO payments_new (
  id, order_id, provider, razorpay_order_id, razorpay_payment_id, razorpay_signature,
  method, amount_paise, currency, status, raw_payload_json, created_at, updated_at
)
SELECT
  id, order_id, provider, razorpay_order_id, razorpay_payment_id, razorpay_signature,
  method, amount_paise, currency, status, raw_payload_json, created_at, updated_at
FROM payments;

DROP TABLE payments;
ALTER TABLE payments_new RENAME TO payments;
