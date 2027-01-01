import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Gem,
  MessageCircle,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import Link from '@/compat/link';
import { apiFetch, resolveMediaUrl } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { useCmsBootstrap } from '@/context/CmsBootstrapContext';
import { useAuth } from '@/context/AuthContext';
import { IndianRingSizeGuideModal } from '@/components/ui/IndianRingSizeGuideModal';
import type { ProductListItem } from '@/types';

const CONCIERGE_SESSION_KEY = 'calliro_concierge_session_id';
const CONCIERGE_GUEST_COUNT_KEY = 'calliro_concierge_guest_count';
const GUEST_CHAT_LIMIT = 3;

function loadStoredGuestCount(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(CONCIERGE_GUEST_COUNT_KEY);
    const n = raw ? Number(raw) : 0;
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

function saveStoredGuestCount(count: number) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONCIERGE_GUEST_COUNT_KEY, String(count));
  } catch {
    // ignore storage failures
  }
}

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return 'guest_ssr';
  try {
    const existing = window.localStorage.getItem(CONCIERGE_SESSION_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `guest_${crypto.randomUUID()}`
        : `guest_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(CONCIERGE_SESSION_KEY, generated);
    return generated;
  } catch {
    return `guest_${Date.now()}`;
  }
}

export interface ConciergeLink {
  label: string;
  href: string;
  external?: boolean;
  action?: 'ring_size_guide';
}

export interface ConciergeProductCard {
  id: number;
  name: string;
  slug: string;
  categoryName: string;
  pricePaise: number | null;
  imageUrl: string | null;
}

export interface ConciergeReply {
  text: string;
  products?: ConciergeProductCard[];
  links?: ConciergeLink[];
  quickReplies?: string[];
  mode?: 'ai' | 'fallback';
  loginRequired?: boolean;
  guestMessagesUsed?: number;
  guestLimit?: number;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  products?: ConciergeProductCard[];
  links?: ConciergeLink[];
  quickReplies?: string[];
  mode?: 'ai' | 'fallback';
}

export const QUICK_REPLY_PILLS = [
  'Shipping & Delivery',
  '15-Day Returns',
  'Lab-Grown Certification',
  'Ring Size Guide',
  'Track Order',
] as const;

const QUICK_REPLY_ANSWERS: Record<string, ConciergeReply> = {
  'shipping & delivery': {
    text: 'We offer free, fully insured delivery across serviceable Indian pincodes in tamper-evident packaging. Ready-to-ship pieces dispatch faster; made-to-order designs are crafted carefully before shipment.',
    links: [
      { label: 'View Shipping Policy', href: '/policies/shipping' },
      { label: 'Track an Order', href: '/track-order' },
    ],
  },
  '15-day returns': {
    text: 'Eligible unworn pieces in original packaging with certificates qualify for our 15-day return & exchange policy. Reach out to our team if you need help initiating a request.',
    links: [
      { label: 'Returns & Exchange Policy', href: '/policies/returns-exchange' },
      { label: 'Contact Concierge', href: '/contact' },
    ],
  },
  'lab-grown certification': {
    text: 'Calliro lab-grown diamonds share the same optical, chemical, and physical brilliance as mined diamonds (10 Mohs hardness). Eligible pieces are accompanied by verified IGI / SGL grading reports and hallmarked gold.',
    links: [
      { label: 'Read Diamond FAQs', href: '/faqs' },
      { label: 'Browse All Jewellery', href: '/jewelry' },
    ],
  },
  'ring size guide': {
    text: 'Indian ring sizes are measured by inner diameter (e.g., Size 08 ≈ 15.3 mm, Size 10 ≈ 15.9 mm, Size 12 ≈ 16.5 mm, Size 14 ≈ 17.2 mm, Size 16 ≈ 17.8 mm). Tap below to open the full Indian Ring Size Guide chart.',
    links: [
      { label: 'Open Ring Size Guide', href: '#ring-size-guide', action: 'ring_size_guide' },
      { label: 'Browse Rings', href: '/jewelry/engagement-rings' },
      { label: 'Custom Ring Studio', href: '/custom-ring-builder' },
    ],
  },
  'track order': {
    text: 'You can track your order status and courier updates anytime using your order number and registered contact details.',
    links: [
      { label: 'Track Your Order', href: '/track-order' },
      { label: 'My Orders', href: '/account/orders' },
    ],
  },
};

function parseSearchIntent(raw: string): { terms: string[]; maxPriceInr: number | null } {
  const lower = raw.toLowerCase();
  let maxPriceInr: number | null = null;

  const priceMatch = lower.match(/(?:under|below|within|less than|upto|up to|max)\s*₹?\s*([\d,]+)\s*(k)?/i);
  if (priceMatch) {
    const base = Number(priceMatch[1].replace(/,/g, ''));
    if (Number.isFinite(base) && base > 0) {
      maxPriceInr = priceMatch[2] ? base * 1000 : base;
    }
  }

  const cleaned = lower
    .replace(/(?:under|below|within|less than|upto|up to|max)\s*₹?\s*[\d,]+\s*k?/gi, ' ')
    .replace(/[^a-z0-9\s]/g, ' ');

  const stopWords = new Set([
    'show', 'me', 'find', 'search', 'looking', 'for', 'a', 'an', 'the', 'in', 'with',
    'any', 'some', 'please', 'can', 'i', 'see', 'want', 'need', 'have', 'do', 'you',
    'price', 'rs', 'inr', 'rupees',
  ]);

  const terms = cleaned
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  return { terms, maxPriceInr };
}

function scoreProduct(product: ProductListItem, terms: string[]): number {
  if (terms.length === 0) return 1;
  const haystack = [
    product.name,
    product.shortDescription || '',
    product.category?.name || '',
    product.category?.slug || '',
    product.occasion || '',
    ...(product.availableShapes || []),
    ...(product.availableMetalTypes || []),
    ...(product.availablePurities || []),
  ]
    .join(' ')
    .toLowerCase();

  let score = 0;
  for (const term of terms) {
    const singular = term.endsWith('s') && term.length > 3 ? term.slice(0, -1) : term;
    if (haystack.includes(term)) score += 2;
    else if (singular !== term && haystack.includes(singular)) score += 1.5;
  }
  return score;
}

/**
 * Phase 2 Hybrid AI Jewellery Stylist handler:
 * - Zero-cost instant handling for exact policy quick-replies (no LLM call).
 * - Free-text queries call POST /api/v1/concierge/chat with recent history (capped at 6 turns).
 * - Gracefully falls back to local live catalog search if backend endpoint is unreachable.
 */
export async function sendConciergeMessage(
  input: string,
  options?: {
    whatsappUrl?: string | null;
    history?: Array<{ role: 'user' | 'model'; text: string }>;
    sessionId?: string;
    token?: string | null;
  }
): Promise<ConciergeReply> {
  const trimmed = input.trim();
  const normalized = trimmed.toLowerCase();

  // 1. Exact quick-reply pills / direct policy triggers (zero Gemini API cost, still logged to Admin!)
  const instantReply =
    QUICK_REPLY_ANSWERS[normalized] ||
    (/^(shipping|delivery)$/.test(normalized) ? QUICK_REPLY_ANSWERS['shipping & delivery'] : null) ||
    (/^(returns|refund|exchange)$/.test(normalized) ? QUICK_REPLY_ANSWERS['15-day returns'] : null) ||
    (/^ring size$/.test(normalized) ? QUICK_REPLY_ANSWERS['ring size guide'] : null) ||
    (/^(track order|order status)$/.test(normalized) ? QUICK_REPLY_ANSWERS['track order'] : null);

  if (instantReply) {
    const logHeaders: Record<string, string> = {};
    if (options?.sessionId) logHeaders['x-concierge-session-id'] = options.sessionId;
    if (options?.token) logHeaders.Authorization = `Bearer ${options.token}`;
    apiFetch('/concierge/log', {
      method: 'POST',
      headers: logHeaders,
      body: JSON.stringify({
        message: trimmed,
        reply: instantReply.text,
        sessionId: options?.sessionId,
        need: trimmed,
      }),
    }).catch(() => {});
    return instantReply;
  }

  // 2. Call Phase 2 backend AI Jewellery Stylist endpoint (grounded in live catalog + 3-msg guest gate)
  try {
    const headers: Record<string, string> = {};
    if (options?.sessionId) headers['x-concierge-session-id'] = options.sessionId;
    if (options?.token) headers.Authorization = `Bearer ${options.token}`;

    const aiRes = await apiFetch<{
      reply: string;
      products: ConciergeProductCard[];
      mode: 'ai' | 'fallback';
      reason?: string;
      guestMessagesUsed?: number;
      guestLimit?: number;
    }>('/concierge/chat', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message: trimmed,
        sessionId: options?.sessionId,
        history: (options?.history || []).slice(-10),
      }),
    });

    if (aiRes?.data?.reply) {
      const products = Array.isArray(aiRes.data.products)
        ? aiRes.data.products.slice(0, 3).map((p) => ({
            ...p,
            imageUrl: p.imageUrl ? resolveMediaUrl(p.imageUrl) : null,
          }))
        : [];
      const handoffLinks: ConciergeLink[] =
        products.length > 0
          ? [{ label: 'Explore All Jewellery', href: '/jewelry' }]
          : aiRes.data.mode === 'ai'
            ? []
            : [{ label: 'Contact Us', href: '/contact' }];
      if (products.length === 0 && aiRes.data.mode !== 'ai' && options?.whatsappUrl) {
        handoffLinks.push({
          label: 'Chat on WhatsApp',
          href: options.whatsappUrl,
          external: true,
        });
      }
      return {
        text: aiRes.data.reply,
        products: products.length > 0 ? products : undefined,
        links: handoffLinks.length > 0 ? handoffLinks : undefined,
        quickReplies:
          products.length === 0 && aiRes.data.mode !== 'ai' ? [...QUICK_REPLY_PILLS] : undefined,
        mode: aiRes.data.mode,
        guestMessagesUsed: aiRes.data.guestMessagesUsed,
        guestLimit: aiRes.data.guestLimit,
      };
    }
  } catch (err) {
    const errCode = (err as { code?: string; status?: number } | null)?.code;
    const errStatus = (err as { status?: number } | null)?.status;
    if (
      errCode === 'LOGIN_REQUIRED' ||
      (errStatus === 403 && err instanceof Error && /sign in/i.test(err.message))
    ) {
      return {
        text: 'Please sign in to continue chatting with Calliro Concierge.',
        loginRequired: true,
        guestMessagesUsed: GUEST_CHAT_LIMIT,
        guestLimit: GUEST_CHAT_LIMIT,
      };
    }
    // Fall through to local smart catalog search if backend endpoint is unavailable
  }

  // 3. Offline / fallback local smart catalog search
  const { terms, maxPriceInr } = parseSearchIntent(trimmed);
  try {
    const res = await apiFetch<ProductListItem[]>('/products?limit=24');
    const allProducts = Array.isArray(res.data) ? res.data : [];

    const matched = allProducts
      .map((product) => ({ product, score: scoreProduct(product, terms) }))
      .filter(({ product, score }) => {
        if (terms.length > 0 && score <= 0) return false;
        if (maxPriceInr !== null) {
          const priceInr = product.displayPricePaise ? product.displayPricePaise / 100 : null;
          if (priceInr === null || priceInr > maxPriceInr) return false;
        }
        return true;
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map(({ product }): ConciergeProductCard => ({
        id: product.id,
        name: product.name,
        slug: product.slug,
        categoryName: product.category?.name || 'Fine Jewellery',
        pricePaise: product.displayPricePaise ?? null,
        imageUrl: product.primaryImage?.url ? resolveMediaUrl(product.primaryImage.url) : null,
      }));

    if (matched.length > 0) {
      const budgetNote = maxPriceInr ? ` under ₹${maxPriceInr.toLocaleString('en-IN')}` : '';
      return {
        text: `Here ${matched.length === 1 ? 'is a piece' : 'are pieces'} matching "${trimmed}"${budgetNote}:`,
        products: matched,
        links: [{ label: 'Explore All Jewellery', href: '/jewelry' }],
      };
    }
  } catch {
    // Fall through gracefully to helpful fallback
  }

  const handoffLinks: ConciergeLink[] = [{ label: 'Contact Us', href: '/contact' }];
  if (options?.whatsappUrl) {
    handoffLinks.push({ label: 'Chat on WhatsApp', href: options.whatsappUrl, external: true });
  }

  return {
    text: "I couldn't find an exact piece for that right now. Try browsing one of the topics below or connect with our jewellery specialists.",
    quickReplies: [...QUICK_REPLY_PILLS],
    links: handoffLinks,
  };
}

function createInitialMessages(): ChatMessage[] {
  return [
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Welcome to Calliro by Hanvika. Ask about a jewellery piece (for example, "engagement ring under 50000") or pick a quick topic below.',
      quickReplies: [...QUICK_REPLY_PILLS],
    },
  ];
}

export function CalliroConcierge() {
  const { pathname } = useLocation();
  const { publicSettings } = useCmsBootstrap();
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sessionId] = useState<string>(getOrCreateSessionId);
  const [guestMessagesUsed, setGuestMessagesUsed] = useState<number>(loadStoredGuestCount);
  const [loginLocked, setLoginLocked] = useState<boolean>(
    () => loadStoredGuestCount() >= GUEST_CHAT_LIMIT
  );
  const [messages, setMessages] = useState<ChatMessage[]>(createInitialMessages);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isAdmin = pathname.startsWith('/admin');
  const isPdp = pathname.startsWith('/products/');
  const rawWhatsapp =
    typeof publicSettings?.whatsapp_number === 'string'
      ? publicSettings.whatsapp_number.trim()
      : '';
  const whatsappUrl = rawWhatsapp
    ? `https://wa.me/${rawWhatsapp.replace(/[^0-9]/g, '')}`
    : null;
  const remainingGuestChats = Math.max(0, GUEST_CHAT_LIMIT - guestMessagesUsed);

  useEffect(() => {
    if (token) {
      setLoginLocked(false);
    } else if (guestMessagesUsed >= GUEST_CHAT_LIMIT) {
      setLoginLocked(true);
    }
  }, [token, guestMessagesUsed]);

  useEffect(() => {
    if (!open) return;
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, sending]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.setTimeout(() => inputRef.current?.focus(), 120);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (isAdmin) return null;

  async function handleSend(text: string) {
    const clean = text.trim();
    if (!clean || sending) return;

    // Strict client-side gate for guests after 3 messages (covers quick-replies too)
    if (!token && (loginLocked || guestMessagesUsed >= GUEST_CHAT_LIMIT)) {
      setLoginLocked(true);
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const history = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-10)
        .map((m) => ({
          role: (m.sender === 'user' ? 'user' : 'model') as 'user' | 'model',
          text: m.text,
        }));
      const reply = await sendConciergeMessage(clean, {
        whatsappUrl,
        history,
        sessionId,
        token,
      });

      if (!token) {
        const nextCount =
          typeof reply.guestMessagesUsed === 'number'
            ? Math.max(guestMessagesUsed + 1, reply.guestMessagesUsed)
            : guestMessagesUsed + 1;
        setGuestMessagesUsed(nextCount);
        saveStoredGuestCount(nextCount);
        if (reply.loginRequired || nextCount >= GUEST_CHAT_LIMIT) {
          if (!reply.loginRequired) {
            const botMsg: ChatMessage = {
              id: `b-${Date.now() + 1}`,
              sender: 'bot',
              ...reply,
            };
            setMessages((prev) => [...prev, botMsg]);
          }
          setLoginLocked(true);
          return;
        }
      }

      if (reply.loginRequired && !token) {
        setLoginLocked(true);
      } else {
        const botMsg: ChatMessage = {
          id: `b-${Date.now() + 1}`,
          sender: 'bot',
          ...reply,
        };
        setMessages((prev) => [...prev, botMsg]);
      }
    } finally {
      setSending(false);
    }
  }

  function handleReset() {
    setMessages(createInitialMessages());
    setInput('');
  }

  return (
    <>
      {/* Floating Circular Launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Calliro Concierge chat"
          className={`fixed right-4 z-40 flex h-13 w-13 cursor-pointer items-center justify-center rounded-full bg-[var(--color-primary)] text-white shadow-lg shadow-black/25 transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 motion-reduce:transition-none sm:right-6 sm:h-14 sm:w-14 ${
            isPdp ? 'bottom-20 sm:bottom-6' : 'bottom-5 sm:bottom-6'
          }`}
        >
          <MessageCircle className="h-5 w-5 stroke-[1.8]" />
        </button>
      )}

      {/* Boutique Chat Drawer / Mobile Sheet */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px] sm:hidden"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <section
            role="dialog"
            aria-modal="false"
            aria-label="Calliro Concierge"
            className="fixed inset-x-0 bottom-0 z-50 flex h-[82vh] max-h-[82vh] flex-col overflow-hidden rounded-t-2xl border border-[color:var(--color-hairline)] bg-white shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[540px] sm:max-h-[calc(100vh-3rem)] sm:w-[380px] sm:rounded-2xl"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 bg-[var(--color-primary)] px-4 py-4 text-white">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full bg-emerald-400"
                    aria-hidden="true"
                  />
                  <h2 className="py-0.5 font-display text-lg font-normal leading-snug tracking-tight text-white">
                    Calliro by Hanvika
                  </h2>
                </div>
                <p className="mt-0.5 font-sans text-[11px] text-white/75">
                  Instant guides &amp; jewellery search
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset chat"
                  aria-label="Reset conversation"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close Calliro Concierge"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Message Feed */}
            <div className="no-scrollbar flex-1 space-y-3.5 overflow-y-auto bg-slate-50/70 px-4 py-4">
              {messages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 font-sans text-[13px] leading-relaxed ${
                        isUser
                          ? 'rounded-br-sm bg-[var(--color-primary)] text-white'
                          : 'rounded-bl-sm border border-slate-200/80 bg-white text-[var(--color-primary)] shadow-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                    {!isUser && msg.mode && (
                      <span className="mt-1 px-1 font-sans text-[10px] font-medium uppercase tracking-[0.12em] text-slate-400">
                        {msg.mode === 'ai' ? 'AI Stylist' : 'Catalog Match'}
                      </span>
                    )}

                    {/* Mini Product Cards */}
                    {msg.products && msg.products.length > 0 && (
                      <div className="mt-2.5 w-full space-y-2">
                        {msg.products.map((p) => (
                          <Link
                            key={p.id}
                            href={`/products/${p.slug}`}
                            onClick={() => setOpen(false)}
                            className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-2.5 transition-colors hover:border-[var(--color-primary)]/40"
                          >
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-50">
                              {p.imageUrl ? (
                                <img
                                  src={p.imageUrl}
                                  alt={p.name}
                                  loading="lazy"
                                  decoding="async"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <Gem className="h-4 w-4 text-slate-400" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-sans text-[12.5px] font-semibold text-[var(--color-primary)]">
                                {p.name}
                              </p>
                              <p className="truncate font-sans text-[11px] text-slate-500">
                                {p.categoryName}
                              </p>
                              <p className="tabular-nums font-sans text-[12px] font-semibold text-[var(--color-primary)]">
                                {p.pricePaise ? formatInrFromPaise(p.pricePaise) : 'Price on request'}
                              </p>
                            </div>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Inline Policy / Action Links */}
                    {msg.links && msg.links.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {msg.links.map((lk) =>
                          lk.action === 'ring_size_guide' ? (
                            <button
                              key={lk.label}
                              type="button"
                              onClick={() => {
                                setSizeGuideOpen(true);
                                const logHeaders: Record<string, string> = {
                                  'x-concierge-session-id': sessionId,
                                };
                                if (token) logHeaders.Authorization = `Bearer ${token}`;
                                apiFetch('/concierge/log', {
                                  method: 'POST',
                                  headers: logHeaders,
                                  body: JSON.stringify({
                                    message: 'Opened Ring Size Guide Chart',
                                    reply: 'Displayed interactive Indian Ring Size Guide (Visual Match).',
                                    sessionId,
                                    need: 'Ring Size Guide',
                                  }),
                                }).catch(() => {});
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--color-primary)] bg-[var(--color-primary)] px-3 py-1 font-sans text-[11.5px] font-medium text-white transition-opacity hover:opacity-90"
                            >
                              {lk.label}
                            </button>
                          ) : lk.external ? (
                            <a
                              key={lk.href}
                              href={lk.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-[var(--color-primary)]/25 bg-white px-3 py-1 font-sans text-[11.5px] font-medium text-[var(--color-primary)] transition-colors hover:border-[var(--color-primary)]"
                            >
                              {lk.label}
                            </a>
                          ) : (
                            <Link
                              key={lk.href}
                              href={lk.href}
                              onClick={() => setOpen(false)}
                              className="inline-flex items-center gap-1 rounded-full border border-[var(--color-primary)]/25 bg-white px-3 py-1 font-sans text-[11.5px] font-medium text-[var(--color-primary)] transition-colors hover:border-[var(--color-primary)]"
                            >
                              {lk.label}
                            </Link>
                          )
                        )}
                      </div>
                    )}

                    {/* Quick-Reply Pills */}
                    {msg.quickReplies && msg.quickReplies.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {msg.quickReplies.map((pill) => (
                          <button
                            key={pill}
                            type="button"
                            onClick={() => handleSend(pill)}
                            className="cursor-pointer rounded-full border border-slate-200 bg-white px-3 py-1.5 font-sans text-[11.5px] font-medium text-[var(--color-primary)] transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-white motion-reduce:transition-none"
                          >
                            {pill}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {sending && (
                <div className="inline-flex items-center gap-1 rounded-2xl rounded-bl-sm border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-sm">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-primary)]/50 motion-reduce:animate-none" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-primary)]/50 [animation-delay:150ms] motion-reduce:animate-none" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-primary)]/50 [animation-delay:300ms] motion-reduce:animate-none" />
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Guest Quota Badge or Login Gate Card + Composer */}
            {!token && !loginLocked && (
              <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50 px-3.5 py-1.5 font-sans text-[11px] text-slate-600">
                <span className="tabular-nums">
                  {remainingGuestChats}/{GUEST_CHAT_LIMIT} free chats left
                </span>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="font-medium text-[var(--color-primary)] underline underline-offset-2"
                >
                  Sign in for unlimited
                </Link>
              </div>
            )}

            {loginLocked && !token ? (
              <div className="space-y-2.5 border-t border-slate-200 bg-white px-4 py-3.5 text-center">
                <p className="font-sans text-[12.5px] font-medium text-[var(--color-primary)]">
                  You&apos;ve used your 3 free guest chats.
                </p>
                <p className="font-sans text-[11.5px] text-slate-500">
                  Sign in or create an account to continue chatting with Calliro by Hanvika.
                </p>
                <div className="flex items-center justify-center gap-2 pt-0.5">
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center justify-center rounded-full bg-[var(--color-primary)] px-4 py-2 font-sans text-[12px] font-medium text-white transition-opacity hover:opacity-90"
                  >
                    Sign In / Create Account
                  </Link>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend(input);
                }}
                className="flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-2.5"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about rings, pricing, shipping…"
                  className="min-w-0 flex-1 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 font-sans text-[13px] text-[var(--color-primary)] placeholder:text-slate-400 focus:border-[var(--color-primary)] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || sending}
                  aria-label="Send message"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--color-primary)] text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            )}
          </section>
        </>
      )}

      {/* Indian Ring Size Guide Modal with Interactive Virtual Ring Sizer */}
      <IndianRingSizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
      />
    </>
  );
}
