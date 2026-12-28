-- 008_theme_versions.sql
-- Additive OS 2.0 migration:
-- 1. Expands theme_templates.resource_type CHECK constraint to support
--    global, checkout, auth, account, and not_found (preserving all rows & IDs).
-- 2. Adds theme_versions snapshot table for 1-click Version History / Rollback.

PRAGMA foreign_keys = OFF;

CREATE TABLE IF NOT EXISTS theme_templates_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  resource_type TEXT NOT NULL CHECK (
    resource_type IN (
      'global', 'home', 'product', 'collection', 'page',
      'blog', 'article', 'cart', 'search', 'checkout',
      'auth', 'account', 'not_found'
    )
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

INSERT OR IGNORE INTO theme_templates_new
  (id, resource_type, handle, name, is_default, draft_json, published_json, updated_by, created_at, updated_at)
SELECT
  id, resource_type, handle, name, is_default, draft_json, published_json, updated_by, created_at, updated_at
FROM theme_templates;

DROP TABLE theme_templates;
ALTER TABLE theme_templates_new RENAME TO theme_templates;

CREATE INDEX IF NOT EXISTS idx_theme_templates_type ON theme_templates(resource_type);

CREATE TABLE IF NOT EXISTS theme_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id INTEGER NOT NULL REFERENCES theme_templates(id) ON DELETE CASCADE,
  resource_type TEXT NOT NULL,
  handle TEXT NOT NULL,
  name TEXT NOT NULL,
  snapshot_json TEXT NOT NULL,
  note TEXT,
  created_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_theme_versions_template ON theme_versions(template_id, id DESC);

PRAGMA foreign_keys = ON;
