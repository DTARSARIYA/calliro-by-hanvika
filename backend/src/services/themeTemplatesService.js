import { runInTransaction } from '../config/db.js';

const DEFAULT_TEMPLATES_SEED = [
  {
    resourceType: 'home',
    handle: 'default',
    name: 'Home page',
    sections: [],
  },
  {
    resourceType: 'product',
    handle: 'default',
    name: 'Default product',
    sections: [
      {
        id: 'pdp-main',
        type: 'product_information',
        label: 'Product Information',
        group: 'body',
        visible: true,
        blocks: [
          { id: 'pdp-b-title', type: 'title_specs', label: 'Title & Specs', visible: true, settings: {} },
          { id: 'pdp-b-price', type: 'price_breakup', label: 'Price & Breakup Link', visible: true, settings: {} },
          { id: 'pdp-b-metals', type: 'metal_picker', label: 'Metal Variant Picker', visible: true, settings: {} },
          { id: 'pdp-b-size', type: 'size_selector', label: 'Ring Size Selector', visible: true, settings: {} },
          { id: 'pdp-b-engraving', type: 'engraving_input', label: 'Engraving Input', visible: true, settings: { maxLength: 18 } },
          { id: 'pdp-b-buy', type: 'buy_buttons', label: 'Buy Buttons', visible: true, settings: { showBuyNow: true } },
          { id: 'pdp-b-concierge', type: 'concierge_strip', label: 'Concierge Strip', visible: true, settings: {} },
          { id: 'pdp-b-trust', type: 'trust_strip', label: 'Trust Strip', visible: true, settings: {} },
          { id: 'pdp-b-pincode', type: 'pincode_checker', label: 'Pincode Checker', visible: true, settings: {} },
        ],
      },
      {
        id: 'pdp-story',
        type: 'editorial_banner',
        label: 'Story Behind The Design',
        group: 'body',
        visible: true,
        heading: 'Story Behind The Design',
        body: 'Thoughtfully proportioned for everyday comfort and lasting brilliance.',
        blocks: [],
      },
      {
        id: 'pdp-faq',
        type: 'faq_accordion',
        label: 'FAQ Accordion',
        group: 'body',
        visible: true,
        heading: 'Frequently Asked Questions',
        blocks: [
          {
            id: 'pdp-faq-1',
            type: 'question',
            label: 'Lab-grown diamonds',
            visible: true,
            settings: {
              question: 'Are Calliro lab-grown diamonds real diamonds?',
              answer: 'Yes. They share the exact same chemical, physical, and optical properties as mined diamonds.',
            },
          },
        ],
      },
    ],
  },
  {
    resourceType: 'collection',
    handle: 'default',
    name: 'Default collection',
    sections: [
      {
        id: 'col-hero',
        type: 'editorial_banner',
        label: 'Collection Banner',
        group: 'body',
        visible: true,
        heading: 'Collection Showcase',
        body: 'Explore certified lab-grown diamond silhouettes crafted for modern India.',
        blocks: [],
      },
      {
        id: 'col-grid',
        type: 'product_grid',
        label: 'Product Grid',
        group: 'body',
        visible: true,
        heading: 'Pieces in this Collection',
        blocks: [],
      },
    ],
  },
  {
    resourceType: 'page',
    handle: 'default',
    name: 'Default page',
    sections: [
      {
        id: 'page-content',
        type: 'rich_text',
        label: 'Page Content',
        group: 'body',
        visible: true,
        heading: 'About Calliro',
        body: 'Crafted in hallmarked gold with certified lab-grown diamonds and transparent INR pricing.',
        blocks: [],
      },
    ],
  },
  {
    resourceType: 'blog',
    handle: 'default',
    name: 'Style Guide Listing',
    sections: [
      {
        id: 'blog-posts',
        type: 'style_guide',
        label: 'Blog / Style Guide Posts',
        group: 'body',
        visible: true,
        heading: 'Style Guide & Buying Journal',
        body: 'Practical guides on diamond shapes, gold purity, and styling everyday fine jewellery.',
        blocks: [],
      },
    ],
  },
  {
    resourceType: 'article',
    handle: 'default',
    name: 'Article Post',
    sections: [
      {
        id: 'article-body',
        type: 'rich_text',
        label: 'Article Content',
        group: 'body',
        visible: true,
        heading: 'Journal Article',
        body: 'Read the latest insights from our jewellery specialists.',
        blocks: [],
      },
    ],
  },
  {
    resourceType: 'cart',
    handle: 'default',
    name: 'Cart',
    sections: [
      {
        id: 'cart-items',
        type: 'rich_text',
        label: 'Cart Notice',
        group: 'body',
        visible: true,
        heading: 'Your Shopping Bag',
        body: 'Every piece ships insured across serviceable Indian pincodes.',
        blocks: [],
      },
    ],
  },
];

function parseTemplatePayload(jsonStr) {
  try {
    const parsed = JSON.parse(jsonStr || '{}');
    if (Array.isArray(parsed)) {
      return { sections: parsed, settings: null };
    }
    return {
      sections: Array.isArray(parsed?.sections) ? parsed.sections : [],
      settings: parsed?.settings && typeof parsed.settings === 'object' ? parsed.settings : null,
    };
  } catch {
    return { sections: [], settings: null };
  }
}

export function ensureDefaultTemplates(db) {
  const tableExists = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'theme_templates'")
    .get();
  if (!tableExists) return;

  runInTransaction(db, () => {
    for (const seed of DEFAULT_TEMPLATES_SEED) {
      const existing = db
        .prepare('SELECT id FROM theme_templates WHERE resource_type = ? AND handle = ?')
        .get(seed.resourceType, seed.handle);
      if (existing) continue;

      let draftJson = JSON.stringify({ sections: seed.sections, settings: null });
      let publishedJson = draftJson;

      // Migrate existing homepage draft/published layout cleanly (zero data loss)
      if (seed.resourceType === 'home') {
        const legacy = db
          .prepare('SELECT draft_json, published_json FROM cms_theme_drafts WHERE page_key = ?')
          .get('home');
        if (legacy) {
          const d = parseTemplatePayload(legacy.draft_json);
          const p = parseTemplatePayload(legacy.published_json);
          draftJson = JSON.stringify(d);
          publishedJson = JSON.stringify(p);
        }
      }

      db.prepare(
        `INSERT INTO theme_templates (resource_type, handle, name, is_default, draft_json, published_json)
         VALUES (?, ?, ?, 1, ?, ?)`
      ).run(seed.resourceType, seed.handle, seed.name, draftJson, publishedJson);
    }
  });
}

function getTotalResourceCount(db, resourceType) {
  if (resourceType === 'product') {
    return db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
  }
  if (resourceType === 'collection') {
    return db.prepare('SELECT COUNT(*) AS c FROM categories').get().c;
  }
  if (resourceType === 'page') {
    return db.prepare('SELECT COUNT(*) AS c FROM cms_pages').get().c;
  }
  if (resourceType === 'article' || resourceType === 'blog') {
    return db.prepare('SELECT COUNT(*) AS c FROM cms_blog_posts').get().c;
  }
  return 0;
}

export function getResourceList(db, resourceType) {
  if (resourceType === 'product') {
    return db
      .prepare(
        `SELECT p.id, p.name AS title, p.slug,
                (SELECT url FROM product_images m WHERE m.product_id = p.id ORDER BY m.display_order ASC, m.id ASC LIMIT 1) AS thumbnail
         FROM products p
         ORDER BY p.id DESC`
      )
      .all();
  }
  if (resourceType === 'collection') {
    return db
      .prepare(
        `SELECT id, name AS title, slug, image_url AS thumbnail
         FROM categories
         ORDER BY display_order ASC, id ASC`
      )
      .all();
  }
  if (resourceType === 'page') {
    return db
      .prepare(
        `SELECT id, title, slug, NULL AS thumbnail
         FROM cms_pages
         ORDER BY id ASC`
      )
      .all();
  }
  if (resourceType === 'article' || resourceType === 'blog') {
    return db
      .prepare(
        `SELECT id, title, slug, cover_image_url AS thumbnail
         FROM cms_blog_posts
         ORDER BY id DESC`
      )
      .all();
  }
  return [];
}

export function listTemplatesWithCounts(db) {
  ensureDefaultTemplates(db);

  const templates = db
    .prepare(
      `SELECT id, resource_type AS resourceType, handle, name, is_default AS isDefault,
              draft_json AS draftJson, published_json AS publishedJson, updated_at AS updatedAt
       FROM theme_templates
       ORDER BY is_default DESC, id ASC`
    )
    .all();

  const assignments = db
    .prepare(
      `SELECT resource_type AS resourceType, resource_id AS resourceId, template_id AS templateId
       FROM theme_template_assignments`
    )
    .all();

  const explicitByTemplate = new Map();
  const explicitIdsByType = new Map();
  for (const a of assignments) {
    explicitByTemplate.set(a.templateId, (explicitByTemplate.get(a.templateId) || 0) + 1);
    if (!explicitIdsByType.has(a.resourceType)) {
      explicitIdsByType.set(a.resourceType, new Set());
    }
    explicitIdsByType.get(a.resourceType).add(a.resourceId);
  }

  const totalByType = {
    product: getTotalResourceCount(db, 'product'),
    collection: getTotalResourceCount(db, 'collection'),
    page: getTotalResourceCount(db, 'page'),
    blog: getTotalResourceCount(db, 'blog'),
    article: getTotalResourceCount(db, 'article'),
  };

  const grouped = {
    home: [],
    product: [],
    collection: [],
    page: [],
    blog: [],
    article: [],
    cart: [],
  };

  for (const t of templates) {
    const explicitCount = explicitByTemplate.get(t.id) || 0;
    let assignedCount = 0;

    if (t.resourceType === 'blog') {
      assignedCount = totalByType.blog;
    } else if (t.resourceType === 'product' || t.resourceType === 'collection' || t.resourceType === 'page' || t.resourceType === 'article') {
      const total = totalByType[t.resourceType] || 0;
      const allMapped = explicitIdsByType.get(t.resourceType)?.size || 0;
      assignedCount = t.isDefault === 1 ? Math.max(0, total - allMapped) : explicitCount;
    }

    const entry = {
      id: t.id,
      resourceType: t.resourceType,
      handle: t.handle,
      name: t.name,
      isDefault: t.isDefault === 1,
      assignedCount,
      totalOfType: totalByType[t.resourceType] ?? 0,
      hasDraftChanges: t.draftJson !== t.publishedJson,
      updatedAt: t.updatedAt,
    };

    if (grouped[t.resourceType]) {
      grouped[t.resourceType].push(entry);
    }
  }

  const resources = {
    product: getResourceList(db, 'product'),
    collection: getResourceList(db, 'collection'),
    page: getResourceList(db, 'page'),
    article: getResourceList(db, 'article'),
  };

  return { grouped, totals: totalByType, resources };
}

export function resolveTemplateForStorefront(db, resourceType, slug = null, previewDraft = false) {
  ensureDefaultTemplates(db);

  let templateRow = null;

  if (slug && (resourceType === 'product' || resourceType === 'collection' || resourceType === 'page' || resourceType === 'article')) {
    let resourceId = null;
    if (resourceType === 'product') {
      resourceId = db.prepare('SELECT id FROM products WHERE slug = ?').get(slug)?.id ?? null;
    } else if (resourceType === 'collection') {
      resourceId = db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug)?.id ?? null;
    } else if (resourceType === 'page') {
      resourceId = db.prepare('SELECT id FROM cms_pages WHERE slug = ?').get(slug)?.id ?? null;
    } else if (resourceType === 'article') {
      resourceId = db.prepare('SELECT id FROM cms_blog_posts WHERE slug = ?').get(slug)?.id ?? null;
    }

    if (resourceId) {
      templateRow = db
        .prepare(
          `SELECT t.* FROM theme_templates t
           JOIN theme_template_assignments a ON a.template_id = t.id
           WHERE a.resource_type = ? AND a.resource_id = ?
           LIMIT 1`
        )
        .get(resourceType, resourceId);
    }
  }

  if (!templateRow) {
    templateRow = db
      .prepare('SELECT * FROM theme_templates WHERE resource_type = ? AND is_default = 1 LIMIT 1')
      .get(resourceType);
  }

  if (!templateRow) {
    return { id: null, resourceType, handle: 'default', name: resourceType, sections: [], settings: null };
  }

  const json = previewDraft ? templateRow.draft_json : templateRow.published_json;
  const parsed = parseTemplatePayload(json);
  return {
    id: templateRow.id,
    resourceType: templateRow.resource_type,
    handle: templateRow.handle,
    name: templateRow.name,
    isDefault: templateRow.is_default === 1,
    sections: parsed.sections,
    settings: parsed.settings,
    updatedAt: templateRow.updated_at,
  };
}
