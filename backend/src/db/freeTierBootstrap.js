import bcrypt from 'bcryptjs';
import { runInTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { ensureDefaultTemplates } from '../services/themeTemplatesService.js';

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

// Strictly public showcase catalog using ONLY bundled Vercel /images/calliro/* assets
// Zero real customer records, orders, OTPs, phone numbers, or /uploads dependencies.
const PUBLIC_DEMO_PRODUCTS = [
  {
    name: 'Vespera Classic Tennis Bracelet',
    slug: 'vespera-classic-tennis-bracelet',
    categorySlug: 'bracelets',
    shortDescription:
      'A continuous line of matched round brilliant lab-grown diamonds set in flexible 18K gold links for effortless day-to-evening drape.',
    occasion: 'Everyday Luxury',
    gender: 'women',
    isReadyToShip: 1,
    isFeatured: 1,
    hasIgiCert: 1,
    imageUrl: '/images/calliro/solitaire-cat-bracelets.jpg',
    imageAlt: 'Vespera Classic Tennis Bracelet in 18K gold',
    sku: 'CBH-BR-001-YG',
    metalType: 'yellow_gold',
    metalPurity: '18K',
    metalWeightGrams: 8.4,
    diamondCarat: 2.4,
    diamondShape: 'Round',
    diamondColor: 'EF',
    diamondClarity: 'VVS-VS',
    diamondCut: 'Ideal',
    priceRupees: 68000,
    stockQty: 8,
  },
  {
    name: 'Elara Emerald Solitaire Necklace',
    slug: 'elara-emerald-solitaire-necklace',
    categorySlug: 'necklaces',
    shortDescription:
      'An architectural emerald-cut solitaire suspended on a fine 18K gold cable chain, crafted for clean modern layering.',
    occasion: 'Gifting',
    gender: 'women',
    isReadyToShip: 1,
    isFeatured: 1,
    hasIgiCert: 1,
    imageUrl: '/images/calliro/solitaire-cat-necklaces.jpg',
    imageAlt: 'Elara Emerald Solitaire Necklace',
    sku: 'CBH-NK-002-RG',
    metalType: 'rose_gold',
    metalPurity: '18K',
    metalWeightGrams: 3.65,
    diamondCarat: 0.9,
    diamondShape: 'Emerald',
    diamondColor: 'E',
    diamondClarity: 'VVS1',
    diamondCut: 'Excellent',
    priceRupees: 42500,
    stockQty: 10,
  },
  {
    name: 'Aurelia Solitaire Ring',
    slug: 'aurelia-solitaire-ring',
    categorySlug: 'solitaires',
    shortDescription:
      'A classic four-prong solitaire engineered to maximize light return with a slender comfort-fit 18K gold band.',
    occasion: 'Bridal',
    gender: 'women',
    isReadyToShip: 1,
    isFeatured: 1,
    hasIgiCert: 1,
    imageUrl: '/images/calliro/solitaire-cat-rings.jpg',
    imageAlt: 'Aurelia Solitaire Ring in 18K gold',
    sku: 'CBH-SR-003-YG',
    metalType: 'yellow_gold',
    metalPurity: '18K',
    metalWeightGrams: 3.2,
    diamondCarat: 1.0,
    diamondShape: 'Round',
    diamondColor: 'E',
    diamondClarity: 'VVS2',
    diamondCut: 'Ideal',
    priceRupees: 32000,
    stockQty: 6,
  },
  {
    name: 'Solene Two-Tone Solitaire Stud Earrings',
    slug: 'solene-two-tone-solitaire-stud-earrings',
    categorySlug: 'earrings',
    shortDescription:
      'Refined everyday solitaire studs balancing warm gold profiles with secure screw-back comfort.',
    occasion: 'Everyday Luxury',
    gender: 'women',
    isReadyToShip: 1,
    isFeatured: 1,
    hasIgiCert: 1,
    imageUrl: '/images/calliro/solitaire-cat-earrings.jpg',
    imageAlt: 'Solene Two-Tone Solitaire Stud Earrings',
    sku: 'CBH-ER-004-WG',
    metalType: 'white_gold',
    metalPurity: '14K',
    metalWeightGrams: 2.1,
    diamondCarat: 0.5,
    diamondShape: 'Round',
    diamondColor: 'EF',
    diamondClarity: 'VS1',
    diamondCut: 'Excellent',
    priceRupees: 10000,
    stockQty: 14,
  },
  {
    name: 'Celeste Pear Halo Cocktail Ring',
    slug: 'celeste-pear-halo-cocktail-ring',
    categorySlug: 'cocktail-rings',
    shortDescription:
      'A luminous pear-shaped center solitaire framed by a delicate micro-pavé diamond halo with a balanced band.',
    occasion: 'Festive',
    gender: 'women',
    isReadyToShip: 1,
    isFeatured: 1,
    hasIgiCert: 1,
    imageUrl: '/images/calliro/cat-engagement-rings.avif',
    imageAlt: 'Celeste Pear Halo Cocktail Ring',
    sku: 'CBH-CR-005-RG',
    metalType: 'rose_gold',
    metalPurity: '18K',
    metalWeightGrams: 4.1,
    diamondCarat: 1.5,
    diamondShape: 'Pear',
    diamondColor: 'E',
    diamondClarity: 'VVS2',
    diamondCut: 'Excellent',
    priceRupees: 54000,
    stockQty: 5,
  },
  {
    name: 'Ziya Contemporary Diamond Mangalsutra',
    slug: 'ziya-contemporary-diamond-mangalsutra',
    categorySlug: 'mangalsutras',
    shortDescription:
      'A lightweight modern mangalsutra pairing fine black beads with a curved bar of lab-grown diamonds.',
    occasion: 'Everyday Luxury',
    gender: 'women',
    isReadyToShip: 1,
    isFeatured: 1,
    hasIgiCert: 1,
    imageUrl: '/images/calliro/sig-mangalsutras.jpg',
    imageAlt: 'Ziya Contemporary Diamond Mangalsutra',
    sku: 'CBH-MG-006-YG',
    metalType: 'yellow_gold',
    metalPurity: '18K',
    metalWeightGrams: 4.6,
    diamondCarat: 0.75,
    diamondShape: 'Round',
    diamondColor: 'EF',
    diamondClarity: 'VS1',
    diamondCut: 'Ideal',
    priceRupees: 36000,
    stockQty: 9,
  },
];

const PUBLIC_FAQS = [
  {
    question: 'Are Calliro lab-grown diamonds real diamonds?',
    answer:
      'Yes. Lab-grown diamonds share the exact same chemical, physical, and optical properties as mined diamonds — pure crystallized carbon with identical brilliance and 10/10 Mohs hardness.',
    category: 'Diamonds',
  },
  {
    question: 'Do Calliro jewellery pieces come with certification and hallmarking?',
    answer:
      'Eligible certified diamond pieces carry verified laboratory grading reports (IGI / SGL) and BIS hallmark details wherever applicable.',
    category: 'Certification',
  },
  {
    question: 'How is jewellery priced at Calliro by Hanvika?',
    answer:
      'Pricing is shown transparently in INR (₹), including clear product and variant details before checkout.',
    category: 'Pricing',
  },
  {
    question: 'Can I book a private video consultation before ordering?',
    answer:
      'Yes. Use the Book a Visit page to schedule a private video viewing with our jewellery team.',
    category: 'Services',
  },
];

const PUBLIC_MENUS = [
  {
    key: 'announcement_bar',
    title: 'Announcement Bar',
    items: [
      { label: 'Calliro by Hanvika — Lab-Grown Diamond Fine Jewellery', href: '/jewelry', visible: true },
      { label: 'Book a private video appointment with our jewellery team', href: '/appointments', visible: true },
    ],
  },
  {
    key: 'main_header',
    title: 'Main Header Menu',
    items: [
      { label: 'All Jewellery', href: '/jewelry', visible: true },
      { label: 'Solitaires', href: '/jewelry/solitaires', visible: true },
      { label: 'Engagement Rings', href: '/jewelry/engagement-rings', visible: true },
      { label: 'Cocktail Rings', href: '/jewelry/cocktail-rings', visible: true },
      { label: 'Earrings', href: '/jewelry/earrings', visible: true },
      { label: 'Necklaces', href: '/jewelry/necklaces', visible: true },
      { label: 'Bracelets', href: '/jewelry/bracelets', visible: true },
      { label: 'Pendants', href: '/jewelry/pendants', visible: true },
      { label: 'Mangalsutras', href: '/jewelry/mangalsutras', visible: true },
      { label: 'Style Guide', href: '/style-guide', visible: true },
    ],
  },
];

/**
 * Idempotent, safe public demo bootstrap for ephemeral environments (e.g. Render Free Tier).
 * NEVER inserts real customer data, orders, OTPs, phone numbers, or weak hardcoded admin passwords.
 */
export async function runFreeTierBootstrap(db) {
  let seededProducts = 0;

  await runInTransaction(db, async () => {
    // 1. RBAC roles
    const insertRole = db.prepare(
      `INSERT OR IGNORE INTO admin_roles (name, description, permissions_json) VALUES (?, ?, ?)`
    );
    for (const r of ROLES) {
      await insertRole.run(r.name, r.description, JSON.stringify(r.permissions));
    }

    // 2. All 11 India P0 categories
    const insertCat = db.prepare(
      `INSERT OR IGNORE INTO categories (name, slug, description, display_order, is_active)
       VALUES (?, ?, ?, ?, 1)`
    );
    for (const c of CATEGORIES) {
      await insertCat.run(c.name, c.slug, c.description, c.order);
    }

    // 3. Public navigation menus
    const insertMenu = db.prepare(
      `INSERT OR IGNORE INTO cms_navigation_menus (menu_key, title, items_json, is_active)
       VALUES (?, ?, ?, 1)`
    );
    for (const m of PUBLIC_MENUS) {
      await insertMenu.run(m.key, m.title, JSON.stringify(m.items));
    }

    // 4. Safe public showcase products (ONLY if slug does not already exist)
    const getCatId = db.prepare('SELECT id FROM categories WHERE slug = ?');
    const getProdBySlug = db.prepare('SELECT id FROM products WHERE slug = ?');
    const insertProd = db.prepare(
      `INSERT INTO products (
         category_id, name, slug, short_description, occasion, gender,
         is_ready_to_ship, is_featured, has_igi_cert, has_sgl_cert,
         gallery_columns, is_demo, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 4, 0, 'active')`
    );
    const insertVariant = db.prepare(
      `INSERT OR IGNORE INTO product_variants (
         product_id, sku, metal_type, metal_purity, metal_weight_grams,
         diamond_carat, diamond_shape, diamond_color, diamond_clarity, diamond_cut,
         base_diamond_price_paise, stock_qty, is_ready_to_ship, is_default, is_active
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1)`
    );
    const insertImage = db.prepare(
      `INSERT INTO product_images (product_id, url, alt_text, asset_type, display_order)
       VALUES (?, ?, ?, 'image', 0)`
    );

    const seededIds = [];
    for (const p of PUBLIC_DEMO_PRODUCTS) {
      const existing = await getProdBySlug.get(p.slug);
      if (existing) {
        seededIds.push({ id: existing.id, name: p.name, slug: p.slug });
        continue;
      }
      const cat = await getCatId.get(p.categorySlug);
      if (!cat) continue;

      const ins = await insertProd.run(
        cat.id,
        p.name,
        p.slug,
        p.shortDescription,
        p.occasion,
        p.gender,
        p.isReadyToShip,
        p.isFeatured,
        p.hasIgiCert
      );
      const productId = Number(ins.lastInsertRowid);
      await insertVariant.run(
        productId,
        p.sku,
        p.metalType,
        p.metalPurity,
        p.metalWeightGrams,
        p.diamondCarat,
        p.diamondShape,
        p.diamondColor,
        p.diamondClarity,
        p.diamondCut,
        p.priceRupees * 100,
        p.stockQty
      );
      await insertImage.run(productId, p.imageUrl, p.imageAlt);
      seededProducts += 1;
      seededIds.push({ id: productId, name: p.name, slug: p.slug });
    }

    // 5. Public FAQs (only if table is empty)
    const faqCount = (await db.prepare('SELECT COUNT(*) AS c FROM cms_faqs').get()).c;
    if (faqCount === 0) {
      const insertFaq = db.prepare(
        `INSERT INTO cms_faqs (question, answer, category, display_order, is_active)
         VALUES (?, ?, ?, ?, 1)`
      );
      for (let idx = 0; idx < PUBLIC_FAQS.length; idx++) {
        const f = PUBLIC_FAQS[idx];
        await insertFaq.run(f.question, f.answer, f.category, idx);
      }
    }

    // 6. Curated Look using bundled /images/calliro/curated-look.jpg (only if table is empty)
    const lookCount = (await db.prepare('SELECT COUNT(*) AS c FROM cms_curated_looks').get()).c;
    if (lookCount === 0 && seededIds.length >= 4) {
      const lookIns = await db.prepare(
          `INSERT INTO cms_curated_looks (title, subtitle, image_url, status, is_active, display_order)
           VALUES (?, ?, ?, 'published', 1, 0)`
        )
        .run(
          'Evening Solitaire Edit',
          'Explore jewellery pieces that define the look',
          '/images/calliro/curated-look.jpg'
        );
      const lookId = Number(lookIns.lastInsertRowid);
      const coords = [
        [63, 47],
        [61, 79],
        [62, 34],
        [52, 65],
      ];
      const insertHs = db.prepare(
        `INSERT INTO cms_look_hotspots (look_id, product_id, label, x_percent, y_percent, display_order)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      for (let i = 0; i < Math.min(4, seededIds.length); i++) {
        const prod = seededIds[i];
        await insertHs.run(lookId, prod.id, prod.name, coords[i][0], coords[i][1], i);
      }
    }

    // 7. Optional env-var admin account (strictly skipped if unset; zero hardcoded passwords)
    if (env.seedAdminEmail && env.seedAdminPassword && env.seedAdminPassword.length >= 8) {
      const existingAdmin = await db.prepare('SELECT id FROM admin_users WHERE lower(email) = lower(?)')
        .get(env.seedAdminEmail);
      if (!existingAdmin) {
        const superRole = await db.prepare("SELECT id FROM admin_roles WHERE name = 'super_admin'").get();
        if (superRole) {
          const hash = bcrypt.hashSync(env.seedAdminPassword, 10);
          await db.prepare(
            `INSERT INTO admin_users (name, email, password_hash, role_id, is_active)
             VALUES (?, ?, ?, ?, 1)`
          ).run('Calliro Admin', env.seedAdminEmail, hash, superRole.id);
          console.log('[Calliro Free-Tier Bootstrap] Admin account initialized from env vars.');
        }
      }
    } else {
      console.log(
        '[Calliro Free-Tier Bootstrap] Admin seed skipped (set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD >= 8 chars to enable).'
      );
    }
  });

  // 8. Default OS 2.0 theme templates (idempotent helper)
  await ensureDefaultTemplates(db);

  console.log(
    `[Calliro Free-Tier Bootstrap] Ready (newly seeded public products: ${seededProducts}).`
  );
}
