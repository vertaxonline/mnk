import {
  computeCenteredCropForPreset,
  createCarouselBlock,
  createDefaultBlock,
  estimateBlockHeightPx,
  type CarouselAspect,
  type CarouselSlideItem,
  type CropPreset,
  type MobileImageBlock,
  type MobilePageConfig,
  type MotionPreset,
  type ShadowPreset,
} from './pageCanvasUtils';

export interface TemplateInputImage {
  id?: string;
  sourceName: string;
  sourceFolder: string;
  sourceProvider: MobileImageBlock['sourceProvider'];
  srcUrl: string;
  fallbackUrl?: string;
  naturalWidth?: number;
  naturalHeight?: number;
}

export type TemplateCategory = 'full' | 'half';

export type PageTemplateId =
  // 12 Full Page Templates
  | 'hero-swipe'
  | 'bento-showcase'
  | 'editorial-lookbook'
  | 'storefront-catalog'
  | 'magazine-spread'
  | 'dark-luxury-drop'
  | 'dual-swipe'
  | 'circle-stories-grid'
  | 'triple-showcase'
  | 'diagonal-stagger'
  | 'swipe-strip'
  | 'product-grid-2'
  // 24 Half / Section Templates ("half kaam ke liye")
  | 'half-hero-banner'
  | 'half-bento-1plus2'
  | 'half-bento-2plus1'
  | 'half-3col-row'
  | 'half-4col-circles'
  | 'half-2col-pair'
  | 'half-swipe-row'
  | 'half-overlap-collage'
  | 'half-framed-trio'
  | 'half-4grid-quad'
  | 'half-center-spotlight'
  | 'half-split-showcase'
  | 'half-filmstrip-5'
  | 'half-circle-plus-banner'
  | 'half-staircase-3'
  | 'half-arched-trio'
  | 'half-mosaic-1plus4'
  | 'half-dark-banner-swipe'
  | 'half-scrapbook-stack'
  | 'half-panoramic-strip'
  | 'half-product-cards-2'
  | 'half-6pack-mini'
  | 'half-diamond-cascade'
  | 'half-duo-overlap-reverse'
  // 10 High-Level Motion & Interactive Templates (5 Full + 5 Half)
  | 'motion-kinetic-runway'
  | 'motion-floating-editorial'
  | 'motion-dark-cyber-drop'
  | 'motion-story-orbit'
  | 'motion-glass-lookbook'
  | 'half-motion-marquee'
  | 'half-motion-kenburns-hero'
  | 'half-motion-floating-trio'
  | 'half-motion-orbit-banner'
  | 'half-motion-reveal-bento'
  // 8 Ultra-High-Level Flagship Editions
  | 'ultra-atelier-editorial'
  | 'ultra-noir-flagship'
  | 'ultra-bento-architect'
  | 'ultra-runway-kinetic'
  | 'ultra-polaroid-scrapbook'
  | 'ultra-boutique-storefront'
  | 'ultra-blush-bloom'
  | 'ultra-emerald-gallery';

export interface PageTemplateDefinition {
  id: PageTemplateId;
  category: TemplateCategory;
  hasMotion?: boolean;
  name: string;
  subtitle: string;
  badge: string;
  minImages: number;
  recommendedImages: number;
}

export const PAGE_TEMPLATES: PageTemplateDefinition[] = [
  // ================= ULTRA FLAGSHIP EDITIONS (8) =================
  {
    id: 'ultra-atelier-editorial',
    category: 'full',
    hasMotion: true,
    name: 'Vogue Atelier Ivory',
    subtitle: 'Warm ivory #faf7f2 luxury cover with tilted overlapping inset, story orbs, auto runway & matte gallery.',
    badge: 'Flagship',
    minImages: 1,
    recommendedImages: 8,
  },
  {
    id: 'ultra-noir-flagship',
    category: 'full',
    hasMotion: true,
    name: 'Obsidian Cyber Noir',
    subtitle: 'Midnight #090d16 glowing drop hero, neon-rimmed 1+2 bento, auto-glide cinema & full grid.',
    badge: 'Noir Pro',
    minImages: 1,
    recommendedImages: 8,
  },
  {
    id: 'ultra-bento-architect',
    category: 'full',
    hasMotion: true,
    name: 'Swiss Architectural Bento',
    subtitle: 'Frosted slate #f1f5f9 studio mosaic with dual alternating 1+2 / 2+1 bentos, pill capsules & grid.',
    badge: 'Architect',
    minImages: 1,
    recommendedImages: 9,
  },
  {
    id: 'ultra-runway-kinetic',
    category: 'full',
    hasMotion: true,
    name: 'Kinetic Fashion Runway',
    subtitle: 'Floating 5-orb orbit header, dual badge overlap hero, 60fps auto runway & staggered editorial.',
    badge: 'Runway 60fps',
    minImages: 1,
    recommendedImages: 8,
  },
  {
    id: 'ultra-polaroid-scrapbook',
    category: 'full',
    hasMotion: true,
    name: 'Museum Polaroid Collage',
    subtitle: 'Warm parchment #fff7ed tactile overlapping Polaroids with tilt-sway motion, banner & diamond waterfall.',
    badge: 'Collage Pro',
    minImages: 1,
    recommendedImages: 8,
  },
  {
    id: 'ultra-boutique-storefront',
    category: 'full',
    hasMotion: true,
    name: 'Flagship Storefront Drop',
    subtitle: 'Overlay promo banner with punch-out circular category orbs, shoppable split cards & full product grid.',
    badge: 'Commerce Pro',
    minImages: 1,
    recommendedImages: 8,
  },
  {
    id: 'ultra-blush-bloom',
    category: 'full',
    hasMotion: true,
    name: 'Couture Rose Archway',
    subtitle: 'Soft silk-rose #fff1f2 arched triptych hero, reverse split spotlight, 1+4 mosaic & auto carousel.',
    badge: 'Boutique Silk',
    minImages: 1,
    recommendedImages: 8,
  },
  {
    id: 'ultra-emerald-gallery',
    category: 'full',
    hasMotion: true,
    name: 'Royal Emerald Exhibition',
    subtitle: 'Deep forest #061a14 velvet museum exhibition with 1+4 spotlight, panoramic filmstrip & tall gallery.',
    badge: 'Royal Velvet',
    minImages: 1,
    recommendedImages: 8,
  },

  // ================= FULL PAGE TEMPLATES (12) =================
  {
    id: 'hero-swipe',
    category: 'full',
    name: 'Hero + Swipe Strip',
    subtitle: 'Widescreen 16:9 hero banner followed by a left-right scrollable product shelf.',
    badge: 'Popular',
    minImages: 2,
    recommendedImages: 6,
  },
  {
    id: 'bento-showcase',
    category: 'full',
    name: 'Asymmetric Bento Grid',
    subtitle: 'High-craft 1+2 architectural bento top paired with a crisp multi-card strip.',
    badge: 'Pro Bento',
    minImages: 3,
    recommendedImages: 6,
  },
  {
    id: 'editorial-lookbook',
    category: 'full',
    name: 'Luxury Lookbook',
    subtitle: 'Magazine-grade 4:5 portrait cover, gallery frames, wide spotlight & closing strip.',
    badge: 'Luxury',
    minImages: 3,
    recommendedImages: 6,
  },
  {
    id: 'storefront-catalog',
    category: 'full',
    name: 'Storefront Flagship',
    subtitle: 'Campaign banner, 4 circular category highlights & crisp uniform product catalog.',
    badge: 'Storefront',
    minImages: 4,
    recommendedImages: 8,
  },
  {
    id: 'magazine-spread',
    category: 'full',
    name: 'Polaroid Editorial',
    subtitle: 'White gallery-matted hero + subtly angled collage cards for high-touch storytelling.',
    badge: 'Editorial',
    minImages: 3,
    recommendedImages: 5,
  },
  {
    id: 'dark-luxury-drop',
    category: 'full',
    name: 'Obsidian Dark Drop',
    subtitle: 'Deep midnight #0f172a showcase with elevated dark frames, ideal for luxury drops.',
    badge: 'Dark Mode',
    minImages: 3,
    recommendedImages: 6,
  },
  {
    id: 'dual-swipe',
    category: 'full',
    name: 'Dual Category Swipe',
    subtitle: 'Hero banner plus two independent horizontal swipe carousels stacked cleanly.',
    badge: 'Multi-Row',
    minImages: 3,
    recommendedImages: 7,
  },
  {
    id: 'circle-stories-grid',
    category: 'full',
    name: 'Stories Row + Grid',
    subtitle: 'Circular story highlights bar at top, spotlight promo & 2-col product showcase.',
    badge: 'Social Shop',
    minImages: 4,
    recommendedImages: 7,
  },
  {
    id: 'triple-showcase',
    category: 'full',
    name: '3-Column Boutique',
    subtitle: '16:9 campaign banner over neat 3-across square tiles (expands to 4-col on desktop).',
    badge: '3-Col Grid',
    minImages: 3,
    recommendedImages: 7,
  },
  {
    id: 'diagonal-stagger',
    category: 'full',
    name: 'Staggered Masonry',
    subtitle: 'Dynamic offset editorial cards with alternating tall & square proportions.',
    badge: 'Masonry',
    minImages: 3,
    recommendedImages: 6,
  },
  {
    id: 'swipe-strip',
    category: 'full',
    name: 'Full Swipe Gallery',
    subtitle: 'Oversized 4:5 edge-to-edge swipe carousel — ideal for multi-angle shoots.',
    badge: 'Swipe',
    minImages: 2,
    recommendedImages: 5,
  },
  {
    id: 'product-grid-2',
    category: 'full',
    name: 'Clean 2-Col Catalog',
    subtitle: 'Uniform 4:5 boutique product grid (2-col on mobile, auto 4-col on desktop).',
    badge: 'Grid',
    minImages: 2,
    recommendedImages: 6,
  },

  // ================= HALF / SECTION TEMPLATES (10) =================
  {
    id: 'half-hero-banner',
    category: 'half',
    name: 'Widescreen Banner Strip',
    subtitle: 'Drop-in 16:9 promo banner (or 2-up split banners if 2 images selected).',
    badge: '1–2 Imgs',
    minImages: 1,
    recommendedImages: 1,
  },
  {
    id: 'half-bento-1plus2',
    category: 'half',
    name: '1+2 Asymmetric Bento',
    subtitle: '1 large tall feature card on left + 2 stacked landscape cards on right.',
    badge: '3 Imgs',
    minImages: 2,
    recommendedImages: 3,
  },
  {
    id: 'half-bento-2plus1',
    category: 'half',
    name: '2+1 Reverse Bento',
    subtitle: '2 stacked cards on left + 1 large tall feature showcase on right.',
    badge: '3 Imgs',
    minImages: 2,
    recommendedImages: 3,
  },
  {
    id: 'half-3col-row',
    category: 'half',
    name: '3-Column Square Row',
    subtitle: 'Exact 3 equal 1:1 product cards cleanly aligned side-by-side in one row.',
    badge: '3 Imgs',
    minImages: 3,
    recommendedImages: 3,
  },
  {
    id: 'half-4col-circles',
    category: 'half',
    name: '4-Circle Category Row',
    subtitle: '4 circular avatar/category highlights cleanly spaced across a single row.',
    badge: '4 Imgs',
    minImages: 2,
    recommendedImages: 4,
  },
  {
    id: 'half-2col-pair',
    category: 'half',
    name: '2-Card Spotlight Pair',
    subtitle: 'Paired 4:5 portrait cards side-by-side with crisp balanced alignment.',
    badge: '2 Imgs',
    minImages: 2,
    recommendedImages: 2,
  },
  {
    id: 'half-swipe-row',
    category: 'half',
    name: 'Mini Left-Right Swipe',
    subtitle: 'Insert a horizontal scrollable product carousel anywhere on your page.',
    badge: '2–8 Imgs',
    minImages: 2,
    recommendedImages: 5,
  },
  {
    id: 'half-overlap-collage',
    category: 'half',
    name: 'Hero + Floating Inset',
    subtitle: 'Wide backdrop image with a crisp white-framed overlapping inset card.',
    badge: '2 Imgs',
    minImages: 2,
    recommendedImages: 2,
  },
  {
    id: 'half-framed-trio',
    category: 'half',
    name: 'Polaroid Gallery Trio',
    subtitle: '3 matted white-frame tilted cards for featured outfits or gift moments.',
    badge: '3 Imgs',
    minImages: 3,
    recommendedImages: 3,
  },
  {
    id: 'half-4grid-quad',
    category: 'half',
    name: '2×2 Mini Showcase Quad',
    subtitle: 'Compact 2×2 square grid on mobile that expands into a sleek 4×1 strip on desktop.',
    badge: '4 Imgs',
    minImages: 4,
    recommendedImages: 4,
  },
  {
    id: 'half-center-spotlight',
    category: 'half',
    name: 'Center Hero Triptych',
    subtitle: 'Focal centerpiece flanked by two tall side showcase cards for flagship campaigns.',
    badge: '3 Imgs',
    minImages: 3,
    recommendedImages: 3,
  },
  {
    id: 'half-split-showcase',
    category: 'half',
    name: '50/50 Editorial Split',
    subtitle: 'Gallery-matted left card paired with an offset shoppable right feature card.',
    badge: '2 Imgs',
    minImages: 2,
    recommendedImages: 2,
  },
  {
    id: 'half-filmstrip-5',
    category: 'half',
    name: '5-Frame Cinema Filmstrip',
    subtitle: 'Sleek dark-framed 5-across contact sheet (desktop) & smooth dark swipe strip (mobile).',
    badge: '5 Imgs',
    minImages: 3,
    recommendedImages: 5,
  },
  {
    id: 'half-circle-plus-banner',
    category: 'half',
    name: 'Banner + Floating Circles',
    subtitle: 'Wide 16:9 hero with 3 circular white-ringed highlight badges overlapping its edge.',
    badge: '4 Imgs',
    minImages: 3,
    recommendedImages: 4,
  },
  {
    id: 'half-staircase-3',
    category: 'half',
    name: 'Diagonal Staircase Trio',
    subtitle: '3 crisp 4:5 cards stepping gracefully downward left-to-right for dynamic motion.',
    badge: '3 Imgs',
    minImages: 3,
    recommendedImages: 3,
  },
  {
    id: 'half-arched-trio',
    category: 'half',
    name: 'Capsule Pill Gallery Trio',
    subtitle: 'Tall vertical 4:5 pill-rounded silhouette cards crafted for luxury gifts & fashion.',
    badge: '3 Imgs',
    minImages: 3,
    recommendedImages: 3,
  },
  {
    id: 'half-mosaic-1plus4',
    category: 'half',
    name: '1 Large + 2×2 Mini Mosaic',
    subtitle: 'Pixel-matched flagship square on left paired with a neat 4-tile detail grid on right.',
    badge: '5 Imgs',
    minImages: 4,
    recommendedImages: 5,
  },
  {
    id: 'half-dark-banner-swipe',
    category: 'half',
    name: 'Obsidian Dark Spotlight',
    subtitle: 'Midnight slate-framed 16:9 drop banner paired with a dark scrollable product shelf.',
    badge: 'Dark Accent',
    minImages: 3,
    recommendedImages: 5,
  },
  {
    id: 'half-scrapbook-stack',
    category: 'half',
    name: 'Tilted Scrapbook Collage',
    subtitle: '3 overlapping gallery-matted frames tilted at editorial angles with deep shadows.',
    badge: 'Layered 3',
    minImages: 3,
    recommendedImages: 3,
  },
  {
    id: 'half-panoramic-strip',
    category: 'half',
    name: 'Cinema 16:9 Swipe Shelf',
    subtitle: 'Widescreen landscape swipeable carousel ideal for hampers, banners & lookbooks.',
    badge: 'Wide Swipe',
    minImages: 2,
    recommendedImages: 4,
  },
  {
    id: 'half-product-cards-2',
    category: 'half',
    name: 'Shoppable Duo With Labels',
    subtitle: '2 crisp white-framed product cards complete with auto titles & Shop Now buttons.',
    badge: 'Shop Duo',
    minImages: 2,
    recommendedImages: 2,
  },
  {
    id: 'half-6pack-mini',
    category: 'half',
    name: '6-Tile Mini Lookbook',
    subtitle: 'Tightly aligned 3×2 tile mosaic on mobile expanding into a crisp 6×1 row on desktop.',
    badge: '6 Imgs',
    minImages: 4,
    recommendedImages: 6,
  },
  {
    id: 'half-diamond-cascade',
    category: 'half',
    name: 'Offset Editorial Cascade',
    subtitle: '4 alternating tall and wide cards in a staggered editorial flow without boxy edges.',
    badge: '4 Imgs',
    minImages: 4,
    recommendedImages: 4,
  },
  {
    id: 'half-duo-overlap-reverse',
    category: 'half',
    name: 'Dual Floating Badge Hero',
    subtitle: 'Widescreen spotlight backdrop accented with two floating white-matted corner badges.',
    badge: '3 Imgs',
    minImages: 3,
    recommendedImages: 3,
  },

  // ================= HIGH-LEVEL MOTION FULL PAGES (5) =================
  {
    id: 'motion-kinetic-runway',
    category: 'full',
    hasMotion: true,
    name: 'Kinetic Runway Showcase',
    subtitle: 'Cinematic Ken Burns hero with shimmer sweep, auto-gliding marquee strip & floating duo.',
    badge: 'Motion Pro',
    minImages: 3,
    recommendedImages: 7,
  },
  {
    id: 'motion-floating-editorial',
    category: 'full',
    hasMotion: true,
    name: 'Floating Parallax Atelier',
    subtitle: 'Gallery-matted editorial with gentle levitating cards, swaying polaroids & hover-lift catalog.',
    badge: 'Parallax',
    minImages: 4,
    recommendedImages: 6,
  },
  {
    id: 'motion-dark-cyber-drop',
    category: 'full',
    hasMotion: true,
    name: 'Obsidian Kinetic Drop',
    subtitle: 'Midnight #0f172a drop with pulsing hero glow, auto-scrolling showcase & hover-lift grid.',
    badge: 'Dark Motion',
    minImages: 3,
    recommendedImages: 6,
  },
  {
    id: 'motion-story-orbit',
    category: 'full',
    hasMotion: true,
    name: 'Interactive Story Orbit',
    subtitle: 'Breathing circular category orbs, shimmering campaign hero & dual auto-glide shelves.',
    badge: 'Interactive',
    minImages: 4,
    recommendedImages: 8,
  },
  {
    id: 'motion-glass-lookbook',
    category: 'full',
    hasMotion: true,
    name: 'Atelier Motion Magazine',
    subtitle: 'Asymmetric 1+2 animated bento, swaying gallery trio & smooth fade-up reveal strip.',
    badge: 'Editorial',
    minImages: 4,
    recommendedImages: 6,
  },

  // ================= HIGH-LEVEL MOTION HALF SECTIONS (5) =================
  {
    id: 'half-motion-marquee',
    category: 'half',
    hasMotion: true,
    name: 'Auto-Gliding Runway Strip',
    subtitle: 'Smooth continuous horizontal auto-scrolling carousel that pauses automatically on hover.',
    badge: 'Auto-Glide',
    minImages: 3,
    recommendedImages: 6,
  },
  {
    id: 'half-motion-kenburns-hero',
    category: 'half',
    hasMotion: true,
    name: 'Ken Burns + Shimmer Hero',
    subtitle: 'Widescreen 16:9 hero with luxury diagonal light-sheen sweep & slow cinematic zoom.',
    badge: 'Cinema Hero',
    minImages: 1,
    recommendedImages: 2,
  },
  {
    id: 'half-motion-floating-trio',
    category: 'half',
    hasMotion: true,
    name: 'Levitating Cascade Trio',
    subtitle: '3 white-matted cards with alternating vertical levitation & gentle editorial hover lift.',
    badge: '3D Float',
    minImages: 3,
    recommendedImages: 3,
  },
  {
    id: 'half-motion-orbit-banner',
    category: 'half',
    hasMotion: true,
    name: 'Spotlight + Floating Orbs',
    subtitle: 'Ken Burns hero anchored with 3 breathing circular highlights overlapping its lower edge.',
    badge: 'Orbit Badges',
    minImages: 3,
    recommendedImages: 4,
  },
  {
    id: 'half-motion-reveal-bento',
    category: 'half',
    hasMotion: true,
    name: 'Kinetic 1+2 Reveal Bento',
    subtitle: 'Architectural 1+2 bento pairing a shimmering hero showcase with staggered reveal sub-cards.',
    badge: 'Kinetic Bento',
    minImages: 3,
    recommendedImages: 3,
  },
];

function cyclePick(images: TemplateInputImage[], idx: number): TemplateInputImage {
  return images[idx % images.length];
}

function formatFriendlyCaption(sourceName: string): string {
  const withoutExt = sourceName.replace(/\.[a-z0-9]{2,5}$/i, '');
  const clean = withoutExt
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return 'Featured Item';
  return clean.replace(/\b\w/g, (ch) => ch.toUpperCase()).slice(0, 28);
}

function toCarouselSlide(img: TemplateInputImage, idx: number, withCaption = false): CarouselSlideItem {
  return {
    id: `slide-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    sourceName: img.sourceName,
    sourceFolder: img.sourceFolder,
    sourceProvider: img.sourceProvider,
    srcUrl: img.srcUrl,
    fallbackUrl: img.fallbackUrl,
    naturalWidth: img.naturalWidth || 1000,
    naturalHeight: img.naturalHeight || 1000,
    ...(withCaption ? { captionTitle: formatFriendlyCaption(img.sourceName) } : {}),
  };
}

interface CardBuildOpts {
  widthPercent: number;
  xPercent: number;
  yPx: number;
  zIndex: number;
  cropPreset?: CropPreset;
  borderRadius?: number;
  padding?: number;
  frameBg?: string;
  shadow?: ShadowPreset;
  canvasRotation?: number;
  showCaption?: boolean;
  captionTitle?: string;
  captionSubtitle?: string;
  ctaLabel?: string;
  captionStyle?: 'below' | 'overlay';
  captionBadge?: string;
  motionPreset?: MotionPreset;
  motionDelayMs?: number;
}

function makeCardBlock(img: TemplateInputImage, opts: CardBuildOpts): MobileImageBlock {
  const natW = img.naturalWidth && img.naturalWidth > 0 ? img.naturalWidth : 1000;
  const natH = img.naturalHeight && img.naturalHeight > 0 ? img.naturalHeight : 1000;
  const preset = opts.cropPreset ?? 'original';
  const blk = createDefaultBlock({
    sourceName: img.sourceName,
    sourceFolder: img.sourceFolder,
    sourceProvider: img.sourceProvider,
    srcUrl: img.srcUrl,
    fallbackUrl: img.fallbackUrl,
    naturalWidth: natW,
    naturalHeight: natH,
  });

  const computedCrop =
    preset !== 'original' && preset !== 'free'
      ? computeCenteredCropForPreset(preset, natW, natH, 0)
      : blk.crop;

  return {
    ...blk,
    cropPreset: preset,
    crop: computedCrop,
    fitMode: preset === 'original' ? 'contain' : 'cover',
    widthPercent: Number(opts.widthPercent.toFixed(2)),
    xPercent: Number(opts.xPercent.toFixed(2)),
    yPx: Math.round(opts.yPx),
    zIndex: opts.zIndex,
    borderRadius: opts.borderRadius ?? 12,
    padding: opts.padding ?? 0,
    frameBg: opts.frameBg ?? 'transparent',
    shadow: opts.shadow ?? 'soft',
    canvasRotation: opts.canvasRotation ?? 0,
    showCaption: opts.showCaption ?? false,
    captionTitle: opts.captionTitle ?? '',
    captionSubtitle: opts.captionSubtitle ?? '',
    ctaLabel: opts.ctaLabel ?? '',
    captionStyle: opts.captionStyle,
    captionBadge: opts.captionBadge,
    motionPreset: opts.motionPreset,
    motionDelayMs: opts.motionDelayMs,
  };
}

function buildMultiColRows(
  items: TemplateInputImage[],
  cols: number,
  startY: number,
  startZ: number,
  cfg: MobilePageConfig,
  style: {
    cropPreset?: CropPreset;
    borderRadius?: number;
    padding?: number;
    frameBg?: string;
    shadow?: ShadowPreset;
    showCaption?: boolean;
    motionPreset?: MotionPreset;
    staggerMs?: number;
  } = {}
): { blocks: MobileImageBlock[]; nextY: number; nextZ: number } {
  const padPct = Number(((cfg.pagePadding / cfg.deviceWidth) * 100).toFixed(2));
  const gapPct = Number(((cfg.blockGap / cfg.deviceWidth) * 100).toFixed(2));
  const usablePct = Math.max(40, 100 - padPct * 2);
  const safeCols = Math.max(1, cols);
  const cellW = Number(((usablePct - gapPct * (safeCols - 1)) / safeCols).toFixed(2));

  const blocks: MobileImageBlock[] = [];
  let cursorY = startY;
  let z = startZ;

  for (let i = 0; i < items.length; i += safeCols) {
    const rowItems = items.slice(i, i + safeCols);
    const count = rowItems.length;
    const rowCellW =
      count === 1 && safeCols <= 2
        ? Number(usablePct.toFixed(2))
        : count < safeCols
          ? Number(((usablePct - gapPct * (count - 1)) / count).toFixed(2))
          : cellW;

    let rowMaxH = 0;
    rowItems.forEach((img, colIdx) => {
      const xPct = Number((padPct + colIdx * (rowCellW + gapPct)).toFixed(2));
      const idxOrder = i + colIdx;
      const blk = makeCardBlock(img, {
        widthPercent: rowCellW,
        xPercent: xPct,
        yPx: cursorY,
        zIndex: z++,
        cropPreset: style.cropPreset ?? '4:5',
        borderRadius: style.borderRadius ?? 12,
        padding: style.padding ?? 0,
        frameBg: style.frameBg ?? 'transparent',
        shadow: style.shadow ?? 'soft',
        showCaption: style.showCaption,
        captionTitle: style.showCaption ? formatFriendlyCaption(img.sourceName) : '',
        motionPreset: style.motionPreset,
        motionDelayMs: style.staggerMs ? idxOrder * style.staggerMs : undefined,
      });
      const h = estimateBlockHeightPx(blk, cfg.deviceWidth);
      if (h > rowMaxH) rowMaxH = h;
      blocks.push(blk);
    });

    cursorY += rowMaxH + cfg.blockGap;
  }

  return { blocks, nextY: cursorY, nextZ: z };
}

function buildBentoOnePlusTwo(
  images: TemplateInputImage[],
  reverse: boolean,
  startY: number,
  startZ: number,
  cfg: MobilePageConfig,
  darkStyle = false
): { blocks: MobileImageBlock[]; nextY: number; nextZ: number } {
  const padPct = Number(((cfg.pagePadding / cfg.deviceWidth) * 100).toFixed(2));
  const gapPct = Number(((cfg.blockGap / cfg.deviceWidth) * 100).toFixed(2));
  const usablePct = Math.max(40, 100 - padPct * 2);

  // Split usable width into ~59% big side + ~41% stacked side
  const bigPct = Number(((usablePct - gapPct) * 0.585).toFixed(2));
  const smallPct = Number((usablePct - gapPct - bigPct).toFixed(2));

  const bigX = reverse ? Number((padPct + smallPct + gapPct).toFixed(2)) : padPct;
  const smallX = reverse ? padPct : Number((padPct + bigPct + gapPct).toFixed(2));

  const imgBig = cyclePick(images, 0);
  const imgTop = cyclePick(images, 1);
  const imgBot = cyclePick(images, 2);

  const frameBg = darkStyle ? '#1e293b' : 'transparent';
  const shadow: ShadowPreset = darkStyle ? 'elevated' : 'soft';

  // Left big 4:5 matches 2 stacked 4:3/1:1 cards on the right cleanly
  const bigBlk = makeCardBlock(imgBig, {
    widthPercent: bigPct,
    xPercent: bigX,
    yPx: startY,
    zIndex: startZ,
    cropPreset: '4:5',
    borderRadius: 14,
    frameBg,
    shadow,
  });

  const smallTopBlk = makeCardBlock(imgTop, {
    widthPercent: smallPct,
    xPercent: smallX,
    yPx: startY,
    zIndex: startZ + 1,
    cropPreset: '16:9',
    borderRadius: 12,
    frameBg,
    shadow,
  });

  const topH = estimateBlockHeightPx(smallTopBlk, cfg.deviceWidth);
  const smallBotBlk = makeCardBlock(imgBot, {
    widthPercent: smallPct,
    xPercent: smallX,
    yPx: startY + topH + cfg.blockGap,
    zIndex: startZ + 2,
    cropPreset: '16:9',
    borderRadius: 12,
    frameBg,
    shadow,
  });

  const bigH = estimateBlockHeightPx(bigBlk, cfg.deviceWidth);
  const stackBottom = smallBotBlk.yPx + estimateBlockHeightPx(smallBotBlk, cfg.deviceWidth);
  const sectionBottom = Math.max(startY + bigH, stackBottom);

  return {
    blocks: [bigBlk, smallTopBlk, smallBotBlk],
    nextY: sectionBottom + cfg.blockGap,
    nextZ: startZ + 3,
  };
}

function makeStripBlock(params: {
  images: TemplateInputImage[];
  title: string;
  cfg: MobilePageConfig;
  yPx: number;
  zIndex: number;
  mobileCardWidthPct?: number;
  aspect?: CarouselAspect;
  borderRadius?: number;
  frameBg?: string;
  showTitle?: boolean;
  autoPlay?: boolean;
  withSlideCaptions?: boolean;
  motionPreset?: MotionPreset;
}): MobileImageBlock {
  const { images, title, cfg, yPx, zIndex } = params;
  const padPct = Number(((cfg.pagePadding / cfg.deviceWidth) * 100).toFixed(2));
  const usablePct = Number(Math.max(45, 100 - padPct * 2).toFixed(2));
  const isDesktop = cfg.deviceWidth >= 768;
  const desktopCardPct = Math.max(
    18,
    Math.min(34, Math.round((params.mobileCardWidthPct ?? 46) * 0.5))
  );

  const strip = createCarouselBlock({
    slides: images.map((img, i) => toCarouselSlide(img, i, Boolean(params.withSlideCaptions))),
    title,
    widthPercent: usablePct,
    xPercent: padPct,
    yPx,
    zIndex,
    cardWidthPct: isDesktop ? desktopCardPct : params.mobileCardWidthPct ?? 46,
    gapPx: Math.max(8, cfg.blockGap),
    aspectRatio: params.aspect ?? '4:5',
  });
  strip.borderRadius = params.borderRadius ?? 12;
  strip.frameBg = params.frameBg ?? 'transparent';
  strip.showCaption = params.showTitle ?? true;
  strip.carouselAutoPlay = params.autoPlay;
  strip.motionPreset = params.motionPreset;
  return strip;
}

function buildSectionForConfig(
  templateId: PageTemplateId,
  images: TemplateInputImage[],
  cfg: MobilePageConfig
): MobileImageBlock[] {
  const isDesktop = cfg.deviceWidth >= 768;
  const padPct = Number(((cfg.pagePadding / cfg.deviceWidth) * 100).toFixed(2));
  const gapPct = Number(((cfg.blockGap / cfg.deviceWidth) * 100).toFixed(2));
  const usablePct = Number(Math.max(45, 100 - padPct * 2).toFixed(2));
  let cursorY = cfg.showHeaderBar ? 48 : cfg.pagePadding;
  const out: MobileImageBlock[] = [];

  switch (templateId) {
    // ------------------------------------------------------------------
    // FULL PAGE TEMPLATES
    // ------------------------------------------------------------------
    case 'swipe-strip': {
      const strip = makeStripBlock({
        images,
        title: 'Lookbook Swipe',
        cfg,
        yPx: cursorY,
        zIndex: 1,
        mobileCardWidthPct: images.length === 1 ? 88 : 68,
        aspect: '4:5',
        borderRadius: 16,
      });
      out.push(strip);
      break;
    }

    case 'hero-swipe': {
      const hero = makeCardBlock(images[0], {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: isDesktop ? '16:9' : '4:3',
        borderRadius: 16,
        shadow: 'soft',
      });
      out.push(hero);
      cursorY += estimateBlockHeightPx(hero, cfg.deviceWidth) + cfg.blockGap;

      const stripSource = images.length > 1 ? images.slice(1) : images;
      out.push(
        makeStripBlock({
          images: stripSource,
          title: 'Featured Collection',
          cfg,
          yPx: cursorY,
          zIndex: 2,
          mobileCardWidthPct: 45,
          aspect: '4:5',
          borderRadius: 12,
        })
      );
      break;
    }

    case 'bento-showcase': {
      const bento = buildBentoOnePlusTwo(images, false, cursorY, 1, cfg);
      out.push(...bento.blocks);
      cursorY = bento.nextY;
      let z = bento.nextZ;

      const rest = images.length > 3 ? images.slice(3) : images;
      if (isDesktop) {
        const { blocks, nextY } = buildMultiColRows(rest, 4, cursorY, z, cfg, {
          cropPreset: '1:1',
          borderRadius: 14,
        });
        out.push(...blocks);
        cursorY = nextY;
      } else {
        const { blocks, nextY } = buildMultiColRows(rest.slice(0, 3), 3, cursorY, z, cfg, {
          cropPreset: '1:1',
          borderRadius: 12,
        });
        out.push(...blocks);
        cursorY = nextY;
        if (rest.length > 3) {
          out.push(
            makeStripBlock({
              images: rest.slice(3),
              title: 'Curated Picks',
              cfg,
              yPx: cursorY,
              zIndex: z + blocks.length,
              mobileCardWidthPct: 46,
              aspect: '4:5',
            })
          );
        }
      }
      break;
    }

    case 'editorial-lookbook': {
      if (isDesktop && images.length >= 3) {
        // Desktop Split Editorial: tall 4:5 portrait left + 2-up gallery & spotlight right
        const leftW = Number(((usablePct - gapPct) * 0.48).toFixed(2));
        const rightW = Number((usablePct - gapPct - leftW).toFixed(2));
        const rightX = Number((padPct + leftW + gapPct).toFixed(2));

        const cover = makeCardBlock(images[0], {
          widthPercent: leftW,
          xPercent: padPct,
          yPx: cursorY,
          zIndex: 1,
          cropPreset: '4:5',
          borderRadius: 16,
          padding: 8,
          frameBg: '#ffffff',
          shadow: 'elevated',
        });
        const topRight = makeCardBlock(images[1], {
          widthPercent: rightW,
          xPercent: rightX,
          yPx: cursorY,
          zIndex: 2,
          cropPreset: '16:9',
          borderRadius: 14,
          shadow: 'soft',
        });
        const topRightH = estimateBlockHeightPx(topRight, cfg.deviceWidth);
        const subW = Number(((rightW - gapPct) / 2).toFixed(2));
        const sub1 = makeCardBlock(cyclePick(images, 2), {
          widthPercent: subW,
          xPercent: rightX,
          yPx: cursorY + topRightH + cfg.blockGap,
          zIndex: 3,
          cropPreset: '1:1',
          borderRadius: 12,
        });
        const sub2 = makeCardBlock(cyclePick(images, 3), {
          widthPercent: subW,
          xPercent: Number((rightX + subW + gapPct).toFixed(2)),
          yPx: cursorY + topRightH + cfg.blockGap,
          zIndex: 4,
          cropPreset: '1:1',
          borderRadius: 12,
        });

        out.push(cover, topRight, sub1, sub2);
        const splitBottom = Math.max(
          cursorY + estimateBlockHeightPx(cover, cfg.deviceWidth),
          sub1.yPx + estimateBlockHeightPx(sub1, cfg.deviceWidth)
        );
        cursorY = splitBottom + cfg.blockGap;

        if (images.length > 4) {
          out.push(
            makeStripBlock({
              images: images.slice(4),
              title: 'Season Archive',
              cfg,
              yPx: cursorY,
              zIndex: 5,
              aspect: '4:5',
            })
          );
        }
      } else {
        const cover = makeCardBlock(images[0], {
          widthPercent: usablePct,
          xPercent: padPct,
          yPx: cursorY,
          zIndex: 1,
          cropPreset: '4:5',
          borderRadius: 16,
          padding: 6,
          frameBg: '#ffffff',
          shadow: 'elevated',
        });
        out.push(cover);
        cursorY += estimateBlockHeightPx(cover, cfg.deviceWidth) + cfg.blockGap;

        if (images.length > 1) {
          const { blocks, nextY, nextZ } = buildMultiColRows(
            images.slice(1, 3),
            2,
            cursorY,
            2,
            cfg,
            { cropPreset: '4:5', borderRadius: 14, shadow: 'soft' }
          );
          out.push(...blocks);
          cursorY = nextY;

          if (images.length > 3) {
            out.push(
              makeStripBlock({
                images: images.slice(3),
                title: 'Editorial Picks',
                cfg,
                yPx: cursorY,
                zIndex: nextZ,
                mobileCardWidthPct: 48,
                aspect: '4:5',
              })
            );
          }
        }
      }
      break;
    }

    case 'storefront-catalog': {
      const hero = makeCardBlock(images[0], {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: '16:9',
        borderRadius: 16,
        shadow: 'soft',
      });
      out.push(hero);
      cursorY += estimateBlockHeightPx(hero, cfg.deviceWidth) + cfg.blockGap;
      let z = 2;

      const bubbleSource = images.slice(0, 4);
      const bubbleCols = isDesktop ? Math.min(6, Math.max(4, bubbleSource.length)) : 4;
      const circleW = isDesktop
        ? Math.min(12, Number(((usablePct - gapPct * (bubbleCols - 1)) / bubbleCols).toFixed(2)))
        : Number(((usablePct - gapPct * 3) / 4).toFixed(2));
      const totalCircleRowW = bubbleSource.length * circleW + (bubbleSource.length - 1) * gapPct;
      const circleStartX = isDesktop
        ? Number(((100 - totalCircleRowW) / 2).toFixed(2))
        : padPct;

      let circleMaxH = 0;
      bubbleSource.forEach((img, idx) => {
        const blk = makeCardBlock(img, {
          widthPercent: circleW,
          xPercent: Number((circleStartX + idx * (circleW + gapPct)).toFixed(2)),
          yPx: cursorY,
          zIndex: z++,
          cropPreset: '1:1',
          borderRadius: 999,
          padding: 2,
          frameBg: '#ffffff',
          shadow: 'border',
        });
        circleMaxH = Math.max(circleMaxH, estimateBlockHeightPx(blk, cfg.deviceWidth));
        out.push(blk);
      });
      cursorY += circleMaxH + cfg.blockGap;

      const catalogImgs = images.length > 1 ? images.slice(1) : images;
      const grid = buildMultiColRows(catalogImgs, isDesktop ? 4 : 2, cursorY, z, cfg, {
        cropPreset: '4:5',
        borderRadius: 12,
        shadow: 'soft',
      });
      out.push(...grid.blocks);
      break;
    }

    case 'magazine-spread': {
      const hero = makeCardBlock(images[0], {
        widthPercent: isDesktop ? Number((usablePct * 0.62).toFixed(2)) : usablePct,
        xPercent: isDesktop ? Number(((100 - usablePct * 0.62) / 2).toFixed(2)) : padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: '4:3',
        borderRadius: 10,
        padding: 8,
        frameBg: '#ffffff',
        shadow: 'elevated',
      });
      out.push(hero);
      cursorY += estimateBlockHeightPx(hero, cfg.deviceWidth) + cfg.blockGap + 4;
      let z = 2;

      const rest = images.length > 1 ? images.slice(1) : images;
      const cols = isDesktop ? Math.min(3, rest.length) : 2;
      const cellW = Number(((usablePct - gapPct * (cols - 1)) / cols).toFixed(2));
      const tilts = [-2, 2, -1, 1];
      for (let i = 0; i < rest.length; i += cols) {
        const slice = rest.slice(i, i + cols);
        let rowMaxH = 0;
        slice.forEach((img, cIdx) => {
          const blk = makeCardBlock(img, {
            widthPercent: cellW,
            xPercent: Number((padPct + cIdx * (cellW + gapPct)).toFixed(2)),
            yPx: cursorY + (cIdx % 2 === 1 ? 6 : 0),
            zIndex: z++,
            cropPreset: '4:5',
            borderRadius: 8,
            padding: 7,
            frameBg: '#ffffff',
            shadow: 'elevated',
            canvasRotation: tilts[(i + cIdx) % tilts.length],
          });
          rowMaxH = Math.max(rowMaxH, estimateBlockHeightPx(blk, cfg.deviceWidth) + 8);
          out.push(blk);
        });
        cursorY += rowMaxH + cfg.blockGap;
      }
      break;
    }

    case 'dark-luxury-drop': {
      const hero = makeCardBlock(images[0], {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: isDesktop ? '16:9' : '4:5',
        borderRadius: 16,
        padding: 4,
        frameBg: '#1e293b',
        shadow: 'elevated',
      });
      out.push(hero);
      cursorY += estimateBlockHeightPx(hero, cfg.deviceWidth) + cfg.blockGap;
      let z = 2;

      const rest = images.length > 1 ? images.slice(1) : images;
      const strip = makeStripBlock({
        images: rest,
        title: 'Limited Release',
        cfg,
        yPx: cursorY,
        zIndex: z++,
        mobileCardWidthPct: 48,
        aspect: '4:5',
        borderRadius: 14,
        frameBg: '#1e293b',
      });
      out.push(strip);
      cursorY += estimateBlockHeightPx(strip, cfg.deviceWidth) + cfg.blockGap;

      if (rest.length >= 2) {
        const grid = buildMultiColRows(rest.slice(0, isDesktop ? 4 : 2), isDesktop ? 4 : 2, cursorY, z, cfg, {
          cropPreset: '1:1',
          borderRadius: 14,
          padding: 4,
          frameBg: '#1e293b',
          shadow: 'elevated',
        });
        out.push(...grid.blocks);
      }
      break;
    }

    case 'dual-swipe': {
      const hero = makeCardBlock(images[0], {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: '16:9',
        borderRadius: 14,
        shadow: 'soft',
      });
      out.push(hero);
      cursorY += estimateBlockHeightPx(hero, cfg.deviceWidth) + cfg.blockGap;

      const remaining = images.length > 1 ? images.slice(1) : images;
      const mid = Math.max(1, Math.ceil(remaining.length / 2));
      const row1 = remaining.slice(0, mid);
      const row2 = remaining.slice(mid).length > 0 ? remaining.slice(mid) : remaining;

      const strip1 = makeStripBlock({
        images: row1,
        title: 'Trending Picks',
        cfg,
        yPx: cursorY,
        zIndex: 2,
        mobileCardWidthPct: 46,
        aspect: '4:5',
      });
      out.push(strip1);
      cursorY += estimateBlockHeightPx(strip1, cfg.deviceWidth) + cfg.blockGap;

      const strip2 = makeStripBlock({
        images: row2,
        title: 'More To Explore',
        cfg,
        yPx: cursorY,
        zIndex: 3,
        mobileCardWidthPct: 44,
        aspect: '4:3',
      });
      out.push(strip2);
      break;
    }

    case 'circle-stories-grid': {
      const stories = makeStripBlock({
        images: images.slice(0, 8),
        title: 'Highlights',
        cfg,
        yPx: cursorY,
        zIndex: 1,
        mobileCardWidthPct: 24,
        aspect: '1:1',
        borderRadius: 999,
        frameBg: '#ffffff',
      });
      out.push(stories);
      cursorY += estimateBlockHeightPx(stories, cfg.deviceWidth) + cfg.blockGap;

      const hero = makeCardBlock(images[0], {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 2,
        cropPreset: '16:9',
        borderRadius: 16,
      });
      out.push(hero);
      cursorY += estimateBlockHeightPx(hero, cfg.deviceWidth) + cfg.blockGap;

      const rest = images.length > 1 ? images.slice(1) : images;
      const grid = buildMultiColRows(rest, isDesktop ? 4 : 2, cursorY, 3, cfg, {
        cropPreset: '4:5',
        borderRadius: 12,
      });
      out.push(...grid.blocks);
      break;
    }

    case 'triple-showcase': {
      const hero = makeCardBlock(images[0], {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: '16:9',
        borderRadius: 14,
      });
      out.push(hero);
      cursorY += estimateBlockHeightPx(hero, cfg.deviceWidth) + cfg.blockGap;

      const rest = images.length > 1 ? images.slice(1) : images;
      const grid = buildMultiColRows(rest, isDesktop ? 4 : 3, cursorY, 2, cfg, {
        cropPreset: '1:1',
        borderRadius: 10,
      });
      out.push(...grid.blocks);
      break;
    }

    case 'diagonal-stagger': {
      const cols = isDesktop ? 3 : 2;
      const cellW = Number(((usablePct - gapPct * (cols - 1)) / cols).toFixed(2));
      const colHeights = new Array<number>(cols).fill(cursorY);

      images.forEach((img, idx) => {
        const colIdx = idx % cols;
        const offsetBoost = idx < cols && colIdx % 2 === 1 ? (isDesktop ? 28 : 18) : 0;
        const blk = makeCardBlock(img, {
          widthPercent: cellW,
          xPercent: Number((padPct + colIdx * (cellW + gapPct)).toFixed(2)),
          yPx: colHeights[colIdx] + offsetBoost,
          zIndex: idx + 1,
          cropPreset: idx % 2 === 0 ? '4:5' : '1:1',
          borderRadius: 14,
          shadow: 'soft',
        });
        out.push(blk);
        colHeights[colIdx] = blk.yPx + estimateBlockHeightPx(blk, cfg.deviceWidth) + cfg.blockGap;
      });
      break;
    }

    case 'product-grid-2': {
      const grid = buildMultiColRows(images, isDesktop ? 4 : 2, cursorY, 1, cfg, {
        cropPreset: '4:5',
        borderRadius: 12,
      });
      out.push(...grid.blocks);
      break;
    }

    // ------------------------------------------------------------------
    // HALF / SECTION TEMPLATES ("half kaam ke liye")
    // ------------------------------------------------------------------
    case 'half-hero-banner': {
      if (images.length >= 2) {
        const cols = 2;
        const w = Number(((usablePct - gapPct) / cols).toFixed(2));
        out.push(
          makeCardBlock(images[0], {
            widthPercent: w,
            xPercent: padPct,
            yPx: cursorY,
            zIndex: 1,
            cropPreset: '16:9',
            borderRadius: 14,
          }),
          makeCardBlock(images[1], {
            widthPercent: w,
            xPercent: Number((padPct + w + gapPct).toFixed(2)),
            yPx: cursorY,
            zIndex: 2,
            cropPreset: '16:9',
            borderRadius: 14,
          })
        );
      } else {
        out.push(
          makeCardBlock(images[0], {
            widthPercent: usablePct,
            xPercent: padPct,
            yPx: cursorY,
            zIndex: 1,
            cropPreset: '16:9',
            borderRadius: 14,
          })
        );
      }
      break;
    }

    case 'half-bento-1plus2': {
      const bento = buildBentoOnePlusTwo(images, false, cursorY, 1, cfg);
      out.push(...bento.blocks);
      break;
    }

    case 'half-bento-2plus1': {
      const bento = buildBentoOnePlusTwo(images, true, cursorY, 1, cfg);
      out.push(...bento.blocks);
      break;
    }

    case 'half-3col-row': {
      const rowImgs = [cyclePick(images, 0), cyclePick(images, 1), cyclePick(images, 2)];
      const row = buildMultiColRows(rowImgs, 3, cursorY, 1, cfg, {
        cropPreset: '1:1',
        borderRadius: 12,
      });
      out.push(...row.blocks);
      break;
    }

    case 'half-4col-circles': {
      const rowImgs = [
        cyclePick(images, 0),
        cyclePick(images, 1),
        cyclePick(images, 2),
        cyclePick(images, 3),
      ];
      const cellW = isDesktop
        ? Math.min(15, Number(((usablePct - gapPct * 3) / 4).toFixed(2)))
        : Number(((usablePct - gapPct * 3) / 4).toFixed(2));
      const totalW = cellW * 4 + gapPct * 3;
      const startX = isDesktop ? Number(((100 - totalW) / 2).toFixed(2)) : padPct;
      rowImgs.forEach((img, i) => {
        out.push(
          makeCardBlock(img, {
            widthPercent: cellW,
            xPercent: Number((startX + i * (cellW + gapPct)).toFixed(2)),
            yPx: cursorY,
            zIndex: i + 1,
            cropPreset: '1:1',
            borderRadius: 999,
            padding: 3,
            frameBg: '#ffffff',
            shadow: 'border',
          })
        );
      });
      break;
    }

    case 'half-2col-pair': {
      const pairImgs = [cyclePick(images, 0), cyclePick(images, 1)];
      const row = buildMultiColRows(pairImgs, 2, cursorY, 1, cfg, {
        cropPreset: '4:5',
        borderRadius: 14,
      });
      out.push(...row.blocks);
      break;
    }

    case 'half-swipe-row': {
      out.push(
        makeStripBlock({
          images,
          title: 'Collection Strip',
          cfg,
          yPx: cursorY,
          zIndex: 1,
          mobileCardWidthPct: 46,
          aspect: '4:5',
          borderRadius: 12,
          showTitle: false,
        })
      );
      break;
    }

    case 'half-overlap-collage': {
      const mainImg = cyclePick(images, 0);
      const insetImg = cyclePick(images, 1);

      const mainW = isDesktop ? Number((usablePct * 0.66).toFixed(2)) : Number((usablePct * 0.82).toFixed(2));
      const mainX = isDesktop ? Number((padPct + usablePct * 0.08).toFixed(2)) : padPct;
      const mainBlk = makeCardBlock(mainImg, {
        widthPercent: mainW,
        xPercent: mainX,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: '4:3',
        borderRadius: 16,
        shadow: 'soft',
      });
      const mainH = estimateBlockHeightPx(mainBlk, cfg.deviceWidth);

      const insetW = isDesktop ? Number((usablePct * 0.34).toFixed(2)) : Number((usablePct * 0.48).toFixed(2));
      const insetX = Number((100 - padPct - insetW).toFixed(2));
      const insetBlk = makeCardBlock(insetImg, {
        widthPercent: insetW,
        xPercent: insetX,
        yPx: cursorY + Math.round(mainH * 0.48),
        zIndex: 3,
        cropPreset: '1:1',
        borderRadius: 14,
        padding: 6,
        frameBg: '#ffffff',
        shadow: 'elevated',
      });
      out.push(mainBlk, insetBlk);
      break;
    }

    case 'half-framed-trio': {
      const rowImgs = [cyclePick(images, 0), cyclePick(images, 1), cyclePick(images, 2)];
      const cellW = Number(((usablePct - gapPct * 2) / 3).toFixed(2));
      const angles = [-2, 0, 2];
      rowImgs.forEach((img, i) => {
        out.push(
          makeCardBlock(img, {
            widthPercent: cellW,
            xPercent: Number((padPct + i * (cellW + gapPct)).toFixed(2)),
            yPx: cursorY + (i === 1 ? 0 : 8),
            zIndex: i === 1 ? 3 : i + 1,
            cropPreset: '4:5',
            borderRadius: 8,
            padding: 6,
            frameBg: '#ffffff',
            shadow: 'elevated',
            canvasRotation: angles[i],
          })
        );
      });
      break;
    }

    case 'half-4grid-quad': {
      const quadImgs = [
        cyclePick(images, 0),
        cyclePick(images, 1),
        cyclePick(images, 2),
        cyclePick(images, 3),
      ];
      const row = buildMultiColRows(quadImgs, isDesktop ? 4 : 2, cursorY, 1, cfg, {
        cropPreset: '1:1',
        borderRadius: 12,
      });
      out.push(...row.blocks);
      break;
    }

    case 'half-center-spotlight': {
      const sideLeft = cyclePick(images, 1);
      const centerImg = cyclePick(images, 0);
      const sideRight = cyclePick(images, 2);

      if (isDesktop) {
        const inner = Math.max(40, usablePct - gapPct * 2);
        const sideW = Number((inner * 0.255).toFixed(2));
        const centerW = Number((inner - sideW * 2).toFixed(2));
        const centerBlk = makeCardBlock(centerImg, {
          widthPercent: centerW,
          xPercent: Number((padPct + sideW + gapPct).toFixed(2)),
          yPx: cursorY,
          zIndex: 2,
          cropPreset: '4:3',
          borderRadius: 16,
          padding: 6,
          frameBg: '#ffffff',
          shadow: 'elevated',
        });
        const centerH = estimateBlockHeightPx(centerBlk, cfg.deviceWidth);
        const probeSide = makeCardBlock(sideLeft, {
          widthPercent: sideW,
          xPercent: padPct,
          yPx: cursorY,
          zIndex: 1,
          cropPreset: '4:5',
          borderRadius: 14,
          shadow: 'soft',
        });
        const sideH = estimateBlockHeightPx(probeSide, cfg.deviceWidth);
        const yOff = Math.max(0, Math.round((centerH - sideH) / 2));

        probeSide.yPx = cursorY + yOff;
        const rightBlk = makeCardBlock(sideRight, {
          widthPercent: sideW,
          xPercent: Number((padPct + sideW + gapPct + centerW + gapPct).toFixed(2)),
          yPx: cursorY + yOff,
          zIndex: 1,
          cropPreset: '4:5',
          borderRadius: 14,
          shadow: 'soft',
        });
        out.push(probeSide, centerBlk, rightBlk);
      } else {
        const hero = makeCardBlock(centerImg, {
          widthPercent: usablePct,
          xPercent: padPct,
          yPx: cursorY,
          zIndex: 1,
          cropPreset: '16:9',
          borderRadius: 16,
          padding: 4,
          frameBg: '#ffffff',
          shadow: 'elevated',
        });
        out.push(hero);
        const nextY = cursorY + estimateBlockHeightPx(hero, cfg.deviceWidth) + cfg.blockGap;
        const pair = buildMultiColRows([sideLeft, sideRight], 2, nextY, 2, cfg, {
          cropPreset: '4:5',
          borderRadius: 12,
        });
        out.push(...pair.blocks);
      }
      break;
    }

    case 'half-split-showcase': {
      const imgA = cyclePick(images, 0);
      const imgB = cyclePick(images, 1);
      const colW = Number(((usablePct - gapPct) / 2).toFixed(2));
      const leftBlk = makeCardBlock(imgA, {
        widthPercent: colW,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: '4:5',
        borderRadius: 16,
        padding: 6,
        frameBg: '#ffffff',
        shadow: 'elevated',
      });
      const rightBlk = makeCardBlock(imgB, {
        widthPercent: colW,
        xPercent: Number((padPct + colW + gapPct).toFixed(2)),
        yPx: cursorY + (isDesktop ? 26 : 16),
        zIndex: 2,
        cropPreset: '4:5',
        borderRadius: 16,
        padding: 6,
        frameBg: '#ffffff',
        shadow: 'elevated',
        showCaption: true,
        captionTitle: formatFriendlyCaption(imgB.sourceName),
        ctaLabel: 'Explore',
      });
      out.push(leftBlk, rightBlk);
      break;
    }

    case 'half-filmstrip-5': {
      const frames = [
        cyclePick(images, 0),
        cyclePick(images, 1),
        cyclePick(images, 2),
        cyclePick(images, 3),
        cyclePick(images, 4),
      ];
      if (isDesktop) {
        const row = buildMultiColRows(frames, 5, cursorY, 1, cfg, {
          cropPreset: '1:1',
          borderRadius: 10,
          padding: 5,
          frameBg: '#0f172a',
          shadow: 'elevated',
        });
        out.push(...row.blocks);
      } else {
        out.push(
          makeStripBlock({
            images: frames,
            title: 'Filmstrip',
            cfg,
            yPx: cursorY,
            zIndex: 1,
            mobileCardWidthPct: 40,
            aspect: '1:1',
            borderRadius: 10,
            frameBg: '#0f172a',
            showTitle: false,
          })
        );
      }
      break;
    }

    case 'half-circle-plus-banner': {
      const heroImg = cyclePick(images, 0);
      const hero = makeCardBlock(heroImg, {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: '16:9',
        borderRadius: 18,
        shadow: 'soft',
      });
      const heroH = estimateBlockHeightPx(hero, cfg.deviceWidth);
      out.push(hero);

      const badges = [cyclePick(images, 1), cyclePick(images, 2), cyclePick(images, 3)];
      const circleW = isDesktop ? 13 : 22;
      const totalRowW = circleW * 3 + gapPct * 2;
      const startX = Number(((100 - totalRowW) / 2).toFixed(2));
      const circlePx = (circleW / 100) * cfg.deviceWidth;
      const badgeY = Math.round(cursorY + heroH - circlePx * 0.45);

      badges.forEach((img, idx) => {
        out.push(
          makeCardBlock(img, {
            widthPercent: circleW,
            xPercent: Number((startX + idx * (circleW + gapPct)).toFixed(2)),
            yPx: badgeY,
            zIndex: 3 + idx,
            cropPreset: '1:1',
            borderRadius: 999,
            padding: 4,
            frameBg: '#ffffff',
            shadow: 'elevated',
          })
        );
      });
      break;
    }

    case 'half-staircase-3': {
      const trio = [cyclePick(images, 0), cyclePick(images, 1), cyclePick(images, 2)];
      const cellW = Number(((usablePct - gapPct * 2) / 3).toFixed(2));
      const stepPx = isDesktop ? 36 : 20;
      trio.forEach((img, idx) => {
        out.push(
          makeCardBlock(img, {
            widthPercent: cellW,
            xPercent: Number((padPct + idx * (cellW + gapPct)).toFixed(2)),
            yPx: cursorY + idx * stepPx,
            zIndex: idx + 1,
            cropPreset: '4:5',
            borderRadius: 16,
            shadow: 'elevated',
          })
        );
      });
      break;
    }

    case 'half-arched-trio': {
      const trio = [cyclePick(images, 0), cyclePick(images, 1), cyclePick(images, 2)];
      const cellW = Number(((usablePct - gapPct * 2) / 3).toFixed(2));
      trio.forEach((img, idx) => {
        out.push(
          makeCardBlock(img, {
            widthPercent: cellW,
            xPercent: Number((padPct + idx * (cellW + gapPct)).toFixed(2)),
            yPx: cursorY + (idx === 1 ? 0 : isDesktop ? 16 : 8),
            zIndex: idx === 1 ? 3 : idx + 1,
            cropPreset: '4:5',
            borderRadius: 999,
            padding: 4,
            frameBg: '#ffffff',
            shadow: 'elevated',
          })
        );
      });
      break;
    }

    case 'half-mosaic-1plus4': {
      const bigImg = cyclePick(images, 0);
      const minis = [
        cyclePick(images, 1),
        cyclePick(images, 2),
        cyclePick(images, 3),
        cyclePick(images, 4),
      ];

      if (isDesktop) {
        const bigW = Number(((usablePct - gapPct) / 2).toFixed(2));
        const bigBlk = makeCardBlock(bigImg, {
          widthPercent: bigW,
          xPercent: padPct,
          yPx: cursorY,
          zIndex: 1,
          cropPreset: '1:1',
          borderRadius: 16,
          shadow: 'soft',
        });
        out.push(bigBlk);

        const rightX = Number((padPct + bigW + gapPct).toFixed(2));
        const miniW = Number(((bigW - gapPct) / 2).toFixed(2));
        const miniH = Math.round(((miniW / 100) * cfg.deviceWidth));
        minis.forEach((img, idx) => {
          const r = Math.floor(idx / 2);
          const c = idx % 2;
          out.push(
            makeCardBlock(img, {
              widthPercent: miniW,
              xPercent: Number((rightX + c * (miniW + gapPct)).toFixed(2)),
              yPx: cursorY + r * (miniH + cfg.blockGap),
              zIndex: idx + 2,
              cropPreset: '1:1',
              borderRadius: 14,
              shadow: 'soft',
            })
          );
        });
      } else {
        const bigBlk = makeCardBlock(bigImg, {
          widthPercent: usablePct,
          xPercent: padPct,
          yPx: cursorY,
          zIndex: 1,
          cropPreset: '4:3',
          borderRadius: 14,
          shadow: 'soft',
        });
        out.push(bigBlk);
        const nextY = cursorY + estimateBlockHeightPx(bigBlk, cfg.deviceWidth) + cfg.blockGap;
        const grid = buildMultiColRows(minis, 2, nextY, 2, cfg, {
          cropPreset: '1:1',
          borderRadius: 12,
        });
        out.push(...grid.blocks);
      }
      break;
    }

    case 'half-dark-banner-swipe': {
      const hero = makeCardBlock(cyclePick(images, 0), {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: '16:9',
        borderRadius: 16,
        padding: 5,
        frameBg: '#0f172a',
        shadow: 'elevated',
      });
      out.push(hero);
      const nextY = cursorY + estimateBlockHeightPx(hero, cfg.deviceWidth) + cfg.blockGap;
      const stripImgs = images.length > 1 ? images.slice(1) : images;
      out.push(
        makeStripBlock({
          images: stripImgs,
          title: 'Midnight Drop',
          cfg,
          yPx: nextY,
          zIndex: 2,
          mobileCardWidthPct: 45,
          aspect: '4:5',
          borderRadius: 14,
          frameBg: '#0f172a',
          showTitle: false,
        })
      );
      break;
    }

    case 'half-scrapbook-stack': {
      const mainImg = cyclePick(images, 0);
      const topRightImg = cyclePick(images, 1);
      const botRightImg = cyclePick(images, 2);

      const mainW = isDesktop ? Number((usablePct * 0.56).toFixed(2)) : Number((usablePct * 0.72).toFixed(2));
      const mainX = isDesktop ? Number((padPct + usablePct * 0.04).toFixed(2)) : padPct;
      const mainBlk = makeCardBlock(mainImg, {
        widthPercent: mainW,
        xPercent: mainX,
        yPx: cursorY + 8,
        zIndex: 1,
        cropPreset: '4:5',
        borderRadius: 10,
        padding: 7,
        frameBg: '#ffffff',
        shadow: 'elevated',
        canvasRotation: -3,
      });
      const mainH = estimateBlockHeightPx(mainBlk, cfg.deviceWidth);

      const topW = isDesktop ? Number((usablePct * 0.36).toFixed(2)) : Number((usablePct * 0.46).toFixed(2));
      const topBlk = makeCardBlock(topRightImg, {
        widthPercent: topW,
        xPercent: Number((100 - padPct - topW).toFixed(2)),
        yPx: cursorY,
        zIndex: 2,
        cropPreset: '1:1',
        borderRadius: 10,
        padding: 6,
        frameBg: '#ffffff',
        shadow: 'elevated',
        canvasRotation: 4,
      });

      const botW = isDesktop ? Number((usablePct * 0.32).toFixed(2)) : Number((usablePct * 0.44).toFixed(2));
      const botBlk = makeCardBlock(botRightImg, {
        widthPercent: botW,
        xPercent: Number((100 - padPct - botW - (isDesktop ? 6 : 2)).toFixed(2)),
        yPx: cursorY + Math.round(mainH * 0.52),
        zIndex: 3,
        cropPreset: '4:3',
        borderRadius: 10,
        padding: 6,
        frameBg: '#ffffff',
        shadow: 'elevated',
        canvasRotation: -2,
      });

      out.push(mainBlk, topBlk, botBlk);
      break;
    }

    case 'half-panoramic-strip': {
      out.push(
        makeStripBlock({
          images,
          title: 'Wide Showcase',
          cfg,
          yPx: cursorY,
          zIndex: 1,
          mobileCardWidthPct: 76,
          aspect: '16:9',
          borderRadius: 16,
          showTitle: false,
        })
      );
      break;
    }

    case 'half-product-cards-2': {
      const pair = [cyclePick(images, 0), cyclePick(images, 1)];
      const cellW = Number(((usablePct - gapPct) / 2).toFixed(2));
      pair.forEach((img, idx) => {
        out.push(
          makeCardBlock(img, {
            widthPercent: cellW,
            xPercent: Number((padPct + idx * (cellW + gapPct)).toFixed(2)),
            yPx: cursorY,
            zIndex: idx + 1,
            cropPreset: '4:5',
            borderRadius: 14,
            padding: 6,
            frameBg: '#ffffff',
            shadow: 'elevated',
            showCaption: true,
            captionTitle: formatFriendlyCaption(img.sourceName),
            captionSubtitle: 'New Arrival',
            ctaLabel: 'Shop Now',
          })
        );
      });
      break;
    }

    case 'half-6pack-mini': {
      const six = [
        cyclePick(images, 0),
        cyclePick(images, 1),
        cyclePick(images, 2),
        cyclePick(images, 3),
        cyclePick(images, 4),
        cyclePick(images, 5),
      ];
      const grid = buildMultiColRows(six, isDesktop ? 6 : 3, cursorY, 1, cfg, {
        cropPreset: '1:1',
        borderRadius: 10,
        shadow: 'soft',
      });
      out.push(...grid.blocks);
      break;
    }

    case 'half-diamond-cascade': {
      const four = [
        cyclePick(images, 0),
        cyclePick(images, 1),
        cyclePick(images, 2),
        cyclePick(images, 3),
      ];
      const cols = isDesktop ? 4 : 2;
      const cellW = Number(((usablePct - gapPct * (cols - 1)) / cols).toFixed(2));
      const presets: CropPreset[] = ['4:5', '4:3', '4:3', '4:5'];
      const colHeights = new Array<number>(cols).fill(cursorY);

      four.forEach((img, idx) => {
        const colIdx = idx % cols;
        const topOffset = idx < cols && colIdx % 2 === 1 ? (isDesktop ? 24 : 18) : 0;
        const blk = makeCardBlock(img, {
          widthPercent: cellW,
          xPercent: Number((padPct + colIdx * (cellW + gapPct)).toFixed(2)),
          yPx: colHeights[colIdx] + topOffset,
          zIndex: idx + 1,
          cropPreset: presets[idx % presets.length],
          borderRadius: 16,
          shadow: 'soft',
        });
        out.push(blk);
        colHeights[colIdx] = blk.yPx + estimateBlockHeightPx(blk, cfg.deviceWidth) + cfg.blockGap;
      });
      break;
    }

    case 'half-duo-overlap-reverse': {
      const bgImg = cyclePick(images, 0);
      const badgeTop = cyclePick(images, 1);
      const badgeBot = cyclePick(images, 2);

      const mainW = isDesktop ? Number((usablePct * 0.72).toFixed(2)) : Number((usablePct * 0.84).toFixed(2));
      const mainX = Number((100 - padPct - mainW).toFixed(2));
      const mainBlk = makeCardBlock(bgImg, {
        widthPercent: mainW,
        xPercent: mainX,
        yPx: cursorY + 10,
        zIndex: 1,
        cropPreset: '16:9',
        borderRadius: 16,
        shadow: 'soft',
      });
      const mainH = estimateBlockHeightPx(mainBlk, cfg.deviceWidth);

      const leftBadgeW = isDesktop ? Number((usablePct * 0.28).toFixed(2)) : Number((usablePct * 0.38).toFixed(2));
      const leftBadge = makeCardBlock(badgeTop, {
        widthPercent: leftBadgeW,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 3,
        cropPreset: '1:1',
        borderRadius: 14,
        padding: 5,
        frameBg: '#ffffff',
        shadow: 'elevated',
        canvasRotation: -2,
      });

      const botBadgeW = isDesktop ? Number((usablePct * 0.24).toFixed(2)) : Number((usablePct * 0.34).toFixed(2));
      const botBadge = makeCardBlock(badgeBot, {
        widthPercent: botBadgeW,
        xPercent: Number((100 - padPct - botBadgeW - 2).toFixed(2)),
        yPx: cursorY + Math.round(mainH * 0.62),
        zIndex: 4,
        cropPreset: '1:1',
        borderRadius: 14,
        padding: 5,
        frameBg: '#ffffff',
        shadow: 'elevated',
        canvasRotation: 2,
      });

      out.push(mainBlk, leftBadge, botBadge);
      break;
    }

    // ------------------------------------------------------------------
    // HIGH-LEVEL MOTION FULL PAGES (5)
    // ------------------------------------------------------------------
    case 'motion-kinetic-runway': {
      const hero = makeCardBlock(images[0], {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: '16:9',
        borderRadius: 18,
        shadow: 'elevated',
        motionPreset: 'ken-burns',
      });
      out.push(hero);
      cursorY += estimateBlockHeightPx(hero, cfg.deviceWidth) + cfg.blockGap;

      const stripImgs = images.length > 1 ? images.slice(1) : images;
      const strip = makeStripBlock({
        images: stripImgs,
        title: 'Live Runway Glide',
        cfg,
        yPx: cursorY,
        zIndex: 2,
        mobileCardWidthPct: 44,
        aspect: '4:5',
        borderRadius: 14,
        autoPlay: true,
        motionPreset: 'fade-up',
      });
      out.push(strip);
      cursorY += estimateBlockHeightPx(strip, cfg.deviceWidth) + cfg.blockGap;

      const pairImgs = [cyclePick(images, 1), cyclePick(images, 2)];
      const colW = Number(((usablePct - gapPct) / 2).toFixed(2));
      pairImgs.forEach((img, idx) => {
        out.push(
          makeCardBlock(img, {
            widthPercent: colW,
            xPercent: Number((padPct + idx * (colW + gapPct)).toFixed(2)),
            yPx: cursorY,
            zIndex: 3 + idx,
            cropPreset: '4:5',
            borderRadius: 16,
            padding: 6,
            frameBg: '#ffffff',
            shadow: 'elevated',
            motionPreset: idx === 0 ? 'float-y' : 'hover-lift',
            motionDelayMs: idx * 240,
            showCaption: true,
            captionTitle: formatFriendlyCaption(img.sourceName),
            ctaLabel: 'Explore',
          })
        );
      });
      break;
    }

    case 'motion-floating-editorial': {
      const hero = makeCardBlock(images[0], {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: isDesktop ? '16:9' : '4:3',
        borderRadius: 18,
        padding: 6,
        frameBg: '#ffffff',
        shadow: 'elevated',
        motionPreset: 'shimmer-sweep',
      });
      out.push(hero);
      cursorY += estimateBlockHeightPx(hero, cfg.deviceWidth) + cfg.blockGap;

      // Floating staggered Polaroids / Gallery frames
      const trio = [cyclePick(images, 1), cyclePick(images, 2), cyclePick(images, 3)];
      const cellW = Number(((usablePct - gapPct * 2) / 3).toFixed(2));
      let maxRowH = 0;
      trio.forEach((img, i) => {
        const blk = makeCardBlock(img, {
          widthPercent: cellW,
          xPercent: Number((padPct + i * (cellW + gapPct)).toFixed(2)),
          yPx: cursorY + (i === 1 ? 0 : 12),
          zIndex: 2 + i,
          cropPreset: '4:5',
          borderRadius: 10,
          padding: 6,
          frameBg: '#ffffff',
          shadow: 'elevated',
          canvasRotation: i === 0 ? -2 : i === 2 ? 2 : 0,
          motionPreset: i === 1 ? 'float-y' : 'tilt-sway',
          motionDelayMs: i * 180,
        });
        maxRowH = Math.max(maxRowH, estimateBlockHeightPx(blk, cfg.deviceWidth) + 12);
        out.push(blk);
      });
      cursorY += maxRowH + cfg.blockGap;

      const rest = images.length > 3 ? images.slice(3) : images;
      const catalog = buildMultiColRows(rest, isDesktop ? 4 : 2, cursorY, 6, cfg, {
        cropPreset: '1:1',
        borderRadius: 14,
        shadow: 'soft',
        motionPreset: 'hover-lift',
      });
      out.push(...catalog.blocks);
      break;
    }

    case 'motion-dark-cyber-drop': {
      const hero = makeCardBlock(images[0], {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: isDesktop ? '16:9' : '4:5',
        borderRadius: 18,
        padding: 5,
        frameBg: '#1e293b',
        shadow: 'elevated',
        motionPreset: 'pulse-glow',
      });
      out.push(hero);
      cursorY += estimateBlockHeightPx(hero, cfg.deviceWidth) + cfg.blockGap;

      const rest = images.length > 1 ? images.slice(1) : images;
      const strip = makeStripBlock({
        images: rest,
        title: 'Midnight Kinetic Drop',
        cfg,
        yPx: cursorY,
        zIndex: 2,
        mobileCardWidthPct: 46,
        aspect: '4:5',
        borderRadius: 14,
        frameBg: '#1e293b',
        autoPlay: true,
        motionPreset: 'fade-up',
      });
      out.push(strip);
      cursorY += estimateBlockHeightPx(strip, cfg.deviceWidth) + cfg.blockGap;

      const grid = buildMultiColRows(rest.slice(0, isDesktop ? 4 : 2), isDesktop ? 4 : 2, cursorY, 3, cfg, {
        cropPreset: '1:1',
        borderRadius: 14,
        padding: 4,
        frameBg: '#1e293b',
        shadow: 'elevated',
        motionPreset: 'hover-lift',
      });
      out.push(...grid.blocks);
      break;
    }

    case 'motion-story-orbit': {
      const orbs = [
        cyclePick(images, 0),
        cyclePick(images, 1),
        cyclePick(images, 2),
        cyclePick(images, 3),
      ];
      const orbW = isDesktop
        ? Math.min(13, Number(((usablePct - gapPct * 3) / 4).toFixed(2)))
        : Number(((usablePct - gapPct * 3) / 4).toFixed(2));
      const totalOrbW = orbW * 4 + gapPct * 3;
      const orbStartX = isDesktop ? Number(((100 - totalOrbW) / 2).toFixed(2)) : padPct;
      let orbMaxH = 0;
      orbs.forEach((img, idx) => {
        const blk = makeCardBlock(img, {
          widthPercent: orbW,
          xPercent: Number((orbStartX + idx * (orbW + gapPct)).toFixed(2)),
          yPx: cursorY,
          zIndex: 1 + idx,
          cropPreset: '1:1',
          borderRadius: 999,
          padding: 3,
          frameBg: '#ffffff',
          shadow: 'elevated',
          motionPreset: 'float-y',
          motionDelayMs: idx * 220,
        });
        orbMaxH = Math.max(orbMaxH, estimateBlockHeightPx(blk, cfg.deviceWidth));
        out.push(blk);
      });
      cursorY += orbMaxH + cfg.blockGap + 4;

      const hero = makeCardBlock(images[0], {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 6,
        cropPreset: '16:9',
        borderRadius: 18,
        shadow: 'elevated',
        motionPreset: 'shimmer-sweep',
      });
      out.push(hero);
      cursorY += estimateBlockHeightPx(hero, cfg.deviceWidth) + cfg.blockGap;

      const strip = makeStripBlock({
        images: images.length > 1 ? images.slice(1) : images,
        title: 'Orbit Highlights',
        cfg,
        yPx: cursorY,
        zIndex: 7,
        mobileCardWidthPct: 45,
        aspect: '4:5',
        borderRadius: 14,
        autoPlay: true,
      });
      out.push(strip);
      cursorY += estimateBlockHeightPx(strip, cfg.deviceWidth) + cfg.blockGap;

      const grid = buildMultiColRows(images.slice(0, 4), isDesktop ? 4 : 2, cursorY, 8, cfg, {
        cropPreset: '4:5',
        borderRadius: 14,
        motionPreset: 'fade-up',
        staggerMs: 110,
      });
      out.push(...grid.blocks);
      break;
    }

    case 'motion-glass-lookbook': {
      const bento = buildBentoOnePlusTwo(images, false, cursorY, 1, cfg);
      bento.blocks.forEach((b, i) => {
        b.padding = 5;
        b.frameBg = '#ffffff';
        b.shadow = 'elevated';
        b.motionPreset = i === 0 ? 'ken-burns' : 'fade-up';
        b.motionDelayMs = i * 160;
      });
      out.push(...bento.blocks);
      cursorY = bento.nextY;

      const rest = images.length > 3 ? images.slice(3) : images;
      const strip = makeStripBlock({
        images: rest,
        title: 'Atelier Collection',
        cfg,
        yPx: cursorY,
        zIndex: bento.nextZ,
        mobileCardWidthPct: 46,
        aspect: '4:5',
        borderRadius: 14,
        autoPlay: true,
        motionPreset: 'fade-up',
      });
      out.push(strip);
      break;
    }

    // ------------------------------------------------------------------
    // HIGH-LEVEL MOTION HALF SECTIONS (5)
    // ------------------------------------------------------------------
    case 'half-motion-marquee': {
      out.push(
        makeStripBlock({
          images,
          title: 'Auto-Glide Runway',
          cfg,
          yPx: cursorY,
          zIndex: 1,
          mobileCardWidthPct: 44,
          aspect: '4:5',
          borderRadius: 14,
          showTitle: false,
          autoPlay: true,
          motionPreset: 'fade-up',
        })
      );
      break;
    }

    case 'half-motion-kenburns-hero': {
      if (images.length >= 2) {
        const w = Number(((usablePct - gapPct) / 2).toFixed(2));
        out.push(
          makeCardBlock(images[0], {
            widthPercent: w,
            xPercent: padPct,
            yPx: cursorY,
            zIndex: 1,
            cropPreset: '16:9',
            borderRadius: 16,
            shadow: 'elevated',
            motionPreset: 'ken-burns',
          }),
          makeCardBlock(images[1], {
            widthPercent: w,
            xPercent: Number((padPct + w + gapPct).toFixed(2)),
            yPx: cursorY,
            zIndex: 2,
            cropPreset: '16:9',
            borderRadius: 16,
            shadow: 'elevated',
            motionPreset: 'shimmer-sweep',
          })
        );
      } else {
        out.push(
          makeCardBlock(images[0], {
            widthPercent: usablePct,
            xPercent: padPct,
            yPx: cursorY,
            zIndex: 1,
            cropPreset: '16:9',
            borderRadius: 18,
            shadow: 'elevated',
            motionPreset: 'ken-burns',
          })
        );
      }
      break;
    }

    case 'half-motion-floating-trio': {
      const trio = [cyclePick(images, 0), cyclePick(images, 1), cyclePick(images, 2)];
      const cellW = Number(((usablePct - gapPct * 2) / 3).toFixed(2));
      trio.forEach((img, i) => {
        out.push(
          makeCardBlock(img, {
            widthPercent: cellW,
            xPercent: Number((padPct + i * (cellW + gapPct)).toFixed(2)),
            yPx: cursorY + (i === 1 ? 0 : 12),
            zIndex: i === 1 ? 3 : i + 1,
            cropPreset: '4:5',
            borderRadius: 14,
            padding: 6,
            frameBg: '#ffffff',
            shadow: 'elevated',
            motionPreset: i === 1 ? 'float-y' : 'tilt-sway',
            motionDelayMs: i * 240,
          })
        );
      });
      break;
    }

    case 'half-motion-orbit-banner': {
      const hero = makeCardBlock(cyclePick(images, 0), {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: '16:9',
        borderRadius: 18,
        shadow: 'elevated',
        motionPreset: 'ken-burns',
      });
      const heroH = estimateBlockHeightPx(hero, cfg.deviceWidth);
      out.push(hero);

      const badges = [cyclePick(images, 1), cyclePick(images, 2), cyclePick(images, 3)];
      const circleW = isDesktop ? 13 : 22;
      const totalRowW = circleW * 3 + gapPct * 2;
      const startX = Number(((100 - totalRowW) / 2).toFixed(2));
      const circlePx = (circleW / 100) * cfg.deviceWidth;
      const badgeY = Math.round(cursorY + heroH - circlePx * 0.45);

      badges.forEach((img, idx) => {
        out.push(
          makeCardBlock(img, {
            widthPercent: circleW,
            xPercent: Number((startX + idx * (circleW + gapPct)).toFixed(2)),
            yPx: badgeY,
            zIndex: 3 + idx,
            cropPreset: '1:1',
            borderRadius: 999,
            padding: 4,
            frameBg: '#ffffff',
            shadow: 'elevated',
            motionPreset: 'float-y',
            motionDelayMs: idx * 260,
          })
        );
      });
      break;
    }

    case 'half-motion-reveal-bento': {
      const bento = buildBentoOnePlusTwo(images, false, cursorY, 1, cfg);
      bento.blocks.forEach((b, idx) => {
        b.motionPreset = idx === 0 ? 'shimmer-sweep' : 'fade-up';
        b.motionDelayMs = idx * 180;
      });
      out.push(...bento.blocks);
      break;
    }

    // ------------------------------------------------------------------
    // ULTRA-HIGH-LEVEL FLAGSHIP EDITIONS (8)
    // ------------------------------------------------------------------
    case 'ultra-atelier-editorial': {
      const heroW = isDesktop ? Number((usablePct * 0.64).toFixed(2)) : Number((usablePct * 0.78).toFixed(2));
      const heroBlk = makeCardBlock(images[0], {
        widthPercent: heroW,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: isDesktop ? '4:3' : '4:5',
        borderRadius: 18,
        padding: 6,
        frameBg: '#ffffff',
        shadow: 'elevated',
        motionPreset: 'ken-burns',
        showCaption: true,
        captionStyle: 'overlay',
        captionBadge: 'Signature Atelier',
        captionTitle: 'Curated Collection',
        captionSubtitle: `${images.length} visual stories arranged for mobile & desktop`,
        ctaLabel: 'Explore Lookbook',
      });
      const heroH = estimateBlockHeightPx(heroBlk, cfg.deviceWidth);
      out.push(heroBlk);

      if (images.length > 1) {
        const insetW = isDesktop ? Number((usablePct * 0.38).toFixed(2)) : Number((usablePct * 0.44).toFixed(2));
        const insetBlk = makeCardBlock(images[1], {
          widthPercent: insetW,
          xPercent: Number((100 - padPct - insetW).toFixed(2)),
          yPx: cursorY + (isDesktop ? 42 : 28),
          zIndex: 4,
          cropPreset: '4:5',
          borderRadius: 14,
          padding: 7,
          frameBg: '#ffffff',
          shadow: 'elevated',
          canvasRotation: 2,
          motionPreset: 'float-y',
        });
        const insetBottom = insetBlk.yPx + estimateBlockHeightPx(insetBlk, cfg.deviceWidth);
        out.push(insetBlk);
        cursorY = Math.max(cursorY + heroH, insetBottom) + cfg.blockGap + 6;
      } else {
        cursorY += heroH + cfg.blockGap;
      }

      if (images.length >= 3) {
        const strip = makeStripBlock({
          images,
          title: 'Editorial Runway',
          cfg,
          yPx: cursorY,
          zIndex: 5,
          mobileCardWidthPct: 45,
          aspect: '4:5',
          borderRadius: 14,
          frameBg: '#ffffff',
          autoPlay: true,
          withSlideCaptions: true,
          motionPreset: 'fade-up',
        });
        out.push(strip);
        cursorY += estimateBlockHeightPx(strip, cfg.deviceWidth) + cfg.blockGap;
      }

      const galleryItems = images.length > 2 ? images.slice(2) : images;
      const gallery = buildMultiColRows(galleryItems, isDesktop ? 3 : 2, cursorY, 8, cfg, {
        cropPreset: '4:5',
        borderRadius: 14,
        padding: 6,
        frameBg: '#ffffff',
        shadow: 'elevated',
        showCaption: true,
        motionPreset: 'hover-lift',
        staggerMs: 110,
      });
      out.push(...gallery.blocks);
      break;
    }

    case 'ultra-noir-flagship': {
      const hero = makeCardBlock(images[0], {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: '16:9',
        borderRadius: 20,
        padding: 5,
        frameBg: '#111827',
        shadow: 'elevated',
        motionPreset: 'pulse-glow',
        showCaption: true,
        captionStyle: 'overlay',
        captionBadge: 'Midnight Drop',
        captionTitle: 'Obsidian Flagship Series',
        captionSubtitle: 'High-contrast dark studio edition',
        ctaLabel: 'View Drop →',
      });
      out.push(hero);
      cursorY += estimateBlockHeightPx(hero, cfg.deviceWidth) + cfg.blockGap + 4;

      if (images.length >= 3) {
        const bento = buildBentoOnePlusTwo(images.slice(1), false, cursorY, 2, cfg, true);
        bento.blocks.forEach((b, idx) => {
          b.frameBg = '#111827';
          b.motionPreset = idx === 0 ? 'shimmer-sweep' : 'hover-lift';
          b.motionDelayMs = idx * 150;
        });
        out.push(...bento.blocks);
        cursorY = bento.nextY + 2;
      }

      const strip = makeStripBlock({
        images,
        title: 'After-Hours Cinema Reel',
        cfg,
        yPx: cursorY,
        zIndex: 8,
        mobileCardWidthPct: 68,
        aspect: '16:9',
        borderRadius: 16,
        frameBg: '#111827',
        autoPlay: true,
        motionPreset: 'fade-up',
      });
      out.push(strip);
      cursorY += estimateBlockHeightPx(strip, cfg.deviceWidth) + cfg.blockGap;

      const remaining = images.length > 4 ? images.slice(4) : images;
      const noirGrid = buildMultiColRows(remaining, isDesktop ? 4 : 2, cursorY, 12, cfg, {
        cropPreset: '1:1',
        borderRadius: 14,
        padding: 4,
        frameBg: '#111827',
        shadow: 'elevated',
        showCaption: true,
        motionPreset: 'hover-lift',
        staggerMs: 90,
      });
      out.push(...noirGrid.blocks);
      break;
    }

    case 'ultra-bento-architect': {
      const topBento = buildBentoOnePlusTwo(images, false, cursorY, 1, cfg);
      topBento.blocks.forEach((b, idx) => {
        b.padding = 5;
        b.frameBg = '#ffffff';
        b.shadow = 'elevated';
        b.motionPreset = idx === 0 ? 'shimmer-sweep' : 'fade-up';
        b.motionDelayMs = idx * 160;
        if (idx === 0) {
          b.showCaption = true;
          b.captionStyle = 'overlay';
          b.captionBadge = 'Architectural';
          b.captionTitle = 'Swiss Studio Bento';
          b.ctaLabel = 'Explore';
        }
      });
      out.push(...topBento.blocks);
      cursorY = topBento.nextY + 4;

      const capsules = [
        cyclePick(images, 0),
        cyclePick(images, 1),
        cyclePick(images, 2),
        cyclePick(images, 3),
      ];
      const capCols = 4;
      const capW = isDesktop
        ? Math.min(13, Number(((usablePct - gapPct * 3) / 4).toFixed(2)))
        : Number(((usablePct - gapPct * 3) / 4).toFixed(2));
      const totalCapW = capW * capCols + gapPct * 3;
      const capStartX = isDesktop ? Number(((100 - totalCapW) / 2).toFixed(2)) : padPct;
      let capMaxH = 0;
      capsules.forEach((img, idx) => {
        const cBlk = makeCardBlock(img, {
          widthPercent: capW,
          xPercent: Number((capStartX + idx * (capW + gapPct)).toFixed(2)),
          yPx: cursorY,
          zIndex: 6 + idx,
          cropPreset: '1:1',
          borderRadius: 999,
          padding: 4,
          frameBg: '#ffffff',
          shadow: 'elevated',
          motionPreset: 'float-y',
          motionDelayMs: idx * 200,
        });
        capMaxH = Math.max(capMaxH, estimateBlockHeightPx(cBlk, cfg.deviceWidth));
        out.push(cBlk);
      });
      cursorY += capMaxH + cfg.blockGap + 4;

      if (images.length >= 6) {
        const revBento = buildBentoOnePlusTwo(images.slice(3), true, cursorY, 12, cfg);
        revBento.blocks.forEach((b, idx) => {
          b.padding = 5;
          b.frameBg = '#ffffff';
          b.shadow = 'elevated';
          b.motionPreset = idx === 0 ? 'ken-burns' : 'hover-lift';
        });
        out.push(...revBento.blocks);
        cursorY = revBento.nextY + 4;
      }

      const tailItems = images.length > 6 ? images.slice(6) : images;
      const archGrid = buildMultiColRows(tailItems, isDesktop ? 4 : 2, cursorY, 18, cfg, {
        cropPreset: '4:3',
        borderRadius: 12,
        padding: 4,
        frameBg: '#ffffff',
        shadow: 'soft',
        motionPreset: 'hover-lift',
        staggerMs: 80,
      });
      out.push(...archGrid.blocks);
      break;
    }

    case 'ultra-runway-kinetic': {
      // 5 Floating Orbs at top
      const orbCount = Math.min(5, Math.max(3, images.length));
      const orbW = isDesktop
        ? Math.min(11, Number(((usablePct - gapPct * (orbCount - 1)) / orbCount).toFixed(2)))
        : Number(((usablePct - gapPct * (orbCount - 1)) / orbCount).toFixed(2));
      const totalOrbW = orbW * orbCount + gapPct * (orbCount - 1);
      const orbStartX = isDesktop ? Number(((100 - totalOrbW) / 2).toFixed(2)) : padPct;
      let orbMaxH = 0;
      for (let idx = 0; idx < orbCount; idx++) {
        const blk = makeCardBlock(cyclePick(images, idx), {
          widthPercent: orbW,
          xPercent: Number((orbStartX + idx * (orbW + gapPct)).toFixed(2)),
          yPx: cursorY + (idx % 2 === 1 ? 6 : 0),
          zIndex: 2 + idx,
          cropPreset: '1:1',
          borderRadius: 999,
          padding: 3,
          frameBg: '#ffffff',
          shadow: 'elevated',
          motionPreset: 'float-y',
          motionDelayMs: idx * 210,
        });
        orbMaxH = Math.max(orbMaxH, estimateBlockHeightPx(blk, cfg.deviceWidth) + 6);
        out.push(blk);
      }
      cursorY += orbMaxH + cfg.blockGap;

      // Hero with Dual Corner Overlapping Cards
      const mainW = isDesktop ? Number((usablePct * 0.78).toFixed(2)) : Number((usablePct * 0.88).toFixed(2));
      const mainX = Number(((100 - mainW) / 2).toFixed(2));
      const hero = makeCardBlock(images[0], {
        widthPercent: mainW,
        xPercent: mainX,
        yPx: cursorY + 10,
        zIndex: 8,
        cropPreset: '16:9',
        borderRadius: 18,
        shadow: 'elevated',
        motionPreset: 'ken-burns',
        showCaption: true,
        captionStyle: 'overlay',
        captionBadge: 'Live Runway',
        captionTitle: 'Kinetic Motion Showcase',
        ctaLabel: 'Watch Reel',
      });
      const heroH = estimateBlockHeightPx(hero, cfg.deviceWidth);
      out.push(hero);

      if (images.length > 1) {
        const badgeW = isDesktop ? 16 : 26;
        out.push(
          makeCardBlock(images[1], {
            widthPercent: badgeW,
            xPercent: padPct,
            yPx: cursorY,
            zIndex: 11,
            cropPreset: '1:1',
            borderRadius: 14,
            padding: 4,
            frameBg: '#ffffff',
            shadow: 'elevated',
            canvasRotation: -3,
            motionPreset: 'tilt-sway',
          })
        );
      }
      if (images.length > 2) {
        const badgeW = isDesktop ? 15 : 24;
        out.push(
          makeCardBlock(images[2], {
            widthPercent: badgeW,
            xPercent: Number((100 - padPct - badgeW).toFixed(2)),
            yPx: cursorY + Math.round(heroH * 0.65),
            zIndex: 12,
            cropPreset: '1:1',
            borderRadius: 14,
            padding: 4,
            frameBg: '#ffffff',
            shadow: 'elevated',
            canvasRotation: 3,
            motionPreset: 'float-y',
          })
        );
      }
      cursorY += heroH + Math.round((isDesktop ? 55 : 42)) + cfg.blockGap;

      // Auto-Glide Runway Strip with ALL images
      const strip = makeStripBlock({
        images,
        title: 'Continuous Auto-Glide Collection',
        cfg,
        yPx: cursorY,
        zIndex: 14,
        mobileCardWidthPct: 44,
        aspect: '4:5',
        borderRadius: 16,
        frameBg: '#ffffff',
        autoPlay: true,
        withSlideCaptions: true,
        motionPreset: 'fade-up',
      });
      out.push(strip);
      cursorY += estimateBlockHeightPx(strip, cfg.deviceWidth) + cfg.blockGap;

      // Closing Panoramic / Grid row
      const grid = buildMultiColRows(images, isDesktop ? 4 : 2, cursorY, 18, cfg, {
        cropPreset: '4:5',
        borderRadius: 14,
        padding: 5,
        frameBg: '#ffffff',
        shadow: 'soft',
        motionPreset: 'hover-lift',
        staggerMs: 100,
      });
      out.push(...grid.blocks);
      break;
    }

    case 'ultra-polaroid-scrapbook': {
      // 3 Overlapping Angled Polaroids Hero
      const leftW = isDesktop ? Number((usablePct * 0.44).toFixed(2)) : Number((usablePct * 0.64).toFixed(2));
      const p1 = makeCardBlock(images[0], {
        widthPercent: leftW,
        xPercent: isDesktop ? Number((padPct + 2).toFixed(2)) : padPct,
        yPx: cursorY + 10,
        zIndex: 2,
        cropPreset: '4:5',
        borderRadius: 10,
        padding: 8,
        frameBg: '#ffffff',
        shadow: 'elevated',
        canvasRotation: -3,
        motionPreset: 'tilt-sway',
        showCaption: true,
        captionTitle: formatFriendlyCaption(images[0].sourceName),
        captionSubtitle: 'Featured Moment',
      });
      const p1Bottom = p1.yPx + estimateBlockHeightPx(p1, cfg.deviceWidth);
      out.push(p1);

      let maxColBottom = p1Bottom;
      if (images.length > 1) {
        const rW = isDesktop ? Number((usablePct * 0.36).toFixed(2)) : Number((usablePct * 0.48).toFixed(2));
        const p2 = makeCardBlock(images[1], {
          widthPercent: rW,
          xPercent: Number((100 - padPct - rW).toFixed(2)),
          yPx: cursorY,
          zIndex: 3,
          cropPreset: '1:1',
          borderRadius: 10,
          padding: 7,
          frameBg: '#ffffff',
          shadow: 'elevated',
          canvasRotation: 4,
          motionPreset: 'float-y',
        });
        maxColBottom = Math.max(maxColBottom, p2.yPx + estimateBlockHeightPx(p2, cfg.deviceWidth));
        out.push(p2);
      }

      if (images.length > 2) {
        const mW = isDesktop ? Number((usablePct * 0.33).toFixed(2)) : Number((usablePct * 0.44).toFixed(2));
        const p3 = makeCardBlock(images[2], {
          widthPercent: mW,
          xPercent: Number((100 - padPct - mW - (isDesktop ? 8 : 3)).toFixed(2)),
          yPx: cursorY + Math.round((p1Bottom - cursorY) * 0.56),
          zIndex: 4,
          cropPreset: '4:3',
          borderRadius: 10,
          padding: 7,
          frameBg: '#ffffff',
          shadow: 'elevated',
          canvasRotation: -2,
          motionPreset: 'hover-lift',
        });
        maxColBottom = Math.max(maxColBottom, p3.yPx + estimateBlockHeightPx(p3, cfg.deviceWidth));
        out.push(p3);
      }
      cursorY = maxColBottom + cfg.blockGap + 8;

      // Full-Width Memory Filmstrip
      const strip = makeStripBlock({
        images,
        title: 'Polaroid Memory Reel',
        cfg,
        yPx: cursorY,
        zIndex: 6,
        mobileCardWidthPct: 48,
        aspect: '4:5',
        borderRadius: 10,
        frameBg: '#ffffff',
        autoPlay: true,
        withSlideCaptions: true,
      });
      out.push(strip);
      cursorY += estimateBlockHeightPx(strip, cfg.deviceWidth) + cfg.blockGap;

      // Remaining images in crisp matted Polaroid grid
      const rest = images.length > 3 ? images.slice(3) : images;
      const grid = buildMultiColRows(rest, isDesktop ? 4 : 2, cursorY, 10, cfg, {
        cropPreset: '1:1',
        borderRadius: 10,
        padding: 7,
        frameBg: '#ffffff',
        shadow: 'elevated',
        showCaption: true,
        motionPreset: 'hover-lift',
      });
      out.push(...grid.blocks);
      break;
    }

    case 'ultra-boutique-storefront': {
      // Flagship Overlay Banner + Overlapping Category Orbs
      const hero = makeCardBlock(images[0], {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: '16:9',
        borderRadius: 18,
        shadow: 'elevated',
        motionPreset: 'ken-burns',
        showCaption: true,
        captionStyle: 'overlay',
        captionBadge: 'New Drop Live',
        captionTitle: 'Flagship Storefront',
        captionSubtitle: 'Tap any item to explore & order',
        ctaLabel: 'Shop Collection',
      });
      const heroH = estimateBlockHeightPx(hero, cfg.deviceWidth);
      out.push(hero);

      const orbs = [
        cyclePick(images, 0),
        cyclePick(images, 1),
        cyclePick(images, 2),
        cyclePick(images, 3),
      ];
      const orbW = isDesktop ? 12 : 20;
      const totalOrbW = orbW * 4 + gapPct * 3;
      const orbStartX = Number(((100 - totalOrbW) / 2).toFixed(2));
      const orbPx = (orbW / 100) * cfg.deviceWidth;
      const badgeY = Math.round(cursorY + heroH - orbPx * 0.42);
      orbs.forEach((img, idx) => {
        out.push(
          makeCardBlock(img, {
            widthPercent: orbW,
            xPercent: Number((orbStartX + idx * (orbW + gapPct)).toFixed(2)),
            yPx: badgeY,
            zIndex: 4 + idx,
            cropPreset: '1:1',
            borderRadius: 999,
            padding: 4,
            frameBg: '#ffffff',
            shadow: 'elevated',
            motionPreset: 'float-y',
            motionDelayMs: idx * 200,
          })
        );
      });
      cursorY = Math.round(badgeY + orbPx + cfg.blockGap + 8);

      // Interactive Swipe Shelf
      const shelf = makeStripBlock({
        images,
        title: 'Trending Now',
        cfg,
        yPx: cursorY,
        zIndex: 10,
        mobileCardWidthPct: 46,
        aspect: '4:5',
        borderRadius: 14,
        frameBg: '#ffffff',
        autoPlay: true,
        withSlideCaptions: true,
      });
      out.push(shelf);
      cursorY += estimateBlockHeightPx(shelf, cfg.deviceWidth) + cfg.blockGap;

      // Shoppable 2-col / 4-col Full Catalog with Shop CTA
      const cols = isDesktop ? 4 : 2;
      const cellW = Number(((usablePct - gapPct * (cols - 1)) / cols).toFixed(2));
      for (let i = 0; i < images.length; i += cols) {
        const row = images.slice(i, i + cols);
        let rowMaxH = 0;
        row.forEach((img, colIdx) => {
          const card = makeCardBlock(img, {
            widthPercent: cellW,
            xPercent: Number((padPct + colIdx * (cellW + gapPct)).toFixed(2)),
            yPx: cursorY,
            zIndex: 14 + i + colIdx,
            cropPreset: '4:5',
            borderRadius: 14,
            padding: 6,
            frameBg: '#ffffff',
            shadow: 'elevated',
            motionPreset: 'hover-lift',
            showCaption: true,
            captionTitle: formatFriendlyCaption(img.sourceName),
            captionSubtitle: 'In Stock',
            ctaLabel: 'Shop Now',
          });
          rowMaxH = Math.max(rowMaxH, estimateBlockHeightPx(card, cfg.deviceWidth));
          out.push(card);
        });
        cursorY += rowMaxH + cfg.blockGap;
      }
      break;
    }

    case 'ultra-blush-bloom': {
      // 3 Tall Pill-Arched Silk Frames at Top
      const trio = [cyclePick(images, 0), cyclePick(images, 1), cyclePick(images, 2)];
      const archW = Number(((usablePct - gapPct * 2) / 3).toFixed(2));
      let archMaxH = 0;
      trio.forEach((img, idx) => {
        const blk = makeCardBlock(img, {
          widthPercent: archW,
          xPercent: Number((padPct + idx * (archW + gapPct)).toFixed(2)),
          yPx: cursorY + (idx === 1 ? 0 : isDesktop ? 18 : 10),
          zIndex: idx === 1 ? 4 : 2 + idx,
          cropPreset: '4:5',
          borderRadius: 999,
          padding: 5,
          frameBg: '#ffffff',
          shadow: 'elevated',
          motionPreset: idx === 1 ? 'float-y' : 'fade-up',
          motionDelayMs: idx * 180,
        });
        archMaxH = Math.max(archMaxH, estimateBlockHeightPx(blk, cfg.deviceWidth) + (idx === 1 ? 0 : isDesktop ? 18 : 10));
        out.push(blk);
      });
      cursorY += archMaxH + cfg.blockGap + 4;

      // Spotlight Wide Banner with Silk Rose Accent
      const banner = makeCardBlock(images[0], {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 6,
        cropPreset: '16:9',
        borderRadius: 20,
        padding: 6,
        frameBg: '#ffffff',
        shadow: 'elevated',
        motionPreset: 'shimmer-sweep',
        showCaption: true,
        captionStyle: 'overlay',
        captionBadge: 'Boutique Edit',
        captionTitle: 'Signature Rose Showcase',
        ctaLabel: 'Discover More',
      });
      out.push(banner);
      cursorY += estimateBlockHeightPx(banner, cfg.deviceWidth) + cfg.blockGap;

      const strip = makeStripBlock({
        images,
        title: 'Curated Carousel',
        cfg,
        yPx: cursorY,
        zIndex: 8,
        mobileCardWidthPct: 45,
        aspect: '4:5',
        borderRadius: 16,
        frameBg: '#ffffff',
        autoPlay: true,
      });
      out.push(strip);
      cursorY += estimateBlockHeightPx(strip, cfg.deviceWidth) + cfg.blockGap;

      const gallery = buildMultiColRows(images.length > 2 ? images.slice(2) : images, isDesktop ? 4 : 2, cursorY, 12, cfg, {
        cropPreset: '1:1',
        borderRadius: 16,
        padding: 5,
        frameBg: '#ffffff',
        shadow: 'soft',
        motionPreset: 'hover-lift',
      });
      out.push(...gallery.blocks);
      break;
    }

    case 'ultra-emerald-gallery': {
      // Deep Forest Velvet 1+4 Mosaic Top
      const bigW = isDesktop ? Number(((usablePct - gapPct) / 2).toFixed(2)) : usablePct;
      const bigBlk = makeCardBlock(images[0], {
        widthPercent: bigW,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: 1,
        cropPreset: isDesktop ? '1:1' : '4:3',
        borderRadius: 18,
        padding: 5,
        frameBg: '#0d2b22',
        shadow: 'elevated',
        motionPreset: 'ken-burns',
        showCaption: true,
        captionStyle: 'overlay',
        captionBadge: 'Royal Exhibition',
        captionTitle: 'Emerald Velvet Collection',
        ctaLabel: 'Explore Gallery',
      });
      out.push(bigBlk);

      const minis = [
        cyclePick(images, 1),
        cyclePick(images, 2),
        cyclePick(images, 3),
        cyclePick(images, 4),
      ];
      if (isDesktop) {
        const rightX = Number((padPct + bigW + gapPct).toFixed(2));
        const miniW = Number(((bigW - gapPct) / 2).toFixed(2));
        const miniH = Math.round((miniW / 100) * cfg.deviceWidth);
        minis.forEach((img, idx) => {
          const r = Math.floor(idx / 2);
          const c = idx % 2;
          out.push(
            makeCardBlock(img, {
              widthPercent: miniW,
              xPercent: Number((rightX + c * (miniW + gapPct)).toFixed(2)),
              yPx: cursorY + r * (miniH + cfg.blockGap),
              zIndex: 2 + idx,
              cropPreset: '1:1',
              borderRadius: 14,
              padding: 4,
              frameBg: '#0d2b22',
              shadow: 'elevated',
              motionPreset: 'hover-lift',
            })
          );
        });
        cursorY += Math.max(estimateBlockHeightPx(bigBlk, cfg.deviceWidth), miniH * 2 + cfg.blockGap) + cfg.blockGap + 6;
      } else {
        cursorY += estimateBlockHeightPx(bigBlk, cfg.deviceWidth) + cfg.blockGap;
        const miniGrid = buildMultiColRows(minis, 2, cursorY, 2, cfg, {
          cropPreset: '1:1',
          borderRadius: 14,
          padding: 4,
          frameBg: '#0d2b22',
          shadow: 'elevated',
          motionPreset: 'hover-lift',
        });
        out.push(...miniGrid.blocks);
        cursorY = miniGrid.nextY;
      }

      const panoStrip = makeStripBlock({
        images,
        title: 'Panoramic Velvet Filmstrip',
        cfg,
        yPx: cursorY,
        zIndex: 10,
        mobileCardWidthPct: 72,
        aspect: '16:9',
        borderRadius: 16,
        frameBg: '#0d2b22',
        autoPlay: true,
      });
      out.push(panoStrip);
      cursorY += estimateBlockHeightPx(panoStrip, cfg.deviceWidth) + cfg.blockGap;

      const rest = images.length > 5 ? images.slice(5) : images;
      const tailGrid = buildMultiColRows(rest, isDesktop ? 3 : 2, cursorY, 14, cfg, {
        cropPreset: '4:5',
        borderRadius: 14,
        padding: 5,
        frameBg: '#0d2b22',
        shadow: 'elevated',
        showCaption: true,
        motionPreset: 'fade-up',
      });
      out.push(...tailGrid.blocks);
      break;
    }
  }

  return out;
}

const TEMPLATE_THEME_BG: Partial<Record<PageTemplateId, string>> = {
  'dark-luxury-drop': '#0f172a',
  'motion-dark-cyber-drop': '#0f172a',
  'ultra-atelier-editorial': '#faf7f2',
  'ultra-noir-flagship': '#090d16',
  'ultra-bento-architect': '#f1f5f9',
  'ultra-polaroid-scrapbook': '#fff7ed',
  'ultra-blush-bloom': '#fff1f2',
  'ultra-emerald-gallery': '#061a14',
};

export function applyPageTemplate(
  templateId: PageTemplateId,
  images: TemplateInputImage[],
  mobileConfig: MobilePageConfig,
  desktopConfig: MobilePageConfig
): {
  mobileBlocks: MobileImageBlock[];
  desktopBlocks: MobileImageBlock[];
  recommendedPageBg?: string;
} {
  if (images.length === 0) {
    return { mobileBlocks: [], desktopBlocks: [] };
  }

  const themeBg = TEMPLATE_THEME_BG[templateId];
  const resolvedMobCfg = themeBg ? { ...mobileConfig, pageBg: themeBg } : mobileConfig;
  const resolvedDskCfg = themeBg ? { ...desktopConfig, pageBg: themeBg } : desktopConfig;

  const mobileBlocks = buildSectionForConfig(templateId, images, resolvedMobCfg);
  const desktopBlocks = buildSectionForConfig(templateId, images, resolvedDskCfg);

  return {
    mobileBlocks,
    desktopBlocks,
    recommendedPageBg: themeBg,
  };
}
