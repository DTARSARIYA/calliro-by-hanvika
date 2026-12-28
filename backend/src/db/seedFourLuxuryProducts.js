import { getDb, runInTransaction } from '../config/db.js';

const PRODUCTS_TO_SEED = [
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
    variants: [
      {
        sku: 'CBH-BR-001-YG',
        metalType: 'yellow_gold',
        metalPurity: '18K',
        ringSize: null,
        metalWeightGrams: 8.4,
        diamondCarat: 2.4,
        diamondShape: 'Round',
        diamondColor: 'EF',
        diamondClarity: 'VVS-VS',
        diamondCut: 'Ideal',
        priceRupees: 68000,
        stockQty: 8,
        isDefault: 1,
      },
      {
        sku: 'CBH-BR-001-WG',
        metalType: 'white_gold',
        metalPurity: '18K',
        ringSize: null,
        metalWeightGrams: 8.4,
        diamondCarat: 2.4,
        diamondShape: 'Round',
        diamondColor: 'EF',
        diamondClarity: 'VVS-VS',
        diamondCut: 'Ideal',
        priceRupees: 68500,
        stockQty: 6,
        isDefault: 0,
      },
      {
        sku: 'CBH-BR-001-RG',
        metalType: 'rose_gold',
        metalPurity: '18K',
        ringSize: null,
        metalWeightGrams: 8.4,
        diamondCarat: 2.4,
        diamondShape: 'Round',
        diamondColor: 'EF',
        diamondClarity: 'VVS-VS',
        diamondCut: 'Ideal',
        priceRupees: 68000,
        stockQty: 6,
        isDefault: 0,
      },
    ],
  },
  {
    name: 'Elara Emerald Solitaire Necklace',
    slug: 'elara-emerald-solitaire-necklace',
    categorySlug: 'necklaces',
    shortDescription:
      'An architectural emerald-cut solitaire suspended on a fine 18K gold cable chain, crafted for clean modern layering or standalone wear.',
    occasion: 'Gifting',
    gender: 'women',
    isReadyToShip: 1,
    isFeatured: 1,
    hasIgiCert: 1,
    imageUrl: '/images/calliro/solitaire-cat-necklaces.jpg',
    imageAlt: 'Elara Emerald Solitaire Necklace',
    variants: [
      {
        sku: 'CBH-NK-002-RG',
        metalType: 'rose_gold',
        metalPurity: '18K',
        ringSize: null,
        metalWeightGrams: 3.65,
        diamondCarat: 0.9,
        diamondShape: 'Emerald',
        diamondColor: 'E',
        diamondClarity: 'VVS1',
        diamondCut: 'Excellent',
        priceRupees: 42500,
        stockQty: 10,
        isDefault: 1,
      },
      {
        sku: 'CBH-NK-002-YG',
        metalType: 'yellow_gold',
        metalPurity: '18K',
        ringSize: null,
        metalWeightGrams: 3.65,
        diamondCarat: 0.9,
        diamondShape: 'Emerald',
        diamondColor: 'E',
        diamondClarity: 'VVS1',
        diamondCut: 'Excellent',
        priceRupees: 42500,
        stockQty: 8,
        isDefault: 0,
      },
      {
        sku: 'CBH-NK-002-14WG',
        metalType: 'white_gold',
        metalPurity: '14K',
        ringSize: null,
        metalWeightGrams: 3.5,
        diamondCarat: 0.9,
        diamondShape: 'Emerald',
        diamondColor: 'E',
        diamondClarity: 'VVS1',
        diamondCut: 'Excellent',
        priceRupees: 38500,
        stockQty: 7,
        isDefault: 0,
      },
    ],
  },
  {
    name: 'Ziya Contemporary Diamond Mangalsutra',
    slug: 'ziya-contemporary-diamond-mangalsutra',
    categorySlug: 'mangalsutras',
    shortDescription:
      'Minimalist everyday mangalsutra balancing hand-strung black spinel beads with a luminous cluster of lab-grown diamonds in 18K yellow gold.',
    occasion: 'Bridal',
    gender: 'women',
    isReadyToShip: 1,
    isFeatured: 1,
    hasIgiCert: 1,
    imageUrl: '/images/calliro/sig-mangalsutras.jpg',
    imageAlt: 'Ziya Contemporary Diamond Mangalsutra in 18K yellow gold',
    variants: [
      {
        sku: 'CBH-MS-003-18YG',
        metalType: 'yellow_gold',
        metalPurity: '18K',
        ringSize: null,
        metalWeightGrams: 4.9,
        diamondCarat: 0.55,
        diamondShape: 'Oval',
        diamondColor: 'EF',
        diamondClarity: 'VVS-VS',
        diamondCut: 'Excellent',
        priceRupees: 36000,
        stockQty: 12,
        isDefault: 1,
      },
      {
        sku: 'CBH-MS-003-14YG',
        metalType: 'yellow_gold',
        metalPurity: '14K',
        ringSize: null,
        metalWeightGrams: 4.65,
        diamondCarat: 0.55,
        diamondShape: 'Oval',
        diamondColor: 'EF',
        diamondClarity: 'VVS-VS',
        diamondCut: 'Excellent',
        priceRupees: 32000,
        stockQty: 10,
        isDefault: 0,
      },
    ],
  },
  {
    name: 'Celeste Pear Halo Cocktail Ring',
    slug: 'celeste-pear-halo-cocktail-ring',
    categorySlug: 'cocktail-rings',
    shortDescription:
      'A luminous pear-shaped center solitaire framed by a delicate micro-pavé diamond halo, engineered with a balanced comfort-fit band.',
    occasion: 'Bridal',
    gender: 'women',
    isReadyToShip: 1,
    isFeatured: 1,
    hasIgiCert: 1,
    imageUrl: '/images/calliro/solitaire-cat-rings.jpg',
    imageAlt: 'Celeste Pear Halo Cocktail Ring',
    variants: [
      { sku: 'CBH-RG-004-14WG-08', metalType: 'white_gold', metalPurity: '14K', ringSize: '08', metalWeightGrams: 3.2, diamondCarat: 1.35, diamondShape: 'Pear', diamondColor: 'EF', diamondClarity: 'VVS-VS', diamondCut: 'Ideal', priceRupees: 54000, stockQty: 9, isDefault: 0 },
      { sku: 'CBH-RG-004-14WG-10', metalType: 'white_gold', metalPurity: '14K', ringSize: '10', metalWeightGrams: 3.2, diamondCarat: 1.35, diamondShape: 'Pear', diamondColor: 'EF', diamondClarity: 'VVS-VS', diamondCut: 'Ideal', priceRupees: 54000, stockQty: 9, isDefault: 1 },
      { sku: 'CBH-RG-004-14WG-12', metalType: 'white_gold', metalPurity: '14K', ringSize: '12', metalWeightGrams: 3.2, diamondCarat: 1.35, diamondShape: 'Pear', diamondColor: 'EF', diamondClarity: 'VVS-VS', diamondCut: 'Ideal', priceRupees: 54000, stockQty: 9, isDefault: 0 },
      { sku: 'CBH-RG-004-14WG-14', metalType: 'white_gold', metalPurity: '14K', ringSize: '14', metalWeightGrams: 3.2, diamondCarat: 1.35, diamondShape: 'Pear', diamondColor: 'EF', diamondClarity: 'VVS-VS', diamondCut: 'Ideal', priceRupees: 54000, stockQty: 9, isDefault: 0 },
      { sku: 'CBH-RG-004-14WG-16', metalType: 'white_gold', metalPurity: '14K', ringSize: '16', metalWeightGrams: 3.2, diamondCarat: 1.35, diamondShape: 'Pear', diamondColor: 'EF', diamondClarity: 'VVS-VS', diamondCut: 'Ideal', priceRupees: 54000, stockQty: 9, isDefault: 0 },
      { sku: 'CBH-RG-004-18YG-10', metalType: 'yellow_gold', metalPurity: '18K', ringSize: '10', metalWeightGrams: 3.45, diamondCarat: 1.35, diamondShape: 'Pear', diamondColor: 'EF', diamondClarity: 'VVS-VS', diamondCut: 'Ideal', priceRupees: 58500, stockQty: 7, isDefault: 0 },
      { sku: 'CBH-RG-004-18RG-10', metalType: 'rose_gold', metalPurity: '18K', ringSize: '10', metalWeightGrams: 3.45, diamondCarat: 1.35, diamondShape: 'Pear', diamondColor: 'EF', diamondClarity: 'VVS-VS', diamondCut: 'Ideal', priceRupees: 58500, stockQty: 7, isDefault: 0 },
    ],
  },
];

const db = getDb();
let insertedCount = 0;
let skippedCount = 0;

runInTransaction(db, () => {
  for (const item of PRODUCTS_TO_SEED) {
    const existing = db.prepare('SELECT id FROM products WHERE slug = ?').get(item.slug);
    if (existing) {
      console.log(`[Seed] Already exists (skipped): ${item.slug} (id=${existing.id})`);
      skippedCount += 1;
      continue;
    }

    const cat = db.prepare('SELECT id FROM categories WHERE slug = ?').get(item.categorySlug);
    if (!cat) {
      throw new Error(`Category not found for slug: ${item.categorySlug}`);
    }

    const pIns = db
      .prepare(
        `INSERT INTO products (
           category_id, name, slug, short_description, description_html,
           occasion, gender, is_ready_to_ship, is_featured,
           has_igi_cert, has_sgl_cert, is_demo, status,
           seo_title, seo_description
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'active', ?, ?)`
      )
      .run(
        cat.id,
        item.name,
        item.slug,
        item.shortDescription,
        `<p>${item.shortDescription}</p>`,
        item.occasion,
        item.gender,
        item.isReadyToShip,
        item.isFeatured,
        item.hasIgiCert,
        `${item.name} | Calliro by Hanvika`,
        item.shortDescription
      );
    const productId = Number(pIns.lastInsertRowid);

    const vStmt = db.prepare(
      `INSERT INTO product_variants (
         product_id, sku, metal_type, metal_purity, ring_size,
         metal_weight_grams, diamond_carat, diamond_shape, diamond_color,
         diamond_clarity, diamond_cut, base_diamond_price_paise,
         stock_qty, is_ready_to_ship, is_default, is_active
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
    );
    for (const v of item.variants) {
      vStmt.run(
        productId,
        v.sku,
        v.metalType,
        v.metalPurity,
        v.ringSize,
        v.metalWeightGrams,
        v.diamondCarat,
        v.diamondShape,
        v.diamondColor,
        v.diamondClarity,
        v.diamondCut,
        v.priceRupees * 100,
        v.stockQty,
        item.isReadyToShip,
        v.isDefault
      );
    }

    db.prepare(
      `INSERT INTO product_images (product_id, url, alt_text, asset_type, display_order)
       VALUES (?, ?, ?, 'image', 0)`
    ).run(productId, item.imageUrl, item.imageAlt);

    console.log(`[Seed] Inserted: ${item.name} (id=${productId}, ${item.variants.length} variants)`);
    insertedCount += 1;
  }
});

const totalActive = db.prepare("SELECT COUNT(*) AS c FROM products WHERE status = 'active'").get().c;
console.log(`[Seed] Done! Inserted: ${insertedCount}, Skipped: ${skippedCount}, Total active products: ${totalActive}`);
