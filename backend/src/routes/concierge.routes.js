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
  max: 25,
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
  message: z.string().trim().min(1).max(800),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model', 'assistant', 'bot']),
        text: z.string().max(1200),
      })
    )
    .max(10)
    .optional()
    .default([]),
});

const STOP_WORDS = new Set([
  'show', 'me', 'find', 'search', 'looking', 'for', 'a', 'an', 'the', 'in', 'with',
  'any', 'some', 'please', 'can', 'i', 'see', 'want', 'need', 'have', 'do', 'you',
  'price', 'rs', 'inr', 'rupees', 'suggest', 'recommend', 'best', 'good', 'gift',
  'what', 'is', 'are', 'how', 'why', 'tell', 'about', 'kya', 'hai', 'aur', 'mein',
  'difference', 'between', 'vs', 'compare', 'should', 'choose', 'better', 'su', 'che',
]);

const SHOPPING_INTENT_RE =
  /\b(ring|rings|solitaire|solitaires|earring|earrings|stud|studs|hoop|hoops|pendant|pendants|necklace|necklaces|bracelet|bracelets|mangalsutra|mangalsutras|band|bands|nose\s*pin|cocktail|engagement|wedding|bridal|anniversary|everyday|gift|under|below|within|upto|budget|₹|rs\.?|inr|\d+k|show|suggest|recommend|buy|shop|pieces?|collection|dikhao|batavo|batao)\b/i;

const EDUCATIONAL_ONLY_RE =
  /\b(difference|farq|fark|kya hai|vs\.?|versus|compare|meaning|care|clean|maintain|policy|shipping|delivery|return|refund|exchange|size guide|measure|4c|4cs|clarity|cut|color|colour|carat|igi|sgl|hallmark|huid|how to|kaise|kevi rite)\b/i;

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

function shouldAttachProductCards(message, maxPriceInr) {
  if (maxPriceInr !== null) return true;
  const hasShoppingIntent = SHOPPING_INTENT_RE.test(message);
  const looksPureEducational = EDUCATIONAL_ONLY_RE.test(message) && !/\b(show|suggest|recommend|buy|shop|under|below|budget|dikhao|batavo|batao)\b/i.test(message);
  return hasShoppingIntent && !looksPureEducational;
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
  const attachCards = shouldAttachProductCards(query, maxPriceInr);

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

  const allMapped = (rows || []).map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    categoryName: row.category_name || 'Fine Jewellery',
    metalLabel: row.metal_label || null,
    diamondShape: row.diamond_shape || null,
    pricePaise: typeof row.price_paise === 'number' ? row.price_paise : null,
    imageUrl: row.image_url || null,
    _haystack: [
      row.name || '',
      row.short_description || '',
      row.category_name || '',
      row.category_slug || '',
      row.occasion || '',
      row.metal_label || '',
      row.diamond_shape || '',
    ]
      .join(' ')
      .toLowerCase(),
  }));

  const scored = allMapped.map((item) => {
    let score = 0;
    for (const term of terms) {
      const singular = term.endsWith('s') && term.length > 3 ? term.slice(0, -1) : term;
      if (item._haystack.includes(term)) score += 2;
      else if (singular !== term && item._haystack.includes(singular)) score += 1.5;
    }
    return { item, score };
  });

  const filtered = scored.filter(({ item, score }) => {
    if (terms.length > 0 && score <= 0) return false;
    if (maxPriceInr !== null) {
      if (item.pricePaise === null || item.pricePaise / 100 > maxPriceInr) return false;
    }
    return true;
  });

  filtered.sort((a, b) => b.score - a.score);

  const strip = ({ _haystack, ...pub }) => pub;
  const matchedProducts = filtered.slice(0, 3).map(({ item }) => strip(item));
  const contextProducts = (matchedProducts.length > 0 ? matchedProducts : allMapped.slice(0, 8).map(strip));

  return {
    products: attachCards ? matchedProducts : [],
    contextProducts,
    maxPriceInr,
    attachCards,
  };
}

function buildFallbackReply(query, products, maxPriceInr) {
  if (products.length > 0) {
    const budgetNote = maxPriceInr ? ` under ₹${maxPriceInr.toLocaleString('en-IN')}` : '';
    return `Here ${products.length === 1 ? 'is a piece' : 'are pieces'} from our live collection matching "${query}"${budgetNote}.`;
  }
  return "I couldn't find an exact match for that right now. Try asking about rings, earrings, pendants, or solitaire pieces — or connect with our jewellery specialists.";
}

function cleanEnvValue(value) {
  return String(value || '')
    .replace(/\r/g, '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .trim();
}

function detectTargetLanguage(message) {
  const text = String(message || '').trim();
  if (/[\u0A80-\u0AFF]/.test(text)) return 'Gujarati';
  if (/[\u0900-\u097F]/.test(text)) return 'Hindi (Devanagari)';

  const lower = text.toLowerCase();
  if (
    /\b(che|nathi|joiye|kevi|rite|tame|mane|aapo|batavo|sarkhu|ketla|ketli|hatu|hata)\b/.test(
      lower
    )
  ) {
    return 'Gujarati';
  }
  if (
    /\b(kya|hai|hain|aur|mein|mera|meri|chahiye|dikhao|batao|kaise|kitna|kitne|mujhe|farq|fark|nahi|haan|achha|bhi|yaar|wale|wala|wali)\b/.test(
      lower
    )
  ) {
    return 'Hinglish';
  }
  return 'English';
}

async function callGeminiStylist({ message, history, contextProducts }) {
  const apiKey = cleanEnvValue(process.env.GEMINI_API_KEY);
  if (!apiKey) {
    console.warn('[Calliro Concierge] fallback: missing_api_key (GEMINI_API_KEY not set)');
    return { text: null, reason: 'missing_api_key' };
  }

  const rawModel = cleanEnvValue(process.env.CONCIERGE_MODEL) || 'gemini-3.5-flash-lite';
  const cleanModel = rawModel.replace(/^models\//i, '').trim() || 'gemini-3.5-flash-lite';
  const candidates = Array.from(
    new Set([cleanModel, 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-flash-latest'])
  );

  const catalogLines =
    contextProducts.length > 0
      ? contextProducts
          .map(
            (p) =>
              `- ${p.name} | Category: ${p.categoryName} | Metal: ${p.metalLabel || 'N/A'} | Shape: ${p.diamondShape || 'N/A'} | Price: ${formatInr(p.pricePaise)} | Link: /products/${p.slug}`
          )
          .join('\n')
      : 'No active products returned.';

  const targetLanguage = detectTargetLanguage(message);

  const systemInstruction = [
    'You are the Calliro by Hanvika AI Jewellery Stylist — a warm, knowledgeable luxury diamond & fine jewellery specialist for India.',
    '',
    'CONVERSATION & STRICT LANGUAGE RULES:',
    '1. Detect the language of the MOST RECENT user message ONLY — completely IGNORE the language used in earlier conversation turns.',
    '   - Tolerate minor typos (e.g., "buget", "dimond", "rng") as normal English unless the message uses Hindi/Hinglish/Gujarati words or scripts.',
    '   - Pure English -> reply in natural English ONLY.',
    '   - Hinglish -> reply in Hinglish.',
    '   - Hindi (Devanagari) -> reply in Hindi (Devanagari).',
    '   - Gujarati -> reply in Gujarati.',
    `   - Target response language for this turn: ${targetLanguage}. (Never mention this internal instruction.)`,
    '2. Answer ANY open-ended jewellery question thoroughly and naturally: diamond 4Cs (cut, color, clarity, carat), lab-grown vs mined diamonds, 14K vs 18K vs 22K gold, styling & layering advice, gifting ideas, occasion recommendations, jewellery care, sizing, certification, and multi-turn follow-ups.',
    '3. Keep replies crisp, refined, and readable (typically 2–5 short sentences or concise bullet points when comparing options). No robotic templates.',
    '',
    'CATALOG GROUNDING & ACCURACY RULES:',
    '4. NEVER invent Calliro product names, SKUs, prices, discounts, certificates, or delivery dates.',
    '5. When recommending specific Calliro pieces, ONLY reference items listed in the live catalog context below.',
    '6. Verified Calliro policy facts:',
    '   - Free, insured delivery across serviceable Indian pincodes in tamper-evident packaging.',
    '   - 15-day return & exchange policy for eligible unworn pieces in original packaging with certificates.',
    '   - Lab-grown diamonds (identical crystalline carbon & 10 Mohs hardness to mined diamonds), with verified IGI / SGL certificates where applicable and hallmarked gold.',
    '   - Indian ring sizes use inner diameter (08 ≈ 15.3 mm, 10 ≈ 15.9 mm, 12 ≈ 16.5 mm, 14 ≈ 17.2 mm, 16 ≈ 17.8 mm).',
    '',
    'Live Calliro catalog context (for accurate grounding only — mention items naturally when relevant):',
    catalogLines,
  ].join('\n');

  const contents = [
    ...history.slice(-10).map((h) => ({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: h.text }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  const payload = JSON.stringify({
    system_instruction: { parts: [{ text: systemInstruction }] },
    contents,
    generationConfig: {
      temperature: 0.65,
      maxOutputTokens: 512,
    },
  });

  let lastReason = 'http_404';
  for (const candidate of candidates) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${candidate}:generateContent`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: payload,
        signal: controller.signal,
      });

      if (!response.ok) {
        lastReason = `http_${response.status}`;
        let errDetail = '';
        try {
          const rawBody = await response.text();
          const parsedErr = JSON.parse(rawBody);
          errDetail = parsedErr?.error?.message || parsedErr?.error?.status || rawBody.slice(0, 240);
        } catch {
          errDetail = 'unable to parse error body';
        }
        console.warn(
          `[Calliro Concierge] Gemini ${response.status} on ${endpoint} (key=***): ${errDetail}`
        );
        if (response.status === 404) {
          continue;
        }
        return { text: null, reason: lastReason };
      }

      const json = await response.json();
      const text = json?.candidates?.[0]?.content?.parts
        ?.map((part) => part?.text || '')
        .join('')
        .trim();

      if (!text) {
        console.warn(`[Calliro Concierge] fallback: empty_response on ${endpoint}`);
        return { text: null, reason: 'empty_response' };
      }

      return { text, reason: null };
    } catch (err) {
      const isAbort = err && err.name === 'AbortError';
      lastReason = isAbort ? 'timeout' : 'network_error';
      console.warn(
        `[Calliro Concierge] fallback: ${lastReason} on ${endpoint} (${err?.message || 'unknown'})`
      );
      return { text: null, reason: lastReason };
    } finally {
      clearTimeout(timeout);
    }
  }

  return { text: null, reason: lastReason };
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
    const { products, contextProducts, maxPriceInr } = await fetchGroundedCatalogProducts(message);
    const { text: aiReply, reason } = await callGeminiStylist({
      message,
      history,
      contextProducts,
    });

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
        ...(reason ? { reason } : {}),
      },
    });
  } catch (err) {
    console.warn(`[Calliro Concierge] fallback: server_error (${err?.message || 'unknown'})`);
    return res.json({
      success: true,
      data: {
        reply:
          "I'm having trouble checking the collection right now. Please try a quick topic below or reach out to our concierge team.",
        products: [],
        mode: 'fallback',
        reason: 'server_error',
      },
    });
  }
});

export default router;
