import { API_ORIGIN } from '@/lib/api';

/**
 * Centralized Visual Asset Registry for Calliro by Hanvika (India).
 *
 * Product photography should be uploaded via the Admin Panel (/admin/products/[id]).
 * Homepage editorial/category assets live under `frontend/public/images/calliro/`.
 */
export const CALLIRO_ASSETS = {
  heroEditorial: '/images/calliro/hero-plain-gold.jpg' as string | null,
  editorialHeritage: null as string | null,
  customStudio: null as string | null,
  signature: {
    solitaires: '/images/calliro/occ-engagement.jpg',
    engagement: '/images/calliro/cat-engagement-rings.avif',
    mangalsutras: '/images/calliro/sig-mangalsutras.jpg',
  },
  occasions: {
    Engagement: '/images/calliro/occ-engagement.jpg',
    Wedding: '/images/calliro/occ-wedding.jpg',
    Anniversary: '/images/calliro/occ-anniversary.jpg',
    Everyday: '/images/calliro/occ-everyday.jpg',
  } as Record<string, string>,
  explore: {
    'Virtual Consultation': '/images/calliro/exp-video.jpg',
    'Custom Ring Studio': `${API_ORIGIN}/uploads/cms/cat-womens-bands.jpg`,
    'Style Discovery Quiz': `${API_ORIGIN}/uploads/cms/banner-mangalsutras.jpg`,
  } as Record<string, string>,
  categories: {
    'engagement-rings': '/images/calliro/cat-engagement-rings.avif',
    mangalsutras: '/images/calliro/cat-mangalsutras.avif',
    earrings: '/images/calliro/cat-earrings.avif',
    bracelets: '/images/calliro/cat-bracelets.avif',
    pendants: '/images/calliro/cat-pendants.jpg',
    necklaces: '/images/calliro/cat-necklaces.avif',
    'mens-bands': '/images/calliro/cat-mens-bands.avif',
    'nose-pins': '/images/calliro/cat-nose-pins.avif',
  } as Record<string, string>,
};

export function getCategoryImage(slug: string): string | null {
  return CALLIRO_ASSETS.categories[slug] || null;
}
