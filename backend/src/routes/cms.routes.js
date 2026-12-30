import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../config/db.js';
import { validate } from '../middleware/validate.js';
import { AppError, sendSuccess } from '../middleware/errorHandler.js';
import { resolveTemplateForStorefront } from '../services/themeTemplatesService.js';

const router = Router();

const PUBLIC_SETTING_KEYS = [
  'brand_instagram',
  'contact_email',
  'contact_phone',
  'experience_center_addresses',
  'free_shipping_threshold_paise',
  'return_window_days',
  'seller_legal_name',
  'whatsapp_number',
];

/**
 * GET /api/v1/cms/bootstrap
 * Single cached public bootstrap payload returning global template, active navigation menus,
 * and safe public store settings (zero secrets or admin-only values).
 */
router.get('/cms/bootstrap', async (req, res) => {
  const db = getDb();
  const previewDraft = req.query.preview === 'draft';
  const globalTemplate = await resolveTemplateForStorefront(db, 'global', null, previewDraft);

  const menuRows = await db.prepare(
      'SELECT menu_key AS menuKey, title, items_json AS itemsJson FROM cms_navigation_menus WHERE is_active = 1 ORDER BY menu_key ASC'
    )
    .all();
  const menus = {};
  for (const row of menuRows) {
    try {
      const parsed = JSON.parse(row.itemsJson || '[]');
      menus[row.menuKey] = {
        menuKey: row.menuKey,
        title: row.title,
        items: Array.isArray(parsed) ? parsed : [],
      };
    } catch {
      menus[row.menuKey] = { menuKey: row.menuKey, title: row.title, items: [] };
    }
  }

  const placeholders = PUBLIC_SETTING_KEYS.map(() => '?').join(', ');
  const settingRows = await db.prepare(`SELECT key, value_json AS valueJson FROM store_settings WHERE key IN (${placeholders})`)
    .all(...PUBLIC_SETTING_KEYS);
  const publicSettings = {};
  for (const s of settingRows) {
    if (!s.valueJson) continue;
    try {
      publicSettings[s.key] = JSON.parse(s.valueJson);
    } catch {
      publicSettings[s.key] = s.valueJson;
    }
  }

  if (!previewDraft) {
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  }
  return sendSuccess(res, {
    globalTemplate,
    menus,
    publicSettings,
  });
});

/**
 * GET /api/v1/cms/home
 * Public endpoint returning active homepage CMS sections ordered by display_order.
 */
router.get('/cms/home', async (_req, res) => {
  const db = getDb();
  const rows = await db.prepare(
      `SELECT id, section_type AS sectionType, title, subtitle, media_url AS mediaUrl,
              cta_label AS ctaLabel, cta_href AS ctaHref, config_json AS configJson,
              display_order AS displayOrder
       FROM cms_sections
       WHERE page_key = 'home' AND is_active = 1
       ORDER BY display_order ASC, id ASC`
    )
    .all()
    .map((r) => ({
      ...r,
      config: r.configJson ? JSON.parse(r.configJson) : null,
      configJson: undefined,
    }));

  return sendSuccess(res, rows, { total: rows.length });
});

/** GET /api/v1/cms/theme-template/:resourceType — Storefront template resolver (?slug=&preview=draft) */
router.get('/cms/theme-template/:resourceType', async (req, res) => {
  const db = getDb();
  const resourceType = String(req.params.resourceType);
  const slug = req.query.slug ? String(req.query.slug) : null;
  const previewDraft = req.query.preview === 'draft';
  const resolved = await resolveTemplateForStorefront(db, resourceType, slug, previewDraft);
  return sendSuccess(res, resolved);
});

/** GET /api/v1/cms/theme/:pageKey — Published theme builder layout */
router.get('/cms/theme/:pageKey', async (req, res) => {
  const db = getDb();
  const row = await db.prepare('SELECT published_json AS publishedJson, updated_at AS updatedAt FROM cms_theme_drafts WHERE page_key = ?')
    .get(String(req.params.pageKey));
  if (!row) {
    return sendSuccess(res, { pageKey: String(req.params.pageKey), sections: [], settings: null, updatedAt: null });
  }
  const parsed = JSON.parse(row.publishedJson || '[]');
  const sections = Array.isArray(parsed) ? parsed : parsed.sections || [];
  const settings = Array.isArray(parsed) ? null : parsed.settings || null;
  return sendSuccess(res, {
    pageKey: String(req.params.pageKey),
    sections,
    settings,
    updatedAt: row.updatedAt || null,
  });
});

/** GET /api/v1/cms/pages/:slug — Published CMS page */
router.get('/cms/pages/:slug', async (req, res, next) => {
  const row = getDb()
    .prepare(
      `SELECT id, slug, title, excerpt, body_html AS bodyHtml, template,
              seo_title AS seoTitle, seo_description AS seoDescription, published_at AS publishedAt
       FROM cms_pages WHERE slug = ? AND status = 'published'`
    )
    .get(String(req.params.slug));
  if (!row) return next(new AppError(404, 'PAGE_NOT_FOUND', 'Page not found.'));
  return sendSuccess(res, row);
});

/** GET /api/v1/cms/blog — Published Style Guide / Blog articles */
router.get('/cms/blog', async (_req, res) => {
  const rows = getDb()
    .prepare(
      `SELECT id, slug, title, excerpt, cover_image_url AS coverImageUrl, author_name AS authorName,
              category, tags_json AS tagsJson, published_at AS publishedAt
       FROM cms_blog_posts WHERE status = 'published' ORDER BY published_at DESC, id DESC`
    )
    .all()
    .map((r) => ({ ...r, tags: JSON.parse(r.tagsJson || '[]'), tagsJson: undefined }));
  return sendSuccess(res, rows, { total: rows.length });
});

/** GET /api/v1/cms/blog/:slug — Single published article */
router.get('/cms/blog/:slug', async (req, res, next) => {
  const r = getDb()
    .prepare(
      `SELECT id, slug, title, excerpt, body_html AS bodyHtml, cover_image_url AS coverImageUrl,
              author_name AS authorName, category, tags_json AS tagsJson,
              seo_title AS seoTitle, seo_description AS seoDescription, published_at AS publishedAt
       FROM cms_blog_posts WHERE slug = ? AND status = 'published'`
    )
    .get(String(req.params.slug));
  if (!r) return next(new AppError(404, 'POST_NOT_FOUND', 'Article not found.'));
  return sendSuccess(res, { ...r, tags: JSON.parse(r.tagsJson || '[]'), tagsJson: undefined });
});

/** GET /api/v1/cms/menus/:menuKey — Active navigation menu */
router.get('/cms/menus/:menuKey', async (req, res) => {
  const row = getDb()
    .prepare(
      'SELECT menu_key AS menuKey, title, items_json AS itemsJson FROM cms_navigation_menus WHERE menu_key = ? AND is_active = 1'
    )
    .get(String(req.params.menuKey));
  if (!row) return sendSuccess(res, { menuKey: String(req.params.menuKey), title: '', items: [] });
  return sendSuccess(res, { menuKey: row.menuKey, title: row.title, items: JSON.parse(row.itemsJson || '[]') });
});

/** GET /api/v1/cms/looks — Published Curated Looks with hotspots */
router.get('/cms/looks', async (_req, res) => {
  const db = getDb();
  const looks = await db.prepare(
      `SELECT id, title, subtitle, image_url AS imageUrl, display_order AS displayOrder
       FROM cms_curated_looks WHERE status = 'published' AND is_active = 1
       ORDER BY display_order ASC, id ASC`
    )
    .all();
  const hsStmt = db.prepare(
    `SELECT h.id, h.product_id AS productId, h.fallback_href AS fallbackHref,
            h.label, h.x_percent AS xPercent, h.y_percent AS yPercent,
            p.name AS productName, p.slug AS productSlug
     FROM cms_look_hotspots h
     LEFT JOIN products p ON p.id = h.product_id
     WHERE h.look_id = ? ORDER BY h.display_order ASC, h.id ASC`
  );
  return sendSuccess(res, looks.map((l) => ({ ...l, hotspots: hsStmt.all(l.id) })));
});

/** GET /api/v1/cms/faqs — Active FAQs */
router.get('/cms/faqs', async (_req, res) => {
  const rows = getDb()
    .prepare(
      'SELECT id, question, answer, category, product_id AS productId FROM cms_faqs WHERE is_active = 1 ORDER BY category ASC, display_order ASC'
    )
    .all();
  return sendSuccess(res, rows);
});

/** GET /api/v1/cms/reviews — Approved reviews (optionally filtered by productId) */
router.get('/cms/reviews', async (req, res) => {
  const db = getDb();
  const productId = req.query.productId ? Number(req.query.productId) : null;
  const rows = productId
    ? await db.prepare(
          `SELECT id, product_id AS productId, customer_name AS customerName, rating, title, body,
                  admin_reply AS adminReply, created_at AS createdAt
           FROM cms_reviews
           WHERE status = 'approved' AND product_id = ?
           ORDER BY is_featured DESC, id DESC`
        )
        .all(productId)
    : await db.prepare(
          `SELECT id, product_id AS productId, customer_name AS customerName, rating, title, body,
                  admin_reply AS adminReply, created_at AS createdAt
           FROM cms_reviews
           WHERE status = 'approved'
           ORDER BY is_featured DESC, id DESC
           LIMIT 30`
        )
        .all();

  const count = rows.length;
  const avg = count > 0 ? Number((rows.reduce((sum, r) => sum + Number(r.rating || 0), 0) / count).toFixed(1)) : 0;
  return sendSuccess(res, { reviews: rows, reviewCount: count, averageRating: avg });
});

const publicReviewSchema = z.object({
  productId: z.number().int().positive(),
  customerName: z.string().trim().min(2, 'Please enter your name.').max(80),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(''),
  body: z.string().trim().min(10, 'Please share at least 10 characters.').max(1200),
});

/** POST /api/v1/cms/reviews — Submit a customer review (pending moderation) */
router.post('/cms/reviews', validate({ body: publicReviewSchema }), async (req, res) => {
  const db = getDb();
  const { productId, customerName, rating, title, body } = req.body;
  const ins = await db.prepare(
      `INSERT INTO cms_reviews (product_id, customer_name, rating, title, body, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`
    )
    .run(productId, customerName, rating, title || null, body);
  return sendSuccess(
    res,
    { id: Number(ins.lastInsertRowid), status: 'pending', message: 'Thank you! Your review has been submitted for moderation.' },
    undefined,
    201
  );
});

export default router;
