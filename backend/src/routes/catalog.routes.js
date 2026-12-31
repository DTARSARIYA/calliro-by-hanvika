import { Router } from 'express';
import { getDb } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError, sendSuccess } from '../middleware/errorHandler.js';
import { calculatePriceBreakup } from '../services/pricingService.js';
import { checkPincodeServiceability } from '../services/shippingService.js';

const router = Router();

async function getSellerStateCode(db) {
  const row = await db.prepare("SELECT value_json, approval_status FROM store_settings WHERE key = 'seller_state_code'")
    .get();
  if (!row || !row.value_json || row.approval_status !== 'Approved') return null;
  try {
    return JSON.parse(row.value_json);
  } catch {
    return null;
  }
}

function getVisibilitySql(alias = 'p') {
  // Strictly hide draft and demo products from ALL public storefront APIs
  return `${alias}.status = 'active' AND ${alias}.is_demo = 0`;
}

/**
 * GET /api/v1/categories
 * Returns the 11 P0 active India product categories with product counts.
 */
router.get('/categories', async (_req, res) => {
  const db = getDb();
  const visibility = getVisibilitySql('p');

  const rows = await db.prepare(
      `SELECT
         c.id,
         c.name,
         c.slug,
         c.description,
         c.image_url AS imageUrl,
         c.display_order AS displayOrder,
         COUNT(p.id) AS productCount,
         SUM(CASE WHEN p.is_demo = 1 THEN 1 ELSE 0 END) AS demoProductCount
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND ${visibility}
       WHERE c.is_active = 1
       GROUP BY c.id
       ORDER BY c.display_order ASC, c.name ASC`
    )
    .all();

  return sendSuccess(res, rows, {
    total: rows.length,
    includesDemoData: !env.isProduction,
  });
});

/**
 * GET /api/v1/collections
 */
router.get('/collections', async (_req, res) => {
  const db = getDb();
  const rows = await db.prepare(
      `SELECT
         id,
         name,
         slug,
         description,
         banner_url AS bannerUrl,
         is_heritage AS isHeritage,
         display_order AS displayOrder
       FROM collections
       WHERE is_active = 1
       ORDER BY display_order ASC, name ASC`
    )
    .all();

  return sendSuccess(
    res,
    rows.map((r) => ({ ...r, isHeritage: r.isHeritage === 1 })),
    { total: rows.length }
  );
});

/**
 * GET /api/v1/products
 * Faceted product listing backed by SQLite (IN-01 & IN-02).
 */
router.get('/products', async (req, res) => {
  const db = getDb();
  const {
    category,
    collection,
    q,
    minPrice,
    maxPrice,
    purity,
    shape,
    minCarat,
    maxCarat,
    occasion,
    readyToShip,
    sort = 'featured',
    page = '1',
    limit = '12',
  } = req.query;

  const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
  const limitNum = Math.min(48, Math.max(1, parseInt(String(limit), 10) || 12));

  const conditions = [getVisibilitySql('p')];
  const params = [];

  if (category) {
    conditions.push('c.slug = ?');
    params.push(String(category).trim());
  }

  if (collection) {
    conditions.push('col.slug = ?');
    params.push(String(collection).trim());
  }

  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    conditions.push(
      `(p.name LIKE ? OR p.short_description LIKE ? OR p.occasion LIKE ? OR c.name LIKE ?
        OR EXISTS (
          SELECT 1 FROM product_variants vx
          WHERE vx.product_id = p.id AND vx.is_active = 1
            AND (vx.sku LIKE ? OR vx.metal_purity LIKE ? OR vx.diamond_shape LIKE ? OR vx.metal_type LIKE ?)
        ))`
    );
    params.push(like, like, like, like, like, like, like, like);
  }

  if (occasion) {
    conditions.push('LOWER(p.occasion) = LOWER(?)');
    params.push(String(occasion).trim());
  }

  if (readyToShip === 'true' || readyToShip === '1') {
    conditions.push(
      '(p.is_ready_to_ship = 1 OR EXISTS (SELECT 1 FROM product_variants vr WHERE vr.product_id = p.id AND vr.is_active = 1 AND vr.is_ready_to_ship = 1))'
    );
  }

  if (purity) {
    const purities = String(purity)
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    if (purities.length > 0) {
      const ph = purities.map(() => '?').join(', ');
      conditions.push(
        `EXISTS (SELECT 1 FROM product_variants vp WHERE vp.product_id = p.id AND vp.is_active = 1 AND vp.metal_purity IN (${ph}))`
      );
      params.push(...purities);
    }
  }

  if (shape) {
    const shapes = String(shape)
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (shapes.length > 0) {
      const ph = shapes.map(() => '?').join(', ');
      conditions.push(
        `EXISTS (SELECT 1 FROM product_variants vs WHERE vs.product_id = p.id AND vs.is_active = 1 AND LOWER(vs.diamond_shape) IN (${ph}))`
      );
      params.push(...shapes);
    }
  }

  if (minCarat !== undefined && minCarat !== '') {
    const val = Number(minCarat);
    if (Number.isFinite(val)) {
      conditions.push(
        'EXISTS (SELECT 1 FROM product_variants vc1 WHERE vc1.product_id = p.id AND vc1.is_active = 1 AND vc1.diamond_carat >= ?)'
      );
      params.push(val);
    }
  }

  if (maxCarat !== undefined && maxCarat !== '') {
    const val = Number(maxCarat);
    if (Number.isFinite(val)) {
      conditions.push(
        'EXISTS (SELECT 1 FROM product_variants vc2 WHERE vc2.product_id = p.id AND vc2.is_active = 1 AND vc2.diamond_carat <= ?)'
      );
      params.push(val);
    }
  }

  const whereSql = conditions.join(' AND ');

  const rows = await db.prepare(
      `SELECT
         p.*,
         c.name AS category_name,
         c.slug AS category_slug,
         col.name AS collection_name,
         col.slug AS collection_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN collections col ON col.id = p.collection_id
       WHERE ${whereSql}
       ORDER BY p.is_featured DESC, c.display_order ASC, p.created_at DESC`
    )
    .all(...params);

  const sellerStateCode = await getSellerStateCode(db);
  const getVariants = db.prepare(
    'SELECT * FROM product_variants WHERE product_id = ? AND is_active = 1 ORDER BY is_default DESC, id ASC'
  );
  const getPrimaryImage = db.prepare(
    "SELECT url, alt_text AS altText FROM product_images WHERE product_id = ? AND asset_type = 'image' ORDER BY display_order ASC, id ASC LIMIT 1"
  );
  let items = [];
  for (const row of rows) {
    const variants = await getVariants.all(row.id);
    const defaultVariant = variants[0] || null;
    const primaryImage = (await getPrimaryImage.get(row.id)) || null;
    const priceBreakup = defaultVariant
      ? await calculatePriceBreakup(db, row, defaultVariant, { sellerStateCode })
      : null;

    const purities = [...new Set(variants.map((v) => v.metal_purity))];
    const shapes = [...new Set(variants.map((v) => v.diamond_shape).filter(Boolean))];
    const carats = variants.map((v) => v.diamond_carat).filter((v) => v !== null && v !== undefined);
    const weights = variants.map((v) => v.metal_weight_grams).filter((v) => v !== null && v !== undefined);
    const metalTypes = [...new Set(variants.map((v) => v.metal_type).filter(Boolean))];

    items.push({
      id: row.id,
      name: row.name,
      slug: row.slug,
      shortDescription: row.short_description,
      category: {
        name: row.category_name,
        slug: row.category_slug,
      },
      collection: row.collection_slug
        ? { name: row.collection_name, slug: row.collection_slug }
        : null,
      occasion: row.occasion,
      gender: row.gender,
      isReadyToShip: row.is_ready_to_ship === 1 || variants.some((v) => v.is_ready_to_ship === 1),
      isFeatured: row.is_featured === 1,
      isDemo: row.is_demo === 1,
      status: row.status,
      certifications: {
        hasIgiCert: row.has_igi_cert === 1,
        hasSglCert: row.has_sgl_cert === 1,
        bisHallmarkCode: row.bis_hallmark_code || null,
      },
      primaryImage,
      defaultVariant: defaultVariant
        ? {
            id: defaultVariant.id,
            sku: defaultVariant.sku,
            metalType: defaultVariant.metal_type,
            metalPurity: defaultVariant.metal_purity,
            metalWeightGrams: defaultVariant.metal_weight_grams ?? null,
            diamondCarat: defaultVariant.diamond_carat,
            diamondShape: defaultVariant.diamond_shape,
            stockQty: defaultVariant.stock_qty,
          }
        : null,
      availablePurities: purities,
      availableShapes: shapes,
      availableMetalTypes: metalTypes,
      caratRange:
        carats.length > 0 ? { min: Math.min(...carats), max: Math.max(...carats) } : null,
      weightRange:
        weights.length > 0 ? { min: Math.min(...weights), max: Math.max(...weights) } : null,
      priceBreakup,
      displayPricePaise: priceBreakup?.finalTotalPaise ?? null,
    });
  }

  // Price filter in INR (converted to integer paise) applies strictly to real calculated prices
  const minPricePaise =
    minPrice !== undefined && minPrice !== '' && Number.isFinite(Number(minPrice))
      ? Math.round(Number(minPrice) * 100)
      : null;
  const maxPricePaise =
    maxPrice !== undefined && maxPrice !== '' && Number.isFinite(Number(maxPrice))
      ? Math.round(Number(maxPrice) * 100)
      : null;

  if (minPricePaise !== null || maxPricePaise !== null) {
    items = items.filter((item) => {
      if (item.displayPricePaise === null) return false;
      if (minPricePaise !== null && item.displayPricePaise < minPricePaise) return false;
      if (maxPricePaise !== null && item.displayPricePaise > maxPricePaise) return false;
      return true;
    });
  }

  // Sort
  if (sort === 'price_asc') {
    items.sort((a, b) => (a.displayPricePaise ?? Infinity) - (b.displayPricePaise ?? Infinity));
  } else if (sort === 'price_desc') {
    items.sort((a, b) => (b.displayPricePaise ?? -1) - (a.displayPricePaise ?? -1));
  } else if (sort === 'carat_desc') {
    items.sort((a, b) => (b.caratRange?.max ?? -1) - (a.caratRange?.max ?? -1));
  } else if (sort === 'newest') {
    items.sort((a, b) => b.id - a.id);
  }

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limitNum));
  const offset = (pageNum - 1) * limitNum;
  const pagedItems = items.slice(offset, offset + limitNum);

  // Dynamic facets from actual DB rows
  const visSql = getVisibilitySql('p');
  const facetPurities = (await db.prepare(
      `SELECT DISTINCT v.metal_purity AS value
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       WHERE ${visSql} AND v.is_active = 1 AND v.metal_purity IS NOT NULL
       ORDER BY v.metal_purity ASC`
    )
    .all())
    .map((r) => r.value);

  const facetShapes = (await db.prepare(
      `SELECT DISTINCT v.diamond_shape AS value
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       WHERE ${visSql} AND v.is_active = 1 AND v.diamond_shape IS NOT NULL
       ORDER BY v.diamond_shape ASC`
    ).all())
    .map((r) => r.value);

  const facetOccasions = (await db.prepare(
      `SELECT DISTINCT p.occasion AS value
       FROM products p
       WHERE ${visSql} AND p.occasion IS NOT NULL
       ORDER BY p.occasion ASC`
    ).all())
    .map((r) => r.value);

  const caratBounds = await db.prepare(
      `SELECT MIN(v.diamond_carat) AS minCarat, MAX(v.diamond_carat) AS maxCarat
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       WHERE ${visSql} AND v.is_active = 1 AND v.diamond_carat IS NOT NULL`
    )
    .get();

  return sendSuccess(res, pagedItems, {
    total,
    page: pageNum,
    limit: limitNum,
    totalPages,
    includesDemoData: !env.isProduction,
    facets: {
      purities: facetPurities,
      shapes: facetShapes,
      occasions: facetOccasions,
      caratRange: {
        min: caratBounds?.minCarat ?? null,
        max: caratBounds?.maxCarat ?? null,
      },
    },
  });
});

/**
 * GET /api/v1/products/:slug
 * Full Product Detail Page payload (IN-03).
 */
router.get('/products/:slug', async (req, res, next) => {
  const db = getDb();
  const { slug } = req.params;
  const buyerStateCode = req.query.buyerStateCode ? String(req.query.buyerStateCode) : null;
  const visSql = getVisibilitySql('p');

  const product = await db.prepare(
      `SELECT
         p.*,
         c.name AS category_name,
         c.slug AS category_slug,
         col.name AS collection_name,
         col.slug AS collection_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN collections col ON col.id = p.collection_id
       WHERE p.slug = ? AND ${visSql}`
    )
    .get(slug);

  if (!product) {
    return next(new AppError(404, 'PRODUCT_NOT_FOUND', `Product not found: ${slug}`));
  }

  const sellerStateCode = await getSellerStateCode(db);
  const variantRows = await db.prepare('SELECT * FROM product_variants WHERE product_id = ? AND is_active = 1 ORDER BY is_default DESC, id ASC')
    .all(product.id);

  const variants = [];
  for (const v of variantRows) {
    variants.push({
      id: v.id,
      sku: v.sku,
      metalType: v.metal_type,
      metalPurity: v.metal_purity,
      ringSize: v.ring_size,
      metalWeightGrams: v.metal_weight_grams,
      diamondCarat: v.diamond_carat,
      diamondShape: v.diamond_shape,
      diamondColor: v.diamond_color,
      diamondClarity: v.diamond_clarity,
      diamondCut: v.diamond_cut,
      stockQty: v.stock_qty,
      isReadyToShip: v.is_ready_to_ship === 1,
      isDefault: v.is_default === 1,
      priceBreakup: await calculatePriceBreakup(db, product, v, { buyerStateCode, sellerStateCode }),
    });
  }

  const images = await db.prepare(
      `SELECT id, variant_id AS variantId, url, alt_text AS altText, asset_type AS assetType, display_order AS displayOrder
       FROM product_images
       WHERE product_id = ?
       ORDER BY display_order ASC, id ASC`
    )
    .all(product.id);

  const relatedRows = await db.prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE ${visSql} AND p.id != ?
       ORDER BY CASE WHEN p.category_id = ? THEN 0 ELSE 1 END, p.is_featured DESC, p.id DESC
       LIMIT 4`
    )
    .all(product.id, product.category_id);

  const relatedProducts = [];
  for (const r of relatedRows) {
    const dv = await db.prepare('SELECT * FROM product_variants WHERE product_id = ? AND is_active = 1 ORDER BY is_default DESC, id ASC LIMIT 1')
      .get(r.id);
    const img = await db.prepare("SELECT url, alt_text AS altText FROM product_images WHERE product_id = ? AND asset_type = 'image' ORDER BY display_order ASC LIMIT 1")
      .get(r.id);
    relatedProducts.push({
      id: r.id,
      name: r.name,
      slug: r.slug,
      category: { name: r.category_name, slug: r.category_slug },
      occasion: r.occasion,
      isDemo: r.is_demo === 1,
      isReadyToShip: r.is_ready_to_ship === 1 || (dv ? dv.is_ready_to_ship === 1 : false),
      primaryImage: img || null,
      defaultVariant: dv
        ? {
            id: dv.id,
            sku: dv.sku,
            metalType: dv.metal_type,
            metalPurity: dv.metal_purity,
            diamondCarat: dv.diamond_carat,
            diamondShape: dv.diamond_shape,
            stockQty: dv.stock_qty,
          }
        : null,
      priceBreakup: dv ? await calculatePriceBreakup(db, r, dv, { sellerStateCode }) : null,
    });
  }

  return sendSuccess(res, {
    id: product.id,
    name: product.name,
    slug: product.slug,
    shortDescription: product.short_description,
    descriptionHtml: product.description_html,
    category: { name: product.category_name, slug: product.category_slug },
    collection: product.collection_slug
      ? { name: product.collection_name, slug: product.collection_slug }
      : null,
    occasion: product.occasion,
    gender: product.gender,
    isReadyToShip: product.is_ready_to_ship === 1 || variants.some((v) => v.isReadyToShip),
    isDemo: product.is_demo === 1,
    status: product.status,
    galleryColumns:
      Number(product.gallery_columns) >= 2 && Number(product.gallery_columns) <= 5
        ? Number(product.gallery_columns)
        : 4,
    certifications: {
      hasIgiCert: product.has_igi_cert === 1,
      hasSglCert: product.has_sgl_cert === 1,
      bisHallmarkCode: product.bis_hallmark_code || null,
    },
    seo: {
      title: product.seo_title || product.name,
      description: product.seo_description || product.short_description,
      canonicalUrl: product.canonical_url || null,
    },
    images,
    variants,
    relatedProducts,
  });
});

/**
 * GET /api/v1/search/autocomplete?q=
 */
router.get('/search/autocomplete', async (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim();
  if (q.length < 1) {
    return sendSuccess(res, { products: [], categories: [] });
  }

  const like = `%${q}%`;
  const visSql = getVisibilitySql('p');

  const categories = await db.prepare(
      `SELECT name, slug
       FROM categories
       WHERE is_active = 1 AND (name LIKE ? OR description LIKE ?)
       ORDER BY display_order ASC
       LIMIT 5`
    )
    .all(like, like);

  const products = (await db.prepare(
      `SELECT DISTINCT p.id, p.name, p.slug, p.is_demo AS isDemo, c.name AS categoryName, c.slug AS categorySlug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN product_variants v ON v.product_id = p.id AND v.is_active = 1
       WHERE ${visSql}
         AND (p.name LIKE ? OR p.occasion LIKE ? OR c.name LIKE ? OR v.diamond_shape LIKE ? OR v.metal_purity LIKE ? OR v.sku LIKE ?)
       ORDER BY p.is_featured DESC, p.name ASC
       LIMIT 8`
    )
    .all(like, like, like, like, like, like))
    .map((r) => ({ ...r, isDemo: r.isDemo === 1 }));

  return sendSuccess(res, { products, categories });
});

/**
 * GET /api/v1/pincode/:pincode
 */
router.get('/pincode/:pincode', async (req, res) => {
  const db = getDb();
  const result = await checkPincodeServiceability(db, req.params.pincode);
  return sendSuccess(res, result, undefined, result.valid ? 200 : 400);
});

export default router;
