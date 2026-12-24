import { Router } from 'express';
import { getDb } from '../config/db.js';
import { sendSuccess } from '../middleware/errorHandler.js';

const router = Router();

/**
 * GET /api/v1/cms/home
 * Public endpoint returning active homepage CMS sections ordered by display_order.
 */
router.get('/cms/home', (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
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

export default router;
