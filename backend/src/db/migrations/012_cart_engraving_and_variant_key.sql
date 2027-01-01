-- 012_cart_engraving_and_variant_key.sql
-- Adds engraving_text to cart_items and updates uniqueness to (cart_id, variant_id, engraving_text)
-- so identical configurations increment quantity while different engravings/variants stay separate.

CREATE TABLE IF NOT EXISTS cart_items_v2 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cart_id INTEGER NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id INTEGER NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  engraving_text TEXT NOT NULL DEFAULT '',
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(cart_id, variant_id, engraving_text)
);

INSERT OR IGNORE INTO cart_items_v2 (id, cart_id, product_id, variant_id, engraving_text, quantity, created_at, updated_at)
SELECT id, cart_id, product_id, variant_id, '', quantity, created_at, updated_at FROM cart_items;

DROP TABLE cart_items;
ALTER TABLE cart_items_v2 RENAME TO cart_items;
