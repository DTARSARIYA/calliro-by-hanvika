import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { z } from 'zod';
import { getDb, runInTransaction } from '../../config/db.js';
import { env } from '../../config/env.js';
import { requireAdminAuth, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { AppError, sendSuccess } from '../../middleware/errorHandler.js';
import { logAdminAction } from '../../services/auditService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MEDIA_UPLOADS_DIR = path.resolve(__dirname, '..', '..', '..', 'uploads', 'media');
const LOCAL_PUBLIC_IMAGES_DIR = path.resolve(__dirname, '..', '..', '..', '..', 'frontend', 'public', 'images', 'calliro');

const ALLOWED_MEDIA_MIME = new Map([
  ['image/jpeg', '.jpg'],
  ['image/jpg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/avif', '.avif'],
]);
const MAX_MEDIA_BYTES = 10 * 1024 * 1024; // 10 MB

const router = Router();
router.use('/admin', requireAdminAuth);

const ALL_ROLES = ['super_admin', 'catalog_manager', 'order_manager', 'support'];
const CONTENT_WRITE = ['super_admin', 'catalog_manager'];

// ============================================================
// 1. GLOBAL COMMAND SEARCH (Ctrl+K)
// ============================================================
router.get('/admin/search', requireRole(...ALL_ROLES), (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim();
  const like = `%${q}%`;

  const products = q
    ? db
        .prepare(
          `SELECT id, name, slug, status FROM products
           WHERE name LIKE ? OR slug LIKE ?
           ORDER BY id DESC LIMIT 6`
        )
        .all(like, like)
    : db.prepare('SELECT id, name, slug, status FROM products ORDER BY id DESC LIMIT 4').all();

  const orders = q
    ? db
        .prepare(
          `SELECT id, order_number AS orderNumber, status, total_paise AS totalPaise
           FROM orders WHERE order_number LIKE ?
           ORDER BY id DESC LIMIT 5`
        )
        .all(like)
    : [];

  const customers = q
    ? db
        .prepare(
          `SELECT id, full_name AS fullName, email, phone FROM customers
           WHERE full_name LIKE ? OR email LIKE ? OR phone LIKE ?
           ORDER BY id DESC LIMIT 5`
        )
        .all(like, like, like)
    : [];

  const pages = q
    ? db
        .prepare(
          `SELECT id, title, slug, status FROM cms_pages
           WHERE title LIKE ? OR slug LIKE ?
           ORDER BY id DESC LIMIT 5`
        )
        .all(like, like)
    : [];

  const posts = q
    ? db
        .prepare(
          `SELECT id, title, slug, status FROM cms_blog_posts
           WHERE title LIKE ? OR slug LIKE ?
           ORDER BY id DESC LIMIT 5`
        )
        .all(like, like)
    : [];

  return sendSuccess(res, { products, orders, customers, pages, posts });
});

// ============================================================
// 2. NOTIFICATIONS (Real Pending Items Only)
// ============================================================
router.get('/admin/notifications', requireRole(...ALL_ROLES), (_req, res) => {
  const db = getDb();
  const unfulfilledOrders = db
    .prepare("SELECT COUNT(*) AS c FROM orders WHERE status IN ('pending_payment', 'confirmed', 'crafting')")
    .get().c;
  const pendingAppointments = db
    .prepare("SELECT COUNT(*) AS c FROM appointments WHERE status = 'pending'")
    .get().c;
  const newCustomRequests = db
    .prepare("SELECT COUNT(*) AS c FROM custom_ring_builds WHERE status = 'new'")
    .get().c;
  const pendingReviews = db
    .prepare("SELECT COUNT(*) AS c FROM cms_reviews WHERE status = 'pending'")
    .get().c;

  return sendSuccess(res, {
    total: unfulfilledOrders + pendingAppointments + newCustomRequests + pendingReviews,
    items: [
      { key: 'orders', label: 'Orders awaiting fulfillment', count: unfulfilledOrders, href: '/admin/orders' },
      { key: 'appointments', label: 'Pending video appointments', count: pendingAppointments, href: '/admin/appointments' },
      { key: 'custom', label: 'Custom studio inquiries', count: newCustomRequests, href: '/admin/custom-rings' },
      { key: 'reviews', label: 'Reviews awaiting moderation', count: pendingReviews, href: '/admin/reviews-faqs' },
    ],
  });
});

// ============================================================
// 3. FAST INVENTORY MANAGER
// ============================================================
router.get('/admin/inventory', requireRole(...ALL_ROLES), (req, res) => {
  const db = getDb();
  const search = String(req.query.q || '').trim();
  const where = search ? 'WHERE (v.sku LIKE ? OR p.name LIKE ?)' : '';
  const params = search ? [`%${search}%`, `%${search}%`] : [];

  const rows = db
    .prepare(
      `SELECT v.id, v.product_id AS productId, p.name AS productName, p.slug AS productSlug,
              c.name AS categoryName, v.sku, v.metal_type AS metalType, v.metal_purity AS metalPurity,
              v.ring_size AS ringSize, v.stock_qty AS stockQty, v.is_ready_to_ship AS isReadyToShip,
              v.is_active AS isActive, p.status AS productStatus
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       JOIN categories c ON c.id = p.category_id
       ${where}
       ORDER BY v.stock_qty ASC, p.name ASC`
    )
    .all(...params)
    .map((r) => ({ ...r, isReadyToShip: r.isReadyToShip === 1, isActive: r.isActive === 1 }));

  return sendSuccess(res, rows, { total: rows.length });
});

const inventoryPatchSchema = z.object({
  stockQty: z.number().int().min(0).max(99999),
  isReadyToShip: z.boolean().optional(),
});

router.patch(
  '/admin/inventory/:variantId',
  requireRole(...CONTENT_WRITE),
  validate({ body: inventoryPatchSchema }),
  (req, res, next) => {
    const db = getDb();
    const id = Number(req.params.variantId);
    const { stockQty, isReadyToShip } = req.body;
    const upd =
      isReadyToShip === undefined
        ? db
            .prepare(
              "UPDATE product_variants SET stock_qty = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
            )
            .run(stockQty, id)
        : db
            .prepare(
              "UPDATE product_variants SET stock_qty = ?, is_ready_to_ship = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
            )
            .run(stockQty, isReadyToShip ? 1 : 0, id);
    if (upd.changes === 0) return next(new AppError(404, 'VARIANT_NOT_FOUND', 'Variant not found.'));
    logAdminAction(db, {
      adminUserId: req.admin.sub,
      action: 'inventory.update',
      entityType: 'product_variant',
      entityId: id,
      meta: req.body,
    });
    return sendSuccess(res, { id, stockQty, isReadyToShip });
  }
);

// ============================================================
// 4. PAGES CMS
// ============================================================
const pageSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(160),
  excerpt: z.string().trim().max(500).optional().nullable(),
  bodyHtml: z.string().max(100000).default(''),
  template: z.enum(['standard', 'policy', 'editorial', 'fullwidth']).default('standard'),
  status: z.enum(['draft', 'published']).default('draft'),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
});

router.get('/admin/cms/pages', requireRole(...ALL_ROLES), (_req, res) => {
  const rows = getDb()
    .prepare(
      `SELECT id, slug, title, excerpt, body_html AS bodyHtml, template, status,
              seo_title AS seoTitle, seo_description AS seoDescription,
              published_at AS publishedAt, updated_at AS updatedAt
       FROM cms_pages ORDER BY updated_at DESC, id DESC`
    )
    .all();
  return sendSuccess(res, rows, { total: rows.length });
});

router.get('/admin/cms/pages/:id', requireRole(...ALL_ROLES), (req, res, next) => {
  const row = getDb()
    .prepare(
      `SELECT id, slug, title, excerpt, body_html AS bodyHtml, template, status,
              seo_title AS seoTitle, seo_description AS seoDescription,
              published_at AS publishedAt, updated_at AS updatedAt
       FROM cms_pages WHERE id = ?`
    )
    .get(Number(req.params.id));
  if (!row) return next(new AppError(404, 'PAGE_NOT_FOUND', 'Page not found.'));
  return sendSuccess(res, row);
});

router.post('/admin/cms/pages', requireRole(...CONTENT_WRITE), validate({ body: pageSchema }), (req, res, next) => {
  const db = getDb();
  const b = req.body;
  try {
    const publishedAt = b.status === 'published' ? new Date().toISOString() : null;
    const ins = db
      .prepare(
        `INSERT INTO cms_pages (slug, title, excerpt, body_html, template, status, seo_title, seo_description, published_at, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        b.slug,
        b.title,
        b.excerpt || null,
        b.bodyHtml,
        b.template,
        b.status,
        b.seoTitle || null,
        b.seoDescription || null,
        publishedAt,
        req.admin.sub
      );
    logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_page.create', entityType: 'cms_page', entityId: ins.lastInsertRowid, meta: { slug: b.slug } });
    return sendSuccess(res, { id: ins.lastInsertRowid, ...b, publishedAt }, undefined, 201);
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return next(new AppError(409, 'DUPLICATE_SLUG', 'A page with that slug already exists.'));
    }
    return next(err);
  }
});

router.put('/admin/cms/pages/:id', requireRole(...CONTENT_WRITE), validate({ body: pageSchema }), (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const b = req.body;
  try {
    const existing = db.prepare('SELECT published_at FROM cms_pages WHERE id = ?').get(id);
    if (!existing) return next(new AppError(404, 'PAGE_NOT_FOUND', 'Page not found.'));
    const publishedAt = b.status === 'published' ? existing.published_at || new Date().toISOString() : null;
    db.prepare(
      `UPDATE cms_pages
       SET slug = ?, title = ?, excerpt = ?, body_html = ?, template = ?, status = ?,
           seo_title = ?, seo_description = ?, published_at = ?, updated_by = ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ?`
    ).run(
      b.slug,
      b.title,
      b.excerpt || null,
      b.bodyHtml,
      b.template,
      b.status,
      b.seoTitle || null,
      b.seoDescription || null,
      publishedAt,
      req.admin.sub,
      id
    );
    logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_page.update', entityType: 'cms_page', entityId: id });
    return sendSuccess(res, { id, ...b, publishedAt });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return next(new AppError(409, 'DUPLICATE_SLUG', 'A page with that slug already exists.'));
    }
    return next(err);
  }
});

router.delete('/admin/cms/pages/:id', requireRole('super_admin'), (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const del = db.prepare('DELETE FROM cms_pages WHERE id = ?').run(id);
  if (del.changes === 0) return next(new AppError(404, 'PAGE_NOT_FOUND', 'Page not found.'));
  logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_page.delete', entityType: 'cms_page', entityId: id });
  return sendSuccess(res, { deleted: true });
});

// ============================================================
// 5. STYLE GUIDE / BLOG CMS
// ============================================================
const blogSchema = z.object({
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(180),
  excerpt: z.string().trim().max(500).optional().nullable(),
  bodyHtml: z.string().max(150000).default(''),
  coverImageUrl: z.string().trim().max(500).optional().nullable(),
  authorName: z.string().trim().min(1).max(100).default('Calliro Editorial'),
  category: z.string().trim().min(1).max(80).default('Style Guide'),
  tags: z.array(z.string().trim().max(40)).default([]),
  status: z.enum(['draft', 'published']).default('draft'),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
});

router.get('/admin/cms/blog', requireRole(...ALL_ROLES), (_req, res) => {
  const rows = getDb()
    .prepare(
      `SELECT id, slug, title, excerpt, body_html AS bodyHtml, cover_image_url AS coverImageUrl,
              author_name AS authorName, category, tags_json AS tagsJson, status,
              seo_title AS seoTitle, seo_description AS seoDescription,
              published_at AS publishedAt, updated_at AS updatedAt
       FROM cms_blog_posts ORDER BY updated_at DESC, id DESC`
    )
    .all()
    .map((r) => ({ ...r, tags: JSON.parse(r.tagsJson || '[]'), tagsJson: undefined }));
  return sendSuccess(res, rows, { total: rows.length });
});

router.get('/admin/cms/blog/:id', requireRole(...ALL_ROLES), (req, res, next) => {
  const r = getDb()
    .prepare(
      `SELECT id, slug, title, excerpt, body_html AS bodyHtml, cover_image_url AS coverImageUrl,
              author_name AS authorName, category, tags_json AS tagsJson, status,
              seo_title AS seoTitle, seo_description AS seoDescription,
              published_at AS publishedAt, updated_at AS updatedAt
       FROM cms_blog_posts WHERE id = ?`
    )
    .get(Number(req.params.id));
  if (!r) return next(new AppError(404, 'POST_NOT_FOUND', 'Article not found.'));
  return sendSuccess(res, { ...r, tags: JSON.parse(r.tagsJson || '[]'), tagsJson: undefined });
});

router.post('/admin/cms/blog', requireRole(...CONTENT_WRITE), validate({ body: blogSchema }), (req, res, next) => {
  const db = getDb();
  const b = req.body;
  try {
    const publishedAt = b.status === 'published' ? new Date().toISOString() : null;
    const ins = db
      .prepare(
        `INSERT INTO cms_blog_posts (slug, title, excerpt, body_html, cover_image_url, author_name, category, tags_json, status, seo_title, seo_description, published_at, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        b.slug,
        b.title,
        b.excerpt || null,
        b.bodyHtml,
        b.coverImageUrl || null,
        b.authorName,
        b.category,
        JSON.stringify(b.tags),
        b.status,
        b.seoTitle || null,
        b.seoDescription || null,
        publishedAt,
        req.admin.sub
      );
    logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_blog.create', entityType: 'cms_blog_post', entityId: ins.lastInsertRowid });
    return sendSuccess(res, { id: ins.lastInsertRowid, ...b, publishedAt }, undefined, 201);
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return next(new AppError(409, 'DUPLICATE_SLUG', 'An article with that slug already exists.'));
    }
    return next(err);
  }
});

router.put('/admin/cms/blog/:id', requireRole(...CONTENT_WRITE), validate({ body: blogSchema }), (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const b = req.body;
  try {
    const existing = db.prepare('SELECT published_at FROM cms_blog_posts WHERE id = ?').get(id);
    if (!existing) return next(new AppError(404, 'POST_NOT_FOUND', 'Article not found.'));
    const publishedAt = b.status === 'published' ? existing.published_at || new Date().toISOString() : null;
    db.prepare(
      `UPDATE cms_blog_posts
       SET slug = ?, title = ?, excerpt = ?, body_html = ?, cover_image_url = ?,
           author_name = ?, category = ?, tags_json = ?, status = ?, seo_title = ?,
           seo_description = ?, published_at = ?, updated_by = ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ?`
    ).run(
      b.slug,
      b.title,
      b.excerpt || null,
      b.bodyHtml,
      b.coverImageUrl || null,
      b.authorName,
      b.category,
      JSON.stringify(b.tags),
      b.status,
      b.seoTitle || null,
      b.seoDescription || null,
      publishedAt,
      req.admin.sub,
      id
    );
    logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_blog.update', entityType: 'cms_blog_post', entityId: id });
    return sendSuccess(res, { id, ...b, publishedAt });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return next(new AppError(409, 'DUPLICATE_SLUG', 'An article with that slug already exists.'));
    }
    return next(err);
  }
});

router.delete('/admin/cms/blog/:id', requireRole('super_admin'), (req, res, next) => {
  const db = getDb();
  const del = db.prepare('DELETE FROM cms_blog_posts WHERE id = ?').run(Number(req.params.id));
  if (del.changes === 0) return next(new AppError(404, 'POST_NOT_FOUND', 'Article not found.'));
  logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_blog.delete', entityType: 'cms_blog_post', entityId: req.params.id });
  return sendSuccess(res, { deleted: true });
});

// ============================================================
// 6. NAVIGATION MENUS BUILDER
// ============================================================
const navItemSchema = z.object({
  id: z.string().min(1).max(60),
  label: z.string().trim().min(1).max(120),
  href: z.string().trim().min(1).max(300),
  hidden: z.boolean().optional(),
  newTab: z.boolean().optional(),
  badge: z.string().trim().max(20).optional(),
  children: z
    .array(
      z.object({
        id: z.string().min(1).max(60),
        label: z.string().trim().min(1).max(120),
        href: z.string().trim().min(1).max(300),
      })
    )
    .optional(),
});

const menuUpdateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  items: z.array(navItemSchema),
  isActive: z.boolean().default(true),
});

router.get('/admin/cms/menus', requireRole(...ALL_ROLES), (_req, res) => {
  const rows = getDb()
    .prepare(
      `SELECT id, menu_key AS menuKey, title, items_json AS itemsJson, is_active AS isActive, updated_at AS updatedAt
       FROM cms_navigation_menus ORDER BY id ASC`
    )
    .all()
    .map((r) => ({ ...r, items: JSON.parse(r.itemsJson || '[]'), isActive: r.isActive === 1, itemsJson: undefined }));
  return sendSuccess(res, rows);
});

router.put('/admin/cms/menus/:menuKey', requireRole(...CONTENT_WRITE), validate({ body: menuUpdateSchema }), (req, res) => {
  const db = getDb();
  const menuKey = String(req.params.menuKey);
  const b = req.body;
  db.prepare(
    `INSERT INTO cms_navigation_menus (menu_key, title, items_json, is_active, updated_by, updated_at)
     VALUES (?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
     ON CONFLICT(menu_key) DO UPDATE SET
       title = excluded.title,
       items_json = excluded.items_json,
       is_active = excluded.is_active,
       updated_by = excluded.updated_by,
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
  ).run(menuKey, b.title, JSON.stringify(b.items), b.isActive ? 1 : 0, req.admin.sub);
  logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_menu.upsert', entityType: 'cms_navigation_menu', meta: { menuKey } });
  return sendSuccess(res, { menuKey, ...b });
});

// ============================================================
// 7. MEDIA LIBRARY
// ============================================================
const mediaCreateSchema = z.object({
  filename: z.string().trim().min(1).max(180),
  url: z.string().trim().min(1).max(500),
  mimeType: z.string().trim().min(3).max(80).default('image/jpeg'),
  sizeBytes: z.number().int().nonnegative().optional().nullable(),
  width: z.number().int().positive().optional().nullable(),
  height: z.number().int().positive().optional().nullable(),
  altText: z.string().trim().max(240).optional().nullable(),
  folder: z.string().trim().min(1).max(60).default('general'),
});

router.get('/admin/cms/media', requireRole(...ALL_ROLES), (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim();
  const where = q ? 'WHERE (filename LIKE ? OR alt_text LIKE ? OR folder LIKE ?)' : '';
  const params = q ? [`%${q}%`, `%${q}%`, `%${q}%`] : [];
  const rows = db
    .prepare(
      `SELECT id, filename, url, mime_type AS mimeType, size_bytes AS sizeBytes,
              width, height, alt_text AS altText, folder, created_at AS createdAt
       FROM cms_media_assets ${where} ORDER BY id DESC`
    )
    .all(...params);
  return sendSuccess(res, rows, { total: rows.length });
});

const mediaUploadSchema = z.object({
  dataUrl: z.string().min(20),
  originalFilename: z.string().trim().min(1).max(180).default('upload.jpg'),
  altText: z.string().trim().max(240).optional().nullable(),
  folder: z.string().trim().min(1).max(60).default('general'),
});

router.post('/admin/cms/media/upload', requireRole(...CONTENT_WRITE), validate({ body: mediaUploadSchema }), (req, res, next) => {
  try {
    const db = getDb();
    const { dataUrl, originalFilename, altText, folder } = req.body;
    const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
    if (!match) {
      return next(new AppError(400, 'INVALID_DATA_URL', 'Expected a valid base64 image file.'));
    }

    const mimeType = match[1].toLowerCase().trim();
    const ext = ALLOWED_MEDIA_MIME.get(mimeType);
    if (!ext) {
      return next(
        new AppError(
          400,
          'INVALID_FILE_TYPE',
          `Unsupported file type "${mimeType}". Allowed: JPG, PNG, WEBP, AVIF.`
        )
      );
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > MAX_MEDIA_BYTES) {
      return next(new AppError(400, 'INVALID_FILE_SIZE', 'Image size must be between 1 byte and 10 MB.'));
    }

    const baseClean = path
      .basename(originalFilename, path.extname(originalFilename))
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 50) || 'image';
    const safeName = `${baseClean}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;

    fs.mkdirSync(MEDIA_UPLOADS_DIR, { recursive: true });
    fs.writeFileSync(path.join(MEDIA_UPLOADS_DIR, safeName), buffer);

    const url = `http://localhost:${env.port}/uploads/media/${safeName}`;
    const ins = db
      .prepare(
        `INSERT INTO cms_media_assets (filename, url, mime_type, size_bytes, alt_text, folder, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(originalFilename, url, mimeType, buffer.length, altText || baseClean.replace(/-/g, ' '), folder, req.admin.sub);

    logAdminAction(db, {
      adminUserId: req.admin.sub,
      action: 'cms_media.upload',
      entityType: 'cms_media_asset',
      entityId: ins.lastInsertRowid,
      meta: { safeName, sizeBytes: buffer.length, folder },
    });

    return sendSuccess(
      res,
      {
        id: ins.lastInsertRowid,
        filename: originalFilename,
        url,
        mimeType,
        sizeBytes: buffer.length,
        altText: altText || baseClean.replace(/-/g, ' '),
        folder,
      },
      undefined,
      201
    );
  } catch (err) {
    return next(err);
  }
});

router.post('/admin/cms/media/sync-local', requireRole(...CONTENT_WRITE), (req, res, next) => {
  try {
    const db = getDb();
    if (!fs.existsSync(LOCAL_PUBLIC_IMAGES_DIR)) {
      return sendSuccess(res, { added: 0, skipped: 0, total: 0 });
    }
    const mimeByExt = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.avif': 'image/avif',
    };
    const files = fs.readdirSync(LOCAL_PUBLIC_IMAGES_DIR).filter((f) => mimeByExt[path.extname(f).toLowerCase()]);
    let added = 0;
    let skipped = 0;

    const insStmt = db.prepare(
      `INSERT OR IGNORE INTO cms_media_assets (filename, url, mime_type, size_bytes, alt_text, folder, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const file of files) {
      const fullPath = path.join(LOCAL_PUBLIC_IMAGES_DIR, file);
      const stat = fs.statSync(fullPath);
      const ext = path.extname(file).toLowerCase();
      const url = `/images/calliro/${file}`;
      const folder = file.startsWith('cat-')
        ? 'categories'
        : file.startsWith('hero-')
          ? 'hero'
          : file.startsWith('shape-')
            ? 'shapes'
            : file.startsWith('occ-')
              ? 'occasions'
              : 'general';
      const altText = path.basename(file, ext).replace(/[-_]+/g, ' ');
      const info = insStmt.run(file, url, mimeByExt[ext], stat.size, altText, folder, req.admin.sub);
      if (info.changes > 0) added++;
      else skipped++;
    }

    logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_media.sync_local', entityType: 'cms_media_asset', meta: { added, skipped } });
    return sendSuccess(res, { added, skipped, total: files.length });
  } catch (err) {
    return next(err);
  }
});

router.post('/admin/cms/media', requireRole(...CONTENT_WRITE), validate({ body: mediaCreateSchema }), (req, res, next) => {
  const db = getDb();
  const b = req.body;
  if (!/^(\/|https?:\/\/)/i.test(b.url)) {
    return next(new AppError(400, 'INVALID_URL', 'Media URL must start with "/", "http://", or "https://".'));
  }
  try {
    const ins = db
      .prepare(
        `INSERT INTO cms_media_assets (filename, url, mime_type, size_bytes, width, height, alt_text, folder, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(b.filename, b.url, b.mimeType, b.sizeBytes ?? null, b.width ?? null, b.height ?? null, b.altText || null, b.folder, req.admin.sub);
    logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_media.create', entityType: 'cms_media_asset', entityId: ins.lastInsertRowid });
    return sendSuccess(res, { id: ins.lastInsertRowid, ...b }, undefined, 201);
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return next(new AppError(409, 'DUPLICATE_MEDIA_URL', 'This asset URL is already registered in the Media Library.'));
    }
    return next(err);
  }
});

router.patch('/admin/cms/media/:id', requireRole(...CONTENT_WRITE), (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const altText = typeof req.body?.altText === 'string' ? req.body.altText.trim().slice(0, 240) : null;
  const folder = typeof req.body?.folder === 'string' ? req.body.folder.trim().slice(0, 60) : null;
  const upd = db
    .prepare('UPDATE cms_media_assets SET alt_text = COALESCE(?, alt_text), folder = COALESCE(?, folder) WHERE id = ?')
    .run(altText, folder, id);
  if (upd.changes === 0) return next(new AppError(404, 'MEDIA_NOT_FOUND', 'Media asset not found.'));
  return sendSuccess(res, { id, altText, folder });
});

router.delete('/admin/cms/media/:id', requireRole('super_admin'), (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const asset = db.prepare('SELECT id, url FROM cms_media_assets WHERE id = ?').get(id);
  if (!asset) return next(new AppError(404, 'MEDIA_NOT_FOUND', 'Media asset not found.'));

  const productRefs = db.prepare('SELECT COUNT(*) AS c FROM product_images WHERE url = ?').get(asset.url).c;
  const lookRefs = db.prepare('SELECT COUNT(*) AS c FROM cms_curated_looks WHERE image_url = ?').get(asset.url).c;
  const cmsRefs = db.prepare('SELECT COUNT(*) AS c FROM cms_sections WHERE media_url = ?').get(asset.url).c;
  const totalRefs = productRefs + lookRefs + cmsRefs;
  if (totalRefs > 0 && req.query.force !== '1') {
    return next(
      new AppError(
        409,
        'MEDIA_IN_USE',
        `This asset is currently used in ${totalRefs} place(s) (${productRefs} product, ${lookRefs} look, ${cmsRefs} section).`
      )
    );
  }
  db.prepare('DELETE FROM cms_media_assets WHERE id = ?').run(id);
  logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_media.delete', entityType: 'cms_media_asset', entityId: id });
  return sendSuccess(res, { deleted: true });
});

// ============================================================
// 8. CURATED LOOKS / HOTSPOT PIN EDITOR
// ============================================================
const lookSchema = z.object({
  title: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().max(300).optional().nullable(),
  imageUrl: z.string().trim().min(1).max(500),
  status: z.enum(['draft', 'published']).default('published'),
  isActive: z.boolean().default(true),
  displayOrder: z.number().int().min(0).default(0),
});

const hotspotsSchema = z.object({
  hotspots: z.array(
    z.object({
      productId: z.number().int().positive().nullable().optional(),
      fallbackHref: z.string().trim().max(300).nullable().optional(),
      label: z.string().trim().min(1).max(80),
      xPercent: z.number().min(0).max(100),
      yPercent: z.number().min(0).max(100),
      displayOrder: z.number().int().min(0).default(0),
    })
  ),
});

function loadLooksWithHotspots(db, onlyPublished = false) {
  const where = onlyPublished ? "WHERE status = 'published' AND is_active = 1" : '';
  const looks = db
    .prepare(
      `SELECT id, title, subtitle, image_url AS imageUrl, status, is_active AS isActive,
              display_order AS displayOrder, updated_at AS updatedAt
       FROM cms_curated_looks ${where} ORDER BY display_order ASC, id ASC`
    )
    .all()
    .map((l) => ({ ...l, isActive: l.isActive === 1 }));

  const hsStmt = db.prepare(
    `SELECT h.id, h.look_id AS lookId, h.product_id AS productId, h.fallback_href AS fallbackHref,
            h.label, h.x_percent AS xPercent, h.y_percent AS yPercent, h.display_order AS displayOrder,
            p.name AS productName, p.slug AS productSlug
     FROM cms_look_hotspots h
     LEFT JOIN products p ON p.id = h.product_id
     WHERE h.look_id = ?
     ORDER BY h.display_order ASC, h.id ASC`
  );

  return looks.map((l) => ({ ...l, hotspots: hsStmt.all(l.id) }));
}

router.get('/admin/cms/looks', requireRole(...ALL_ROLES), (_req, res) => {
  return sendSuccess(res, loadLooksWithHotspots(getDb(), false));
});

router.post('/admin/cms/looks', requireRole(...CONTENT_WRITE), validate({ body: lookSchema }), (req, res) => {
  const db = getDb();
  const b = req.body;
  const ins = db
    .prepare(
      `INSERT INTO cms_curated_looks (title, subtitle, image_url, status, is_active, display_order, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(b.title, b.subtitle || null, b.imageUrl, b.status, b.isActive ? 1 : 0, b.displayOrder, req.admin.sub);
  logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_look.create', entityType: 'cms_curated_look', entityId: ins.lastInsertRowid });
  return sendSuccess(res, { id: ins.lastInsertRowid, ...b, hotspots: [] }, undefined, 201);
});

router.put('/admin/cms/looks/:id', requireRole(...CONTENT_WRITE), validate({ body: lookSchema }), (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const b = req.body;
  const upd = db
    .prepare(
      `UPDATE cms_curated_looks
       SET title = ?, subtitle = ?, image_url = ?, status = ?, is_active = ?, display_order = ?,
           updated_by = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ?`
    )
    .run(b.title, b.subtitle || null, b.imageUrl, b.status, b.isActive ? 1 : 0, b.displayOrder, req.admin.sub, id);
  if (upd.changes === 0) return next(new AppError(404, 'LOOK_NOT_FOUND', 'Curated look not found.'));
  logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_look.update', entityType: 'cms_curated_look', entityId: id });
  return sendSuccess(res, { id, ...b });
});

router.put('/admin/cms/looks/:id/hotspots', requireRole(...CONTENT_WRITE), validate({ body: hotspotsSchema }), (req, res, next) => {
  const db = getDb();
  const lookId = Number(req.params.id);
  const look = db.prepare('SELECT id FROM cms_curated_looks WHERE id = ?').get(lookId);
  if (!look) return next(new AppError(404, 'LOOK_NOT_FOUND', 'Curated look not found.'));

  runInTransaction(db, () => {
    db.prepare('DELETE FROM cms_look_hotspots WHERE look_id = ?').run(lookId);
    const ins = db.prepare(
      `INSERT INTO cms_look_hotspots (look_id, product_id, fallback_href, label, x_percent, y_percent, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    req.body.hotspots.forEach((h, idx) => {
      ins.run(lookId, h.productId ?? null, h.fallbackHref || null, h.label, h.xPercent, h.yPercent, h.displayOrder ?? idx);
    });
    db.prepare("UPDATE cms_curated_looks SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(lookId);
  });

  logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_look.hotspots_save', entityType: 'cms_curated_look', entityId: lookId });
  return sendSuccess(res, loadLooksWithHotspots(db, false).find((l) => l.id === lookId));
});

router.delete('/admin/cms/looks/:id', requireRole('super_admin'), (req, res, next) => {
  const db = getDb();
  const del = db.prepare('DELETE FROM cms_curated_looks WHERE id = ?').run(Number(req.params.id));
  if (del.changes === 0) return next(new AppError(404, 'LOOK_NOT_FOUND', 'Curated look not found.'));
  logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_look.delete', entityType: 'cms_curated_look', entityId: req.params.id });
  return sendSuccess(res, { deleted: true });
});

// ============================================================
// 9. FAQs & REVIEWS MODERATION
// ============================================================
const faqSchema = z.object({
  question: z.string().trim().min(4).max(300),
  answer: z.string().trim().min(4).max(3000),
  category: z.string().trim().min(1).max(80).default('General'),
  productId: z.number().int().positive().nullable().optional(),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

router.get('/admin/cms/faqs', requireRole(...ALL_ROLES), (_req, res) => {
  const rows = getDb()
    .prepare(
      `SELECT f.id, f.question, f.answer, f.category, f.product_id AS productId,
              f.display_order AS displayOrder, f.is_active AS isActive, p.name AS productName
       FROM cms_faqs f LEFT JOIN products p ON p.id = f.product_id
       ORDER BY f.category ASC, f.display_order ASC, f.id DESC`
    )
    .all()
    .map((r) => ({ ...r, isActive: r.isActive === 1 }));
  return sendSuccess(res, rows);
});

router.post('/admin/cms/faqs', requireRole(...CONTENT_WRITE), validate({ body: faqSchema }), (req, res) => {
  const db = getDb();
  const b = req.body;
  const ins = db
    .prepare(
      `INSERT INTO cms_faqs (question, answer, category, product_id, display_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(b.question, b.answer, b.category, b.productId ?? null, b.displayOrder, b.isActive ? 1 : 0);
  return sendSuccess(res, { id: ins.lastInsertRowid, ...b }, undefined, 201);
});

router.put('/admin/cms/faqs/:id', requireRole(...CONTENT_WRITE), validate({ body: faqSchema }), (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const b = req.body;
  const upd = db
    .prepare(
      `UPDATE cms_faqs SET question = ?, answer = ?, category = ?, product_id = ?, display_order = ?, is_active = ?,
              updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`
    )
    .run(b.question, b.answer, b.category, b.productId ?? null, b.displayOrder, b.isActive ? 1 : 0, id);
  if (upd.changes === 0) return next(new AppError(404, 'FAQ_NOT_FOUND', 'FAQ not found.'));
  return sendSuccess(res, { id, ...b });
});

router.delete('/admin/cms/faqs/:id', requireRole(...CONTENT_WRITE), (req, res, next) => {
  const db = getDb();
  const del = db.prepare('DELETE FROM cms_faqs WHERE id = ?').run(Number(req.params.id));
  if (del.changes === 0) return next(new AppError(404, 'FAQ_NOT_FOUND', 'FAQ not found.'));
  return sendSuccess(res, { deleted: true });
});

router.get('/admin/cms/reviews', requireRole(...ALL_ROLES), (_req, res) => {
  const rows = getDb()
    .prepare(
      `SELECT r.id, r.product_id AS productId, p.name AS productName, r.customer_name AS customerName,
              r.rating, r.title, r.body, r.status, r.is_featured AS isFeatured, r.admin_reply AS adminReply,
              r.created_at AS createdAt
       FROM cms_reviews r LEFT JOIN products p ON p.id = r.product_id
       ORDER BY r.id DESC`
    )
    .all()
    .map((r) => ({ ...r, isFeatured: r.isFeatured === 1 }));
  return sendSuccess(res, rows);
});

const reviewPatchSchema = z.object({
  status: z.enum(['pending', 'approved', 'hidden']).optional(),
  isFeatured: z.boolean().optional(),
  adminReply: z.string().trim().max(1000).nullable().optional(),
});

router.patch('/admin/cms/reviews/:id', requireRole(...CONTENT_WRITE), validate({ body: reviewPatchSchema }), (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id, status, is_featured, admin_reply FROM cms_reviews WHERE id = ?').get(id);
  if (!existing) return next(new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found.'));
  const nextStatus = req.body.status ?? existing.status;
  const nextFeatured = req.body.isFeatured !== undefined ? (req.body.isFeatured ? 1 : 0) : existing.is_featured;
  const nextReply = req.body.adminReply !== undefined ? req.body.adminReply : existing.admin_reply;
  db.prepare(
    `UPDATE cms_reviews SET status = ?, is_featured = ?, admin_reply = ?,
            updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`
  ).run(nextStatus, nextFeatured, nextReply, id);
  return sendSuccess(res, { id, status: nextStatus, isFeatured: nextFeatured === 1, adminReply: nextReply });
});

router.delete('/admin/cms/reviews/:id', requireRole('super_admin'), (req, res, next) => {
  const db = getDb();
  const del = db.prepare('DELETE FROM cms_reviews WHERE id = ?').run(Number(req.params.id));
  if (del.changes === 0) return next(new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found.'));
  return sendSuccess(res, { deleted: true });
});

// ============================================================
// 10. THEME / HOMEPAGE VISUAL BUILDER (Draft vs Publish)
// ============================================================
router.get('/admin/cms/theme/:pageKey', requireRole(...ALL_ROLES), (req, res) => {
  const db = getDb();
  const pageKey = String(req.params.pageKey);
  const row = db
    .prepare('SELECT draft_json AS draftJson, published_json AS publishedJson, updated_at AS updatedAt FROM cms_theme_drafts WHERE page_key = ?')
    .get(pageKey);
  if (!row) {
    return sendSuccess(res, { pageKey, draft: [], published: [], settings: null, hasDraftChanges: false, updatedAt: null });
  }
  const parsedDraft = JSON.parse(row.draftJson || '[]');
  const parsedPub = JSON.parse(row.publishedJson || '[]');
  const draftSections = Array.isArray(parsedDraft) ? parsedDraft : parsedDraft.sections || [];
  const pubSections = Array.isArray(parsedPub) ? parsedPub : parsedPub.sections || [];
  const settings = Array.isArray(parsedDraft) ? null : parsedDraft.settings || null;
  return sendSuccess(res, {
    pageKey,
    draft: draftSections,
    published: pubSections,
    settings,
    hasDraftChanges: row.draftJson !== row.publishedJson,
    updatedAt: row.updatedAt,
  });
});

router.put('/admin/cms/theme/:pageKey', requireRole(...CONTENT_WRITE), (req, res) => {
  const db = getDb();
  const pageKey = String(req.params.pageKey);
  const sections = Array.isArray(req.body?.sections) ? req.body.sections : [];
  const settings = req.body?.settings && typeof req.body.settings === 'object' ? req.body.settings : null;
  const json = settings ? JSON.stringify({ sections, settings }) : JSON.stringify(sections);
  db.prepare(
    `INSERT INTO cms_theme_drafts (page_key, draft_json, published_json, updated_by, updated_at)
     VALUES (?, ?, '[]', ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
     ON CONFLICT(page_key) DO UPDATE SET
       draft_json = excluded.draft_json,
       updated_by = excluded.updated_by,
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
  ).run(pageKey, json, req.admin.sub);
  logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_theme.save_draft', entityType: 'cms_theme', meta: { pageKey, count: sections.length } });
  return sendSuccess(res, { pageKey, draft: sections, settings, saved: true });
});

router.post('/admin/cms/theme/:pageKey/publish', requireRole(...CONTENT_WRITE), (req, res) => {
  const db = getDb();
  const pageKey = String(req.params.pageKey);
  const row = db.prepare('SELECT draft_json FROM cms_theme_drafts WHERE page_key = ?').get(pageKey);
  const draftJson = row?.draft_json || '[]';
  db.prepare(
    `INSERT INTO cms_theme_drafts (page_key, draft_json, published_json, updated_by, updated_at)
     VALUES (?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
     ON CONFLICT(page_key) DO UPDATE SET
       published_json = excluded.published_json,
       updated_by = excluded.updated_by,
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
  ).run(pageKey, draftJson, draftJson, req.admin.sub);
  logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms_theme.publish', entityType: 'cms_theme', meta: { pageKey } });
  return sendSuccess(res, { pageKey, published: JSON.parse(draftJson), publishedAt: new Date().toISOString() });
});

router.post('/admin/cms/theme/:pageKey/discard', requireRole(...CONTENT_WRITE), (req, res) => {
  const db = getDb();
  const pageKey = String(req.params.pageKey);
  const row = db.prepare('SELECT published_json FROM cms_theme_drafts WHERE page_key = ?').get(pageKey);
  const publishedJson = row?.published_json || '[]';
  db.prepare(
    `UPDATE cms_theme_drafts SET draft_json = published_json, updated_by = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE page_key = ?`
  ).run(req.admin.sub, pageKey);
  return sendSuccess(res, { pageKey, draft: JSON.parse(publishedJson) });
});

export default router;
