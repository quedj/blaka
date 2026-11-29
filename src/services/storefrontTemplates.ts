import {
  InventoryItem,
  StorefrontCollectionTag,
  StorefrontConfig,
  StorefrontSectionsConfig,
  StorefrontTemplateId,
} from '../types';

export interface StorefrontTemplateSpec {
  id: StorefrontTemplateId;
  name: string;
  subtitle: string;
  vibe: string;
  description: string;
  previewImage: string;
  defaultColors: {
    primaryColor: string;
    accentColor: string;
    backgroundColor: string;
    textColor: string;
  };
  defaultFontStyle: StorefrontConfig['fontStyle'];
  defaultHeroHeadline: string;
  defaultHeroSubheadline: string;
  defaultCtaLabel: string;
}

export const STOREFRONT_COLLECTION_OPTIONS: Array<{
  tag: StorefrontCollectionTag;
  sectionKey: keyof StorefrontSectionsConfig;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    tag: 'new_arrivals',
    sectionKey: 'newArrivals',
    label: 'New Arrivals',
    shortLabel: 'New Arrivals',
    description: 'Showcase your freshest drops and newly listed pieces first.',
  },
  {
    tag: 'best_sellers',
    sectionKey: 'bestSellers',
    label: 'Best Sellers',
    shortLabel: 'Best Sellers',
    description: 'Highlight your most popular, highest-demand items.',
  },
  {
    tag: 'seasonal',
    sectionKey: 'seasonal',
    label: 'Seasonal',
    shortLabel: 'Seasonal',
    description: 'Curate capsule collections for the current season or drop.',
  },
  {
    tag: 'clear_out',
    sectionKey: 'clearOut',
    label: 'Clear Out',
    shortLabel: 'Clear Out',
    description: 'Move deadstock, archive pieces, and special clearance deals fast.',
  },
];

export const DEFAULT_STOREFRONT_SECTIONS: StorefrontSectionsConfig = {
  newArrivals: true,
  bestSellers: true,
  seasonal: true,
  clearOut: false,
};

/**
 * Curated 9 ready-made storefront templates modeled directly on reference layouts (Images 4–13).
 * No blank template is permitted.
 */
export const STOREFRONT_TEMPLATES: StorefrontTemplateSpec[] = [
  {
    id: 'guza',
    name: 'Atelier Grid',
    subtitle: 'Minimal Boutique Catalog',
    vibe: 'Clean · Editorial · Filter-First',
    description:
      'Crisp white top navigation, soft hero banner with breadcrumb header, horizontal category/price filter bar, 4-column studio grid, and dark editorial footer.',
    previewImage: '/assets/aistudio/image_cb256c23.png',
    defaultColors: {
      primaryColor: '#111111',
      accentColor: '#C84B31',
      backgroundColor: '#FFFFFF',
      textColor: '#111111',
    },
    defaultFontStyle: 'minimal',
    defaultHeroHeadline: 'Shop',
    defaultHeroSubheadline: 'Curated studio pieces ready for nationwide South African delivery.',
    defaultCtaLabel: 'Explore Catalog',
  },
  {
    id: 'elevn',
    name: 'Lookbook Studio',
    subtitle: 'Warm Stone Editorial',
    vibe: 'Warm · Rounded · Campaign-Led',
    description:
      'Warm stone canvas, centered bold collection title, sleek pill section tabs, 4-column rounded portrait cards, and a full-bleed mid-page campaign banner.',
    previewImage: '/assets/aistudio/image_585123f7.png',
    defaultColors: {
      primaryColor: '#1C1917',
      accentColor: '#9A8C7D',
      backgroundColor: '#EAE8E4',
      textColor: '#1C1917',
    },
    defaultFontStyle: 'editorial',
    defaultHeroHeadline: 'SHOP COLLECTION',
    defaultHeroSubheadline: 'Small-batch essentials and signature drops crafted to last.',
    defaultCtaLabel: 'Shop Collection',
  },
  {
    id: 'wearday',
    name: 'Everyday Essentials',
    subtitle: 'Lifestyle & Outfit Builder',
    vibe: 'Friendly · Search-Led · Conversion',
    description:
      'Centered search navigation, full-width lifestyle hero with floating shipping/returns highlight card, circular category strip, and Build Your Look curation.',
    previewImage: '/assets/aistudio/image_7f84af9d.png',
    defaultColors: {
      primaryColor: '#111111',
      accentColor: '#16A34A',
      backgroundColor: '#FFFFFF',
      textColor: '#111111',
    },
    defaultFontStyle: 'minimal',
    defaultHeroHeadline: 'Built for Everyday Comfort.',
    defaultHeroSubheadline: 'Verified drops, instant Buy Now pieces, and seamless courier checkout.',
    defaultCtaLabel: 'Shop New Arrivals',
  },
  {
    id: 'loco',
    name: 'Vibe Marquee',
    subtitle: 'High-Energy Drop House',
    vibe: 'Vibrant · Marquee · Youth Culture',
    description:
      'Oversized display masthead over a bold gradient editorial hero, kinetic marquee ticker ribbon, floating spotlight cards, and color-framed bestseller shelves.',
    previewImage: '/assets/aistudio/image_9a532a62.png',
    defaultColors: {
      primaryColor: '#1A0B2E',
      accentColor: '#FF4D6D',
      backgroundColor: '#FFFDF9',
      textColor: '#141414',
    },
    defaultFontStyle: 'bold',
    defaultHeroHeadline: 'DRESS LIKE THE VIBE YOU WANT',
    defaultHeroSubheadline: 'Limited editions, bold silhouettes, and curated collector pieces.',
    defaultCtaLabel: 'Shop The Drop',
  },
  {
    id: 'ushub',
    name: 'Urban Bento',
    subtitle: 'Streetwear Magazine Grid',
    vibe: 'Architectural · Asymmetric · Street',
    description:
      'Monumental condensed store header above an asymmetric bento hero pairing a tall New Arrivals spotlight with a wide Collections feature and charcoal manifesto tiles.',
    previewImage: '/assets/aistudio/image_453fac3d.png',
    defaultColors: {
      primaryColor: '#111111',
      accentColor: '#E11D48',
      backgroundColor: '#F3F3F1',
      textColor: '#111111',
    },
    defaultFontStyle: 'street',
    defaultHeroHeadline: 'NEW SEASON ARCHIVE',
    defaultHeroSubheadline: 'Bold street-ready staples and collector drops straight from the studio.',
    defaultCtaLabel: 'Shop Now',
  },
  {
    id: 'nextzen',
    name: 'Editorial 4-Strip',
    subtitle: 'Monumental 4-Column Showcase',
    vibe: 'High-Fashion · Edge-to-Edge · Typographic',
    description:
      'Centered emblem masthead, ultra-bold full-width store wordmark, 4 full-height vertical editorial panels with diagonal arrow actions, and monochrome ticker.',
    previewImage: '/assets/aistudio/image_9501b7c7.png',
    defaultColors: {
      primaryColor: '#0A0A0A',
      accentColor: '#0A0A0A',
      backgroundColor: '#FFFFFF',
      textColor: '#0A0A0A',
    },
    defaultFontStyle: 'bold',
    defaultHeroHeadline: 'SIGNATURE ARCHIVE',
    defaultHeroSubheadline: 'Four signature capsules curated for modern collectors.',
    defaultCtaLabel: 'Discover All',
  },
  {
    id: 'elevate',
    name: 'Midnight Emerald',
    subtitle: 'Luxury Flagship Experience',
    vibe: 'Prestige · Deep Forest · Floating Nav',
    description:
      'Deep emerald-black flagship hero with floating pill navbar, italic lime display accent, dual action buttons, trust highlights, and a sleek Shop By Category shelf.',
    previewImage: '/assets/aistudio/image_d6e9e350.png',
    defaultColors: {
      primaryColor: '#0C2920',
      accentColor: '#A3E635',
      backgroundColor: '#091E17',
      textColor: '#FFFFFF',
    },
    defaultFontStyle: 'luxury',
    defaultHeroHeadline: 'Elevate Your Collection with Signature Pieces',
    defaultHeroSubheadline: 'Rare editions, authenticated drops, and private studio releases.',
    defaultCtaLabel: 'Shop Collection',
  },
  {
    id: 'moon',
    name: 'Gallery Carousel',
    subtitle: 'Monochrome Spotlight Stage',
    vibe: 'Minimalist · Sculptural · Interactive',
    description:
      'Architectural light-grey canvas, floating pill header, circular centerpiece artwork behind an interactive spotlight carousel, and asymmetric newest-product showcase.',
    previewImage: '/assets/aistudio/image_6b363b75.png',
    defaultColors: {
      primaryColor: '#141414',
      accentColor: '#D97706',
      backgroundColor: '#EFEFEF',
      textColor: '#141414',
    },
    defaultFontStyle: 'editorial',
    defaultHeroHeadline: 'OUR NEWEST COLLECTION',
    defaultHeroSubheadline: 'Gallery-grade presentation focused purely on craft and detail.',
    defaultCtaLabel: 'See More',
  },
  {
    id: 'stripo',
    name: 'Split Modern',
    subtitle: 'Crisp Typographic Flagship',
    vibe: 'Airy · Circular Media · Boutique',
    description:
      'Pure white canvas, oversized split display headline with pill accent, circular framed hero lookbook image, social proof row, and 3-card horizontal collection strip.',
    previewImage: '/assets/aistudio/image_d71f5f38.png',
    defaultColors: {
      primaryColor: '#0F0F0F',
      accentColor: '#E11D48',
      backgroundColor: '#FFFFFF',
      textColor: '#0F0F0F',
    },
    defaultFontStyle: 'minimal',
    defaultHeroHeadline: 'Fresh & Stylish',
    defaultHeroSubheadline: 'Curated modern drops designed for effortless everyday presence.',
    defaultCtaLabel: 'Shop Now',
  },
];

export const VALID_TEMPLATE_IDS: StorefrontTemplateId[] = STOREFRONT_TEMPLATES.map((t) => t.id);

export function getStorefrontTemplate(id?: string | null): StorefrontTemplateSpec {
  return (
    STOREFRONT_TEMPLATES.find((t) => t.id === id) || STOREFRONT_TEMPLATES[0]
  );
}

export function sanitizeStorefrontUrl(raw?: string | null): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (
    val.startsWith('https://') ||
    val.startsWith('http://') ||
    val.startsWith('/assets/') ||
    val.startsWith('data:image/')
  ) {
    return val;
  }
  return '';
}

export function normalizeStorefrontConfig(
  raw?: Partial<StorefrontConfig> | null,
  fallback?: {
    storeName?: string;
    bio?: string;
    logoUrl?: string;
    coverArtUrl?: string;
  }
): StorefrontConfig {
  const template = getStorefrontTemplate(raw?.templateId);
  const sectionsRaw = raw?.sections;
  return {
    templateId: template.id,
    storeName: String(raw?.storeName || fallback?.storeName || 'Independent Studio').trim(),
    tagline: String(
      raw?.tagline || template.subtitle
    ).trim(),
    bio: String(
      raw?.bio ?? fallback?.bio ?? 'Curated pieces, live drops, and nationwide delivery.'
    ).trim(),
    logoUrl: sanitizeStorefrontUrl(raw?.logoUrl ?? fallback?.logoUrl),
    coverArtUrl: sanitizeStorefrontUrl(raw?.coverArtUrl ?? fallback?.coverArtUrl),
    secondaryBannerUrl: sanitizeStorefrontUrl(raw?.secondaryBannerUrl),
    primaryColor: /^#[0-9a-fA-F]{3,8}$/.test(String(raw?.primaryColor || ''))
      ? String(raw?.primaryColor)
      : template.defaultColors.primaryColor,
    accentColor: /^#[0-9a-fA-F]{3,8}$/.test(String(raw?.accentColor || ''))
      ? String(raw?.accentColor)
      : template.defaultColors.accentColor,
    backgroundColor: /^#[0-9a-fA-F]{3,8}$/.test(String(raw?.backgroundColor || ''))
      ? String(raw?.backgroundColor)
      : template.defaultColors.backgroundColor,
    textColor: /^#[0-9a-fA-F]{3,8}$/.test(String(raw?.textColor || ''))
      ? String(raw?.textColor)
      : template.defaultColors.textColor,
    fontStyle:
      raw?.fontStyle && ['editorial', 'street', 'luxury', 'minimal', 'bold'].includes(raw.fontStyle)
        ? raw.fontStyle
        : template.defaultFontStyle,
    heroHeadline: String(raw?.heroHeadline || template.defaultHeroHeadline).trim(),
    heroSubheadline: String(raw?.heroSubheadline || template.defaultHeroSubheadline).trim(),
    heroCtaLabel: String(raw?.heroCtaLabel || template.defaultCtaLabel).trim(),
    announcementText: String(raw?.announcementText || '').trim(),
    promoCode: String(raw?.promoCode || '').trim().toUpperCase(),
    discountPercent:
      typeof raw?.discountPercent === 'number' && raw.discountPercent > 0 && raw.discountPercent <= 90
        ? Math.round(raw.discountPercent)
        : undefined,
    instagramHandle: String(raw?.instagramHandle || '').trim(),
    tiktokHandle: String(raw?.tiktokHandle || '').trim(),
    websiteUrl: sanitizeStorefrontUrl(raw?.websiteUrl),
    sections: {
      newArrivals: sectionsRaw ? Boolean(sectionsRaw.newArrivals) : DEFAULT_STOREFRONT_SECTIONS.newArrivals,
      bestSellers: sectionsRaw ? Boolean(sectionsRaw.bestSellers) : DEFAULT_STOREFRONT_SECTIONS.bestSellers,
      seasonal: sectionsRaw ? Boolean(sectionsRaw.seasonal) : DEFAULT_STOREFRONT_SECTIONS.seasonal,
      clearOut: sectionsRaw ? Boolean(sectionsRaw.clearOut) : DEFAULT_STOREFRONT_SECTIONS.clearOut,
    },
    sectionImages: {
      newArrivals: sanitizeStorefrontUrl(raw?.sectionImages?.newArrivals),
      bestSellers: sanitizeStorefrontUrl(raw?.sectionImages?.bestSellers),
      seasonal: sanitizeStorefrontUrl(raw?.sectionImages?.seasonal),
      clearOut: sanitizeStorefrontUrl(raw?.sectionImages?.clearOut),
    },
    vacationMode: Boolean(raw?.vacationMode),
    vacationReturnDate: String(raw?.vacationReturnDate || '').trim(),
    updatedAt: raw?.updatedAt,
  };
}

export function getStorefrontFontClasses(fontStyle?: StorefrontConfig['fontStyle']): {
  display: string;
  body: string;
} {
  switch (fontStyle) {
    case 'luxury':
      return { display: 'font-serif tracking-tight', body: 'font-sans' };
    case 'editorial':
      return { display: 'font-serif tracking-tight', body: 'font-sans' };
    case 'street':
      return { display: 'font-sans font-black uppercase tracking-tighter', body: 'font-sans' };
    case 'bold':
      return { display: 'font-sans font-black tracking-tight', body: 'font-sans' };
    case 'minimal':
    default:
      return { display: 'font-sans font-semibold tracking-tight', body: 'font-sans' };
  }
}

export function getItemCollections(item: InventoryItem): StorefrontCollectionTag[] {
  const fromDirect = Array.isArray(item.collections) ? item.collections : [];
  const fromAttr = Array.isArray(item.attributes?.collections)
    ? (item.attributes?.collections as StorefrontCollectionTag[])
    : [];
  const combined = Array.from(new Set([...fromDirect, ...fromAttr])).filter((t) =>
    ['new_arrivals', 'best_sellers', 'seasonal', 'clear_out'].includes(t)
  ) as StorefrontCollectionTag[];
  return combined;
}

export function getItemsForCollection(
  items: InventoryItem[],
  tag: StorefrontCollectionTag
): InventoryItem[] {
  const tagged = items.filter((item) => getItemCollections(item).includes(tag));
  if (tagged.length > 0) return tagged;
  // Smart organic fallback using real seller inventory (no fake/mock items)
  if (tag === 'new_arrivals') return items.slice(0, 8);
  if (tag === 'best_sellers') {
    return [...items].sort((a, b) => (b.price || 0) - (a.price || 0)).slice(0, 8);
  }
  if (tag === 'clear_out') {
    const clearout = items.filter(
      (i) =>
        i.macroCategory === 'clearout' ||
        /clear|sale|archive|deal/i.test(`${i.category} ${i.subcategory || ''} ${i.title}`)
    );
    return clearout;
  }
  if (tag === 'seasonal') {
    return items.slice(0, 6);
  }
  return [];
}
