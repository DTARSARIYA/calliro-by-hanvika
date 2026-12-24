import { fileURLToPath } from 'node:url';
import { getDb, runInTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { runMigrations } from './migrate.js';

/**
 * Safe dev/staging seed script.
 * - Refuses to run in production.
 * - Seeds RBAC roles, all 11 P0 India categories, and Pending Client Approval settings.
 * - Does NOT invent GST rates, HSN codes, metal rates, making charges, or cert numbers.
 * - Marks all sample products clearly as DEMO DATA with status='draft' and is_demo=1.
 */
const ROLES = [
  {
    name: 'super_admin',
    description: 'Full access to catalog, pricing, orders, customers, CMS, and settings.',
    permissions: ['*'],
  },
  {
    name: 'catalog_manager',
    description: 'Manage products, categories, collections, variants, media, and diamonds.',
    permissions: ['catalog:read', 'catalog:write', 'diamonds:read', 'diamonds:write', 'media:write'],
  },
  {
    name: 'order_manager',
    description: 'Manage orders, payments, crafting/shipping stages, and tracking IDs.',
    permissions: ['orders:read', 'orders:write', 'shipments:write', 'customers:read'],
  },
  {
    name: 'support',
    description: 'Read-only access to orders and customer profiles.',
    permissions: ['orders:read', 'customers:read'],
  },
];

// Exact 11 P0 categories required by India PRD IN-01
const CATEGORIES = [
  { name: 'Solitaires', slug: 'solitaires', description: 'Lab-grown diamond solitaire jewelry.', order: 1 },
  { name: 'Engagement Rings', slug: 'engagement-rings', description: 'Engagement ring designs crafted for milestones.', order: 2 },
  { name: 'Cocktail Rings', slug: 'cocktail-rings', description: 'Statement rings for celebrations and evenings.', order: 3 },
  { name: 'Mangalsutras', slug: 'mangalsutras', description: 'Modern and heritage mangalsutra silhouettes.', order: 4 },
  { name: 'Earrings', slug: 'earrings', description: 'Studs, drops, hoops, and festive earrings.', order: 5 },
  { name: 'Bracelets', slug: 'bracelets', description: 'Tennis, bangle, and everyday chain bracelets.', order: 6 },
  { name: 'Pendants', slug: 'pendants', description: 'Delicate and occasion lab-grown diamond pendants.', order: 7 },
  { name: 'Necklaces', slug: 'necklaces', description: 'Everyday necklaces and bridal statement pieces.', order: 8 },
  { name: 'Nose Pins', slug: 'nose-pins', description: 'Minimal lab-grown diamond nose pins.', order: 9 },
  { name: "Men's Bands", slug: 'mens-bands', description: 'Classic and contemporary diamond bands for men.', order: 10 },
  { name: "Women's Bands", slug: 'womens-bands', description: 'Eternity, half-eternity, and stackable bands.', order: 11 },
];

// Unconfirmed business decisions — strictly kept Pending Client Approval (no invented values)
const PENDING_SETTINGS = [
  ['return_window_days', null, 'Exact return window in days (Pending Client Approval)'],
  ['buyback_percentage', null, 'Buyback percentage policy (Pending Client Approval)'],
  ['lifetime_exchange_formula', null, 'Lifetime exchange calculation formula (Pending Client Approval)'],
  ['free_shipping_threshold_paise', null, 'Free shipping threshold in INR paise (Pending Client Approval)'],
  ['making_charge_policy', null, 'Approved making-charge rules (Pending Client Approval)'],
  ['gst_policy_and_hsn', null, 'Approved GST slabs and HSN codes (Pending Client Approval)'],
  ['seller_legal_name', null, 'Registered Indian legal entity name for invoices (Pending Client Approval)'],
  ['seller_gstin', null, 'Company GSTIN for tax invoices (Pending Client Approval)'],
  ['seller_state_code', null, 'Seller GST state code for CGST+SGST vs IGST (Pending Client Approval)'],
  ['experience_center_addresses', null, 'Experience Center / store addresses (Pending Client Approval)'],
  ['courier_partner', null, 'Selected courier partner: Shiprocket / Delhivery / BlueDart (Pending Client Approval)'],
  ['final_domain_name', null, 'Production domain name (Pending Client Approval)'],
  ['checkout_live_enabled', false, 'Live checkout remains disabled until client approves pricing, GST & credentials'],
];

// Small DEMO DATA catalog (one draft demo product per P0 category, zero fake certs, zero fake prices)
// Filterable attributes populated strictly for testing IN-02 search & faceted filters.
const SHAPES = ['Round', 'Oval', 'Emerald', 'Princess', 'Pear', 'Cushion'];
const OCCASIONS = ['Everyday Luxury', 'Bridal', 'Festive', 'Gifting'];
const METALS = ['yellow_gold', 'rose_gold', 'white_gold'];

const DEMO_PRODUCTS = CATEGORIES.map((cat, idx) => {
  const isRing = cat.slug.includes('ring') || cat.slug.includes('band');
  const shape = SHAPES[idx % SHAPES.length];
  const occasion = OCCASIONS[idx % OCCASIONS.length];
  const ready = idx % 2 === 0 ? 1 : 0;
  const baseCarat = Number((0.25 + (idx % 5) * 0.25).toFixed(2));
  const gender = cat.slug === 'mens-bands' ? 'men' : cat.slug === 'mangalsutras' || cat.slug === 'nose-pins' ? 'women' : 'unisex';

  return {
    categorySlug: cat.slug,
    name: `[DEMO DATA] Sample ${cat.name.replace(/s$/, '')}`,
    slug: `demo-${cat.slug}-sample`,
    occasion,
    gender,
    isReadyToShip: ready,
    isFeatured: idx < 4 ? 1 : 0,
    variants: [
      {
        sku: `DEMO-${String(idx + 1).padStart(3, '0')}-18K`,
        metalType: METALS[idx % METALS.length],
        metalPurity: '18K',
        ringSize: isRing ? '12' : null,
        metalWeightGrams: null,
        diamondCarat: baseCarat,
        diamondShape: shape,
        isReadyToShip: ready,
        isDefault: 1,
      },
      {
        sku: `DEMO-${String(idx + 1).padStart(3, '0')}-14K`,
        metalType: METALS[(idx + 1) % METALS.length],
        metalPurity: '14K',
        ringSize: isRing ? '14' : null,
        metalWeightGrams: null,
        diamondCarat: baseCarat,
        diamondShape: shape,
        isReadyToShip: 0,
        isDefault: 0,
      },
      ...(idx % 3 === 0
        ? [
            {
              sku: `DEMO-${String(idx + 1).padStart(3, '0')}-22K`,
              metalType: 'yellow_gold',
              metalPurity: '22K',
              ringSize: isRing ? '16' : null,
              metalWeightGrams: null,
              diamondCarat: baseCarat,
              diamondShape: shape,
              isReadyToShip: 0,
              isDefault: 0,
            },
          ]
        : []),
    ],
  };
});

export function seedDemoData(db = getDb()) {
  if (env.isProduction) {
    throw new Error('Refusing to run demo seed script when NODE_ENV=production.');
  }

  runMigrations(db);

  runInTransaction(db, () => {
    const upsertRole = db.prepare(`
      INSERT INTO admin_roles (name, description, permissions_json)
      VALUES (?, ?, ?)
      ON CONFLICT(name) DO UPDATE SET
        description = excluded.description,
        permissions_json = excluded.permissions_json,
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    `);
    for (const r of ROLES) {
      upsertRole.run(r.name, r.description, JSON.stringify(r.permissions));
    }

    const upsertCategory = db.prepare(`
      INSERT INTO categories (name, slug, description, display_order, is_active)
      VALUES (?, ?, ?, ?, 1)
      ON CONFLICT(slug) DO UPDATE SET
        name = excluded.name,
        description = excluded.description,
        display_order = excluded.display_order,
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    `);
    for (const c of CATEGORIES) {
      upsertCategory.run(c.name, c.slug, c.description, c.order);
    }

    const upsertSetting = db.prepare(`
      INSERT INTO store_settings (key, value_json, description, approval_status)
      VALUES (?, ?, ?, 'Pending Client Approval')
      ON CONFLICT(key) DO NOTHING
    `);
    for (const [key, value, description] of PENDING_SETTINGS) {
      upsertSetting.run(key, value === null ? null : JSON.stringify(value), description);
    }

    const getCategory = db.prepare('SELECT id FROM categories WHERE slug = ?');
    const upsertProduct = db.prepare(`
      INSERT INTO products (
        category_id, name, slug, short_description, occasion, gender,
        is_ready_to_ship, is_featured, has_igi_cert, has_sgl_cert, bis_hallmark_code,
        is_demo, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, NULL, 1, 'draft')
      ON CONFLICT(slug) DO UPDATE SET
        name = excluded.name,
        occasion = excluded.occasion,
        gender = excluded.gender,
        is_ready_to_ship = excluded.is_ready_to_ship,
        is_featured = excluded.is_featured,
        is_demo = 1,
        has_igi_cert = 0,
        has_sgl_cert = 0,
        bis_hallmark_code = NULL,
        status = 'draft',
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    `);
    const upsertVariant = db.prepare(`
      INSERT INTO product_variants (
        product_id, sku, metal_type, metal_purity, ring_size,
        metal_weight_grams, diamond_carat, diamond_shape,
        stock_qty, is_ready_to_ship, is_default, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 1)
      ON CONFLICT(sku) DO UPDATE SET
        metal_type = excluded.metal_type,
        metal_purity = excluded.metal_purity,
        ring_size = excluded.ring_size,
        diamond_carat = excluded.diamond_carat,
        diamond_shape = excluded.diamond_shape,
        is_ready_to_ship = excluded.is_ready_to_ship,
        is_default = excluded.is_default,
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    `);

    for (const dp of DEMO_PRODUCTS) {
      const cat = getCategory.get(dp.categorySlug);
      if (!cat) continue;
      upsertProduct.run(
        cat.id,
        dp.name,
        dp.slug,
        'DEMO DATA placeholder for QA & layout testing only. Not a live product, price, or certified item.',
        dp.occasion,
        dp.gender,
        dp.isReadyToShip,
        dp.isFeatured
      );
      const productRow = db.prepare('SELECT id FROM products WHERE slug = ?').get(dp.slug);
      for (const v of dp.variants) {
        upsertVariant.run(
          productRow.id,
          v.sku,
          v.metalType,
          v.metalPurity,
          v.ringSize,
          v.metalWeightGrams,
          v.diamondCarat,
          v.diamondShape,
          v.isReadyToShip,
          v.isDefault
        );
      }
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seedDemoData();
  console.log(`[Seed] Dev demo seed completed on ${env.dbPath}`);
  console.log('[Seed] All sample products are flagged is_demo=1, status=draft, with ZERO fake certificates or prices.');
  console.log('[Seed] Unconfirmed pricing, GST, HSN, and policies remain Pending Client Approval.');
}
