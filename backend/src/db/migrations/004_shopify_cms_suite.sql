-- Calliro by Harvika — Additive Shopify-style CMS & Admin Suite Migration
-- Preserves all 35 existing tables and all live records.

CREATE TABLE IF NOT EXISTS cms_pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT,
  body_html TEXT NOT NULL DEFAULT '',
  template TEXT NOT NULL DEFAULT 'standard',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  seo_title TEXT,
  seo_description TEXT,
  published_at TEXT,
  updated_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS cms_blog_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT,
  body_html TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT,
  author_name TEXT NOT NULL DEFAULT 'Calliro Editorial',
  category TEXT NOT NULL DEFAULT 'Style Guide',
  tags_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  seo_title TEXT,
  seo_description TEXT,
  published_at TEXT,
  updated_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS cms_navigation_menus (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  menu_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  items_json TEXT NOT NULL DEFAULT '[]',
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS cms_media_assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL DEFAULT 'image/jpeg',
  size_bytes INTEGER,
  width INTEGER,
  height INTEGER,
  alt_text TEXT,
  folder TEXT NOT NULL DEFAULT 'general',
  created_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS cms_curated_looks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  subtitle TEXT,
  image_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  is_active INTEGER NOT NULL DEFAULT 1,
  display_order INTEGER NOT NULL DEFAULT 0,
  updated_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS cms_look_hotspots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  look_id INTEGER NOT NULL REFERENCES cms_curated_looks(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  fallback_href TEXT,
  label TEXT NOT NULL,
  x_percent REAL NOT NULL CHECK (x_percent >= 0 AND x_percent <= 100),
  y_percent REAL NOT NULL CHECK (y_percent >= 0 AND y_percent <= 100),
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS cms_faqs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS cms_reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title TEXT,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'hidden')),
  is_featured INTEGER NOT NULL DEFAULT 0,
  admin_reply TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS cms_theme_drafts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  page_key TEXT NOT NULL UNIQUE,
  draft_json TEXT NOT NULL DEFAULT '[]',
  published_json TEXT NOT NULL DEFAULT '[]',
  updated_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_cms_pages_status ON cms_pages(status);
CREATE INDEX IF NOT EXISTS idx_cms_blog_status ON cms_blog_posts(status);
CREATE INDEX IF NOT EXISTS idx_cms_looks_order ON cms_curated_looks(display_order);
CREATE INDEX IF NOT EXISTS idx_cms_hotspots_look ON cms_look_hotspots(look_id);
CREATE INDEX IF NOT EXISTS idx_cms_reviews_product ON cms_reviews(product_id, status);
CREATE INDEX IF NOT EXISTS idx_cms_faqs_category ON cms_faqs(category, is_active);

-- Seed starter default navigation records safely (ignored if already present)
INSERT OR IGNORE INTO cms_navigation_menus (menu_key, title, items_json, is_active) VALUES
  ('main_header', 'Main Header Menu', '[{"id":"nav-1","label":"All Jewellery","href":"/jewellery"},{"id":"nav-2","label":"Solitaires","href":"/jewellery/solitaires"},{"id":"nav-3","label":"Engagement Rings","href":"/jewellery/engagement-rings"},{"id":"nav-4","label":"Earrings","href":"/jewellery/earrings"},{"id":"nav-5","label":"Necklaces","href":"/jewellery/necklaces"},{"id":"nav-6","label":"Bracelets","href":"/jewellery/bracelets"},{"id":"nav-7","label":"Pendants","href":"/jewellery/pendants"},{"id":"nav-8","label":"Mangalsutras","href":"/jewellery/mangalsutras"}]', 1),
  ('announcement_bar', 'Announcement Bar', '[{"id":"ann-1","label":"Lab-Grown Diamond Fine Jewellery • Transparent INR Pricing","href":"/jewellery"},{"id":"ann-2","label":"Book a Private Video Viewing with Our Specialists","href":"/book-appointment"},{"id":"ann-3","label":"Verified Certificates Only • BIS Hallmark Information","href":"/certificates"}]', 1),
  ('footer_col_1', 'Footer — Jewellery', '[{"id":"f1-1","label":"Solitaires","href":"/jewellery/solitaires"},{"id":"f1-2","label":"Engagement Rings","href":"/jewellery/engagement-rings"},{"id":"f1-3","label":"Earrings","href":"/jewellery/earrings"},{"id":"f1-4","label":"Necklaces","href":"/jewellery/necklaces"},{"id":"f1-5","label":"Mangalsutras","href":"/jewellery/mangalsutras"}]', 1),
  ('footer_col_2', 'Footer — House of Calliro', '[{"id":"f2-1","label":"About Calliro","href":"/about"},{"id":"f2-2","label":"Verified Certificates","href":"/certificates"},{"id":"f2-3","label":"Book a Visit","href":"/book-appointment"},{"id":"f2-4","label":"Custom Studio","href":"/custom-ring"},{"id":"f2-5","label":"Contact Us","href":"/contact"}]', 1);

-- Seed starter single Curated Look referencing the local portrait safely (ignored if already present)
INSERT OR IGNORE INTO cms_curated_looks (id, title, subtitle, image_url, status, is_active, display_order) VALUES
  (1, 'Curated Diamond Looks For You', 'Explore jewellery pieces that define the look', '/images/calliro/curated-look.jpg', 'published', 1, 1);

INSERT OR IGNORE INTO cms_look_hotspots (id, look_id, product_id, fallback_href, label, x_percent, y_percent, display_order) VALUES
  (1, 1, NULL, '/jewellery/earrings', 'Diamond Earrings', 65.5, 36.5, 1),
  (2, 1, NULL, '/jewellery/engagement-rings', 'Solitaire Ring', 71.5, 49.5, 2),
  (3, 1, NULL, '/jewellery/pendants', 'Diamond Pendant', 50.5, 67.0, 3),
  (4, 1, NULL, '/jewellery/bracelets', 'Diamond Bracelet', 69.5, 84.0, 4);
