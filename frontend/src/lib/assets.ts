/**
 * Central Temporary Visual Asset Map for Calliro by Harvika (India).
 *
 * All files are stored locally under `frontend/public/images/calliro/`
 * so there are zero unstable external URLs.
 * Replace these files or paths once actual Calliro photography is delivered.
 */
export const CALLIRO_ASSETS = {
  heroEditorial: '/images/calliro/hero-editorial.jpg',
  editorialHeritage: '/images/calliro/editorial-heritage.jpg',
  customStudio: '/images/calliro/custom-studio.jpg',
  categories: {
    solitaires: '/images/calliro/cat-solitaires.jpg',
    'engagement-rings': '/images/calliro/cat-solitaires.jpg',
    'cocktail-rings': '/images/calliro/cat-solitaires.jpg',
    mangalsutras: '/images/calliro/cat-necklaces.jpg',
    earrings: '/images/calliro/cat-earrings.jpg',
    bracelets: '/images/calliro/cat-bracelets.jpg',
    pendants: '/images/calliro/cat-necklaces.jpg',
    necklaces: '/images/calliro/cat-necklaces.jpg',
    'nose-pins': '/images/calliro/cat-earrings.jpg',
    'mens-bands': '/images/calliro/cat-bracelets.jpg',
    'womens-bands': '/images/calliro/cat-solitaires.jpg',
  } as Record<string, string>,
};

export function getCategoryImage(slug: string): string {
  return CALLIRO_ASSETS.categories[slug] || CALLIRO_ASSETS.categories.solitaires;
}
