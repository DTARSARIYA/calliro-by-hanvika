import { Router } from 'express';
import { z } from 'zod';
import { getDb, runInTransaction } from '../../config/db.js';
import { requireAdminAuth, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { AppError, sendSuccess } from '../../middleware/errorHandler.js';
import { logAdminAction } from '../../services/auditService.js';

const router = Router();
router.use('/admin', requireAdminAuth);

const ALL_ROLES = ['super_admin', 'catalog_manager', 'order_manager', 'support'];
const CATALOG_WRITE = ['super_admin', 'catalog_manager'];

// --- Categories ---
const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(500).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  displayOrder: z.number().int().min(0).default(0),
  seoTitle: z.string().trim().max(150).optional().nullable(),
  seoDescription: z.string().trim().max(300).optional().nullable(),
  isActive: z.boolean().default(true),
});

router.get('/admin/categories', requireRole(...ALL_ROLES), async (_req, res) => {
  const db = getDb();
  const rows = (await db.prepare(
      `SELECT c.id, c.name, c.slug, c.description, c.image_url AS imageUrl,
              c.display_order AS displayOrder, c.seo_title AS seoTitle,
              c.seo_description AS seoDescription, c.is_active AS isActive,
              COUNT(p.id) AS productCount
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.display_order ASC, c.name ASC`
    ).all())
    .map((r) => ({ ...r, isActive: r.isActive === 1 }));
  return sendSuccess(res, rows);
});

router.post('/admin/categories', requireRole(...CATALOG_WRITE), validate({ body: categorySchema }), async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body;
    const ins = await db.prepare(
        `INSERT INTO categories (name, slug, description, image_url, display_order, seo_title, seo_description, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(b.name, b.slug, b.description || null, b.imageUrl || null, b.displayOrder, b.seoTitle || null, b.seoDescription || null, b.isActive ? 1 : 0);
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'category.create', entityType: 'category', entityId: ins.lastInsertRowid, meta: { slug: b.slug } });
    return sendSuccess(res, { id: ins.lastInsertRowid, ...b }, undefined, 201);
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return next(new AppError(409, 'DUPLICATE_SLUG', 'A category with that slug already exists.'));
    }
    next(err);
  }
});

router.put('/admin/categories/:id', requireRole(...CATALOG_WRITE), validate({ body: categorySchema }), async (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const b = req.body;
  const upd = await db.prepare(
      `UPDATE categories
       SET name = ?, slug = ?, description = ?, image_url = ?, display_order = ?,
           seo_title = ?, seo_description = ?, is_active = ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ?`
    ).run(b.name, b.slug, b.description || null, b.imageUrl || null, b.displayOrder, b.seoTitle || null, b.seoDescription || null, b.isActive ? 1 : 0, id);
  if (upd.changes === 0) return next(new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.'));
  await logAdminAction(db, { adminUserId: req.admin.sub, action: 'category.update', entityType: 'category', entityId: id });
  return sendSuccess(res, { id, ...b });
});

router.delete('/admin/categories/:id', requireRole('super_admin'), async (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const productCount = (await db.prepare('SELECT COUNT(*) AS c FROM products WHERE category_id = ?').get(id)).c;
  if (productCount > 0) {
    return next(new AppError(409, 'CATEGORY_IN_USE', `Cannot delete category with ${productCount} assigned product(s).`));
  }
  const del = await db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  if (del.changes === 0) return next(new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.'));
  await logAdminAction(db, { adminUserId: req.admin.sub, action: 'category.delete', entityType: 'category', entityId: id });
  return sendSuccess(res, { deleted: true });
});

// --- Collections ---
const collectionSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(500).optional().nullable(),
  bannerUrl: z.string().trim().max(500).optional().nullable(),
  isHeritage: z.boolean().default(false),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

router.get('/admin/collections', requireRole(...ALL_ROLES), async (_req, res) => {
  const db = getDb();
  const rows = (await db.prepare(
      `SELECT id, name, slug, description, banner_url AS bannerUrl,
              is_heritage AS isHeritage, display_order AS displayOrder, is_active AS isActive
       FROM collections ORDER BY display_order ASC, name ASC`
    ).all())
    .map((r) => ({ ...r, isHeritage: r.isHeritage === 1, isActive: r.isActive === 1 }));
  return sendSuccess(res, rows);
});

router.post('/admin/collections', requireRole(...CATALOG_WRITE), validate({ body: collectionSchema }), async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body;
    const ins = await db.prepare(
        `INSERT INTO collections (name, slug, description, banner_url, is_heritage, display_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(b.name, b.slug, b.description || null, b.bannerUrl || null, b.isHeritage ? 1 : 0, b.displayOrder, b.isActive ? 1 : 0);
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'collection.create', entityType: 'collection', entityId: ins.lastInsertRowid });
    return sendSuccess(res, { id: ins.lastInsertRowid, ...b }, undefined, 201);
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return next(new AppError(409, 'DUPLICATE_SLUG', 'Collection slug already exists.'));
    }
    next(err);
  }
});

// --- Products ---
const productSchema = z.object({
  categoryId: z.number().int().positive(),
  collectionId: z.number().int().positive().optional().nullable(),
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9-]+$/),
  shortDescription: z.string().trim().max(500).optional().nullable(),
  descriptionHtml: z.string().max(10000).optional().nullable(),
  occasion: z.string().trim().max(80).optional().nullable(),
  gender: z.enum(['women', 'men', 'unisex']).default('unisex'),
  isReadyToShip: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  hasIgiCert: z.boolean().default(false),
  hasSglCert: z.boolean().default(false),
  bisHallmarkCode: z.string().trim().max(60).optional().nullable(),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
  galleryColumns: z.number().int().min(2).max(5).default(4),
  status: z.enum(['draft', 'active', 'archived']).default('draft'),
});

router.get('/admin/products', requireRole(...ALL_ROLES), async (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim();
  const statusFilter = String(req.query.status || '').trim();
  const categoryFilter = req.query.categoryId ? Number(req.query.categoryId) : null;
  const params = [];
  const clauses = ['1 = 1'];
  if (q) {
    clauses.push('(p.name LIKE ? OR p.slug LIKE ? OR c.name LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  if (['draft', 'active', 'archived'].includes(statusFilter)) {
    clauses.push('p.status = ?');
    params.push(statusFilter);
  }
  if (categoryFilter && Number.isFinite(categoryFilter)) {
    clauses.push('p.category_id = ?');
    params.push(categoryFilter);
  }
  const where = clauses.join(' AND ');

  const rows = (await db
    .prepare(
      `SELECT p.id, p.name, p.slug, p.category_id AS categoryId, c.name AS categoryName,
              p.occasion, p.is_ready_to_ship AS isReadyToShip, p.is_featured AS isFeatured,
              p.is_demo AS isDemo, p.status, p.has_igi_cert AS hasIgiCert, p.has_sgl_cert AS hasSglCert,
              p.bis_hallmark_code AS bisHallmarkCode,
              (SELECT url FROM product_images img WHERE img.product_id = p.id ORDER BY img.display_order ASC, img.id ASC LIMIT 1) AS primaryImageUrl,
              (SELECT sku FROM product_variants dv WHERE dv.product_id = p.id ORDER BY dv.is_default DESC, dv.id ASC LIMIT 1) AS defaultSku,
              (SELECT base_diamond_price_paise FROM product_variants dv WHERE dv.product_id = p.id ORDER BY dv.is_default DESC, dv.id ASC LIMIT 1) AS displayPricePaise,
              COUNT(v.id) AS variantCount, COALESCE(SUM(v.stock_qty), 0) AS totalStock
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN product_variants v ON v.product_id = p.id
       WHERE ${where}
       GROUP BY p.id
       ORDER BY p.id DESC`
    )
    .all(...params))
    .map((r) => ({
      ...r,
      isReadyToShip: r.isReadyToShip === 1,
      isFeatured: r.isFeatured === 1,
      isDemo: r.isDemo === 1,
      hasIgiCert: r.hasIgiCert === 1,
      hasSglCert: r.hasSglCert === 1,
    }));

  return sendSuccess(res, rows, { total: rows.length });
});

router.post('/admin/products/bulk-status', requireRole(...CATALOG_WRITE), async (req, res, next) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Number.isFinite) : [];
  const status = String(req.body?.status || '');
  if (ids.length === 0 || !['active', 'draft', 'archived'].includes(status)) {
    return next(new AppError(400, 'INVALID_BULK_REQUEST', 'Provide product ids and a valid status.'));
  }
  const db = getDb();
  const placeholders = ids.map(() => '?').join(',');
  await db.prepare(
    `UPDATE products SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id IN (${placeholders}) AND NOT (is_demo = 1 AND ? = 'active')`
  ).run(status, ...ids, status);
  await logAdminAction(db, { adminUserId: req.admin.sub, action: 'product.bulk_status', entityType: 'product', meta: { ids, status } });
  return sendSuccess(res, { updated: ids.length, status });
});

router.post('/admin/products', requireRole(...CATALOG_WRITE), validate({ body: productSchema }), async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body;
    const ins = await db.prepare(
        `INSERT INTO products (
           category_id, collection_id, name, slug, short_description, description_html,
           occasion, gender, is_ready_to_ship, is_featured,
           has_igi_cert, has_sgl_cert, bis_hallmark_code,
           seo_title, seo_description, gallery_columns, is_demo, status
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
      ).run(
        b.categoryId, b.collectionId || null, b.name, b.slug, b.shortDescription || null, b.descriptionHtml || null,
        b.occasion || null, b.gender, b.isReadyToShip ? 1 : 0, b.isFeatured ? 1 : 0,
        b.hasIgiCert ? 1 : 0, b.hasSglCert ? 1 : 0, b.bisHallmarkCode || null,
        b.seoTitle || null, b.seoDescription || null, b.galleryColumns ?? 4, b.status
      );
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'product.create', entityType: 'product', entityId: ins.lastInsertRowid, meta: { slug: b.slug, status: b.status } });
    return sendSuccess(res, { id: ins.lastInsertRowid, ...b, isDemo: false }, undefined, 201);
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return next(new AppError(409, 'DUPLICATE_SLUG', 'A product with that slug already exists.'));
    }
    next(err);
  }
});

router.put('/admin/products/:id', requireRole(...CATALOG_WRITE), validate({ body: productSchema }), async (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const existing = await db.prepare('SELECT id, is_demo FROM products WHERE id = ?').get(id);
  if (!existing) return next(new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.'));
  const b = req.body;

  // Never allow demo products to be published as active
  if (existing.is_demo === 1 && b.status === 'active') {
    return next(new AppError(409, 'DEMO_CANNOT_PUBLISH', 'DEMO DATA products cannot be published as active.'));
  }

  await db.prepare(
    `UPDATE products
     SET category_id = ?, collection_id = ?, name = ?, slug = ?, short_description = ?, description_html = ?,
         occasion = ?, gender = ?, is_ready_to_ship = ?, is_featured = ?,
         has_igi_cert = ?, has_sgl_cert = ?, bis_hallmark_code = ?,
         seo_title = ?, seo_description = ?, gallery_columns = ?, status = ?,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = ?`
  ).run(
    b.categoryId, b.collectionId || null, b.name, b.slug, b.shortDescription || null, b.descriptionHtml || null,
    b.occasion || null, b.gender, b.isReadyToShip ? 1 : 0, b.isFeatured ? 1 : 0,
    b.hasIgiCert ? 1 : 0, b.hasSglCert ? 1 : 0, b.bisHallmarkCode || null,
    b.seoTitle || null, b.seoDescription || null, b.galleryColumns ?? 4, b.status, id
  );
  await logAdminAction(db, { adminUserId: req.admin.sub, action: 'product.update', entityType: 'product', entityId: id, meta: { status: b.status } });
  return sendSuccess(res, { id, ...b });
});

router.delete('/admin/products/:id', requireRole('super_admin'), async (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const del = await db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (del.changes === 0) return next(new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.'));
  await logAdminAction(db, { adminUserId: req.admin.sub, action: 'product.delete', entityType: 'product', entityId: id });
  return sendSuccess(res, { deleted: true });
});

// --- Variants ---
const variantSchema = z.object({
  sku: z.string().trim().max(60).optional().nullable(),
  metalType: z.enum(['yellow_gold', 'white_gold', 'rose_gold', 'platinum']),
  metalPurity: z.enum(['14K', '18K', '22K', '950', 'Platinum', 'Silver']),
  ringSize: z
    .enum(['05', '06', '08', '10', '12', '14', '16', '18', ''])
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  metalWeightGrams: z.number().positive().optional().nullable(),
  diamondCarat: z.number().nonnegative().optional().nullable(),
  diamondShape: z.string().trim().max(40).optional().nullable(),
  diamondColor: z.string().trim().max(20).optional().nullable(),
  diamondClarity: z.string().trim().max(20).optional().nullable(),
  diamondCut: z.string().trim().max(30).optional().nullable(),
  baseDiamondPricePaise: z.number().int().nonnegative().optional().nullable(),
  stockQty: z.number().int().min(0).default(0),
  isReadyToShip: z.boolean().default(false),
  isDefault: z.boolean().default(false),
});

router.post('/admin/products/:productId/variants', requireRole(...CATALOG_WRITE), validate({ body: variantSchema }), async (req, res, next) => {
  try {
    const db = getDb();
    const productId = Number(req.params.productId);
    const b = req.body;
    const rawSku = String(b.sku || '').trim();
    const colorMap = { yellow_gold: 'YG', white_gold: 'WG', rose_gold: 'RG', platinum: 'PT' };
    const colorCode = colorMap[b.metalType] || 'GL';
    const randSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    const skuAutoGenerated = rawSku.length === 0;
    const finalSku = skuAutoGenerated
      ? `CBH-${productId}-${b.metalPurity}-${colorCode}-${randSuffix}`
      : rawSku;

    const ins = await db.prepare(
        `INSERT INTO product_variants (
           product_id, sku, metal_type, metal_purity, ring_size, metal_weight_grams,
           diamond_carat, diamond_shape, diamond_color, diamond_clarity, diamond_cut,
           base_diamond_price_paise, stock_qty, is_ready_to_ship, is_default, is_active
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
      ).run(
        productId, finalSku, b.metalType, b.metalPurity, b.ringSize || null, b.metalWeightGrams ?? null,
        b.diamondCarat ?? null, b.diamondShape || null, b.diamondColor || null, b.diamondClarity || null, b.diamondCut || null,
        b.baseDiamondPricePaise ?? null, b.stockQty, b.isReadyToShip ? 1 : 0, b.isDefault ? 1 : 0
      );
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'variant.create', entityType: 'product_variant', entityId: ins.lastInsertRowid, meta: { sku: finalSku, skuAutoGenerated } });
    return sendSuccess(res, { id: ins.lastInsertRowid, productId, ...b, sku: finalSku, skuAutoGenerated }, undefined, 201);
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return next(new AppError(409, 'DUPLICATE_SKU', 'SKU already exists.'));
    }
    next(err);
  }
});

// --- Diamond Inventory (Basic CRUD + validated CSV bulk import) ---
const diamondSchema = z.object({
  sku: z.string().trim().min(2).max(60),
  shape: z.string().trim().min(2).max(40),
  carat: z.number().positive(),
  color: z.string().trim().max(20).optional().nullable(),
  clarity: z.string().trim().max(20).optional().nullable(),
  cut: z.string().trim().max(30).optional().nullable(),
  growthMethod: z.enum(['CVD', 'HPHT']).optional().nullable(),
  certLab: z.enum(['IGI', 'SGL']).optional().nullable(),
  certNumber: z.string().trim().max(80).optional().nullable(),
  certPdfUrl: z.string().trim().max(500).optional().nullable(),
  pricePaise: z.number().int().nonnegative().optional().nullable(),
  status: z.enum(['available', 'reserved', 'sold']).default('available'),
});

router.get('/admin/diamonds', requireRole(...ALL_ROLES), async (_req, res) => {
  const db = getDb();
  const rows = (await db
    .prepare(
      `SELECT id, sku, shape, carat, color, clarity, cut,
              growth_method AS growthMethod, cert_lab AS certLab,
              cert_number AS certNumber, cert_pdf_url AS certPdfUrl,
              price_paise AS pricePaise, is_demo AS isDemo, status
       FROM diamonds ORDER BY id DESC`
    )
    .all())
    .map((r) => ({ ...r, isDemo: r.isDemo === 1 }));
  return sendSuccess(res, rows, { total: rows.length });
});

router.post('/admin/diamonds', requireRole(...CATALOG_WRITE), validate({ body: diamondSchema }), async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body;
    const ins = await db
      .prepare(
        `INSERT INTO diamonds (sku, shape, carat, color, clarity, cut, growth_method, cert_lab, cert_number, cert_pdf_url, price_paise, is_demo, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
      )
      .run(
        b.sku, b.shape, b.carat, b.color || null, b.clarity || null, b.cut || null,
        b.growthMethod || null, b.certLab || null, b.certNumber || null, b.certPdfUrl || null,
        b.pricePaise ?? null, b.status
      );
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'diamond.create', entityType: 'diamond', entityId: ins.lastInsertRowid, meta: { sku: b.sku } });
    return sendSuccess(res, { id: ins.lastInsertRowid, ...b }, undefined, 201);
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return next(new AppError(409, 'DUPLICATE_DIAMOND', 'Diamond SKU or certificate number already exists.'));
    }
    next(err);
  }
});

router.post('/admin/diamonds/import', requireRole(...CATALOG_WRITE), async (req, res, next) => {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : null;
  if (!rows || rows.length === 0) {
    return next(new AppError(400, 'EMPTY_IMPORT', 'Provide a non-empty rows array for diamond import.'));
  }

  const parsed = [];
  const errors = [];
  rows.forEach((row, idx) => {
    const check = diamondSchema.safeParse(row);
    if (!check.success) {
      errors.push({ row: idx + 1, issues: check.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`) });
    } else {
      parsed.push(check.data);
    }
  });

  if (errors.length > 0) {
    return next(new AppError(400, 'IMPORT_VALIDATION_FAILED', 'Fix validation errors before importing.', errors));
  }

  const db = getDb();
  let imported = 0;
  try {
    await runInTransaction(db, async () => {
      const ins = db.prepare(
        `INSERT INTO diamonds (sku, shape, carat, color, clarity, cut, growth_method, cert_lab, cert_number, cert_pdf_url, price_paise, is_demo, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
      );
      for (const d of parsed) {
        await ins.run(
          d.sku, d.shape, d.carat, d.color || null, d.clarity || null, d.cut || null,
          d.growthMethod || null, d.certLab || null, d.certNumber || null, d.certPdfUrl || null,
          d.pricePaise ?? null, d.status
        );
        imported++;
      }
    });
  } catch (err) {
    return next(new AppError(409, 'IMPORT_CONFLICT', err.message));
  }

  await logAdminAction(db, { adminUserId: req.admin.sub, action: 'diamond.bulk_import', entityType: 'diamond', meta: { imported } });
  return sendSuccess(res, { imported }, undefined, 201);
});

export default router;
