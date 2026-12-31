-- 010_custom_cart_items.sql
-- Persists Custom Studio jewellery configurations in the database linked to carts.
-- Prices are always computed server-side by backend/src/services/customStudioPricing.js.

CREATE TABLE IF NOT EXISTS custom_cart_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cart_id INTEGER NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  studio_type TEXT NOT NULL DEFAULT 'bracelet' CHECK (studio_type IN ('bracelet', 'necklace', 'ring')),
  title TEXT NOT NULL,
  metal_type TEXT NOT NULL,
  metal_purity TEXT NOT NULL,
  ring_size TEXT,
  config_json TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0 AND quantity <= 10),
  unit_price_paise INTEGER NOT NULL CHECK (unit_price_paise >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_custom_cart_items_cart_id ON custom_cart_items(cart_id);
