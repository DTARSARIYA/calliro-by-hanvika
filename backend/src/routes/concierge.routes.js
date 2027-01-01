import crypto from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { getDb } from '../config/db.js';
import { env } from '../config/env.js';
import { requireAdminAuth } from '../middleware/auth.js';

function getVisibilitySql(alias = 'p') {
  return `${alias}.status = 'active' AND ${alias}.is_demo = 0`;
}

const GUEST_MESSAGE_LIMIT = 3;

const router = Router();

let tablesReadyPromise = null;

async function ensureConciergeTables(db) {
  if (!tablesReadyPromise) {
    tablesReadyPromise = (async () => {
      await db.exec(`
        CREATE TABLE IF NOT EXISTS concierge_sessions (
          session_id TEXT PRIMARY KEY,
          user_id INTEGER,
          customer_name TEXT,
          customer_email TEXT,
          customer_phone TEXT,
          is_guest INTEGER NOT NULL DEFAULT 1,
          guest_message_count INTEGER NOT NULL DEFAULT 0,
          message_count INTEGER NOT NULL DEFAULT 0,
          last_query TEXT,
          detected_language TEXT,
          detected_need TEXT,
          mode TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
      `);
      await db.exec(`
        CREATE TABLE IF NOT EXISTS concierge_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          session_id TEXT NOT NULL,
          role TEXT NOT NULL,
          content TEXT NOT NULL,
          products_json TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (session_id) REFERENCES concierge_sessions(session_id) ON DELETE CASCADE
        );
      `);
      try {
        await db.exec('ALTER TABLE concierge_logs ADD COLUMN products_json TEXT;');
      } catch {
        // Column already exists
      }
      await db.exec(`
        CREATE INDEX IF NOT EXISTS idx_concierge_logs_session
        ON concierge_logs(session_id, id);
      `);
    })().catch((err) => {
      tablesReadyPromise = null;
      throw err;
    });
  }
  return tablesReadyPromise;
}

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
  sessionId: z.string().trim().min(4).max(120).optional(),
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

function sanitizeSessionId(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '');
  if (cleaned.length >= 6 && cleaned.length <= 120) return cleaned;
  return `guest_${crypto.randomUUID()}`;
}

async function resolveOptionalCustomer(req, db) {
  if (!env.jwtSecret) return null;
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (payload.scope !== 'customer' || !payload.sub) return null;
    const userId = Number(payload.sub);
    if (!Number.isFinite(userId)) return null;
    try {
      const user = await db
        .prepare('SELECT id, full_name, email, phone FROM users WHERE id = ? LIMIT 1')
        .get(userId);
      if (user) {
        return {
          id: user.id,
          name: user.full_name || null,
          email: user.email || null,
          phone: user.phone || null,
        };
      }
    } catch {
      // Fallback to JWT claims if users lookup fails
    }
    return {
      id: userId,
      name: payload.name || null,
      email: payload.email || null,
      phone: payload.phone || null,
    };
  } catch {
    return null;
  }
}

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

function extractNeedSummary(raw, maxPriceInr) {
  const lower = String(raw || '').toLowerCase();
  const tags = [];

  if (/\bsolitaires?\b/.test(lower)) tags.push('Solitaires');
  else if (/\b(rings?|bands?)\b/.test(lower)) tags.push('Rings');
  if (/\b(earrings?|studs?|hoops?)\b/.test(lower)) tags.push('Earrings');
  if (/\bpendants?\b/.test(lower)) tags.push('Pendants');
  if (/\bnecklaces?\b/.test(lower)) tags.push('Necklaces');
  if (/\bbracelets?\b/.test(lower)) tags.push('Bracelets');
  if (/\bmangalsutras?\b/.test(lower)) tags.push('Mangalsutra');

  const purityMatch = lower.match(/\b(9kt|9k|14k|18k|22k)\b/i);
  if (purityMatch) tags.push(purityMatch[1].toUpperCase().replace('KT', 'K'));
  if (/\brose\s*gold\b/.test(lower)) tags.push('Rose Gold');
  else if (/\bwhite\s*gold\b/.test(lower)) tags.push('White Gold');
  else if (/\byellow\s*gold\b/.test(lower)) tags.push('Yellow Gold');
  else if (/\bplatinum\b/.test(lower)) tags.push('Platinum');

  if (maxPriceInr !== null) {
    tags.push(`Under ₹${Math.round(maxPriceInr).toLocaleString('en-IN')}`);
  }

  if (/\bengagement\b/.test(lower)) tags.push('Engagement');
  else if (/\b(wedding|bridal)\b/.test(lower)) tags.push('Wedding');
  else if (/\banniversary\b/.test(lower)) tags.push('Anniversary');
  else if (/\b(everyday|daily)\b/.test(lower)) tags.push('Everyday');
  else if (/\bgift\b/.test(lower)) tags.push('Gifting');

  return tags.length > 0 ? tags.join(' · ') : 'General Inquiry';
}

function shouldAttachProductCards(message, maxPriceInr) {
  if (maxPriceInr !== null) return true;
  const hasShoppingIntent = SHOPPING_INTENT_RE.test(message);
  const looksPureEducational =
    EDUCATIONAL_ONLY_RE.test(message) &&
    !/\b(show|suggest|recommend|buy|shop|under|below|budget|dikhao|batavo|batao)\b/i.test(message);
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
  const contextProducts =
    matchedProducts.length > 0 ? matchedProducts : allMapped.slice(0, 8).map(strip);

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

async function callGeminiStylist({ message, history, contextProducts, targetLanguage }) {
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

  const db = getDb();
  const { message, history } = parsed.data;
  const sessionId = sanitizeSessionId(
    req.headers['x-concierge-session-id'] || parsed.data.sessionId
  );

  let customer = null;
  let existingSession = null;

  try {
    await ensureConciergeTables(db);
    customer = await resolveOptionalCustomer(req, db);
    existingSession = await db
      .prepare('SELECT session_id, guest_message_count, message_count FROM concierge_sessions WHERE session_id = ? LIMIT 1')
      .get(sessionId);

    // 3-Message Guest Gate (enforced BEFORE calling Gemini)
    if (!customer && existingSession && Number(existingSession.guest_message_count) >= GUEST_MESSAGE_LIMIT) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'LOGIN_REQUIRED',
          message: 'Please sign in to continue chatting with Calliro Concierge.',
        },
        guestMessagesUsed: Number(existingSession.guest_message_count),
        limit: GUEST_MESSAGE_LIMIT,
      });
    }
  } catch (err) {
    console.warn(`[Calliro Concierge] session init warning: ${err?.message || 'unknown'}`);
  }

  try {
    const targetLanguage = detectTargetLanguage(message);
    const { products, contextProducts, maxPriceInr } = await fetchGroundedCatalogProducts(message);
    const detectedNeed = extractNeedSummary(message, maxPriceInr);
    const { text: aiReply, reason } = await callGeminiStylist({
      message,
      history,
      contextProducts,
      targetLanguage,
    });

    const mode = aiReply ? 'ai' : 'fallback';
    const finalReply = aiReply || buildFallbackReply(message, products, maxPriceInr);

    let nextGuestCount = Number(existingSession?.guest_message_count || 0);
    if (!customer) nextGuestCount += 1;
    const nextMsgCount = Number(existingSession?.message_count || 0) + 1;

    try {
      if (existingSession) {
        await db
          .prepare(
            `UPDATE concierge_sessions
             SET user_id = COALESCE(?, user_id),
                 customer_name = COALESCE(?, customer_name),
                 customer_email = COALESCE(?, customer_email),
                 customer_phone = COALESCE(?, customer_phone),
                 is_guest = ?,
                 guest_message_count = ?,
                 message_count = ?,
                 last_query = ?,
                 detected_language = ?,
                 detected_need = ?,
                 mode = ?,
                 updated_at = datetime('now')
             WHERE session_id = ?`
          )
          .run(
            customer?.id ?? null,
            customer?.name ?? null,
            customer?.email ?? null,
            customer?.phone ?? null,
            customer ? 0 : 1,
            nextGuestCount,
            nextMsgCount,
            message,
            targetLanguage,
            detectedNeed,
            mode,
            sessionId
          );
      } else {
        await db
          .prepare(
            `INSERT INTO concierge_sessions (
               session_id, user_id, customer_name, customer_email, customer_phone,
               is_guest, guest_message_count, message_count, last_query,
               detected_language, detected_need, mode
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            sessionId,
            customer?.id ?? null,
            customer?.name ?? null,
            customer?.email ?? null,
            customer?.phone ?? null,
            customer ? 0 : 1,
            nextGuestCount,
            nextMsgCount,
            message,
            targetLanguage,
            detectedNeed,
            mode
          );
      }

      await db
        .prepare('INSERT INTO concierge_logs (session_id, role, content) VALUES (?, ?, ?)')
        .run(sessionId, 'user', message);
      await db
        .prepare('INSERT INTO concierge_logs (session_id, role, content, products_json) VALUES (?, ?, ?, ?)')
        .run(sessionId, 'assistant', finalReply, products.length > 0 ? JSON.stringify(products) : null);
    } catch (logErr) {
      console.warn(`[Calliro Concierge] log persist warning: ${logErr?.message || 'unknown'}`);
    }

    return res.json({
      success: true,
      data: {
        reply: finalReply,
        products,
        mode,
        sessionId,
        isGuest: !customer,
        guestMessagesUsed: nextGuestCount,
        guestLimit: GUEST_MESSAGE_LIMIT,
        ...(reason && mode === 'fallback' ? { reason } : {}),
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

// Zero-cost event logger for client-side quick-reply selections & modal opens
// so Admin Concierge Logs captures 100% of shopper interactions (never calls Gemini).
const quickLogSchema = z.object({
  message: z.string().trim().min(1).max(800),
  reply: z.string().trim().max(2000).optional().default(''),
  sessionId: z.string().trim().min(4).max(120).optional(),
  need: z.string().trim().max(200).optional(),
});

router.post('/concierge/log', conciergeLimiter, async (req, res) => {
  const parsed = quickLogSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_REQUEST', message: 'Invalid log payload.' },
    });
  }

  try {
    const db = getDb();
    await ensureConciergeTables(db);
    const customer = await resolveOptionalCustomer(req, db);
    const sessionId = sanitizeSessionId(
      req.headers['x-concierge-session-id'] || parsed.data.sessionId
    );

    const existing = await db
      .prepare('SELECT session_id, guest_message_count, message_count FROM concierge_sessions WHERE session_id = ? LIMIT 1')
      .get(sessionId);

    const nextGuestCount = Number(existing?.guest_message_count || 0) + (customer ? 0 : 1);
    const nextMsgCount = Number(existing?.message_count || 0) + 1;
    const detectedNeed = parsed.data.need || extractNeedSummary(parsed.data.message, null);
    const targetLanguage = detectTargetLanguage(parsed.data.message);

    if (existing) {
      await db
        .prepare(
          `UPDATE concierge_sessions
           SET user_id = COALESCE(?, user_id),
               customer_name = COALESCE(?, customer_name),
               customer_email = COALESCE(?, customer_email),
               customer_phone = COALESCE(?, customer_phone),
               is_guest = ?,
               guest_message_count = ?,
               message_count = ?,
               last_query = ?,
               detected_language = ?,
               detected_need = ?,
               mode = 'quick_reply',
               updated_at = datetime('now')
           WHERE session_id = ?`
        )
        .run(
          customer?.id ?? null,
          customer?.name ?? null,
          customer?.email ?? null,
          customer?.phone ?? null,
          customer ? 0 : 1,
          nextGuestCount,
          nextMsgCount,
          parsed.data.message,
          targetLanguage,
          detectedNeed,
          sessionId
        );
    } else {
      await db
        .prepare(
          `INSERT INTO concierge_sessions (
             session_id, user_id, customer_name, customer_email, customer_phone,
             is_guest, guest_message_count, message_count, last_query,
             detected_language, detected_need, mode
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'quick_reply')`
        )
        .run(
          sessionId,
          customer?.id ?? null,
          customer?.name ?? null,
          customer?.email ?? null,
          customer?.phone ?? null,
          customer ? 0 : 1,
          nextGuestCount,
          nextMsgCount,
          parsed.data.message,
          targetLanguage,
          detectedNeed
        );
    }

    await db
      .prepare('INSERT INTO concierge_logs (session_id, role, content) VALUES (?, ?, ?)')
      .run(sessionId, 'user', parsed.data.message);
    if (parsed.data.reply) {
      await db
        .prepare('INSERT INTO concierge_logs (session_id, role, content) VALUES (?, ?, ?)')
        .run(sessionId, 'assistant', parsed.data.reply);
    }

    return res.json({
      success: true,
      data: {
        sessionId,
        isGuest: !customer,
        guestMessagesUsed: nextGuestCount,
        guestLimit: GUEST_MESSAGE_LIMIT,
      },
    });
  } catch (err) {
    console.warn(`[Calliro Concierge] quick log warning: ${err?.message || 'unknown'}`);
    return res.json({ success: true, data: { logged: false } });
  }
});

// Admin endpoints: Concierge Search Tracking & Full Transcripts
router.get('/admin/concierge/logs', requireAdminAuth, async (req, res, next) => {
  try {
    const db = getDb();
    await ensureConciergeTables(db);

    const q = String(req.query.q || '').trim().toLowerCase();
    const type = String(req.query.type || 'all').toLowerCase();
    const limitNum = Math.min(200, Math.max(1, parseInt(String(req.query.limit || '50'), 10) || 50));

    const conditions = [];
    const params = [];

    if (type === 'guest') {
      conditions.push('is_guest = 1');
    } else if (type === 'customer') {
      conditions.push('is_guest = 0');
    }

    if (q) {
      const like = `%${q}%`;
      conditions.push(
        '(LOWER(session_id) LIKE ? OR LOWER(COALESCE(customer_name, \'\')) LIKE ? OR LOWER(COALESCE(customer_email, \'\')) LIKE ? OR LOWER(COALESCE(last_query, \'\')) LIKE ? OR LOWER(COALESCE(detected_need, \'\')) LIKE ?)'
      );
      params.push(like, like, like, like, like);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await db
      .prepare(
        `SELECT
           session_id AS sessionId,
           user_id AS userId,
           customer_name AS customerName,
           customer_email AS customerEmail,
           customer_phone AS customerPhone,
           is_guest AS isGuest,
           guest_message_count AS guestMessageCount,
           message_count AS messageCount,
           last_query AS lastQuery,
           detected_language AS detectedLanguage,
           detected_need AS detectedNeed,
           mode,
           created_at AS createdAt,
           updated_at AS updatedAt
         FROM concierge_sessions
         ${where}
         ORDER BY updated_at DESC
         LIMIT ?`
      )
      .all(...params, limitNum);

    return res.json({
      success: true,
      data: (rows || []).map((r) => ({
        ...r,
        isGuest: Boolean(r.isGuest),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/admin/concierge/logs/:sessionId', requireAdminAuth, async (req, res, next) => {
  try {
    const db = getDb();
    await ensureConciergeTables(db);

    const sessionId = sanitizeSessionId(req.params.sessionId);
    const session = await db
      .prepare(
        `SELECT
           session_id AS sessionId,
           user_id AS userId,
           customer_name AS customerName,
           customer_email AS customerEmail,
           customer_phone AS customerPhone,
           is_guest AS isGuest,
           guest_message_count AS guestMessageCount,
           message_count AS messageCount,
           last_query AS lastQuery,
           detected_language AS detectedLanguage,
           detected_need AS detectedNeed,
           mode,
           created_at AS createdAt,
           updated_at AS updatedAt
         FROM concierge_sessions
         WHERE session_id = ?
         LIMIT 1`
      )
      .get(sessionId);

    if (!session) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Concierge session not found.' },
      });
    }

    const messages = await db
      .prepare(
        `SELECT id, role, content, products_json AS productsJson, created_at AS createdAt
         FROM concierge_logs
         WHERE session_id = ?
         ORDER BY id ASC`
      )
      .all(sessionId);

    const parsedMessages = (messages || []).map((m) => {
      let products = [];
      if (m.productsJson) {
        try {
          const arr = JSON.parse(m.productsJson);
          if (Array.isArray(arr)) products = arr;
        } catch {
          products = [];
        }
      }
      return {
        id: m.id,
        role: m.role,
        content: m.content,
        products,
        createdAt: m.createdAt,
      };
    });

    return res.json({
      success: true,
      data: {
        session: { ...session, isGuest: Boolean(session.isGuest) },
        messages: parsedMessages,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
