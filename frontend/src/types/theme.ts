import { API_ORIGIN } from '@/lib/api';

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

export interface ThemeBlock {
  id: string;
  type: string;
  label: string;
  visible: boolean;
  settings: Record<string, any>;
}

export type ThemeResourceType =
  | 'global'
  | 'home'
  | 'product'
  | 'collection'
  | 'page'
  | 'blog'
  | 'article'
  | 'cart'
  | 'search'
  | 'checkout'
  | 'auth'
  | 'account'
  | 'not_found';

export interface ThemeTemplateSummary {
  id: number;
  resourceType: ThemeResourceType;
  handle: string;
  name: string;
  isDefault: boolean;
  assignedCount: number;
  totalOfType: number;
  hasDraftChanges: boolean;
  updatedAt: string;
}

export interface TemplateResourceOption {
  id: number;
  title: string;
  slug: string;
  thumbnail: string | null;
}

export interface TemplatesPayload {
  grouped: Record<ThemeResourceType, ThemeTemplateSummary[]>;
  totals: Record<string, number>;
  resources: Record<'product' | 'collection' | 'page' | 'article', TemplateResourceOption[]>;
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
    | 'product_information'
    | 'product_grid'
    | 'brand_promises'
    | 'occasions'
    | 'services'
    | 'marquee'
    | 'editorial_banner'
    | 'spotlight_banner'
    | 'image_banner'
    | 'image_with_text'
    | 'rich_text'
    | 'promo_strip'
    | 'video_banner'
    | 'multi_column'
    | 'craftsmanship_process'
    | 'diamond_comparison'
    | 'customer_reviews'
    | 'faq_accordion'
    | 'newsletter'
    | 'style_guide'
    | 'custom_html'
    | 'divider_spacer'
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
  blocks?: ThemeBlock[];
  config?: Record<string, any>;
}

export interface ThemeTemplateSeo {
  metaTitle?: string;
  metaDescription?: string;
  ogImage?: string;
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
  textOverrides?: Record<string, string>;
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
  primaryColor: '#003049',
  ivoryColor: '#FFFFFF',
  accentColor: '#003049',
  pageBg: '#FFFFFF',
  cardBg: '#FFFFFF',
  textColor: '#002235',
  mutedTextColor: '#527283',
  hairlineColor: '#DBE2E6',
  displayFont: '"Orange Avenue", sans-serif',
  bodyFont: '"DM Sans", sans-serif',
  baseFontSizePx: 14,
  buttonStyle: 'pill',
  cardRadiusPx: 6,
  containerMaxWidthPx: 1280,
  customCss: '',
  textOverrides: {},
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
    desktopImage: `${API_ORIGIN}/uploads/cms/hero-bridal-set.jpg`,
    mobileImage: `${API_ORIGIN}/uploads/cms/hero-bridal-set.jpg`,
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
    style: { backgroundColor: '#1A1A1A', headingColor: '#FFFFFF' },
  },
  {
    id: 'sec-header',
    type: 'header',
    label: 'Header',
    group: 'header',
    visible: true,
    style: { backgroundColor: '#FFFFFF', headingColor: '#002235' },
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
    body: 'Emerald, oval, cushion, round, princess, pear, marquise, heart, asscher & radiant cuts',
    background: 'ivory',
    config: {
      gridLayout: 'carousel',
      playbackMode: 'visible',
      blendMode: 'multiply',
      tileFit: 'contain',
      sizeScale: 'balanced',
      showArrows: true,
      showDots: true,
      loopOnArrows: false,
      visibleShapesDesktop: 6,
      arrowStep: 2,
    },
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
    id: 'sec-marquee',
    type: 'marquee',
    label: 'Marquee Ticker Strip',
    group: 'body',
    visible: true,
    config: {
      items: [
        'Lab-Grown Diamond Jewellery',
        'Clear INR Pricing',
        'Video Appointments',
        'Verified Certificates Only',
      ],
    },
  },
  {
    id: 'sec-occasions',
    type: 'occasions',
    label: 'Diamond Jewellery by Occasion',
    group: 'body',
    visible: true,
    heading: 'Diamond Jewellery by Occasion',
    background: 'white',
    config: {
      columns: 4,
      items: [
        { id: 'occ-1', name: 'Engagement', note: 'Solitaires & promise rings', href: '/search?q=Bridal', image: '/images/calliro/occ-engagement.jpg' },
        { id: 'occ-2', name: 'Wedding', note: 'Heritage & bridal creations', href: '/search?q=Bridal', image: '/images/calliro/occ-wedding.jpg' },
        { id: 'occ-3', name: 'Anniversary', note: 'Timeless milestone gifts', href: '/search?q=Gifting', image: '/images/calliro/occ-anniversary.jpg' },
        { id: 'occ-4', name: 'Everyday', note: 'Refined daily diamond wear', href: '/search?q=Everyday+Luxury', image: '/images/calliro/occ-everyday.jpg' },
      ],
    },
  },
  {
    id: 'sec-services',
    type: 'services',
    label: 'Personalised Services',
    group: 'body',
    visible: true,
    heading: 'Personalised Services',
    background: 'white',
    config: {
      items: [
        { id: 'srv-1', title: 'Virtual Consultation', desc: 'Connect with a Calliro specialist via video call before selecting your piece.', cta: 'Schedule a call', href: '/appointments', image: '/images/calliro/exp-video.jpg' },
        { id: 'srv-2', title: 'Custom Ring Studio', desc: 'Choose your setting, metal purity, diamond shape, carat, and engraving.', cta: 'Start designing', href: '/custom-ring-builder', image: '/images/calliro/occ-engagement.jpg' },
        { id: 'srv-3', title: 'Style Guide Quiz', desc: 'Match your occasion and preference against live Calliro catalogue records.', cta: 'Take the quiz', href: '/style-quiz', image: '/images/calliro/sig-mangalsutras.jpg' },
      ],
    },
  },
  {
    id: 'sec-faq',
    type: 'faq_accordion',
    label: 'FAQ Accordion',
    group: 'body',
    visible: true,
    heading: 'Frequently Asked Questions',
    background: 'white',
  },
  {
    id: 'sec-newsletter',
    type: 'newsletter',
    label: 'Newsletter Signup',
    group: 'body',
    visible: true,
    heading: 'Join the Calliro Community',
    body: 'Receive updates on new arrivals, bespoke collections, and private consultation openings.',
    ctaLabel: 'Subscribe',
    config: {
      placeholder: 'Enter your email address',
    },
  },
  {
    id: 'sec-footer',
    type: 'footer',
    label: 'Footer',
    group: 'footer',
    visible: true,
    body: 'Calliro by Hanvika — Lab-grown diamond fine jewellery crafted for modern India.',
    style: { backgroundColor: '#003049', headingColor: '#FFFFFF' },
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

export interface SectionLibraryEntry {
  type: ThemeSection['type'];
  label: string;
  category: 'Hero & Banners' | 'Merchandising' | 'Story & Editorial' | 'Trust & Conversion' | 'Custom';
  description: string;
  defaultSection: () => Omit<ThemeSection, 'id'>;
}

export const SECTION_LIBRARY: SectionLibraryEntry[] = [
  {
    type: 'hero',
    label: 'Hero Slideshow',
    category: 'Hero & Banners',
    description: 'Full-width rotating campaign slides with CTA buttons.',
    defaultSection: () => ({
      type: 'hero',
      label: 'Hero Slideshow',
      group: 'body',
      visible: true,
      autoplay: true,
      intervalSeconds: 6,
      slides: deepClone(DEFAULT_HERO_SLIDES),
      blocks: [],
    }),
  },
  {
    type: 'image_banner',
    label: 'Image Banner',
    category: 'Hero & Banners',
    description: 'Editorial photo banner with overlaid heading and CTA.',
    defaultSection: () => ({
      type: 'image_banner',
      label: 'Image Banner',
      group: 'body',
      visible: true,
      eyebrow: 'New Campaign',
      heading: 'Quiet Everyday Brilliance',
      body: 'Discover certified lab-grown diamond jewellery crafted for modern Indian wardrobes.',
      ctaLabel: 'Explore Collection',
      ctaHref: '/jewelry',
      mediaUrl: '/images/calliro/hero-plain-gold.jpg',
      blocks: [],
    }),
  },
  {
    type: 'promo_strip',
    label: 'Promo Strip',
    category: 'Hero & Banners',
    description: 'Slim horizontal announcement or seasonal offer bar.',
    defaultSection: () => ({
      type: 'promo_strip',
      label: 'Promo Strip',
      group: 'body',
      visible: true,
      heading: 'Complimentary insured delivery across serviceable Indian pincodes.',
      ctaLabel: 'Learn More',
      ctaHref: '/policies/shipping',
      background: 'heritage',
      blocks: [],
    }),
  },
  {
    type: 'video_banner',
    label: 'Video Banner',
    category: 'Hero & Banners',
    description: 'Ambient campaign video or poster showcase.',
    defaultSection: () => ({
      type: 'video_banner',
      label: 'Video Banner',
      group: 'body',
      visible: true,
      heading: 'Crafted Under Magnification',
      body: 'Watch our master setters bring each solitaire to life.',
      ctaLabel: 'Book Video Viewing',
      ctaHref: '/appointments',
      blocks: [],
    }),
  },
  {
    type: 'featured_products',
    label: 'Featured Products',
    category: 'Merchandising',
    description: 'Unified 4-column Calliro product showcase grid.',
    defaultSection: () => ({
      type: 'featured_products',
      label: 'Featured Products',
      group: 'body',
      visible: true,
      heading: 'Featured Pieces',
      ctaLabel: 'View All Jewellery',
      ctaHref: '/jewelry',
      background: 'white',
      blocks: [],
    }),
  },
  {
    type: 'categories',
    label: 'Category Showcase',
    category: 'Merchandising',
    description: 'All jewellery categories with editorial photography.',
    defaultSection: () => ({
      type: 'categories',
      label: 'Category Showcase',
      group: 'body',
      visible: true,
      heading: 'Shop Diamond Jewellery Online',
      body: 'Explore every Calliro silhouette crafted for everyday wear and lasting milestones.',
      background: 'white',
      blocks: [],
    }),
  },
  {
    type: 'collections',
    label: 'Signature Collections',
    category: 'Merchandising',
    description: 'Interactive carousel of signature Calliro collections.',
    defaultSection: () => ({
      type: 'collections',
      label: 'Signature Collections',
      group: 'body',
      visible: true,
      heading: 'Signature Collections',
      body: 'Discover signature silhouettes crafted for everyday wear and lasting milestones.',
      background: 'white',
      blocks: [],
    }),
  },
  {
    type: 'diamond_shapes',
    label: 'Diamond Shapes & Cuts',
    category: 'Merchandising',
    description: 'Interactive cut selector for Round, Oval, Emerald, and more.',
    defaultSection: () => ({
      type: 'diamond_shapes',
      label: 'Diamond Shapes & Cuts',
      group: 'body',
      visible: true,
      heading: 'Shop by Diamond Shape',
      body: 'Emerald, oval, cushion, round, princess, pear, marquise, heart, asscher & radiant cuts',
      background: 'ivory',
      config: {
        gridLayout: 'carousel',
        playbackMode: 'visible',
        blendMode: 'multiply',
        tileFit: 'contain',
        sizeScale: 'balanced',
        showArrows: true,
        showDots: true,
        loopOnArrows: false,
        visibleShapesDesktop: 6,
        arrowStep: 2,
      },
      blocks: [],
    }),
  },
  {
    type: 'curated_looks',
    label: 'Curated Diamond Looks',
    category: 'Merchandising',
    description: 'Shop-the-look portrait with clickable jewellery hotspots.',
    defaultSection: () => ({
      type: 'curated_looks',
      label: 'Curated Diamond Looks',
      group: 'body',
      visible: true,
      heading: 'Curated Diamond Looks For You',
      body: 'Explore jewellery pieces that define the look',
      background: 'white',
      blocks: [],
    }),
  },
  {
    type: 'product_grid',
    label: 'Product Grid (Collection)',
    category: 'Merchandising',
    description: 'Dynamic collection grid powered by live catalog items.',
    defaultSection: () => ({
      type: 'product_grid',
      label: 'Product Grid',
      group: 'body',
      visible: true,
      heading: 'Collection Pieces',
      background: 'white',
      blocks: [],
    }),
  },
  {
    type: 'image_with_text',
    label: 'Image with Text',
    category: 'Story & Editorial',
    description: 'Balanced split editorial layout with photo and story blocks.',
    defaultSection: () => ({
      type: 'image_with_text',
      label: 'Image with Text',
      group: 'body',
      visible: true,
      eyebrow: 'The Maison',
      heading: 'Crafted for Modern Heirlooms',
      body: 'Every Calliro piece combines ethical lab-grown diamonds with timeless Indian goldsmithing.',
      ctaLabel: 'Our Story',
      ctaHref: '/about',
      mediaUrl: '/images/calliro/hero-plain-gold.jpg',
      blocks: [
        { id: `b-${Date.now()}-1`, type: 'heading', label: 'Heading', visible: true, settings: { text: 'Crafted for Modern Heirlooms' } },
        { id: `b-${Date.now()}-2`, type: 'text', label: 'Body Text', visible: true, settings: { text: 'Every Calliro piece combines ethical lab-grown diamonds with timeless Indian goldsmithing.' } },
      ],
    }),
  },
  {
    type: 'rich_text',
    label: 'Rich Text',
    category: 'Story & Editorial',
    description: 'Clean editorial heading, paragraph, and optional button.',
    defaultSection: () => ({
      type: 'rich_text',
      label: 'Rich Text',
      group: 'body',
      visible: true,
      eyebrow: 'Editorial Note',
      heading: 'Transparency in Every Carat',
      body: 'Every diamond comes with verified grading documentation and a clear INR price breakup.',
      ctaLabel: 'Explore Certificates',
      ctaHref: '/certificates',
      background: 'ivory',
      blocks: [],
    }),
  },
  {
    type: 'multi_column',
    label: 'Multi-Column Cards',
    category: 'Story & Editorial',
    description: '3- or 4-column editorial feature cards.',
    defaultSection: () => ({
      type: 'multi_column',
      label: 'Multi-Column Cards',
      group: 'body',
      visible: true,
      heading: 'Why Choose Calliro',
      background: 'white',
      blocks: [
        { id: `b-${Date.now()}-1`, type: 'column', label: 'Certified Quality', visible: true, settings: { title: 'Certified Quality', text: 'Independently graded lab-grown diamonds.', link: '/certificates' } },
        { id: `b-${Date.now()}-2`, type: 'column', label: 'Fair INR Pricing', visible: true, settings: { title: 'Fair INR Pricing', text: 'Itemized metal, diamond, making & GST breakup.', link: '/jewelry' } },
        { id: `b-${Date.now()}-3`, type: 'column', label: 'Personal Concierge', visible: true, settings: { title: 'Personal Concierge', text: 'Book a private video viewing with our team.', link: '/appointments' } },
      ],
    }),
  },
  {
    type: 'craftsmanship_process',
    label: 'Craftsmanship Process',
    category: 'Story & Editorial',
    description: '6-step jewellery creation journey.',
    defaultSection: () => ({
      type: 'craftsmanship_process',
      label: 'Craftsmanship Process',
      group: 'body',
      visible: true,
      heading: 'Our Craftsmanship Process',
      background: 'white',
      blocks: [],
    }),
  },
  {
    type: 'diamond_comparison',
    label: 'Lab-Grown vs Mined Table',
    category: 'Story & Editorial',
    description: 'Clear 2-column comparison table for buyer confidence.',
    defaultSection: () => ({
      type: 'diamond_comparison',
      label: 'Lab-Grown vs Mined Table',
      group: 'body',
      visible: true,
      heading: 'Lab-Grown vs. Mined Diamonds',
      background: 'ivory',
      blocks: [],
    }),
  },
  {
    type: 'style_guide',
    label: 'Blog / Style Guide Posts',
    category: 'Story & Editorial',
    description: 'Feature live Style Guide articles or custom guide cards.',
    defaultSection: () => ({
      type: 'style_guide',
      label: 'Blog / Style Guide Posts',
      group: 'body',
      visible: true,
      heading: 'Style Guide & Journal',
      body: 'Buying guides, diamond education, and styling inspiration.',
      ctaLabel: 'Read All Guides',
      ctaHref: '/style-guide',
      background: 'white',
      blocks: [],
    }),
  },
  {
    type: 'brand_promises',
    label: 'Trust Promises Strip',
    category: 'Trust & Conversion',
    description: 'Brand promise icons highlighting shipping, hallmark & care.',
    defaultSection: () => ({
      type: 'brand_promises',
      label: 'Trust Promises Strip',
      group: 'body',
      visible: true,
      heading: 'Our Promises',
      background: 'ivory',
      blocks: [
        { id: `b-${Date.now()}-1`, type: 'promise_item', label: 'Insured Delivery', visible: true, settings: { icon: 'truck', title: 'Insured Delivery', subtitle: 'Across India' } },
        { id: `b-${Date.now()}-2`, type: 'promise_item', label: 'Certified Diamonds', visible: true, settings: { icon: 'gem', title: 'Certified Diamonds', subtitle: 'IGI / SGL graded' } },
        { id: `b-${Date.now()}-3`, type: 'promise_item', label: 'Clear INR Pricing', visible: true, settings: { icon: 'shield', title: 'Clear INR Pricing', subtitle: 'Full breakup' } },
        { id: `b-${Date.now()}-4`, type: 'promise_item', label: 'Easy Returns', visible: true, settings: { icon: 'refresh', title: 'Easy Returns', subtitle: 'Hassle-free policy' } },
      ],
    }),
  },
  {
    type: 'customer_reviews',
    label: 'Customer Reviews',
    category: 'Trust & Conversion',
    description: 'Approved verified customer review highlights.',
    defaultSection: () => ({
      type: 'customer_reviews',
      label: 'Customer Reviews',
      group: 'body',
      visible: true,
      heading: 'Voices From Our Clients',
      background: 'white',
      blocks: [],
    }),
  },
  {
    type: 'faq_accordion',
    label: 'FAQ Accordion',
    category: 'Trust & Conversion',
    description: 'Expandable Q&A blocks to answer buyer questions.',
    defaultSection: () => ({
      type: 'faq_accordion',
      label: 'FAQ Accordion',
      group: 'body',
      visible: true,
      heading: 'Frequently Asked Questions',
      background: 'ivory',
      blocks: [
        { id: `b-${Date.now()}-1`, type: 'question', label: 'Are lab-grown diamonds real?', visible: true, settings: { question: 'Are lab-grown diamonds real?', answer: 'Yes. They are chemically, physically, and optically identical to mined diamonds.' } },
        { id: `b-${Date.now()}-2`, type: 'question', label: 'Is delivery insured?', visible: true, settings: { question: 'Is delivery insured?', answer: 'Every order ships in tamper-evident packaging with full transit insurance.' } },
      ],
    }),
  },
  {
    type: 'newsletter',
    label: 'Newsletter Signup',
    category: 'Trust & Conversion',
    description: 'Quiet luxury email subscription banner.',
    defaultSection: () => ({
      type: 'newsletter',
      label: 'Newsletter Signup',
      group: 'body',
      visible: true,
      heading: 'Stay Connected With Calliro',
      body: 'Receive private previews of new lab-grown diamond releases and styling notes.',
      ctaLabel: 'Subscribe',
      background: 'ivory',
      blocks: [],
    }),
  },
  {
    type: 'custom_html',
    label: 'Custom HTML / CSS Block',
    category: 'Custom',
    description: 'Embed custom markup or bespoke styling snippets.',
    defaultSection: () => ({
      type: 'custom_html',
      label: 'Custom HTML Block',
      group: 'body',
      visible: true,
      config: { html: '<div style="text-align:center;padding:32px;">Custom Calliro section</div>' },
      blocks: [],
    }),
  },
  {
    type: 'divider_spacer',
    label: 'Divider / Spacer',
    category: 'Custom',
    description: 'Add controlled whitespace or a hairline rule between sections.',
    defaultSection: () => ({
      type: 'divider_spacer',
      label: 'Divider / Spacer',
      group: 'body',
      visible: true,
      style: { paddingTopPx: 24, paddingBottomPx: 24, bottomBorder: true },
      blocks: [],
    }),
  },
];

export interface BlockTypeDefinition {
  type: string;
  label: string;
  defaultSettings: Record<string, any>;
}

export function getAllowedBlocksForSection(sectionType: ThemeSection['type']): BlockTypeDefinition[] {
  switch (sectionType) {
    case 'announcement_bar':
      return [{ type: 'message', label: 'Message', defaultSettings: { text: 'New lab-grown diamond collection live now', link: '/jewelry' } }];
    case 'trust_strip' as string:
    case 'brand_promises':
      return [{ type: 'promise_item', label: 'Promise Item', defaultSettings: { icon: 'gem', title: 'Certified Quality', subtitle: 'IGI / SGL graded' } }];
    case 'multi_column':
      return [{ type: 'column', label: 'Column', defaultSettings: { title: 'Feature Title', text: 'Short supporting description.', link: '/jewelry', imageUrl: '' } }];
    case 'faq_accordion':
      return [{ type: 'question', label: 'Question', defaultSettings: { question: 'New question?', answer: 'Provide a clear, helpful answer here.' } }];
    case 'style_guide':
      return [{ type: 'guide_card', label: 'Custom Guide Card', defaultSettings: { category: 'Style Guide', title: 'Guide Title', excerpt: 'Short editorial summary.', imageUrl: '', link: '/style-guide' } }];
    case 'footer':
      return [
        { type: 'brand_bio', label: 'Brand Bio', defaultSettings: { text: 'Lab-grown diamond fine jewellery crafted for modern India.' } },
        { type: 'link_list', label: 'Link List', defaultSettings: { heading: 'Explore', links: 'All Jewellery|/jewelry\nStyle Guide|/style-guide' } },
        { type: 'newsletter', label: 'Newsletter', defaultSettings: { heading: 'Stay in Touch', placeholder: 'Your email address' } },
        { type: 'contact_info', label: 'Contact Info', defaultSettings: { heading: 'Concierge', text: 'Mon–Sat, 10 AM – 7 PM IST' } },
        { type: 'social_links', label: 'Social Links', defaultSettings: { instagram: '', pinterest: '' } },
        { type: 'custom_text', label: 'Custom Text', defaultSettings: { text: 'BIS Hallmarked Gold · Insured Delivery' } },
      ];
    case 'product_information':
      return [
        { type: 'collapsible_tab', label: 'Collapsible Tab', defaultSettings: { heading: 'Care & Warranty', body: 'Store safely inside your signature Calliro pouch.' } },
        { type: 'badge', label: 'Badge', defaultSettings: { text: 'Verified Certificate' } },
        { type: 'text', label: 'Text Note', defaultSettings: { text: 'Complimentary insured shipping across India.' } },
      ];
    case 'image_banner':
    case 'image_with_text':
    case 'rich_text':
    case 'editorial_banner':
    case 'spotlight_banner':
      return [
        { type: 'eyebrow', label: 'Eyebrow', defaultSettings: { text: 'Featured' } },
        { type: 'heading', label: 'Heading', defaultSettings: { text: 'Editorial Heading' } },
        { type: 'text', label: 'Body Text', defaultSettings: { text: 'Write your supporting brand narrative here.' } },
        { type: 'button', label: 'Button', defaultSettings: { label: 'Explore Jewellery', href: '/jewelry' } },
        { type: 'badge', label: 'Badge', defaultSettings: { text: 'Lab-Grown Diamond' } },
        { type: 'spacer', label: 'Spacer / Divider', defaultSettings: { heightPx: 20, showLine: true } },
      ];
    default:
      return [];
  }
}
