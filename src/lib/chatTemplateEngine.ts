import type { MobileImageBlock, MobilePageConfig } from './pageCanvasUtils';
import {
  applyPageTemplate,
  PAGE_TEMPLATES,
  type PageTemplateDefinition,
  type PageTemplateId,
  type TemplateInputImage,
} from './pageTemplates';
import { normalizeSlugInput, validateSlugFormat } from './liveSlugUtils';

export type ImageOrientation = 'landscape' | 'portrait' | 'square';

export interface ChatImageAsset {
  id: string;
  sourceName: string;
  sourceFolder: string;
  sourceProvider: MobileImageBlock['sourceProvider'];
  srcUrl: string;
  fallbackUrl?: string;
  naturalWidth: number;
  naturalHeight: number;
  aspectRatio: number;
  orientation: ImageOrientation;
  file?: File;
}

export interface CuratedTemplateCandidate {
  template: PageTemplateDefinition;
  fitSummary: string;
  slotAssignments: Array<{ label: string; imageName: string; orientation: ImageOrientation }>;
  mobileBlocks: MobileImageBlock[];
  mobileConfig: MobilePageConfig;
  desktopBlocks: MobileImageBlock[];
  desktopConfig: MobilePageConfig;
  accentLabel: string;
}

export interface PromptDirectives {
  requestedSlug: string | null;
  customTitle: string | null;
  preferDark: boolean;
  preferMotion: boolean;
  preferBento: boolean;
  preferSwipe: boolean;
  preferGrid: boolean;
  preferPolaroid: boolean;
  preferHalf: boolean;
}

export function classifyOrientation(width: number, height: number): {
  orientation: ImageOrientation;
  aspectRatio: number;
} {
  if (!width || !height || width <= 0 || height <= 0) {
    return { orientation: 'square', aspectRatio: 1 };
  }
  const ratio = Number((width / height).toFixed(2));
  if (ratio >= 1.28) return { orientation: 'landscape', aspectRatio: ratio };
  if (ratio <= 0.85) return { orientation: 'portrait', aspectRatio: ratio };
  return { orientation: 'square', aspectRatio: ratio };
}

export function measureImageDimensions(
  srcUrl: string,
  fallbackUrl?: string
): Promise<{ width: number; height: number }> {
  const tryUrl = (url: string) =>
    new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          resolve({ width: img.naturalWidth, height: img.naturalHeight });
        } else {
          reject(new Error('Zero dimensions'));
        }
      };
      img.onerror = () => reject(new Error('Failed to load'));
      img.src = url;
    });

  return (async () => {
    try {
      return await tryUrl(srcUrl);
    } catch {
      if (fallbackUrl && fallbackUrl !== srcUrl) {
        try {
          return await tryUrl(fallbackUrl);
        } catch {
          // ignore
        }
      }
      return { width: 1000, height: 1000 };
    }
  })();
}

export function extractImageUrlsFromText(text: string): { urls: string[]; remainingText: string } {
  const urlPattern = /https?:\/\/[^\s"'<>]+/gi;
  const matches = text.match(urlPattern) ?? [];
  const validUrls: string[] = [];
  let remaining = text;

  for (const raw of matches) {
    const clean = raw.replace(/[),.;]+$/, '');
    try {
      const parsed = new URL(clean);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        validUrls.push(clean);
        remaining = remaining.replace(raw, ' ');
      }
    } catch {
      // skip invalid url
    }
  }

  return {
    urls: Array.from(new Set(validUrls)),
    remainingText: remaining.replace(/\s+/g, ' ').trim(),
  };
}

export function parseChatPromptDirectives(promptText: string): PromptDirectives {
  const raw = promptText.trim();
  const lower = raw.toLowerCase();

  let requestedSlug: string | null = null;
  const slugMatch = raw.match(/(?:slug|url|link|subdomain)\s*[:=]\s*([a-zA-Z0-9_-]{2,48})/i);
  const slashMatch = raw.match(/(?:^|\s)\/([a-zA-Z0-9_-]{2,48})(?:\s|$)/);
  const rawCandidate = slugMatch?.[1] || slashMatch?.[1] || '';
  if (rawCandidate) {
    const normalized = normalizeSlugInput(rawCandidate);
    if (!validateSlugFormat(normalized)) {
      requestedSlug = normalized;
    }
  }

  const titleMatch = raw.match(/(?:title|name|brand)\s*[:=]\s*["']?([^,"\n]{2,40})["']?/i);
  const customTitle = titleMatch?.[1]?.trim() || null;

  return {
    requestedSlug,
    customTitle,
    preferDark: /\b(dark|black|night|obsidian|cyber|midnight|neon)\b/.test(lower),
    preferMotion: /\b(motion|animat|animate|kinetic|dynamic|move|float|ken|auto)\b/.test(lower),
    preferBento: /\b(bento|magazine|editorial|showcase|layout|modern)\b/.test(lower),
    preferSwipe: /\b(swipe|carousel|slider|strip|marquee|scroll)\b/.test(lower),
    preferGrid: /\b(grid|catalog|shop|store|storefront|product)\b/.test(lower),
    preferPolaroid: /\b(polaroid|collage|album|scrapbook|birthday|gift|story)\b/.test(lower),
    preferHalf: /\b(half|section|compact|strip-only|mini)\b/.test(lower),
  };
}

const WIDE_HERO_TEMPLATES = new Set<PageTemplateId>([
  'hero-swipe',
  'storefront-catalog',
  'dual-swipe',
  'triple-showcase',
  'motion-kinetic-runway',
  'motion-story-orbit',
  'half-hero-banner',
  'half-bento-2plus1',
  'half-panoramic-strip',
  'half-motion-kenburns-hero',
  'half-motion-orbit-banner',
]);

const PORTRAIT_LEAD_TEMPLATES = new Set<PageTemplateId>([
  'editorial-lookbook',
  'swipe-strip',
  'product-grid-2',
  'diagonal-stagger',
  'motion-floating-editorial',
  'motion-glass-lookbook',
  'half-motion-floating-trio',
  'half-product-cards-2',
  'half-arched-trio',
]);

/**
 * Arranges user images intelligently so wide banners get landscape photos,
 * editorial/product cards get portrait/square photos, and remaining items flow into carousels/grids.
 */
export function fitImagesToTemplate(
  templateId: PageTemplateId,
  assets: ChatImageAsset[]
): {
  orderedInputs: TemplateInputImage[];
  fitSummary: string;
  slotAssignments: Array<{ label: string; imageName: string; orientation: ImageOrientation }>;
} {
  if (assets.length === 0) {
    return { orderedInputs: [], fitSummary: 'No images', slotAssignments: [] };
  }

  const landscapes = [...assets]
    .filter((a) => a.orientation === 'landscape')
    .sort((a, b) => b.aspectRatio - a.aspectRatio);
  const portraits = [...assets]
    .filter((a) => a.orientation === 'portrait')
    .sort((a, b) => a.aspectRatio - b.aspectRatio);
  const squares = assets.filter((a) => a.orientation === 'square');

  let ordered: ChatImageAsset[] = [];
  let fitSummary = '';

  if (WIDE_HERO_TEMPLATES.has(templateId)) {
    // Pick best wide banner first, then put squares/portraits in carousel & cards
    const byWidest = [...assets].sort((a, b) => b.aspectRatio - a.aspectRatio);
    const heroPick = landscapes[0] ?? byWidest[0];
    const rest = [...portraits, ...squares, ...landscapes.slice(1)].filter((a) => a.id !== heroPick.id);
    ordered = [heroPick, ...rest];

    if (assets.length === 1) {
      fitSummary = `Hero Banner: ${heroPick.sourceName} (${heroPick.orientation})`;
    } else if (landscapes.length > 0) {
      fitSummary = `Wide Hero: ${heroPick.sourceName} · Gallery/Strip: ${ordered.length - 1} fitted items`;
    } else {
      fitSummary = `Spotlight Hero: ${heroPick.sourceName} · Showcase: ${ordered.length - 1} cards`;
    }
  } else if (PORTRAIT_LEAD_TEMPLATES.has(templateId)) {
    // Pick best vertical/square image for 4:5 lead slot, weave any wide banner mid-page
    const leadPick = portraits[0] ?? squares[0] ?? assets[0];
    const remainingPortraitsAndSq = [...portraits, ...squares].filter((a) => a.id !== leadPick.id);
    // Insert first landscape at index 2 if available (where Editorial Lookbook places a wide spotlight!)
    if (templateId === 'editorial-lookbook' && landscapes.length > 0) {
      const head = [leadPick, ...(remainingPortraitsAndSq.slice(0, 1))];
      const tail = [...remainingPortraitsAndSq.slice(1), ...landscapes.slice(1)];
      ordered = [...head, landscapes[0], ...tail];
      fitSummary = `Cover: ${leadPick.sourceName} · Wide Break: ${landscapes[0].sourceName}`;
    } else {
      ordered = [leadPick, ...remainingPortraitsAndSq, ...landscapes];
      fitSummary = `Lead 4:5: ${leadPick.sourceName} · Sequence: ${ordered.length} balanced cards`;
    }
  } else {
    // Bento / Dark Drop / Polaroid / Circle Stories: lead with highest-resolution / square-balanced focal image
    const byArea = [...assets].sort(
      (a, b) => (b.naturalWidth * b.naturalHeight || 1) - (a.naturalWidth * a.naturalHeight || 1)
    );
    const focal = squares[0] ?? byArea[0];
    const others = [...portraits, ...landscapes, ...squares].filter((a) => a.id !== focal.id);
    ordered = [focal, ...others];
    fitSummary = `Focal Slot: ${focal.sourceName} (${focal.orientation}) + ${others.length} companion slots`;
  }

  const slotAssignments = ordered.slice(0, 4).map((item, idx) => ({
    label: idx === 0 ? 'Primary Hero' : idx === 1 ? 'Slot 2' : idx === 2 ? 'Slot 3' : `Strip/Grid +${ordered.length - 3}`,
    imageName: item.sourceName,
    orientation: item.orientation,
  }));

  const orderedInputs: TemplateInputImage[] = ordered.map((a) => ({
    id: a.id,
    sourceName: a.sourceName,
    sourceFolder: a.sourceFolder,
    sourceProvider: a.sourceProvider,
    srcUrl: a.srcUrl,
    fallbackUrl: a.fallbackUrl,
    naturalWidth: a.naturalWidth,
    naturalHeight: a.naturalHeight,
  }));

  return { orderedInputs, fitSummary, slotAssignments };
}

function chooseTemplateIdsForBatch(
  assets: ChatImageAsset[],
  directives: PromptDirectives
): PageTemplateId[] {
  const count = assets.length;
  const hasLandscape = assets.some((a) => a.orientation === 'landscape');
  const pool: PageTemplateId[] = [];

  const pushUnique = (id: PageTemplateId) => {
    if (!pool.includes(id)) pool.push(id);
  };

  if (directives.preferHalf) {
    if (directives.preferMotion) {
      pushUnique('half-motion-marquee');
      pushUnique('half-motion-kenburns-hero');
      pushUnique('half-motion-floating-trio');
    }
    pushUnique('half-bento-1plus2');
    pushUnique('half-motion-orbit-banner');
    pushUnique('half-swipe-row');
    pushUnique('half-overlap-collage');
    return pool.slice(0, 6);
  }

  if (directives.preferDark) {
    pushUnique('motion-dark-cyber-drop');
    pushUnique('dark-luxury-drop');
  }
  if (directives.preferMotion) {
    pushUnique('motion-kinetic-runway');
    pushUnique('motion-floating-editorial');
    pushUnique('motion-glass-lookbook');
    pushUnique('motion-story-orbit');
  }
  if (directives.preferBento) {
    pushUnique('bento-showcase');
    pushUnique('motion-glass-lookbook');
  }
  if (directives.preferSwipe) {
    pushUnique('hero-swipe');
    pushUnique('dual-swipe');
    pushUnique('swipe-strip');
  }
  if (directives.preferGrid) {
    pushUnique('storefront-catalog');
    pushUnique('product-grid-2');
    pushUnique('triple-showcase');
  }
  if (directives.preferPolaroid) {
    pushUnique('magazine-spread');
    pushUnique('motion-floating-editorial');
    pushUnique('editorial-lookbook');
  }

  // Fill remainder based on image count & aspect diversity for maximum variety
  if (count === 1) {
    const singleDefaults: PageTemplateId[] = [
      'half-motion-kenburns-hero',
      'hero-swipe',
      'dark-luxury-drop',
      'magazine-spread',
      'motion-floating-editorial',
      'half-center-spotlight',
    ];
    singleDefaults.forEach(pushUnique);
  } else if (count <= 3) {
    const smallDefaults: PageTemplateId[] = [
      hasLandscape ? 'motion-kinetic-runway' : 'motion-glass-lookbook',
      'bento-showcase',
      'hero-swipe',
      'motion-floating-editorial',
      'dark-luxury-drop',
      'magazine-spread',
    ];
    smallDefaults.forEach(pushUnique);
  } else {
    const fullDefaults: PageTemplateId[] = [
      'motion-kinetic-runway',
      hasLandscape ? 'hero-swipe' : 'editorial-lookbook',
      'bento-showcase',
      'motion-dark-cyber-drop',
      'storefront-catalog',
      'motion-floating-editorial',
      'magazine-spread',
      'dual-swipe',
    ];
    fullDefaults.forEach(pushUnique);
  }

  return pool.slice(0, 6);
}

export function curateTemplatesForChat(
  assets: ChatImageAsset[],
  promptText: string
): CuratedTemplateCandidate[] {
  if (assets.length === 0) return [];
  const directives = parseChatPromptDirectives(promptText);
  const templateIds = chooseTemplateIdsForBatch(assets, directives);
  const defMap = new Map(PAGE_TEMPLATES.map((t) => [t.id, t]));

  const pageTitleBase = directives.customTitle || 'Live Showcase';

  return templateIds
    .map((id) => {
      const def = defMap.get(id);
      if (!def) return null;

      const { orderedInputs, fitSummary, slotAssignments } = fitImagesToTemplate(id, assets);
      const isDark =
        id === 'dark-luxury-drop' || id === 'motion-dark-cyber-drop' || id === 'half-dark-banner-swipe';

      const baseBg = isDark ? '#0f172a' : '#ffffff';
      const mobileConfig: MobilePageConfig = {
        deviceWidth: 390,
        pageBg: baseBg,
        pagePadding: 14,
        blockGap: 10,
        showHeaderBar: false,
        headerTitle: `${pageTitleBase} — ${def.name}`,
      };
      const desktopConfig: MobilePageConfig = {
        deviceWidth: 1280,
        pageBg: baseBg,
        pagePadding: 32,
        blockGap: 16,
        showHeaderBar: false,
        headerTitle: `${pageTitleBase} — ${def.name}`,
      };

      const applied = applyPageTemplate(id, orderedInputs, mobileConfig, desktopConfig);
      const finalBg = applied.recommendedPageBg ?? baseBg;
      const finalMobileCfg = { ...mobileConfig, pageBg: finalBg };
      const finalDesktopCfg = { ...desktopConfig, pageBg: finalBg };

      return {
        template: def,
        fitSummary,
        slotAssignments,
        mobileBlocks: applied.mobileBlocks,
        mobileConfig: finalMobileCfg,
        desktopBlocks: applied.desktopBlocks,
        desktopConfig: finalDesktopCfg,
        accentLabel: def.hasMotion
          ? '60fps Motion'
          : def.category === 'half'
            ? 'Compact Section'
            : 'Full Responsive',
      };
    })
    .filter((item): item is CuratedTemplateCandidate => item !== null);
}
