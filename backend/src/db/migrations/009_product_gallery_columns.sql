-- Additive column for per-product PDP thumbnail grid layout (2, 3, 4, or 5 columns)
ALTER TABLE products ADD COLUMN gallery_columns INTEGER NOT NULL DEFAULT 4;
