/**
 * Centralized Visual Asset Registry for Calliro by Harvika (India).
 *
 * All 7 previous temporary AI-generated images have been removed per request.
 * Do NOT add copyrighted third-party images without written licence.
 * Add authorized Calliro photography under `frontend/public/images/calliro/`
 * and map paths here — or upload product/banner images directly via the Admin Panel.
 */
export const CALLIRO_ASSETS = {
  heroEditorial: null as string | null,
  editorialHeritage: null as string | null,
  customStudio: null as string | null,
  categories: {
    'engagement-rings': '/images/calliro/cat-engagement-rings.avif',
    mangalsutras: '/images/calliro/cat-mangalsutras.avif',
    earrings: '/images/calliro/cat-earrings.avif',
    bracelets: '/images/calliro/cat-bracelets.avif',
    necklaces: '/images/calliro/cat-necklaces.avif',
    'mens-bands': '/images/calliro/cat-mens-bands.avif',
    'nose-pins': '/images/calliro/cat-nose-pins.avif',
  } as Record<string, string>,
};

export function getCategoryImage(slug: string): string | null {
  return CALLIRO_ASSETS.categories[slug] || null;
}
