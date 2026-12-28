-- 006_theme_templates.sql
-- Additive Shopify Online Store 2.0 multi-template & resource assignment tables.
-- Preserves all existing cms_theme_drafts, products, categories, pages, posts, and orders.

CREATE TABLE IF NOT EXISTS theme_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  resource_type TEXT NOT NULL CHECK (
    resource_type IN ('home', 'product', 'collection', 'page', 'blog', 'article', 'cart', 'search')
  ),
  handle TEXT NOT NULL,
  name TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  draft_json TEXT NOT NULL DEFAULT '{"sections":[],"settings":null}',
  published_json TEXT NOT NULL DEFAULT '{"sections":[],"settings":null}',
  updated_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (resource_type, handle)
);

CREATE TABLE IF NOT EXISTS theme_template_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  resource_type TEXT NOT NULL CHECK (
    resource_type IN ('product', 'collection', 'page', 'article')
  ),
  resource_id INTEGER NOT NULL,
  template_id INTEGER NOT NULL REFERENCES theme_templates(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (resource_type, resource_id)
);

CREATE INDEX IF NOT EXISTS idx_theme_templates_type ON theme_templates(resource_type);
CREATE INDEX IF NOT EXISTS idx_theme_assign_template ON theme_template_assignments(template_id);
CREATE INDEX IF NOT EXISTS idx_theme_assign_resource ON theme_template_assignments(resource_type, resource_id);
