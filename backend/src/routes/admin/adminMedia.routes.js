import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { z } from 'zod';
import { getDb, runInTransaction } from '../../config/db.js';
import { env } from '../../config/env.js';
import {
  deleteFromCloudinary,
  isCloudinaryConfigured,
  uploadDataUrlToCloudinary,
} from '../../config/cloudinary.js';
import { requireAdminAuth, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { AppError, sendSuccess } from '../../middleware/errorHandler.js';
import { validateUploadMetadata } from '../../services/storageService.js';
import { logAdminAction } from '../../services/auditService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const UPLOADS_ROOT = env.uploadsDir;

const router = Router();
router.use('/admin', requireAdminAuth);

const CATALOG_WRITE = ['super_admin', 'catalog_manager'];
const ALL_ROLES = ['super_admin', 'catalog_manager', 'order_manager', 'support'];

// --- Single Product Detail for Admin Edit Page ---
router.get('/admin/products/:id', requireRole(...ALL_ROLES), async (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const product = await db.prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`
    ).get(id);

  if (!product) return next(new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.'));

  const variants = (await db.prepare(
      `SELECT id, sku, metal_type AS metalType, metal_purity AS metalPurity,
              ring_size AS ringSize, metal_weight_grams AS metalWeightGrams,
              diamond_carat AS diamondCarat, diamond_shape AS diamondShape,
              diamond_color AS diamondColor, diamond_clarity AS diamondClarity,
              diamond_cut AS diamondCut, base_diamond_price_paise AS baseDiamondPricePaise,
              stock_qty AS stockQty, is_ready_to_ship AS isReadyToShip,
              is_default AS isDefault, is_active AS isActive
       FROM product_variants
       WHERE product_id = ?
       ORDER BY is_default DESC, id ASC`
    ).all(id))
    .map((v) => ({
      ...v,
      isReadyToShip: v.isReadyToShip === 1,
      isDefault: v.isDefault === 1,
      isActive: v.isActive === 1,
    }));

  const images = await db.prepare(
      `SELECT id, variant_id AS variantId, url, alt_text AS altText,
              asset_type AS assetType, display_order AS displayOrder
       FROM product_images
       WHERE product_id = ?
       ORDER BY display_order ASC, id ASC`
    ).all(id);

  return sendSuccess(res, {
    id: product.id,
    categoryId: product.category_id,
    categoryName: product.category_name,
    collectionId: product.collection_id,
    name: product.name,
    slug: product.slug,
    shortDescription: product.short_description,
    descriptionHtml: product.description_html,
    occasion: product.occasion,
    gender: product.gender,
    isReadyToShip: product.is_ready_to_ship === 1,
    isFeatured: product.is_featured === 1,
    hasIgiCert: product.has_igi_cert === 1,
    hasSglCert: product.has_sgl_cert === 1,
    bisHallmarkCode: product.bis_hallmark_code,
    seoTitle: product.seo_title,
    seoDescription: product.seo_description,
    galleryColumns: Number(product.gallery_columns) >= 2 && Number(product.gallery_columns) <= 5 ? Number(product.gallery_columns) : 4,
    isDemo: product.is_demo === 1,
    status: product.status,
    variants,
    images,
  });
});

// --- Variant Edit & Delete ---
const variantUpdateSchema = z.object({
  sku: z.string().trim().min(2).max(60),
  metalType: z.enum(['yellow_gold', 'white_gold', 'rose_gold', 'platinum']),
  metalPurity: z.enum(['14K', '18K', '22K', '950']),
  ringSize: z.string().trim().max(20).optional().nullable(),
  metalWeightGrams: z.number().positive().optional().nullable(),
  diamondCarat: z.number().nonnegative().optional().nullable(),
  diamondShape: z.string().trim().max(40).optional().nullable(),
  stockQty: z.number().int().min(0).default(0),
  isReadyToShip: z.boolean().default(false),
  isDefault: z.boolean().default(false),
});

router.put(
  '/admin/products/:productId/variants/:variantId',
  requireRole(...CATALOG_WRITE),
  validate({ body: variantUpdateSchema }),
  async (req, res, next) => {
    const db = getDb();
    const productId = Number(req.params.productId);
    const variantId = Number(req.params.variantId);
    const b = req.body;
    const upd = await db.prepare(
        `UPDATE product_variants
         SET sku = ?, metal_type = ?, metal_purity = ?, ring_size = ?,
             metal_weight_grams = ?, diamond_carat = ?, diamond_shape = ?,
             stock_qty = ?, is_ready_to_ship = ?, is_default = ?,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ? AND product_id = ?`
      ).run(
        b.sku, b.metalType, b.metalPurity, b.ringSize || null,
        b.metalWeightGrams ?? null, b.diamondCarat ?? null, b.diamondShape || null,
        b.stockQty, b.isReadyToShip ? 1 : 0, b.isDefault ? 1 : 0, variantId, productId
      );
    if (upd.changes === 0) return next(new AppError(404, 'VARIANT_NOT_FOUND', 'Variant not found.'));
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'variant.update', entityType: 'product_variant', entityId: variantId });
    return sendSuccess(res, { id: variantId, productId, ...b });
  }
);

router.delete(
  '/admin/products/:productId/variants/:variantId',
  requireRole(...CATALOG_WRITE),
  async (req, res, next) => {
    const db = getDb();
    const del = await db.prepare('DELETE FROM product_variants WHERE id = ? AND product_id = ?').run(Number(req.params.variantId), Number(req.params.productId));
    if (del.changes === 0) return next(new AppError(404, 'VARIANT_NOT_FOUND', 'Variant not found.'));
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'variant.delete', entityType: 'product_variant', entityId: req.params.variantId });
    return sendSuccess(res, { deleted: true });
  }
);

// --- Product Images (Local Dev Storage Adapter + Safe URL Support + Reorder + Delete) ---
router.get('/admin/products/:productId/images', requireRole(...ALL_ROLES), async (req, res) => {
  const db = getDb();
  const rows = await db
    .prepare(
      `SELECT id, variant_id AS variantId, url, alt_text AS altText,
              asset_type AS assetType, display_order AS displayOrder
       FROM product_images
       WHERE product_id = ?
       ORDER BY display_order ASC, id ASC`
    )
    .all(Number(req.params.productId));
  return sendSuccess(res, rows, { total: rows.length });
});

const imageUploadSchema = z.object({
  // Supports EITHER a base64 dataUrl (saved locally in dev) OR a valid https/relative url
  dataUrl: z.string().optional(),
  originalFilename: z.string().trim().max(180).optional(),
  url: z.string().trim().max(500).optional(),
  altText: z.string().trim().max(240).optional().nullable(),
  assetType: z.enum(['image', '360', 'video']).default('image'),
});

router.post(
  '/admin/products/:productId/images',
  requireRole(...CATALOG_WRITE),
  validate({ body: imageUploadSchema }),
  async (req, res, next) => {
    try {
      const db = getDb();
      const productId = Number(req.params.productId);
      const exists = await db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
      if (!exists) return next(new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.'));

      let finalUrl = req.body.url || '';
      let storageMode = 'external_url';

      if (req.body.dataUrl) {
        const match = /^data:([^;]+);base64,(.+)$/.exec(req.body.dataUrl);
        if (!match) {
          throw new AppError(400, 'INVALID_DATA_URL', 'Expected a valid base64 data URL.');
        }
        const mimeType = match[1].toLowerCase().trim();
        const buffer = Buffer.from(match[2], 'base64');
        const validated = validateUploadMetadata({
          kind: mimeType === 'application/pdf' ? 'pdf' : 'image',
          mimeType,
          sizeBytes: buffer.length,
          originalFilename: req.body.originalFilename || `upload.${mimeType.split('/')[1] || 'jpg'}`,
        });

        if (isCloudinaryConfigured()) {
          const resourceType = mimeType.startsWith('video/')
            ? 'video'
            : mimeType.startsWith('image/')
              ? 'image'
              : 'auto';
          const uploaded = await uploadDataUrlToCloudinary(req.body.dataUrl, {
            folder: 'calliro/products',
            resourceType,
          });
          finalUrl = uploaded.url;
          storageMode = 'cloudinary';
        } else {
          const targetDir = path.join(UPLOADS_ROOT, 'products');
          fs.mkdirSync(targetDir, { recursive: true });
          fs.writeFileSync(path.join(targetDir, validated.safeName), buffer);
          finalUrl = `/uploads/products/${validated.safeName}`;
          storageMode = env.storage.isConfigured ? env.storage.provider : 'local_dev_fallback';
        }
      }

      if (!finalUrl) {
        throw new AppError(400, 'IMAGE_REQUIRED', 'Provide either an uploaded file (dataUrl) or a valid image URL.');
      }

      const maxOrder = (await db.prepare('SELECT COALESCE(MAX(display_order), -1) AS m FROM product_images WHERE product_id = ?').get(productId)).m;

      const ins = await db
        .prepare(
          `INSERT INTO product_images (product_id, url, alt_text, asset_type, display_order)
           VALUES (?, ?, ?, ?, ?)`
        )
        .run(productId, finalUrl, req.body.altText || null, req.body.assetType, maxOrder + 1);

      await logAdminAction(db, {
        adminUserId: req.admin.sub,
        action: 'product_image.create',
        entityType: 'product',
        entityId: productId,
        meta: { imageId: ins.lastInsertRowid, storageMode },
      });

      return sendSuccess(
        res,
        {
          id: ins.lastInsertRowid,
          productId,
          url: finalUrl,
          altText: req.body.altText || null,
          assetType: req.body.assetType,
          displayOrder: maxOrder + 1,
          storageMode,
        },
        undefined,
        201
      );
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/admin/products/:productId/images/reorder',
  requireRole(...CATALOG_WRITE),
  validate({
    body: z.object({
      imageIds: z.array(z.number().int().positive()).min(1),
    }),
  }),
  async (req, res) => {
    const db = getDb();
    const productId = Number(req.params.productId);
    await runInTransaction(db, async () => {
      const upd = db.prepare(
        'UPDATE product_images SET display_order = ? WHERE id = ? AND product_id = ?'
      );
      for (let idx = 0; idx < req.body.imageIds.length; idx++) { await upd.run(idx, req.body.imageIds[idx], productId); }
    });
    await logAdminAction(db, {
      adminUserId: req.admin.sub,
      action: 'product_image.reorder',
      entityType: 'product',
      entityId: productId,
      meta: { order: req.body.imageIds },
    });
    return sendSuccess(res, { reordered: true, imageIds: req.body.imageIds });
  }
);

router.delete(
  '/admin/products/:productId/images/:imageId',
  requireRole(...CATALOG_WRITE),
  async (req, res, next) => {
    const db = getDb();
    const productId = Number(req.params.productId);
    const imageId = Number(req.params.imageId);
    const existing = await db
      .prepare('SELECT id, url, asset_type AS assetType FROM product_images WHERE id = ? AND product_id = ?')
      .get(imageId, productId);
    if (!existing) return next(new AppError(404, 'IMAGE_NOT_FOUND', 'Image not found.'));

    await db.prepare('DELETE FROM product_images WHERE id = ? AND product_id = ?').run(imageId, productId);

    // Clean up Cloudinary asset safely, or legacy local file under /uploads/products/
    if (existing.url && /^https?:\/\/res\.cloudinary\.com\//i.test(existing.url)) {
      await deleteFromCloudinary(existing.url, existing.assetType === 'video' ? 'video' : 'image');
    } else if (existing.url && !/^https?:\/\//i.test(existing.url) && existing.url.includes('/uploads/products/')) {
      const filename = path.basename(existing.url.split('/uploads/products/')[1]);
      const fullPath = path.join(UPLOADS_ROOT, 'products', filename);
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch {
          // non-fatal
        }
      }
    }

    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'product_image.delete', entityType: 'product', entityId: productId, meta: { imageId } });
    return sendSuccess(res, { deleted: true });
  }
);

export default router;
