import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { getDb } from '../config/db.js';

function getVisibilitySql(alias = 'p') {
  return `${alias}.status = 'active' AND ${alias}.is_demo = 0`;
}

const router = Router();

const conciergeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many concierge requests. Please wait a moment and try again.',
    },
  },
});

const requestSchema = z.object({
  message: z.string().trim().min(1).max(600),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model', 'assistant', 'bot']),
        text: z.string().max(1000),
      })
    )
    .max(6)
    .optional()
    .default([]),
});

const STOP_WORDS = new Set([
  'show', 'me', 'find', 'search', 'looking', 'for', 'a', 'an', 'the', 'in', 'with',
  'any', 'some', 'please', 'can', 'i', 'see', 'want', 'need', 'have', 'do', 'you',
  'price', 'rs', 'inr', 'rupees', 'suggest', 'recommend', 'best', 'good', 'gift',
]);

function parseIntent(raw) {
  const lower = String(raw || '').toLowerCase();
  let maxPriceInr = null;

  const priceMatch = lower.match(/(?:under|below|within|less than|upto|up to|max)\s*₹?\s*([\d,]+)\s*(k)?/i);
  if (priceMatch) {
    const base = Number(priceMatch[1].replace(/,/g, ''));
    if (Number.isFinite(base) && base > 0) {
      maxPriceInr = priceMatch[2] ? base * 1000 : base;
    }
  }

  const terms = lower
    .replace(/(?:under|below|within|less than|upto|up to|max)\s*₹?\s*[\d,]+\s*k?/gi, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  return { terms, maxPriceInr };
}

function formatInr(paise) {
  if (typeof paise !== 'number' || !Number.isFinite(paise) || paise <= 0) {
    return 'Price on request';
  }
  return `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
}

async function fetchGroundedCatalogProducts(query) {
  const db = getDb();
  const { terms, maxPriceInr } = parseIntent(query);

  const rows = await db
    .prepare(
      `SELECT
        p.id,
        p.name,
        p.slug,
        p.short_description,
        p.occasion,
        c.name AS category_name,
        c.slug AS category_slug,
        (
          SELECT pi.url FROM product_images pi
          WHERE pi.product_id = p.id
          ORDER BY pi.display_order ASC, pi.id ASC
          LIMIT 1
        ) AS image_url,
        (
          SELECT pv.base_diamond_price_paise FROM product_variants pv
          WHERE pv.product_id = p.id AND pv.is_active = 1
          ORDER BY pv.is_default DESC, pv.id ASC
          LIMIT 1
        ) AS price_paise,
        (
          SELECT pv.metal_purity || ' ' || REPLACE(pv.metal_type, '_', ' ')
          FROM product_variants pv
          WHERE pv.product_id = p.id AND pv.is_active = 1
          ORDER BY pv.is_default DESC, pv.id ASC
          LIMIT 1
        ) AS metal_label,
        (
          SELECT pv.diamond_shape FROM product_variants pv
          WHERE pv.product_id = p.id AND pv.is_active = 1
          ORDER BY pv.is_default DESC, pv.id ASC
          LIMIT 1
        ) AS diamond_shape
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE ${getVisibilitySql('p')}
      ORDER BY p.is_featured DESC, p.id DESC
      LIMIT 48`
    )
    .all();

  const scored = (rows || []).map((row) => {
    const haystack = [
      row.name || '',
      row.short_description || '',
      row.category_name || '',
      row.category_slug || '',
      row.occasion || '',
      row.metal_label || '',
      row.diamond_shape || '',
    ]
      .join(' ')
      .toLowerCase();

    let score = 0;
    for (const term of terms) {
      const singular = term.endsWith('s') && term.length > 3 ? term.slice(0, -1) : term;
      if (haystack.includes(term)) score += 2;
      else if (singular !== term && haystack.includes(singular)) score += 1.5;
    }

    const pricePaise = typeof row.price_paise === 'number' ? row.price_paise : null;
    return {
      row,
      score,
      pricePaise,
    };
  });

  const filtered = scored.filter(({ score, pricePaise }) => {
    if (terms.length > 0 && score <= 0) return false;
    if (maxPriceInr !== null) {
      if (pricePaise === null || pricePaise / 100 > maxPriceInr) return false;
    }
    return true;
  });

  filtered.sort((a, b) => b.score - a.score);

  const products = filtered.slice(0, 3).map(({ row, pricePaise }) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    categoryName: row.category_name || 'Fine Jewellery',
    metalLabel: row.metal_label || null,
    diamondShape: row.diamond_shape || null,
    pricePaise,
    imageUrl: row.image_url || null,
  }));

  return { products, maxPriceInr, totalCatalog: (rows || []).length };
}

function buildFallbackReply(query, products, maxPriceInr) {
  if (products.length > 0) {
    const budgetNote = maxPriceInr ? ` under ₹${maxPriceInr.toLocaleString('en-IN')}` : '';
    return `Here ${products.length === 1 ? 'is a piece' : 'are pieces'} from our live collection matching "${query}"${budgetNote}.`;
  }
  return "I couldn't find an exact piece for that right now. Try asking about rings, earrings, pendants, or solitaire pieces — or connect with our jewellery specialists.";
}

async function callGeminiStylist({ message, history, products }) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const model = (process.env.CONCIERGE_MODEL || 'gemini-2.0-flash').trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const catalogLines =
    products.length > 0
      ? products
          .map(
            (p) =>
              `- ${p.name} | Category: ${p.categoryName} | Metal: ${p.metalLabel || 'N/A'} | Shape: ${p.diamondShape || 'N/A'} | Price: ${formatInr(p.pricePaise)} | Link: /products/${p.slug}`
          )
          .join('\n')
      : 'No exact matching products found for this query.';

  const systemInstruction = [
    'You are the Calliro by Hanvika AI Jewellery Stylist for an Indian lab-grown diamond fine jewellery boutique.',
    'Rules:',
    '1. Be warm, concise, refined, and helpful (2-4 short sentences max).',
    '2. NEVER invent product names, SKUs, prices, discounts, certificates, or delivery dates.',
    '3. ONLY reference the grounded live Calliro products listed below when suggesting pieces.',
    '4. Verified Calliro policy facts:',
    '   - Free, insured delivery across serviceable Indian pincodes in tamper-evident packaging.',
    '   - 15-day return & exchange policy for eligible unworn pieces with original packaging & certificates.',
    '   - Lab-grown diamonds (10 Mohs hardness), accompanied by verified IGI / SGL certificates where applicable and hallmarked gold.',
    '   - Indian ring sizes use inner diameter (e.g., 08 ≈ 15.3 mm, 10 ≈ 15.9 mm, 12 ≈ 16.5 mm, 14 ≈ 17.2 mm, 16 ≈ 17.8 mm).',
    '5. If no products matched below, warmly invite the shopper to adjust their budget/style or contact our concierge.',
    '',
    'Grounded live Calliro catalog matches:',
    catalogLines,
  ].join('\n');

  const contents = [
    ...history.slice(-6).map((h) => ({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: h.text }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: 0.45,
          maxOutputTokens: 240,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) return null;
    const json = await response.json();
    const text = json?.candidates?.[0]?.content?.parts
      ?.map((part) => part?.text || '')
      .join('')
      .trim();
    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

router.post('/concierge/chat', conciergeLimiter, async (req, res) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_REQUEST',
        message: 'Please enter a valid message.',
        details: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      },
    });
  }

  const { message, history } = parsed.data;

  try {
    const { products, maxPriceInr } = await fetchGroundedCatalogProducts(message);
    const aiReply = await callGeminiStylist({ message, history, products });

    if (aiReply) {
      return res.json({
        success: true,
        data: {
          reply: aiReply,
          products,
          mode: 'ai',
        },
      });
    }

    return res.json({
      success: true,
      data: {
        reply: buildFallbackReply(message, products, maxPriceInr),
        products,
        mode: 'fallback',
      },
    });
  } catch {
    return res.json({
      success: true,
      data: {
        reply:
          "I'm having trouble checking the collection right now. Please try a quick topic below or reach out to our concierge team.",
        products: [],
        mode: 'fallback',
      },
    });
  }
});

export default router;
