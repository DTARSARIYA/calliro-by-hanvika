export interface HeroSlide {
  id: string;
  eyebrow: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  desktopImage?: string;
  mobileImage?: string;
  textAlign?: 'left' | 'center' | 'right';
  overlayOpacity?: number; // 0 to 85
  overlayColor?: string;
  textColor?: 'light' | 'dark';
  focalPoint?: 'top' | 'center' | 'bottom' | 'left' | 'right';
}

export interface SectionStyleSettings {
  backgroundColor?: string;
  headingColor?: string;
  eyebrowColor?: string;
  bodyColor?: string;
  buttonBg?: string;
  buttonText?: string;
  headingSizePx?: number;
  bodySizePx?: number;
  textAlign?: 'left' | 'center' | 'right';
  paddingTopPx?: number;
  paddingBottomPx?: number;
  minHeightPx?: number;
  imageFit?: 'cover' | 'contain';
  focalPoint?: 'top' | 'center' | 'bottom' | 'left' | 'right';
  borderRadiusPx?: number;
  topBorder?: boolean;
  bottomBorder?: boolean;
}

export interface SectionAdvancedSettings {
  hideOnDesktop?: boolean;
  hideOnMobile?: boolean;
  mobileHeadingSizePx?: number;
  mobilePaddingPx?: number;
  customCss?: string;
}

export interface ThemeSection {
  id: string;
  type:
    | 'announcement_bar'
    | 'header'
    | 'hero'
    | 'categories'
    | 'collections'
    | 'diamond_shapes'
    | 'curated_looks'
    | 'featured_products'
    | 'brand_promises'
    | 'editorial_banner'
    | 'spotlight_banner'
    | 'newsletter'
    | 'style_guide'
    | 'footer';
  label: string;
  group?: 'header' | 'body' | 'footer';
  visible: boolean;
  eyebrow?: string;
  heading?: string;
  body?: string;
  ctaLabel?: string;
  ctaHref?: string;
  mediaUrl?: string;
  background?: 'white' | 'ivory' | 'heritage';
  slides?: HeroSlide[];
  autoplay?: boolean;
  intervalSeconds?: number;
  announcements?: string[];
  style?: SectionStyleSettings;
  advanced?: SectionAdvancedSettings;
  config?: Record<string, any>;
}

export interface ThemeSettings {
  primaryColor: string;
  ivoryColor: string;
  accentColor: string;
  pageBg: string;
  cardBg: string;
  textColor: string;
  mutedTextColor: string;
  hairlineColor: string;
  displayFont: string;
  bodyFont: string;
  baseFontSizePx: number;
  buttonStyle: 'pill' | 'rounded' | 'sharp';
  cardRadiusPx: number;
  containerMaxWidthPx: number;
  customCss: string;
}

export const DISPLAY_FONT_OPTIONS = [
  { label: 'Orange Avenue (Calliro Default)', value: '"Orange Avenue", sans-serif' },
  { label: 'DM Sans', value: '"DM Sans", sans-serif' },
];

export const BODY_FONT_OPTIONS = [
  { label: 'DM Sans (Calliro Default)', value: '"DM Sans", sans-serif' },
  { label: 'Orange Avenue', value: '"Orange Avenue", sans-serif' },
];

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  primaryColor: '#5A413F',
  ivoryColor: '#F6F1E5',
  accentColor: '#B69A70',
  pageBg: '#FFFFFF',
  cardBg: '#F7F5F2',
  textColor: '#24211F',
  mutedTextColor: '#706A66',
  hairlineColor: '#E8E5E1',
  displayFont: '"Orange Avenue", sans-serif',
  bodyFont: '"DM Sans", sans-serif',
  baseFontSizePx: 14,
  buttonStyle: 'pill',
  cardRadiusPx: 6,
  containerMaxWidthPx: 1280,
  customCss: '',
};

export function applyThemeTokensToDocument(settings?: Partial<ThemeSettings> | null) {
  if (typeof document === 'undefined' || !settings) return;
  const root = document.documentElement;
  if (settings.primaryColor) root.style.setProperty('--color-heritage', settings.primaryColor);
  if (settings.ivoryColor) root.style.setProperty('--color-ivory', settings.ivoryColor);
  if (settings.accentColor) root.style.setProperty('--color-champagne', settings.accentColor);
  if (settings.textColor) root.style.setProperty('--color-ink', settings.textColor);
  if (settings.mutedTextColor) root.style.setProperty('--color-stone', settings.mutedTextColor);
  if (settings.hairlineColor) root.style.setProperty('--color-hairline', settings.hairlineColor);
  if (settings.displayFont) root.style.setProperty('--font-primary', settings.displayFont);
  if (settings.bodyFont) root.style.setProperty('--font-secondary', settings.bodyFont);

  // Scoped custom CSS tag
  const styleId = 'calliro-theme-custom-css';
  let tag = document.getElementById(styleId) as HTMLStyleElement | null;
  if (settings.customCss && settings.customCss.trim()) {
    if (!tag) {
      tag = document.createElement('style');
      tag.id = styleId;
      document.head.appendChild(tag);
    }
    tag.textContent = settings.customCss;
  } else if (tag) {
    tag.textContent = '';
  }
}

export const QUICK_LINKS = [
  { label: 'All Jewellery', href: '/jewelry' },
  { label: 'Solitaires', href: '/jewelry/solitaires' },
  { label: 'Engagement Rings', href: '/jewelry/engagement-rings' },
  { label: 'Earrings', href: '/jewelry/earrings' },
  { label: 'Necklaces', href: '/jewelry/necklaces' },
  { label: 'Bracelets', href: '/jewelry/bracelets' },
  { label: 'Pendants', href: '/jewelry/pendants' },
  { label: 'Mangalsutras', href: '/jewelry/mangalsutras' },
  { label: 'Custom Ring Studio', href: '/custom-ring-builder' },
  { label: 'Book a Visit', href: '/appointments' },
  { label: 'About Calliro', href: '/about' },
  { label: 'Contact Us', href: '/contact' },
];

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-1',
    eyebrow: 'Featured Collection',
    heading: 'Lab-Grown Diamond Fine Jewellery',
    body: 'Contemporary everyday luxury and Indian heritage silhouettes with transparent INR pricing and dedicated concierge guidance.',
    ctaLabel: 'Explore Jewellery',
    ctaHref: '/jewelry',
    secondaryLabel: 'Book a Visit',
    secondaryHref: '/appointments',
    desktopImage: '/images/calliro/hero-plain-gold.jpg',
    mobileImage: '/images/calliro/hero-plain-gold.jpg',
    textAlign: 'left',
    overlayOpacity: 55,
    overlayColor: '#181210',
    textColor: 'light',
    focalPoint: 'top',
  },
  {
    id: 'slide-2',
    eyebrow: 'Bridal Heritage',
    heading: 'The Bridal Set Collection',
    body: 'Heritage bridal lab-grown diamond jewellery crafted for timeless celebrations.',
    ctaLabel: 'Explore Bridal Collection',
    ctaHref: '/jewelry',
    secondaryLabel: 'Book a Visit',
    secondaryHref: '/appointments',
    desktopImage: 'http://localhost:5000/uploads/cms/hero-bridal-set.jpg',
    mobileImage: 'http://localhost:5000/uploads/cms/hero-bridal-set.jpg',
    textAlign: 'left',
    overlayOpacity: 55,
    overlayColor: '#181210',
    textColor: 'light',
    focalPoint: 'top',
  },
];

export const DEFAULT_HOMEPAGE_SECTIONS: ThemeSection[] = [
  {
    id: 'sec-announcement',
    type: 'announcement_bar',
    label: 'Announcement Bar',
    group: 'header',
    visible: true,
    announcements: [
      'Lab-Grown Diamond Fine Jewellery • Transparent INR Pricing',
      'Book a Private Video Viewing with Our Specialists',
      'Verified Certificates Only • BIS Hallmark Information',
    ],
    style: { backgroundColor: '#1A1A1A', headingColor: '#F6F1E5' },
  },
  {
    id: 'sec-header',
    type: 'header',
    label: 'Header',
    group: 'header',
    visible: true,
    style: { backgroundColor: '#FFFFFF', headingColor: '#24211F' },
  },
  {
    id: 'sec-hero',
    type: 'hero',
    label: 'Hero Slideshow',
    group: 'body',
    visible: true,
    background: 'heritage',
    autoplay: true,
    intervalSeconds: 6,
    slides: DEFAULT_HERO_SLIDES,
    style: { minHeightPx: 500, paddingTopPx: 64, paddingBottomPx: 64 },
  },
  {
    id: 'sec-categories',
    type: 'categories',
    label: 'Category Showcase',
    group: 'body',
    visible: true,
    heading: 'Shop Diamond Jewellery Online',
    body: 'Explore every Calliro silhouette crafted for everyday wear and lasting milestones.',
    background: 'white',
    style: { paddingTopPx: 64, paddingBottomPx: 64 },
  },
  {
    id: 'sec-collections',
    type: 'collections',
    label: 'Signature Collections',
    group: 'body',
    visible: true,
    heading: 'Signature Collections',
    body: 'Discover signature silhouettes crafted for everyday wear and lasting milestones.',
    background: 'white',
  },
  {
    id: 'sec-shapes',
    type: 'diamond_shapes',
    label: 'Diamond Shapes & Cuts',
    group: 'body',
    visible: true,
    heading: 'Shop by Diamond Shape',
    background: 'ivory',
  },
  {
    id: 'sec-looks',
    type: 'curated_looks',
    label: 'Curated Diamond Looks',
    group: 'body',
    visible: true,
    heading: 'Curated Diamond Looks For You',
    body: 'Explore jewellery pieces that define the look',
    background: 'white',
  },
  {
    id: 'sec-featured',
    type: 'featured_products',
    label: 'Featured Products',
    group: 'body',
    visible: true,
    heading: 'Featured Pieces',
    ctaLabel: 'View All Jewellery',
    ctaHref: '/jewelry',
    background: 'white',
  },
  {
    id: 'sec-promises',
    type: 'brand_promises',
    label: 'Trust Promises Strip',
    group: 'body',
    visible: true,
    heading: 'Our Promises',
    background: 'ivory',
  },
  {
    id: 'sec-footer',
    type: 'footer',
    label: 'Footer',
    group: 'footer',
    visible: true,
    body: 'Calliro by Harvika — Lab-grown diamond fine jewellery crafted for modern India.',
    style: { backgroundColor: '#5A413F', headingColor: '#F6F1E5' },
  },
];

export const DEFAULT_CALLIRO_THEME: Readonly<{
  sections: ThemeSection[];
  settings: ThemeSettings;
}> = Object.freeze({
  sections: DEFAULT_HOMEPAGE_SECTIONS,
  settings: DEFAULT_THEME_SETTINGS,
});

function deepClone<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

export function cloneDefaultTheme(): { sections: ThemeSection[]; settings: ThemeSettings } {
  return deepClone({
    sections: DEFAULT_CALLIRO_THEME.sections,
    settings: DEFAULT_CALLIRO_THEME.settings,
  });
}

export function cloneDefaultThemeSettings(): ThemeSettings {
  return deepClone(DEFAULT_CALLIRO_THEME.settings);
}

export function cloneDefaultSectionByIdOrType(
  id: string,
  type: ThemeSection['type']
): ThemeSection | null {
  const match =
    DEFAULT_CALLIRO_THEME.sections.find((s) => s.id === id) ||
    DEFAULT_CALLIRO_THEME.sections.find((s) => s.type === type);
  return match ? deepClone(match) : null;
}
