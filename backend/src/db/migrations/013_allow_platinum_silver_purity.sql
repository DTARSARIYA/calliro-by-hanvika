-- 013_allow_platinum_silver_purity.sql
-- Allows 'Platinum' and 'Silver' in product_variants.metal_purity CHECK constraint.
-- Preserves all existing variants and referencing rows safely.

PRAGMA foreign_keys = OFF;

CREATE TABLE IF NOT EXISTS product_variants_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT NOT NULL UNIQUE,
  metal_type TEXT NOT NULL CHECK (metal_type IN ('yellow_gold', 'white_gold', 'rose_gold', 'platinum')),
  metal_purity TEXT NOT NULL CHECK (metal_purity IN ('14K', '18K', '22K', '950', 'Platinum', 'Silver')),
  ring_size TEXT,
  metal_weight_grams REAL,
  diamond_carat REAL,
  diamond_shape TEXT,
  diamond_color TEXT,
  diamond_clarity TEXT,
  diamond_cut TEXT,
  base_diamond_price_paise INTEGER,
  base_override_price_paise INTEGER,
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  is_ready_to_ship INTEGER NOT NULL DEFAULT 0 CHECK (is_ready_to_ship IN (0, 1)),
  is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT INTO product_variants_new SELECT * FROM product_variants;

DROP TABLE product_variants;
ALTER TABLE product_variants_new RENAME TO product_variants;

CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_variants_filters ON product_variants(metal_purity, diamond_shape, diamond_carat);

PRAGMA foreign_keys = ON;
