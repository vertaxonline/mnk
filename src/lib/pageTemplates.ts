import {
  buildAutoDesktopFromMobile,
  createCarouselBlock,
  createDefaultBlock,
  estimateBlockHeightPx,
  type CarouselSlideItem,
  type MobileImageBlock,
  type MobilePageConfig,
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

export type PageTemplateId =
  | 'hero-swipe'
  | 'swipe-strip'
  | 'product-grid-2'
  | 'hero-grid-4'
  | 'editorial-collage'
  | 'dual-swipe';

export interface PageTemplateDefinition {
  id: PageTemplateId;
  name: string;
  subtitle: string;
  badge: string;
  minImages: number;
}

export const PAGE_TEMPLATES: PageTemplateDefinition[] = [
  {
    id: 'hero-swipe',
    name: 'Hero + Left-Right Swipe',
    subtitle: 'Top banner followed by a horizontally scrollable swipe strip of products.',
    badge: 'Popular',
    minImages: 2,
  },
  {
    id: 'swipe-strip',
    name: 'Left-Right Scroll Strip',
    subtitle: 'Full horizontal swipe carousel — ideal for multi-photo products (image1–image4).',
    badge: 'Swipe',
    minImages: 2,
  },
  {
    id: 'product-grid-2',
    name: '2-Column Product Grid',
    subtitle: 'Clean 2-per-row mobile catalog that auto-expands into 3–4 columns on desktop.',
    badge: 'Grid',
    minImages: 2,
  },
  {
    id: 'hero-grid-4',
    name: 'Banner + 2×2 Grid',
    subtitle: 'Wide campaign banner on top with a tidy 2-column showcase underneath.',
    badge: 'Storefront',
    minImages: 3,
  },
  {
    id: 'dual-swipe',
    name: 'Dual Category Swipe Rows',
    subtitle: 'Hero banner plus two independent left-right scrollable product strips.',
    badge: 'Multi-Row',
    minImages: 3,
  },
  {
    id: 'editorial-collage',
    name: 'Editorial Showcase',
    subtitle: 'Featured hero alternating with paired side-by-side spotlight cards.',
    badge: 'Editorial',
    minImages: 2,
  },
];

function toCarouselSlide(img: TemplateInputImage, idx: number): CarouselSlideItem {
  return {
    id: `slide-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    sourceName: img.sourceName,
    sourceFolder: img.sourceFolder,
    sourceProvider: img.sourceProvider,
    srcUrl: img.srcUrl,
    fallbackUrl: img.fallbackUrl,
    naturalWidth: img.naturalWidth || 1000,
    naturalHeight: img.naturalHeight || 1000,
  };
}

function makeCardBlock(
  img: TemplateInputImage,
  opts: {
    widthPercent: number;
    xPercent: number;
    yPx: number;
    zIndex: number;
    borderRadius?: number;
    shadow?: MobileImageBlock['shadow'];
  }
): MobileImageBlock {
  const blk = createDefaultBlock({
    sourceName: img.sourceName,
    sourceFolder: img.sourceFolder,
    sourceProvider: img.sourceProvider,
    srcUrl: img.srcUrl,
    fallbackUrl: img.fallbackUrl,
    naturalWidth: img.naturalWidth || 1000,
    naturalHeight: img.naturalHeight || 1000,
  });
  return {
    ...blk,
    widthPercent: opts.widthPercent,
    xPercent: opts.xPercent,
    yPx: Math.round(opts.yPx),
    zIndex: opts.zIndex,
    borderRadius: opts.borderRadius ?? 12,
    shadow: opts.shadow ?? 'soft',
  };
}

function buildTwoColumnRows(
  items: TemplateInputImage[],
  startY: number,
  startZ: number,
  mobileConfig: MobilePageConfig
): { blocks: MobileImageBlock[]; nextY: number } {
  const padPct = Number(((mobileConfig.pagePadding / mobileConfig.deviceWidth) * 100).toFixed(2));
  const gapPct = Number(((mobileConfig.blockGap / mobileConfig.deviceWidth) * 100).toFixed(2));
  const usablePct = Math.max(50, 100 - padPct * 2);
  const colW = Number(((usablePct - gapPct) / 2).toFixed(2));

  const blocks: MobileImageBlock[] = [];
  let cursorY = startY;
  let z = startZ;

  for (let i = 0; i < items.length; i += 2) {
    const leftImg = items[i];
    const rightImg = items[i + 1];

    if (!rightImg) {
      const singleBlk = makeCardBlock(leftImg, {
        widthPercent: Number(usablePct.toFixed(2)),
        xPercent: padPct,
        yPx: cursorY,
        zIndex: z++,
      });
      blocks.push(singleBlk);
      cursorY += estimateBlockHeightPx(singleBlk, mobileConfig.deviceWidth) + mobileConfig.blockGap;
      break;
    }

    const leftBlk = makeCardBlock(leftImg, {
      widthPercent: colW,
      xPercent: padPct,
      yPx: cursorY,
      zIndex: z++,
    });
    const rightBlk = makeCardBlock(rightImg, {
      widthPercent: colW,
      xPercent: Number((padPct + colW + gapPct).toFixed(2)),
      yPx: cursorY,
      zIndex: z++,
    });
    const rowH = Math.max(
      estimateBlockHeightPx(leftBlk, mobileConfig.deviceWidth),
      estimateBlockHeightPx(rightBlk, mobileConfig.deviceWidth)
    );
    blocks.push(leftBlk, rightBlk);
    cursorY += rowH + mobileConfig.blockGap;
  }

  return { blocks, nextY: cursorY };
}

export function applyPageTemplate(
  templateId: PageTemplateId,
  images: TemplateInputImage[],
  mobileConfig: MobilePageConfig,
  desktopConfig: MobilePageConfig
): { mobileBlocks: MobileImageBlock[]; desktopBlocks: MobileImageBlock[] } {
  if (images.length === 0) {
    return { mobileBlocks: [], desktopBlocks: [] };
  }

  const padPct = Number(((mobileConfig.pagePadding / mobileConfig.deviceWidth) * 100).toFixed(2));
  const usablePct = Number(Math.max(50, 100 - padPct * 2).toFixed(2));
  let cursorY = mobileConfig.showHeaderBar ? 48 : mobileConfig.pagePadding;
  const mobileBlocks: MobileImageBlock[] = [];

  if (templateId === 'swipe-strip') {
    const slides = images.map(toCarouselSlide);
    const strip = createCarouselBlock({
      slides,
      title: 'Swipe Gallery',
      widthPercent: usablePct,
      xPercent: padPct,
      yPx: cursorY,
      zIndex: 1,
      cardWidthPct: images.length === 1 ? 86 : 64,
      gapPx: Math.max(8, mobileConfig.blockGap),
      aspectRatio: '4:5',
    });
    mobileBlocks.push(strip);
  } else if (templateId === 'hero-swipe') {
    const hero = makeCardBlock(images[0], {
      widthPercent: usablePct,
      xPercent: padPct,
      yPx: cursorY,
      zIndex: 1,
      borderRadius: 14,
      shadow: 'soft',
    });
    mobileBlocks.push(hero);
    cursorY += estimateBlockHeightPx(hero, mobileConfig.deviceWidth) + mobileConfig.blockGap;

    const stripSource = images.length > 1 ? images.slice(1) : images;
    const strip = createCarouselBlock({
      slides: stripSource.map(toCarouselSlide),
      title: 'Featured Products',
      widthPercent: usablePct,
      xPercent: padPct,
      yPx: cursorY,
      zIndex: 2,
      cardWidthPct: 45,
      gapPx: Math.max(8, mobileConfig.blockGap),
      aspectRatio: '1:1',
    });
    strip.showCaption = true;
    mobileBlocks.push(strip);
  } else if (templateId === 'product-grid-2') {
    const { blocks } = buildTwoColumnRows(images, cursorY, 1, mobileConfig);
    mobileBlocks.push(...blocks);
  } else if (templateId === 'hero-grid-4') {
    const hero = makeCardBlock(images[0], {
      widthPercent: usablePct,
      xPercent: padPct,
      yPx: cursorY,
      zIndex: 1,
      borderRadius: 14,
    });
    mobileBlocks.push(hero);
    cursorY += estimateBlockHeightPx(hero, mobileConfig.deviceWidth) + mobileConfig.blockGap;

    if (images.length > 1) {
      const { blocks } = buildTwoColumnRows(images.slice(1), cursorY, 2, mobileConfig);
      mobileBlocks.push(...blocks);
    }
  } else if (templateId === 'dual-swipe') {
    const hero = makeCardBlock(images[0], {
      widthPercent: usablePct,
      xPercent: padPct,
      yPx: cursorY,
      zIndex: 1,
      borderRadius: 14,
    });
    mobileBlocks.push(hero);
    cursorY += estimateBlockHeightPx(hero, mobileConfig.deviceWidth) + mobileConfig.blockGap;

    const remaining = images.length > 1 ? images.slice(1) : images;
    const mid = Math.max(1, Math.ceil(remaining.length / 2));
    const row1Slides = remaining.slice(0, mid);
    const row2Slides = remaining.slice(mid).length > 0 ? remaining.slice(mid) : remaining;

    const strip1 = createCarouselBlock({
      slides: row1Slides.map(toCarouselSlide),
      title: 'Trending Picks',
      widthPercent: usablePct,
      xPercent: padPct,
      yPx: cursorY,
      zIndex: 2,
      cardWidthPct: 46,
      gapPx: Math.max(8, mobileConfig.blockGap),
      aspectRatio: '1:1',
    });
    strip1.showCaption = true;
    mobileBlocks.push(strip1);
    cursorY += estimateBlockHeightPx(strip1, mobileConfig.deviceWidth) + mobileConfig.blockGap;

    const strip2 = createCarouselBlock({
      slides: row2Slides.map(toCarouselSlide),
      title: 'More To Explore',
      widthPercent: usablePct,
      xPercent: padPct,
      yPx: cursorY,
      zIndex: 3,
      cardWidthPct: 42,
      gapPx: Math.max(8, mobileConfig.blockGap),
      aspectRatio: '4:3',
    });
    strip2.showCaption = true;
    mobileBlocks.push(strip2);
  } else if (templateId === 'editorial-collage') {
    let idx = 0;
    let z = 1;
    while (idx < images.length) {
      const feature = makeCardBlock(images[idx], {
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: cursorY,
        zIndex: z++,
        borderRadius: 14,
      });
      mobileBlocks.push(feature);
      cursorY += estimateBlockHeightPx(feature, mobileConfig.deviceWidth) + mobileConfig.blockGap;
      idx++;

      if (idx < images.length) {
        const pair = images.slice(idx, idx + 2);
        const { blocks, nextY } = buildTwoColumnRows(pair, cursorY, z, mobileConfig);
        mobileBlocks.push(...blocks);
        cursorY = nextY;
        z += blocks.length;
        idx += pair.length;
      }
    }
  }

  const desktopBlocks = buildAutoDesktopFromMobile(mobileBlocks, desktopConfig);
  return { mobileBlocks, desktopBlocks };
}
