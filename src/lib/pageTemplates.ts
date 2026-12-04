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
  // 10 Half / Section Templates ("half kaam ke liye")
  | 'half-hero-banner'
  | 'half-bento-1plus2'
  | 'half-bento-2plus1'
  | 'half-3col-row'
  | 'half-4col-circles'
  | 'half-2col-pair'
  | 'half-swipe-row'
  | 'half-overlap-collage'
  | 'half-framed-trio'
  | 'half-4grid-quad';

export interface PageTemplateDefinition {
  id: PageTemplateId;
  category: TemplateCategory;
  name: string;
  subtitle: string;
  badge: string;
  minImages: number;
  recommendedImages: number;
}

export const PAGE_TEMPLATES: PageTemplateDefinition[] = [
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
    slides: images.map((img, i) => toCarouselSlide(img, i)),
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
  }

  return out;
}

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

  const mobileBlocks = buildSectionForConfig(templateId, images, mobileConfig);
  const desktopBlocks = buildSectionForConfig(templateId, images, desktopConfig);

  return {
    mobileBlocks,
    desktopBlocks,
    recommendedPageBg: templateId === 'dark-luxury-drop' ? '#0f172a' : undefined,
  };
}
