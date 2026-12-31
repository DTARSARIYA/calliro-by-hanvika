export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: Record<string, unknown>;
  error?: {
    code: string;
    message: string;
    details?: Array<{ path: string; message: string }>;
  };
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  productCount: number;
  demoProductCount: number;
}

export interface HealthData {
  status: string;
  service: string;
  region: string;
  currency: string;
  environment: string;
  database: {
    filename: string;
    connected: boolean;
    journalMode: string;
  };
  checkoutLiveEnabled: boolean;
  timestamp: string;
}

export interface PriceBreakup {
  status: 'calculated' | 'pending_configuration' | 'demo_placeholder';
  currency: 'INR';
  isSellingPrice: boolean;
  message: string | null;
  missingConfigs: string[];
  metalPricePaise: number | null;
  diamondPricePaise: number | null;
  makingChargePaise: number | null;
  subtotalPaise: number | null;
  gstRateBps: number | null;
  hsnCode: string | null;
  gstPaise: number | null;
  cgstPaise: number | null;
  sgstPaise: number | null;
  igstPaise: number | null;
  finalTotalPaise: number | null;
}

export interface ProductCertifications {
  hasIgiCert: boolean;
  hasSglCert: boolean;
  bisHallmarkCode: string | null;
}

export interface ProductImage {
  id?: number;
  variantId?: number | null;
  url: string;
  altText: string | null;
  assetType?: string;
  displayOrder?: number;
}

export interface ProductMetalSwatch {
  id: number | string;
  label: string;
  hex: string;
  variantId?: number;
  imageUrl?: string | null;
  pricePaise?: number | null;
  href?: string;
}

export interface ProductListItem {
  id: number;
  name: string;
  slug: string;
  shortDescription: string | null;
  category: { name: string; slug: string };
  collection: { name: string; slug: string } | null;
  occasion: string | null;
  gender: string | null;
  isReadyToShip: boolean;
  isFeatured: boolean;
  isDemo: boolean;
  status: string;
  galleryColumns?: number;
  certifications: ProductCertifications;
  primaryImage: ProductImage | null;
  secondaryImage?: ProductImage | null;
  defaultVariant: {
    id: number;
    sku: string;
    metalType: string;
    metalPurity: string;
    metalWeightGrams?: number | null;
    diamondCarat: number | null;
    diamondShape: string | null;
    stockQty: number;
  } | null;
  availablePurities: string[];
  availableShapes: string[];
  availableMetalTypes?: string[];
  caratRange: { min: number; max: number } | null;
  weightRange?: { min: number; max: number } | null;
  priceBreakup: PriceBreakup | null;
  displayPricePaise: number | null;
  compareAtPricePaise?: number | null;
  averageRating?: number | null;
  reviewCount?: number | null;
  metalSwatches?: ProductMetalSwatch[];
  requiresSizeSelection?: boolean;
}

export interface ProductVariant {
  id: number;
  sku: string;
  metalType: string;
  metalPurity: string;
  ringSize: string | null;
  metalWeightGrams: number | null;
  diamondCarat: number | null;
  diamondShape: string | null;
  diamondColor: string | null;
  diamondClarity: string | null;
  diamondCut: string | null;
  stockQty: number;
  isReadyToShip: boolean;
  isDefault: boolean;
  priceBreakup: PriceBreakup;
}

export interface ProductDetail {
  id: number;
  name: string;
  slug: string;
  shortDescription: string | null;
  descriptionHtml: string | null;
  category: { name: string; slug: string };
  collection: { name: string; slug: string } | null;
  occasion: string | null;
  gender: string | null;
  isReadyToShip: boolean;
  isDemo: boolean;
  status: string;
  galleryColumns?: number;
  certifications: ProductCertifications;
  seo: {
    title: string;
    description: string | null;
    canonicalUrl: string | null;
  };
  images: ProductImage[];
  variants: ProductVariant[];
  relatedProducts: Array<{
    id: number;
    name: string;
    slug: string;
    category: { name: string; slug: string };
    occasion: string | null;
    isDemo: boolean;
    isReadyToShip: boolean;
    primaryImage: ProductImage | null;
    defaultVariant: {
      id?: number;
      sku?: string;
      metalType?: string;
      metalPurity: string;
      diamondCarat: number | null;
      diamondShape: string | null;
      stockQty?: number;
    } | null;
    priceBreakup: PriceBreakup | null;
  }>;
}

export interface CatalogFacets {
  purities: string[];
  shapes: string[];
  occasions: string[];
  caratRange: { min: number | null; max: number | null };
}

export interface AutocompleteResult {
  products: Array<{
    id: number;
    name: string;
    slug: string;
    isDemo: boolean;
    categoryName: string;
    categorySlug: string;
  }>;
  categories: Array<{ name: string; slug: string }>;
}

export interface PincodeResult {
  valid: boolean;
  pincode: string;
  serviceable: boolean | null;
  liveEtaAvailable: boolean;
  courierConfigured: boolean;
  city: string | null;
  state: string | null;
  stateCode: string | null;
  etaDaysMin: number | null;
  etaDaysMax: number | null;
  codAvailable: boolean | null;
  message: string;
}
