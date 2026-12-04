export type CropPreset = 'original' | 'free' | '1:1' | '4:5' | '4:3' | '16:9' | '9:16';
export type FitMode = 'contain' | 'cover';
export type AlignMode = 'left' | 'center' | 'right';
export type ShadowPreset = 'none' | 'border' | 'soft' | 'elevated';
export type OutputFormat = 'webp' | 'png' | 'jpeg';
export type BlockSpan = 'full' | 'half';
export type MotionPreset =
  | 'none'
  | 'fade-up'
  | 'float-y'
  | 'ken-burns'
  | 'pulse-glow'
  | 'shimmer-sweep'
  | 'hover-lift'
  | 'tilt-sway';

export interface CropRect {
  x: number; // 0..100 %
  y: number; // 0..100 %
  width: number; // 1..100 %
  height: number; // 1..100 %
}

export type CarouselAspect = '1:1' | '4:5' | '4:3' | '16:9';

export interface CarouselSlideItem {
  id: string;
  sourceName: string;
  sourceFolder: string;
  sourceProvider: 'github' | 'imgbb' | 'imagekit' | 'cloudinary' | 'local';
  srcUrl: string;
  fallbackUrl?: string;
  naturalWidth?: number;
  naturalHeight?: number;
  captionTitle?: string;
  captionSubtitle?: string;
  ctaLabel?: string;
}

export interface MobileImageBlock {
  id: string;
  blockType?: 'image' | 'carousel';
  carouselSlides?: CarouselSlideItem[];
  carouselCardWidthPct?: number; // % of container width per card (e.g. 46 on mobile, 24 on desktop)
  carouselGapPx?: number;
  carouselAspectRatio?: CarouselAspect;
  carouselAutoPlay?: boolean;
  motionPreset?: MotionPreset;
  motionDelayMs?: number;
  sourceName: string;
  sourceFolder: string;
  sourceProvider: 'github' | 'imgbb' | 'imagekit' | 'cloudinary' | 'local';
  srcUrl: string;
  fallbackUrl?: string;
  naturalWidth: number;
  naturalHeight: number;
  rotation: number; // -180..180 deg (crop-source rotation)
  canvasRotation: number; // -180..180 deg (freeform card tilt/rotation on mobile canvas)
  flipH: boolean;
  flipV: boolean;
  crop: CropRect;
  cropPreset: CropPreset;
  fitMode: FitMode;
  colSpan: BlockSpan;
  widthPercent: number; // 10..100 % of phone width
  xPercent: number; // 0..95 % from left on freeform canvas
  yPx: number; // 0..4000 px from top in reference deviceWidth coordinates
  zIndex: number; // layering order for overlap
  leftPercent: number | null;
  align: AlignMode;
  marginTop: number;
  borderRadius: number; // px
  padding: number; // px
  frameBg: string; // 'transparent' or hex
  shadow: ShadowPreset;
  brightness: number; // 60..140
  contrast: number; // 60..140
  saturate: number; // 0..160
  targetMaxWidth: number | null;
  outputFormat: OutputFormat;
  outputQuality: number; // 40..100
  captionTitle: string;
  captionSubtitle: string;
  ctaLabel: string;
  showCaption: boolean;
  captionStyle?: 'below' | 'overlay';
  captionBadge?: string;
}

export type DeviceCanvasWidth = 360 | 390 | 430 | 1024 | 1280 | 1440;

export interface MobilePageConfig {
  deviceWidth: DeviceCanvasWidth;
  pageBg: string;
  pagePadding: number;
  blockGap: number;
  showHeaderBar: boolean;
  headerTitle: string;
}

export interface RenderedImageOutput {
  blob: Blob;
  base64: string;
  mimeType: string;
  extension: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export const DEFAULT_CROP: CropRect = { x: 0, y: 0, width: 100, height: 100 };

export function createDefaultBlock(params: {
  sourceName: string;
  sourceFolder: string;
  sourceProvider: MobileImageBlock['sourceProvider'];
  srcUrl: string;
  fallbackUrl?: string;
  naturalWidth?: number;
  naturalHeight?: number;
}): MobileImageBlock {
  return {
    id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    sourceName: params.sourceName,
    sourceFolder: params.sourceFolder,
    sourceProvider: params.sourceProvider,
    srcUrl: params.srcUrl,
    fallbackUrl: params.fallbackUrl,
    naturalWidth: params.naturalWidth || 0,
    naturalHeight: params.naturalHeight || 0,
    rotation: 0,
    canvasRotation: 0,
    flipH: false,
    flipV: false,
    crop: { ...DEFAULT_CROP },
    cropPreset: 'original',
    fitMode: 'contain',
    colSpan: 'full',
    widthPercent: 92,
    xPercent: 4,
    yPx: 14,
    zIndex: 1,
    leftPercent: null,
    align: 'center',
    marginTop: 0,
    borderRadius: 10,
    padding: 0,
    frameBg: 'transparent',
    shadow: 'soft',
    brightness: 100,
    contrast: 100,
    saturate: 100,
    targetMaxWidth: null,
    outputFormat: 'webp',
    outputQuality: 88,
    captionTitle: '',
    captionSubtitle: '',
    ctaLabel: '',
    showCaption: false,
  };
}

export function createCarouselBlock(params: {
  slides: CarouselSlideItem[];
  title?: string;
  widthPercent?: number;
  xPercent?: number;
  yPx?: number;
  zIndex?: number;
  cardWidthPct?: number;
  gapPx?: number;
  aspectRatio?: CarouselAspect;
}): MobileImageBlock {
  const first = params.slides[0];
  return {
    ...createDefaultBlock({
      sourceName: params.title || first?.sourceName || 'Swipe Carousel',
      sourceFolder: first?.sourceFolder || 'carousel',
      sourceProvider: first?.sourceProvider || 'local',
      srcUrl: first?.srcUrl || '',
      fallbackUrl: first?.fallbackUrl,
      naturalWidth: first?.naturalWidth || 1000,
      naturalHeight: first?.naturalHeight || 1000,
    }),
    id: `car-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    blockType: 'carousel',
    carouselSlides: params.slides,
    carouselCardWidthPct: params.cardWidthPct ?? 46,
    carouselGapPx: params.gapPx ?? 10,
    carouselAspectRatio: params.aspectRatio ?? '1:1',
    widthPercent: params.widthPercent ?? 96,
    xPercent: params.xPercent ?? 2,
    yPx: params.yPx ?? 14,
    zIndex: params.zIndex ?? 1,
    fitMode: 'cover',
    shadow: 'none',
    padding: 0,
    frameBg: 'transparent',
    borderRadius: 12,
    captionTitle: params.title || '',
  };
}

export function getCarouselAspectRatioNumber(aspect: CarouselAspect = '1:1'): number {
  switch (aspect) {
    case '4:5':
      return 4 / 5;
    case '4:3':
      return 4 / 3;
    case '16:9':
      return 16 / 9;
    default:
      return 1;
  }
}

export function normalizeRotation(deg: number): number {
  let r = deg % 360;
  if (r > 180) r -= 360;
  if (r <= -180) r += 360;
  return Math.round(r);
}

export function getRotatedDimensions(
  naturalWidth: number,
  naturalHeight: number,
  rotationDeg: number
): { rotW: number; rotH: number } {
  const w = naturalWidth > 0 ? naturalWidth : 1000;
  const h = naturalHeight > 0 ? naturalHeight : 1000;
  const rad = (rotationDeg * Math.PI) / 180;
  const absCos = Math.abs(Math.cos(rad));
  const absSin = Math.abs(Math.sin(rad));
  return {
    rotW: Math.max(1, w * absCos + h * absSin),
    rotH: Math.max(1, w * absSin + h * absCos),
  };
}

export function estimateBlockHeightPx(block: MobileImageBlock, deviceWidth: number): number {
  const cardW = (block.widthPercent / 100) * deviceWidth;
  if (block.blockType === 'carousel') {
    const innerW = Math.max(24, cardW - block.padding * 2);
    const slidePct = Math.max(18, Math.min(95, block.carouselCardWidthPct ?? 46));
    const slideW = (slidePct / 100) * innerW;
    const ratio = getCarouselAspectRatioNumber(block.carouselAspectRatio ?? '1:1');
    const slideImgH = slideW / ratio;
    const hasSlideCaptions = (block.carouselSlides ?? []).some(
      (s) => s.captionTitle || s.captionSubtitle || s.ctaLabel
    );
    const headerH = block.showCaption && block.captionTitle ? 26 : 0;
    const slideCapH = hasSlideCaptions ? 34 : 0;
    return Math.max(60, Math.round(headerH + slideImgH + slideCapH + block.padding * 2 + 4));
  }

  const imgAreaW = Math.max(8, cardW - block.padding * 2);
  const { rotW, rotH } = getRotatedDimensions(
    block.naturalWidth || 1000,
    block.naturalHeight || 1000,
    block.rotation
  );
  const cropW = Math.max(1, (block.crop.width / 100) * rotW);
  const cropH = Math.max(1, (block.crop.height / 100) * rotH);
  const imgAreaH = imgAreaW * (cropH / cropW);
  const captionH =
    block.showCaption &&
    block.captionStyle !== 'overlay' &&
    (block.captionTitle || block.captionSubtitle || block.ctaLabel)
      ? 54
      : 0;
  return Math.max(24, Math.round(imgAreaH + block.padding * 2 + captionH));
}

export function isDarkHexColor(hex?: string): boolean {
  if (!hex || typeof hex !== 'string') return false;
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{3,8}$/.test(clean)) return false;
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luma < 0.45;
}

export function computeFreeCanvasHeightPx(
  blocks: MobileImageBlock[],
  config: MobilePageConfig
): number {
  const isDesktop = config.deviceWidth >= 768;
  const minH = isDesktop
    ? Math.round(config.deviceWidth * 0.56)
    : Math.round(config.deviceWidth * 2.15);
  if (blocks.length === 0) return minH;
  const headerOffset = config.showHeaderBar ? 44 : 0;
  let maxBottom = headerOffset;
  for (const blk of blocks) {
    const h = estimateBlockHeightPx(blk, config.deviceWidth);
    const bottom = blk.yPx + h + Math.max(16, config.pagePadding);
    if (bottom > maxBottom) maxBottom = bottom;
  }
  return Math.max(minH, Math.ceil(maxBottom));
}

export function getPresetAspectRatio(preset: CropPreset): number | null {
  switch (preset) {
    case '1:1':
      return 1;
    case '4:5':
      return 4 / 5;
    case '4:3':
      return 4 / 3;
    case '16:9':
      return 16 / 9;
    case '9:16':
      return 9 / 16;
    default:
      return null;
  }
}

export function computeCenteredCropForPreset(
  preset: CropPreset,
  naturalWidth: number,
  naturalHeight: number,
  rotationDeg = 0
): CropRect {
  if (preset === 'original' || preset === 'free' || naturalWidth <= 0 || naturalHeight <= 0) {
    return { ...DEFAULT_CROP };
  }
  const targetRatio = getPresetAspectRatio(preset);
  if (!targetRatio) return { ...DEFAULT_CROP };

  const { rotW, rotH } = getRotatedDimensions(naturalWidth, naturalHeight, rotationDeg);
  const sourceRatio = rotW / rotH;
  if (Math.abs(sourceRatio - targetRatio) < 0.01) {
    return { ...DEFAULT_CROP };
  }

  if (sourceRatio > targetRatio) {
    const widthPct = Math.max(10, Math.min(100, (targetRatio / sourceRatio) * 100));
    return {
      x: (100 - widthPct) / 2,
      y: 0,
      width: widthPct,
      height: 100,
    };
  }
  const heightPct = Math.max(10, Math.min(100, (sourceRatio / targetRatio) * 100));
  return {
    x: 0,
    y: (100 - heightPct) / 2,
    width: 100,
    height: heightPct,
  };
}

export function loadCorsImage(
  srcUrl: string,
  fallbackUrl?: string
): Promise<{ img: HTMLImageElement; corsClean: boolean }> {
  const tryLoad = (url: string, withCors: boolean) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      if (withCors) {
        img.crossOrigin = 'anonymous';
      }
      img.referrerPolicy = 'no-referrer';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = url;
    });

  return (async () => {
    try {
      const img = await tryLoad(srcUrl, true);
      return { img, corsClean: true };
    } catch {
      if (fallbackUrl && fallbackUrl !== srcUrl) {
        try {
          const img = await tryLoad(fallbackUrl, true);
          return { img, corsClean: true };
        } catch {
          // continue to non-CORS fallback
        }
      }
      const img = await tryLoad(srcUrl, false);
      return { img, corsClean: false };
    }
  })();
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Failed to encode blob.'));
        return;
      }
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to encode image bytes.'));
    reader.readAsDataURL(blob);
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mimeType, quality));
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function renderRotatedSourceCanvas(
  img: HTMLImageElement,
  rotationDeg: number,
  flipH: boolean,
  flipV: boolean
): HTMLCanvasElement {
  const natW = img.naturalWidth;
  const natH = img.naturalHeight;
  const { rotW, rotH } = getRotatedDimensions(natW, natH, rotationDeg);
  const w = Math.round(rotW);
  const h = Math.round(rotH);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(w / 2, h / 2);
  ctx.rotate((rotationDeg * Math.PI) / 180);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  ctx.drawImage(img, -natW / 2, -natH / 2, natW, natH);
  return canvas;
}

export function getCroppedPixelDimensions(block: MobileImageBlock): {
  cropW: number;
  cropH: number;
  exportW: number;
  exportH: number;
} {
  const { rotW, rotH } = getRotatedDimensions(
    block.naturalWidth || 800,
    block.naturalHeight || 800,
    block.rotation
  );
  const cropW = Math.max(1, Math.round((block.crop.width / 100) * rotW));
  const cropH = Math.max(1, Math.round((block.crop.height / 100) * rotH));

  if (block.targetMaxWidth && block.targetMaxWidth > 0 && cropW > block.targetMaxWidth) {
    const scale = block.targetMaxWidth / cropW;
    return {
      cropW,
      cropH,
      exportW: Math.max(1, Math.round(cropW * scale)),
      exportH: Math.max(1, Math.round(cropH * scale)),
    };
  }
  return { cropW, cropH, exportW: cropW, exportH: cropH };
}

export async function renderBlockImageOutput(
  block: MobileImageBlock,
  options: { includeDesignFrame: boolean }
): Promise<RenderedImageOutput> {
  const { img, corsClean } = await loadCorsImage(block.srcUrl, block.fallbackUrl);
  if (!corsClean) {
    throw new Error(
      'This remote image host blocks browser canvas export (CORS). Upload the image via GitHub, ImageKit, or Cloudinary to export pixels.'
    );
  }

  const rotatedSource = renderRotatedSourceCanvas(img, block.rotation, block.flipH, block.flipV);
  const rotW = rotatedSource.width;
  const rotH = rotatedSource.height;

  const sx = Math.max(0, Math.round((block.crop.x / 100) * rotW));
  const sy = Math.max(0, Math.round((block.crop.y / 100) * rotH));
  const sw = Math.max(1, Math.min(rotW - sx, Math.round((block.crop.width / 100) * rotW)));
  const sh = Math.max(1, Math.min(rotH - sy, Math.round((block.crop.height / 100) * rotH)));

  let outImgW = sw;
  let outImgH = sh;
  if (block.targetMaxWidth && block.targetMaxWidth > 0 && sw > block.targetMaxWidth) {
    const ratio = block.targetMaxWidth / sw;
    outImgW = Math.max(1, Math.round(sw * ratio));
    outImgH = Math.max(1, Math.round(sh * ratio));
  }

  const pad = options.includeDesignFrame ? Math.round((block.padding / 390) * outImgW) : 0;
  const radius = options.includeDesignFrame ? Math.round((block.borderRadius / 390) * outImgW) : 0;
  const canvasW = outImgW + pad * 2;
  const canvasH = outImgH + pad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas context unavailable.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (options.includeDesignFrame && block.frameBg !== 'transparent') {
    ctx.fillStyle = block.frameBg;
    drawRoundedRectPath(ctx, 0, 0, canvasW, canvasH, radius + Math.round(pad * 0.4));
    ctx.fill();
  } else if (block.outputFormat === 'jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasW, canvasH);
  }

  ctx.save();
  if (options.includeDesignFrame && radius > 0) {
    drawRoundedRectPath(ctx, pad, pad, outImgW, outImgH, radius);
    ctx.clip();
  }
  ctx.filter = `brightness(${block.brightness}%) contrast(${block.contrast}%) saturate(${block.saturate}%)`;
  ctx.drawImage(rotatedSource, sx, sy, sw, sh, pad, pad, outImgW, outImgH);
  ctx.restore();

  const mimeType =
    block.outputFormat === 'png'
      ? 'image/png'
      : block.outputFormat === 'jpeg'
        ? 'image/jpeg'
        : 'image/webp';
  const extension = block.outputFormat === 'jpeg' ? 'jpg' : block.outputFormat;
  const qualityArg =
    block.outputFormat === 'png' ? undefined : Math.min(1, Math.max(0.35, block.outputQuality / 100));

  const blob = await canvasToBlob(canvas, mimeType, qualityArg);
  if (!blob) {
    throw new Error('Could not encode output image.');
  }
  const base64 = await blobToBase64(blob);

  return {
    blob,
    base64,
    mimeType,
    extension,
    width: canvasW,
    height: canvasH,
    sizeBytes: blob.size,
  };
}

export async function renderMobilePageToPng(
  blocks: MobileImageBlock[],
  config: MobilePageConfig
): Promise<Blob> {
  const scale = 2;
  const pageW = config.deviceWidth;
  const sorted = [...blocks].sort((a, b) => a.zIndex - b.zIndex);

  const prepared = await Promise.all(
    sorted.map(async (blk) => {
      if (blk.blockType === 'carousel') {
        const slides = blk.carouselSlides ?? [];
        const slideImgs = await Promise.all(
          slides.slice(0, 6).map(async (s) => {
            try {
              const { img, corsClean } = await loadCorsImage(s.srcUrl, s.fallbackUrl);
              return corsClean ? img : null;
            } catch {
              return null;
            }
          })
        );
        const cardW = Math.max(24, Math.round((blk.widthPercent / 100) * pageW));
        const cardH = estimateBlockHeightPx(blk, pageW);
        const cardX = Math.round((blk.xPercent / 100) * pageW);
        const cardY = Math.round(blk.yPx);
        return {
          blk,
          isCarousel: true as const,
          slideImgs,
          rotatedCanvas: null,
          sx: 0,
          sy: 0,
          sw: 1,
          sh: 1,
          cardX,
          cardY,
          cardW,
          imgAreaW: cardW - blk.padding * 2,
          imgAreaH: cardH - blk.padding * 2,
          cardH,
          captionH: 0,
        };
      }

      const { img, corsClean } = await loadCorsImage(blk.srcUrl, blk.fallbackUrl);
      if (!corsClean) {
        throw new Error(
          `Image "${blk.sourceName}" is hosted on a server that blocks canvas export. Replace with GitHub/ImageKit/Cloudinary or local image to export PNG.`
        );
      }
      const rotatedCanvas = renderRotatedSourceCanvas(img, blk.rotation, blk.flipH, blk.flipV);
      const rotW = rotatedCanvas.width;
      const rotH = rotatedCanvas.height;
      const sx = Math.max(0, Math.round((blk.crop.x / 100) * rotW));
      const sy = Math.max(0, Math.round((blk.crop.y / 100) * rotH));
      const sw = Math.max(1, Math.min(rotW - sx, Math.round((blk.crop.width / 100) * rotW)));
      const sh = Math.max(1, Math.min(rotH - sy, Math.round((blk.crop.height / 100) * rotH)));

      const cardW = Math.max(24, Math.round((blk.widthPercent / 100) * pageW));
      const imgAreaW = Math.max(12, cardW - blk.padding * 2);
      const imgAreaH = Math.round(imgAreaW * (sh / sw));
      const captionH =
        blk.showCaption && (blk.captionTitle || blk.captionSubtitle || blk.ctaLabel) ? 54 : 0;
      const cardH = imgAreaH + blk.padding * 2 + captionH;
      const cardX = Math.round((blk.xPercent / 100) * pageW);
      const cardY = Math.round(blk.yPx);
      return {
        blk,
        isCarousel: false as const,
        slideImgs: [] as Array<HTMLImageElement | null>,
        rotatedCanvas,
        sx,
        sy,
        sw,
        sh,
        cardX,
        cardY,
        cardW,
        imgAreaW,
        imgAreaH,
        cardH,
        captionH,
      };
    })
  );

  const isDesktop = pageW >= 768;
  const maxContentY = prepared.reduce(
    (max, item) => Math.max(max, item.cardY + item.cardH + config.pagePadding),
    config.showHeaderBar ? 60 : 320
  );
  const minPngH = isDesktop ? Math.round(pageW * 0.56) : Math.round(pageW * 1.65);
  const totalH = Math.max(minPngH, Math.ceil(maxContentY));

  const canvas = document.createElement('canvas');
  canvas.width = pageW * scale;
  canvas.height = totalH * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');

  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.fillStyle = config.pageBg;
  ctx.fillRect(0, 0, pageW, totalH);

  if (config.showHeaderBar) {
    ctx.fillStyle = config.pageBg === '#0f172a' ? '#ffffff' : '#0f172a';
    ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(config.headerTitle || 'Mobile Showcase', config.pagePadding, 26);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(config.pagePadding, 36);
    ctx.lineTo(pageW - config.pagePadding, 36);
    ctx.stroke();
  }

  for (const item of prepared) {
    const { blk, rotatedCanvas, sx, sy, sw, sh, cardX, cardY, cardW, imgAreaW, imgAreaH, cardH } =
      item;
    const cx = cardX + cardW / 2;
    const cy = cardY + cardH / 2;

    ctx.save();
    if (blk.canvasRotation !== 0) {
      ctx.translate(cx, cy);
      ctx.rotate((blk.canvasRotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    if (item.isCarousel) {
      const innerW = Math.max(24, cardW - blk.padding * 2);
      const slidePct = Math.max(18, Math.min(95, blk.carouselCardWidthPct ?? 46));
      const slideW = (slidePct / 100) * innerW;
      const gap = blk.carouselGapPx ?? 10;
      const ratio = getCarouselAspectRatioNumber(blk.carouselAspectRatio ?? '1:1');
      const slideH = slideW / ratio;
      const headerH = blk.showCaption && blk.captionTitle ? 24 : 0;
      if (headerH > 0) {
        ctx.fillStyle = config.pageBg === '#0f172a' ? '#ffffff' : '#0f172a';
        ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(blk.captionTitle, cardX + blk.padding, cardY + blk.padding + 14);
      }
      ctx.save();
      drawRoundedRectPath(ctx, cardX + blk.padding, cardY + blk.padding + headerH, innerW, cardH - headerH, blk.borderRadius);
      ctx.clip();
      let sxCursor = cardX + blk.padding;
      for (const sImg of item.slideImgs) {
        if (sxCursor > cardX + cardW) break;
        if (sImg) {
          ctx.save();
          drawRoundedRectPath(ctx, sxCursor, cardY + blk.padding + headerH, slideW, slideH, Math.max(4, blk.borderRadius));
          ctx.clip();
          ctx.drawImage(sImg, sxCursor, cardY + blk.padding + headerH, slideW, slideH);
          ctx.restore();
        }
        sxCursor += slideW + gap;
      }
      ctx.restore();
      ctx.restore();
      continue;
    }

    ctx.save();
    if (blk.shadow === 'soft' || blk.shadow === 'elevated') {
      ctx.shadowColor =
        blk.shadow === 'elevated' ? 'rgba(15, 23, 42, 0.18)' : 'rgba(15, 23, 42, 0.1)';
      ctx.shadowBlur = blk.shadow === 'elevated' ? 20 : 10;
      ctx.shadowOffsetY = blk.shadow === 'elevated' ? 8 : 3;
    }

    if (blk.frameBg !== 'transparent') {
      ctx.fillStyle = blk.frameBg;
      drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, blk.borderRadius);
      ctx.fill();
    }
    ctx.restore();

    if (blk.shadow === 'border') {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1;
      drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, blk.borderRadius);
      ctx.stroke();
    }

    if (rotatedCanvas) {
      const innerImgRadius = Math.max(0, blk.borderRadius - Math.round(blk.padding * 0.35));
      ctx.save();
      drawRoundedRectPath(
        ctx,
        cardX + blk.padding,
        cardY + blk.padding,
        imgAreaW,
        imgAreaH,
        innerImgRadius
      );
      ctx.clip();
      ctx.filter = `brightness(${blk.brightness}%) contrast(${blk.contrast}%) saturate(${blk.saturate}%)`;
      ctx.drawImage(
        rotatedCanvas,
        sx,
        sy,
        sw,
        sh,
        cardX + blk.padding,
        cardY + blk.padding,
        imgAreaW,
        imgAreaH
      );
      ctx.restore();
    }

    if (item.captionH > 0) {
      const textStartY = cardY + blk.padding + imgAreaH + 20;
      if (blk.captionTitle) {
        ctx.fillStyle = blk.frameBg === '#0f172a' ? '#ffffff' : '#0f172a';
        ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(blk.captionTitle.slice(0, 32), cardX + blk.padding + 4, textStartY);
      }
      if (blk.captionSubtitle) {
        ctx.fillStyle = '#64748b';
        ctx.font = '400 10px "DM Sans", system-ui, sans-serif';
        ctx.fillText(blk.captionSubtitle.slice(0, 40), cardX + blk.padding + 4, textStartY + 16);
      }
    }

    ctx.restore();
  }

  const blob = await canvasToBlob(canvas, 'image/png');
  if (!blob) throw new Error('Unable to render mobile page PNG.');
  return blob;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildAutoDesktopFromMobile(
  mobileBlocks: MobileImageBlock[],
  desktopConfig: MobilePageConfig
): MobileImageBlock[] {
  if (mobileBlocks.length === 0) return [];

  const ordered = [...mobileBlocks].sort((a, b) =>
    Math.abs(a.yPx - b.yPx) <= 18 ? a.xPercent - b.xPercent : a.yPx - b.yPx
  );

  const padPct = Number(((desktopConfig.pagePadding / desktopConfig.deviceWidth) * 100).toFixed(2));
  const gapPct = Number(((desktopConfig.blockGap / desktopConfig.deviceWidth) * 100).toFixed(2));
  const usablePct = Math.max(40, 100 - padPct * 2);
  let cursorY = desktopConfig.showHeaderBar ? 48 : desktopConfig.pagePadding;

  const isWideHero = (blk: MobileImageBlock, idx: number): boolean => {
    if (blk.blockType === 'carousel') return false;
    const { rotW, rotH } = getRotatedDimensions(
      blk.naturalWidth || 1000,
      blk.naturalHeight || 1000,
      blk.rotation
    );
    const cropRatio = ((blk.crop.width / 100) * rotW) / Math.max(1, (blk.crop.height / 100) * rotH);
    if (blk.widthPercent >= 82 && cropRatio >= 1.55) return true;
    if (idx === 0 && ordered.length >= 3 && blk.widthPercent >= 85 && cropRatio >= 1.2) return true;
    return false;
  };

  const result: MobileImageBlock[] = [];
  let rowBuffer: MobileImageBlock[] = [];

  const flushGridRow = () => {
    if (rowBuffer.length === 0) return;
    const cols = rowBuffer.length === 1 ? 1 : rowBuffer.length === 2 ? 2 : rowBuffer.length === 3 ? 3 : 4;
    const maxCols = Math.min(cols, rowBuffer.length);
    for (let start = 0; start < rowBuffer.length; start += maxCols) {
      const slice = rowBuffer.slice(start, start + maxCols);
      const count = slice.length;
      const cellW = Number(
        (
          count === 1
            ? Math.min(72, usablePct)
            : (usablePct - gapPct * (count - 1)) / count
        ).toFixed(2)
      );
      let rowMaxH = 0;
      slice.forEach((src, i) => {
        const xPct =
          count === 1
            ? Number(((100 - cellW) / 2).toFixed(2))
            : Number((padPct + i * (cellW + gapPct)).toFixed(2));
        const mapped: MobileImageBlock = {
          ...src,
          crop: { ...src.crop },
          id: `dsk-auto-${src.id}`,
          widthPercent: cellW,
          xPercent: xPct,
          yPx: Math.round(cursorY),
          zIndex: result.length + 1,
        };
        const h = estimateBlockHeightPx(mapped, desktopConfig.deviceWidth);
        if (h > rowMaxH) rowMaxH = h;
        result.push(mapped);
      });
      cursorY += rowMaxH + desktopConfig.blockGap;
    }
    rowBuffer = [];
  };

  ordered.forEach((blk, idx) => {
    if (blk.blockType === 'carousel') {
      flushGridRow();
      const desktopCardPct = Math.max(20, Math.min(36, Math.round((blk.carouselCardWidthPct ?? 46) * 0.55)));
      const mapped: MobileImageBlock = {
        ...blk,
        crop: { ...blk.crop },
        carouselSlides: blk.carouselSlides?.map((s) => ({ ...s })),
        carouselCardWidthPct: desktopCardPct,
        id: `dsk-auto-${blk.id}`,
        widthPercent: Number(usablePct.toFixed(2)),
        xPercent: padPct,
        yPx: Math.round(cursorY),
        zIndex: result.length + 1,
      };
      const h = estimateBlockHeightPx(mapped, desktopConfig.deviceWidth);
      result.push(mapped);
      cursorY += h + desktopConfig.blockGap;
      return;
    }

    if (isWideHero(blk, idx)) {
      flushGridRow();
      const mapped: MobileImageBlock = {
        ...blk,
        crop: { ...blk.crop },
        id: `dsk-auto-${blk.id}`,
        widthPercent: Number(usablePct.toFixed(2)),
        xPercent: padPct,
        yPx: Math.round(cursorY),
        zIndex: result.length + 1,
      };
      const h = estimateBlockHeightPx(mapped, desktopConfig.deviceWidth);
      result.push(mapped);
      cursorY += h + desktopConfig.blockGap;
      return;
    }

    rowBuffer.push(blk);
    if (rowBuffer.length === 4) {
      flushGridRow();
    }
  });

  flushGridRow();
  return result;
}

export const MOTION_CSS_SNIPPET = `
@keyframes gitcdnFadeUp{0%{opacity:0;transform:translate3d(0,18px,0) scale(.985)}100%{opacity:1;transform:translate3d(0,0,0) scale(1)}}
@keyframes gitcdnFloatY{0%,100%{transform:translate3d(0,0,0)}50%{transform:translate3d(0,-6px,0)}}
@keyframes gitcdnKenBurns{0%,100%{transform:scale(1) translate3d(0,0,0)}50%{transform:scale(1.08) translate3d(-1.5%,-1%,0)}}
@keyframes gitcdnPulseGlow{0%,100%{transform:scale(1);box-shadow:0 6px 20px rgba(37,99,235,.14)}50%{transform:scale(1.018);box-shadow:0 14px 32px rgba(37,99,235,.28)}}
@keyframes gitcdnTiltSway{0%,100%{transform:rotate(-1.4deg)}50%{transform:rotate(1.4deg)}}
@keyframes gitcdnShimmerSweep{0%{transform:translateX(-140%) skewX(-18deg)}55%,100%{transform:translateX(220%) skewX(-18deg)}}
.gitcdn-anim-fade-up{animation:gitcdnFadeUp .72s cubic-bezier(.22,1,.36,1) both}
.gitcdn-anim-float-y{animation:gitcdnFloatY 3.8s ease-in-out infinite;will-change:transform}
.gitcdn-anim-pulse-glow{animation:gitcdnPulseGlow 3.2s ease-in-out infinite;will-change:transform,box-shadow}
.gitcdn-anim-tilt-sway{animation:gitcdnTiltSway 4.6s ease-in-out infinite;transform-origin:center center;will-change:transform}
.gitcdn-anim-hover-lift{transition:transform .36s cubic-bezier(.22,1,.36,1),box-shadow .36s ease}
.gitcdn-anim-hover-lift:hover{transform:translate3d(0,-5px,0) scale(1.016)}
.gitcdn-anim-ken-burns .gitcdn-kb-inner{animation:gitcdnKenBurns 11s ease-in-out infinite;transform-origin:center center;will-change:transform}
.gitcdn-anim-shimmer-sweep{position:relative}
.gitcdn-anim-shimmer-sweep::after{content:'';position:absolute;inset:0;width:45%;background:linear-gradient(90deg,transparent 0%,rgba(255,255,255,.38) 50%,transparent 100%);pointer-events:none;z-index:8;animation:gitcdnShimmerSweep 3.8s cubic-bezier(.4,0,.2,1) infinite}
@media (prefers-reduced-motion:reduce){.gitcdn-anim-fade-up,.gitcdn-anim-float-y,.gitcdn-anim-pulse-glow,.gitcdn-anim-tilt-sway,.gitcdn-anim-ken-burns .gitcdn-kb-inner,.gitcdn-anim-shimmer-sweep::after{animation:none!important}}
`.trim();

const MOTION_RUNTIME_SCRIPT = `<script>
(function(){
  if(window.__gitcdnMotionInit)return;window.__gitcdnMotionInit=true;
  function initAutoStrips(){
    var strips=document.querySelectorAll('.gitcdn-scroll-strip[data-autoplay="true"]');
    strips.forEach(function(el){
      if(el.dataset.boundAuto)return;el.dataset.boundAuto='1';
      var paused=false,dir=1;
      el.addEventListener('pointerenter',function(){paused=true;});
      el.addEventListener('pointerleave',function(){paused=false;});
      el.addEventListener('touchstart',function(){paused=true;},{passive:true});
      el.addEventListener('touchend',function(){setTimeout(function(){paused=false;},1400);},{passive:true});
      function tick(){
        if(!paused && el.scrollWidth>el.clientWidth+4){
          el.scrollLeft+=0.55*dir;
          if(el.scrollLeft+el.clientWidth>=el.scrollWidth-2){dir=-1;}
          else if(el.scrollLeft<=1){dir=1;}
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }
  if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',initAutoStrips);}
  else{initAutoStrips();}
})();
</script>`;

function getMotionClassName(preset?: MotionPreset): string {
  switch (preset) {
    case 'fade-up':
      return 'gitcdn-anim-fade-up';
    case 'float-y':
      return 'gitcdn-anim-float-y';
    case 'ken-burns':
      return 'gitcdn-anim-ken-burns';
    case 'pulse-glow':
      return 'gitcdn-anim-pulse-glow';
    case 'shimmer-sweep':
      return 'gitcdn-anim-shimmer-sweep';
    case 'hover-lift':
      return 'gitcdn-anim-hover-lift';
    case 'tilt-sway':
      return 'gitcdn-anim-tilt-sway';
    default:
      return '';
  }
}

export function generateMobilePageHtml(blocks: MobileImageBlock[], config: MobilePageConfig): string {
  const canvasH = computeFreeCanvasHeightPx(blocks, config);
  const sorted = [...blocks].sort((a, b) => a.zIndex - b.zIndex);

  const blockSnippets = sorted
    .map((blk) => {
      const boxShadow =
        blk.shadow === 'elevated'
          ? '0 12px 28px rgba(15, 23, 42, 0.16)'
          : blk.shadow === 'soft'
            ? '0 4px 12px rgba(15, 23, 42, 0.08)'
            : 'none';
      const border = blk.shadow === 'border' ? '1px solid #cbd5e1' : 'none';
      const topPct = ((blk.yPx / canvasH) * 100).toFixed(3);
      const cardTransform =
        blk.canvasRotation !== 0
          ? `transform:rotate(${blk.canvasRotation}deg);transform-origin:center center;`
          : '';
      const animClass = getMotionClassName(blk.motionPreset);
      const animDelayStyle =
        blk.motionDelayMs && blk.motionDelayMs > 0
          ? `animation-delay:${blk.motionDelayMs}ms;`
          : '';

      if (blk.blockType === 'carousel') {
        const slides = blk.carouselSlides ?? [];
        const slideW = Math.max(18, Math.min(95, blk.carouselCardWidthPct ?? 46));
        const gapPx = blk.carouselGapPx ?? 10;
        const aspect = blk.carouselAspectRatio ?? '1:1';
        const cssAspect = aspect.replace(':', ' / ');
        const slideRadius = Math.max(4, blk.borderRadius);
        const darkPage = isDarkHexColor(config.pageBg);
        const darkSlideFrame = isDarkHexColor(blk.frameBg === 'transparent' ? '#ffffff' : blk.frameBg);
        const titleColor = darkPage ? '#ffffff' : '#0f172a';
        const slideTitleColor = darkSlideFrame ? '#ffffff' : '#0f172a';
        const headerBlock =
          blk.showCaption && blk.captionTitle
            ? `\n    <div style="font-weight:700;font-size:13px;letter-spacing:-0.01em;color:${titleColor};margin:0 0 8px 2px;">${escapeHtml(blk.captionTitle)}</div>`
            : '';
        const slidesHtml = slides
          .map((s) => {
            const safeSlideSrc = s.srcUrl.startsWith('data:') ? s.sourceName : s.srcUrl;
            const slideCaption =
              s.captionTitle || s.captionSubtitle || s.ctaLabel
                ? `\n        <div style="padding:7px 8px 6px;">${s.captionTitle ? `<div style="font-weight:600;font-size:11px;color:${slideTitleColor};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(s.captionTitle)}</div>` : ''}${s.captionSubtitle ? `<div style="font-size:10px;color:${darkSlideFrame ? '#94a3b8' : '#64748b'};">${escapeHtml(s.captionSubtitle)}</div>` : ''}${s.ctaLabel ? `<span style="display:inline-block;margin-top:4px;padding:3px 8px;background:${darkSlideFrame ? '#ffffff' : '#0f172a'};color:${darkSlideFrame ? '#0f172a' : '#ffffff'};font-size:10px;font-weight:600;border-radius:5px;">${escapeHtml(s.ctaLabel)}</span>` : ''}</div>`
                : '';
            return `      <div class="gitcdn-anim-hover-lift" style="flex:0 0 ${slideW}%;scroll-snap-align:start;border-radius:${slideRadius}px;overflow:hidden;background:${escapeHtml(blk.frameBg === 'transparent' ? '#ffffff' : blk.frameBg)};box-shadow:${boxShadow};border:${border};">
        <div style="position:relative;width:100%;aspect-ratio:${cssAspect};overflow:hidden;border-radius:${slideRadius}px;">
          <img src="${escapeHtml(safeSlideSrc)}" alt="${escapeHtml(s.sourceName)}" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block;filter:brightness(${blk.brightness}%) contrast(${blk.contrast}%) saturate(${blk.saturate}%);" />
        </div>${slideCaption}
      </div>`;
          })
          .join('\n');

        return `  <div style="position:absolute;left:${blk.xPercent.toFixed(2)}%;top:${topPct}%;width:${blk.widthPercent.toFixed(2)}%;z-index:${blk.zIndex};${cardTransform}padding:${blk.padding}px;box-sizing:border-box;">
    <div${animClass ? ` class="${animClass}"` : ''}${animDelayStyle ? ` style="${animDelayStyle}"` : ''}>${headerBlock}
    <div class="gitcdn-scroll-strip"${blk.carouselAutoPlay ? ' data-autoplay="true"' : ''} style="display:flex;gap:${gapPx}px;overflow-x:auto;scroll-snap-type:${blk.carouselAutoPlay ? 'none' : 'x mandatory'};-webkit-overflow-scrolling:touch;scrollbar-width:none;-ms-overflow-style:none;padding:2px 0;">
${slidesHtml}
    </div>
    </div>
  </div>`;
      }

      const natW = blk.naturalWidth || 1000;
      const natH = blk.naturalHeight || 1000;
      const { rotW, rotH } = getRotatedDimensions(natW, natH, blk.rotation);
      const cropAspect = `${Math.round((blk.crop.width / 100) * rotW)} / ${Math.round((blk.crop.height / 100) * rotH)}`;

      const isOverlayCap = blk.showCaption && blk.captionStyle === 'overlay';
      const darkCardFrame =
        blk.frameBg === 'transparent' ? isDarkHexColor(config.pageBg) : isDarkHexColor(blk.frameBg);

      const overlayHtml =
        isOverlayCap && (blk.captionTitle || blk.captionSubtitle || blk.ctaLabel || blk.captionBadge)
          ? `\n      <div style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;padding:14px;background:linear-gradient(180deg, rgba(9,13,22,0) 32%, rgba(9,13,22,0.84) 100%);pointer-events:none;z-index:6;">
        ${blk.captionBadge ? `<span style="align-self:flex-start;margin-bottom:5px;padding:3px 8px;border-radius:4px;background:rgba(255,255,255,0.18);backdrop-filter:blur(6px);color:#ffffff;font-size:9px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">${escapeHtml(blk.captionBadge)}</span>` : ''}
        ${blk.captionTitle ? `<div style="font-weight:800;font-size:16px;line-height:1.18;letter-spacing:-0.015em;color:#ffffff;text-shadow:0 2px 10px rgba(0,0,0,0.35);">${escapeHtml(blk.captionTitle)}</div>` : ''}
        ${blk.captionSubtitle ? `<div style="font-size:11px;color:rgba(241,245,249,0.88);margin-top:3px;">${escapeHtml(blk.captionSubtitle)}</div>` : ''}
        ${blk.ctaLabel ? `<span style="align-self:flex-start;margin-top:8px;padding:5px 11px;background:#ffffff;color:#0f172a;font-size:10px;font-weight:700;border-radius:6px;box-shadow:0 4px 12px rgba(0,0,0,0.2);">${escapeHtml(blk.ctaLabel)}</span>` : ''}
      </div>`
          : '';

      const belowCaptionHtml =
        !isOverlayCap && blk.showCaption && (blk.captionTitle || blk.captionSubtitle || blk.ctaLabel)
          ? `\n      <div style="padding: 8px 6px 4px;">
        ${blk.captionTitle ? `<div style="font-weight:600;font-size:13px;color:${darkCardFrame ? '#ffffff' : '#0f172a'};">${escapeHtml(blk.captionTitle)}</div>` : ''}
        ${blk.captionSubtitle ? `<div style="font-size:11px;color:${darkCardFrame ? '#94a3b8' : '#64748b'};margin-top:2px;">${escapeHtml(blk.captionSubtitle)}</div>` : ''}
        ${blk.ctaLabel ? `<span style="display:inline-block;margin-top:6px;padding:5px 10px;background:${darkCardFrame ? '#ffffff' : '#0f172a'};color:${darkCardFrame ? '#0f172a' : '#ffffff'};font-size:11px;font-weight:600;border-radius:6px;">${escapeHtml(blk.ctaLabel)}</span>` : ''}
      </div>`
          : '';

      const safeSrc = blk.srcUrl.startsWith('data:') ? blk.sourceName : blk.srcUrl;
      const innerTransform = `translate(-50%, -50%) rotate(${blk.rotation}deg) scaleX(${blk.flipH ? -1 : 1}) scaleY(${blk.flipV ? -1 : 1})`;

      return `  <div style="position:absolute;left:${blk.xPercent.toFixed(2)}%;top:${topPct}%;width:${blk.widthPercent.toFixed(2)}%;z-index:${blk.zIndex};${cardTransform}box-sizing:border-box;">
    <div${animClass ? ` class="${animClass}"` : ''} style="padding:${blk.padding}px;background:${escapeHtml(blk.frameBg)};border-radius:${blk.borderRadius}px;box-shadow:${boxShadow};border:${border};overflow:hidden;box-sizing:border-box;${animDelayStyle}">
    <div style="position:relative;width:100%;aspect-ratio:${cropAspect};overflow:hidden;border-radius:${Math.max(0, blk.borderRadius - Math.round(blk.padding * 0.35))}px;">
      <div class="gitcdn-kb-inner" style="position:relative;width:100%;height:100%;${animDelayStyle}">
        <div style="position:absolute;width:${((100 / Math.max(1, blk.crop.width)) * 100).toFixed(3)}%;height:${((100 / Math.max(1, blk.crop.height)) * 100).toFixed(3)}%;left:${(-(blk.crop.x / Math.max(1, blk.crop.width)) * 100).toFixed(3)}%;top:${(-(blk.crop.y / Math.max(1, blk.crop.height)) * 100).toFixed(3)}%;">
          <img src="${escapeHtml(safeSrc)}" alt="${escapeHtml(blk.sourceName)}" loading="lazy" style="position:absolute;left:50%;top:50%;max-width:none;width:${((natW / rotW) * 100).toFixed(3)}%;height:${((natH / rotH) * 100).toFixed(3)}%;transform:${innerTransform};object-fit:${blk.fitMode};filter:brightness(${blk.brightness}%) contrast(${blk.contrast}%) saturate(${blk.saturate}%);" />
        </div>
      </div>${overlayHtml}
    </div>${belowCaptionHtml}
    </div>
  </div>`;
    })
    .join('\n');

  const headerHtml =
    config.showHeaderBar && blocks.length > 0
      ? `\n  <h2 style="position:relative;z-index:999;margin:0;padding:${config.pagePadding}px ${config.pagePadding}px 6px;font-size:16px;font-weight:700;color:${isDarkHexColor(config.pageBg) ? '#ffffff' : '#0f172a'};">${escapeHtml(config.headerTitle)}</h2>`
      : '';

  return `<section class="gitcdn-mobile-canvas" style="position:relative;width:100%;max-width:${config.deviceWidth}px;aspect-ratio:${config.deviceWidth} / ${canvasH};margin:0 auto;box-sizing:border-box;overflow:hidden;background:${escapeHtml(config.pageBg)};font-family:system-ui,-apple-system,sans-serif;">${headerHtml}
${blockSnippets}
</section>`;
}

export function generateStandaloneMobileHtml(
  blocks: MobileImageBlock[],
  config: MobilePageConfig
): string {
  const sectionHtml = generateMobilePageHtml(blocks, config);
  const title = escapeHtml(config.headerTitle || 'Mobile Page');
  const safeBg = escapeHtml(config.pageBg || '#ffffff');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${title}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      min-height: 100dvh;
      background: ${safeBg};
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      -webkit-text-size-adjust: 100%;
    }
    .gitcdn-scroll-strip { scrollbar-width: none; -ms-overflow-style: none; }
    .gitcdn-scroll-strip::-webkit-scrollbar { display: none; }
    ${MOTION_CSS_SNIPPET}
    .gitcdn-mobile-canvas {
      width: 100% !important;
      max-width: 100% !important;
      margin: 0 auto !important;
    }
    @media (min-width: 640px) {
      .gitcdn-mobile-canvas {
        max-width: ${config.deviceWidth}px !important;
      }
    }
  </style>
</head>
<body>
${sectionHtml}
${MOTION_RUNTIME_SCRIPT}
</body>
</html>`;
}

export function generateResponsivePageHtml(params: {
  mobileBlocks: MobileImageBlock[];
  mobileConfig: MobilePageConfig;
  desktopBlocks: MobileImageBlock[];
  desktopConfig: MobilePageConfig;
}): string {
  const { mobileBlocks, mobileConfig, desktopBlocks, desktopConfig } = params;
  const hasMobile = mobileBlocks.length > 0;
  const hasDesktop = desktopBlocks.length > 0;

  if (!hasMobile && !hasDesktop) {
    return generateMobilePageHtml([], mobileConfig);
  }

  // Automatic responsive fallback: if Mobile exists without custom Desktop, auto-build Desktop layout!
  const effectiveDesktopBlocks = hasDesktop
    ? desktopBlocks
    : buildAutoDesktopFromMobile(mobileBlocks, desktopConfig);

  if (!hasMobile && hasDesktop) {
    const deskSection = generateMobilePageHtml(desktopBlocks, desktopConfig).replace(
      'class="gitcdn-mobile-canvas"',
      'class="gitcdn-desktop-canvas"'
    );
    return `<style>
  .gitcdn-scroll-strip { scrollbar-width: none; -ms-overflow-style: none; }
  .gitcdn-scroll-strip::-webkit-scrollbar { display: none; }
  ${MOTION_CSS_SNIPPET}
  .gitcdn-desktop-canvas { width: 100% !important; max-width: ${desktopConfig.deviceWidth}px !important; margin: 0 auto !important; box-sizing: border-box !important; }
</style>
${deskSection}
${MOTION_RUNTIME_SCRIPT}`;
  }

  const mobSection = generateMobilePageHtml(mobileBlocks, mobileConfig);
  const deskSection = generateMobilePageHtml(effectiveDesktopBlocks, desktopConfig).replace(
    'class="gitcdn-mobile-canvas"',
    'class="gitcdn-desktop-canvas"'
  );

  return `<style>
  .gitcdn-scroll-strip { scrollbar-width: none; -ms-overflow-style: none; }
  .gitcdn-scroll-strip::-webkit-scrollbar { display: none; }
  ${MOTION_CSS_SNIPPET}
  .gitcdn-view-mobile { display: block; width: 100%; }
  .gitcdn-view-desktop { display: none; width: 100%; }
  .gitcdn-mobile-canvas { width: 100% !important; max-width: 100% !important; margin: 0 auto !important; box-sizing: border-box !important; }
  @media (min-width: 640px) {
    .gitcdn-mobile-canvas { max-width: ${mobileConfig.deviceWidth}px !important; }
  }
  @media (min-width: 768px) {
    .gitcdn-view-mobile { display: none !important; }
    .gitcdn-view-desktop { display: block !important; }
    .gitcdn-desktop-canvas { width: 100% !important; max-width: ${desktopConfig.deviceWidth}px !important; margin: 0 auto !important; box-sizing: border-box !important; }
  }
</style>
<div class="gitcdn-view-mobile">
${mobSection}
</div>
<div class="gitcdn-view-desktop">
${deskSection}
</div>
${MOTION_RUNTIME_SCRIPT}`;
}

export function generateStandaloneResponsiveHtml(params: {
  mobileBlocks: MobileImageBlock[];
  mobileConfig: MobilePageConfig;
  desktopBlocks: MobileImageBlock[];
  desktopConfig: MobilePageConfig;
}): string {
  const { mobileBlocks, mobileConfig, desktopBlocks, desktopConfig } = params;
  const hasDesktop = desktopBlocks.length > 0;
  const hasMobile = mobileBlocks.length > 0;

  const bodySnippet = generateResponsivePageHtml(params);
  const title = escapeHtml(
    (hasDesktop ? desktopConfig.headerTitle : mobileConfig.headerTitle) || 'Responsive Showcase Page'
  );
  const mobBg = escapeHtml(mobileConfig.pageBg || '#ffffff');
  const deskBg = escapeHtml(desktopConfig.pageBg || mobileConfig.pageBg || '#ffffff');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${title}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      min-height: 100dvh;
      background: ${hasMobile ? mobBg : deskBg};
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      -webkit-text-size-adjust: 100%;
    }
    @media (min-width: 768px) {
      html, body {
        background: ${hasDesktop ? deskBg : mobBg};
      }
    }
  </style>
</head>
<body>
${bodySnippet}
</body>
</html>`;
}
