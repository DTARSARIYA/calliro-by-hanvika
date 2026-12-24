-- ============================================================================
-- Calliro by Harvika (India) — Migration 002: Phase 2 (IN-06..IN-09) & Phase 3 (IN-10)
-- Additive migration only. Preserves all 29 existing M1 tables unchanged.
-- ============================================================================

-- IN-06: Video Consultation & Experience Center Appointments
CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_code TEXT NOT NULL UNIQUE,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  appointment_type TEXT NOT NULL CHECK (appointment_type IN ('video_call', 'experience_center')),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  preferred_date TEXT NOT NULL,
  preferred_slot TEXT NOT NULL,
  location_label TEXT,
  topic TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'confirmed', 'completed', 'cancelled')),
  meeting_link TEXT,
  updated_by_admin_id INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_appointments_customer ON appointments(customer_id);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);

-- IN-07: Custom Ring Builder Requests
CREATE TABLE IF NOT EXISTS custom_ring_builds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_code TEXT NOT NULL UNIQUE,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  contact_name TEXT,
  contact_phone TEXT,
  contact_email TEXT,
  setting_style TEXT NOT NULL,
  metal_type TEXT NOT NULL CHECK (metal_type IN ('yellow_gold', 'white_gold', 'rose_gold', 'platinum')),
  metal_purity TEXT NOT NULL CHECK (metal_purity IN ('14K', '18K', '22K', '950')),
  diamond_shape TEXT NOT NULL,
  diamond_carat REAL NOT NULL CHECK (diamond_carat > 0),
  ring_size TEXT NOT NULL,
  engraving_text TEXT,
  hand_size_mm REAL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('draft', 'submitted', 'quoted', 'approved', 'cancelled')),
  estimated_price_paise INTEGER,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_custom_rings_customer ON custom_ring_builds(customer_id);

-- IN-08: Digital Certificate Vault
CREATE TABLE IF NOT EXISTS digital_certificates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  qr_token TEXT NOT NULL UNIQUE,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  cert_lab TEXT CHECK (cert_lab IN ('IGI', 'SGL')),
  cert_number TEXT UNIQUE,
  cert_pdf_url TEXT,
  bis_hallmark_code TEXT,
  invoice_number TEXT,
  invoice_pdf_url TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending_verification'
    CHECK (verification_status IN ('pending_verification', 'verified', 'revoked')),
  verified_by_admin_id INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_digital_certs_customer ON digital_certificates(customer_id);

-- IN-09: Gift Wrapping, Scheduled Delivery & Video Message QR Metadata (per order)
CREATE TABLE IF NOT EXISTS order_gift_options (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  gift_wrap_enabled INTEGER NOT NULL DEFAULT 0 CHECK (gift_wrap_enabled IN (0, 1)),
  gift_message TEXT,
  scheduled_delivery_date TEXT,
  video_message_qr_token TEXT UNIQUE,
  video_message_url TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Storefront Newsletter Subscriptions
CREATE TABLE IF NOT EXISTS newsletter_subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL DEFAULT 'footer',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- IN-10: Guided Style Quiz Submissions (grounded analytics, no fake AI)
CREATE TABLE IF NOT EXISTS style_quiz_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  occasion TEXT,
  preferred_purity TEXT,
  preferred_shape TEXT,
  preferred_category_slug TEXT,
  max_budget_inr INTEGER,
  recommended_product_ids_json TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
