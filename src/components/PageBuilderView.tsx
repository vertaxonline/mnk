import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Crop,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  FlipHorizontal2,
  FlipVertical2,
  FolderOpen,
  History,
  ImagePlus,
  Layers,
  LayoutGrid,
  Link2,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Rows3,
  Save,
  Scissors,
  Search,
  Send,
  Shuffle,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  uploadImageToGitHub,
  uploadTextFileToGitHub,
  upsertLiveRegistryInGitHub,
  type RepoImageItem,
  type RepoLivePageEntry,
} from '../lib/githubApi';
import {
  buildPortableLiveUrl,
  buildShortLiveUrl,
  generateUniqueRandomSlug,
  normalizeSlugInput,
  validateSlugFormat,
} from '../lib/liveSlugUtils';
import type { ExternalUploadRecord } from '../lib/externalHostsApi';
import { formatBytes, sanitizeFileStem, sanitizeFolderPath } from '../lib/imageUtils';
import {
  buildAutoDesktopFromMobile,
  computeCenteredCropForPreset,
  computeFreeCanvasHeightPx,
  createCarouselBlock,
  createDefaultBlock,
  DEFAULT_CROP,
  estimateBlockHeightPx,
  generateResponsivePageHtml,
  generateStandaloneResponsiveHtml,
  getCarouselAspectRatioNumber,
  getCroppedPixelDimensions,
  getPresetAspectRatio,
  getRotatedDimensions,
  isDarkHexColor,
  normalizeRotation,
  renderBlockImageOutput,
  renderMobilePageToPng,
  type CarouselAspect,
  type CarouselSlideItem,
  type CropPreset,
  type CropRect,
  type DeviceCanvasWidth,
  type MobileImageBlock,
  type MobilePageConfig,
  type MotionPreset,
  type OutputFormat,
  type RenderedImageOutput,
  type ShadowPreset,
} from '../lib/pageCanvasUtils';
import {
  applyPageTemplate,
  PAGE_TEMPLATES,
  type PageTemplateDefinition,
  type PageTemplateId,
  type TemplateInputImage,
} from '../lib/pageTemplates';

interface CatalogImageItem {
  id: string;
  name: string;
  folder: string;
  provider: 'github' | 'imgbb' | 'imagekit' | 'cloudinary' | 'local';
  srcUrl: string;
  fallbackUrl?: string;
  sizeBytes: number;
  width?: number;
  height?: number;
}

interface SavedPageRecord {
  id: string;
  name: string;
  slug: string;
  ownerLabel?: string;
  mobileBlocks: MobileImageBlock[];
  mobileConfig: MobilePageConfig;
  desktopBlocks: MobileImageBlock[];
  desktopConfig: MobilePageConfig;
  desktopAutoSync?: boolean;
  updatedAt: number;
}

interface PageBuilderViewProps {
  isUnlocked: boolean;
  token: string | null;
  owner: string;
  repo: string;
  branch: string;
  repoImages: RepoImageItem[];
  repoLivePages?: RepoLivePageEntry[];
  creatorLabel?: string;
  externalHistory: ExternalUploadRecord[];
  sidebarHidden?: boolean;
  onToggleSidebar?: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  onSavedToGitHub: (folder: string) => void;
  onRefreshLivePages?: () => Promise<void>;
  onNavigateVault: () => void;
}

type StudioTab = 'crop' | 'size' | 'design';
type DragHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;
type StageTransformMode = 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'rotate';
type EditingSource = 'draft' | 'stage';
type ViewportMode = 'mobile' | 'desktop';

const PAGES_STORAGE_KEY = 'gitcdn_studio_pages_v1';
const ACTIVE_PAGE_STORAGE_KEY = 'gitcdn_studio_active_page_v1';
const SYNCED_HASHES_STORAGE_KEY = 'gitcdn_studio_synced_hashes_v1';
const OWNED_SLUGS_STORAGE_KEY = 'gitcdn_studio_owned_slugs_v1';

function loadOwnedSlugs(): Record<string, string> {
  try {
    const raw = localStorage.getItem(OWNED_SLUGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, string>;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function renderTemplateWireframe(templateId: PageTemplateId) {
  switch (templateId) {
    case 'hero-swipe':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-1 rounded-md border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-900">
          <div className="h-4 w-full rounded-xs bg-blue-500/80" />
          <div className="flex flex-1 gap-1 overflow-hidden">
            <div className="w-5 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="w-5 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="w-3 shrink-0 rounded-xs bg-slate-200 dark:bg-slate-700" />
          </div>
        </div>
      );
    case 'bento-showcase':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-1 rounded-md border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-900">
          <div className="grid h-6 grid-cols-12 gap-0.5">
            <div className="col-span-7 rounded-xs bg-blue-500/80" />
            <div className="col-span-5 flex flex-col gap-0.5">
              <div className="flex-1 rounded-xs bg-slate-300 dark:bg-slate-600" />
              <div className="flex-1 rounded-xs bg-slate-300 dark:bg-slate-600" />
            </div>
          </div>
          <div className="flex flex-1 gap-0.5 overflow-hidden">
            <div className="w-4 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="w-4 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="w-4 shrink-0 rounded-xs bg-slate-200 dark:bg-slate-700" />
          </div>
        </div>
      );
    case 'editorial-lookbook':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-0.5 rounded-md border border-slate-200 bg-stone-50 p-1 dark:border-slate-700 dark:bg-slate-900">
          <div className="grid h-5 grid-cols-2 gap-0.5">
            <div className="rounded-xs border border-white bg-blue-500/80 shadow-2xs" />
            <div className="rounded-xs border border-white bg-slate-300 dark:border-slate-700 dark:bg-slate-600" />
          </div>
          <div className="h-2.5 w-full rounded-xs bg-slate-800/80 dark:bg-slate-500" />
          <div className="flex flex-1 gap-0.5 overflow-hidden">
            <div className="w-4 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="w-4 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
          </div>
        </div>
      );
    case 'storefront-catalog':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-0.5 rounded-md border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-900">
          <div className="h-3 w-full rounded-xs bg-blue-500/80" />
          <div className="grid grid-cols-4 gap-0.5 px-0.5">
            <div className="aspect-square rounded-full bg-slate-400 dark:bg-slate-500" />
            <div className="aspect-square rounded-full bg-slate-400 dark:bg-slate-500" />
            <div className="aspect-square rounded-full bg-slate-400 dark:bg-slate-500" />
            <div className="aspect-square rounded-full bg-slate-400 dark:bg-slate-500" />
          </div>
          <div className="grid flex-1 grid-cols-2 gap-0.5">
            <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
          </div>
        </div>
      );
    case 'magazine-spread':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-900">
          <div className="h-4 w-full -rotate-1 rounded-xs border border-white bg-blue-500/80 shadow-2xs" />
          <div className="grid w-full flex-1 grid-cols-2 gap-1">
            <div className="-rotate-3 rounded-xs border border-white bg-slate-300 dark:border-slate-600 dark:bg-slate-600" />
            <div className="rotate-3 rounded-xs border border-white bg-slate-300 dark:border-slate-600 dark:bg-slate-600" />
          </div>
        </div>
      );
    case 'dark-luxury-drop':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-1 rounded-md border border-slate-700 bg-slate-950 p-1">
          <div className="h-4 w-full rounded-xs bg-indigo-500/85" />
          <div className="grid flex-1 grid-cols-2 gap-1">
            <div className="rounded-xs bg-slate-800 ring-1 ring-slate-700" />
            <div className="rounded-xs bg-slate-800 ring-1 ring-slate-700" />
          </div>
        </div>
      );
    case 'dual-swipe':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-0.5 rounded-md border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-900">
          <div className="h-2.5 w-full rounded-xs bg-blue-500/80" />
          <div className="flex flex-1 gap-0.5 overflow-hidden">
            <div className="w-4 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="w-4 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="w-3 shrink-0 rounded-xs bg-slate-200 dark:bg-slate-700" />
          </div>
          <div className="flex flex-1 gap-0.5 overflow-hidden">
            <div className="w-4 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="w-4 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="w-3 shrink-0 rounded-xs bg-slate-200 dark:bg-slate-700" />
          </div>
        </div>
      );
    case 'circle-stories-grid':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-1 rounded-md border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-900">
          <div className="grid grid-cols-4 gap-0.5">
            <div className="aspect-square rounded-full bg-blue-500/80" />
            <div className="aspect-square rounded-full bg-slate-300 dark:bg-slate-600" />
            <div className="aspect-square rounded-full bg-slate-300 dark:bg-slate-600" />
            <div className="aspect-square rounded-full bg-slate-300 dark:bg-slate-600" />
          </div>
          <div className="grid flex-1 grid-cols-2 gap-0.5">
            <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
          </div>
        </div>
      );
    case 'triple-showcase':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-1 rounded-md border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-900">
          <div className="h-3.5 w-full rounded-xs bg-blue-500/80" />
          <div className="grid flex-1 grid-cols-3 gap-0.5">
            <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="rounded-xs bg-slate-200 dark:bg-slate-700" />
            <div className="rounded-xs bg-slate-200 dark:bg-slate-700" />
            <div className="rounded-xs bg-slate-200 dark:bg-slate-700" />
          </div>
        </div>
      );
    case 'diagonal-stagger':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-2 gap-1 rounded-md border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-900">
          <div className="flex flex-col gap-0.5">
            <div className="h-5 rounded-xs bg-blue-500/80" />
            <div className="flex-1 rounded-xs bg-slate-300 dark:bg-slate-600" />
          </div>
          <div className="flex flex-col gap-0.5 pt-1.5">
            <div className="h-4 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="flex-1 rounded-xs bg-slate-300 dark:bg-slate-600" />
          </div>
        </div>
      );
    case 'swipe-strip':
      return (
        <div className="flex h-12 w-14 shrink-0 items-center gap-1 overflow-hidden rounded-md border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-900">
          <div className="h-8 w-5 shrink-0 rounded-xs bg-blue-500/80" />
          <div className="h-8 w-5 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
          <div className="h-8 w-3 shrink-0 rounded-xs bg-slate-200 dark:bg-slate-700" />
        </div>
      );
    case 'product-grid-2':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-2 gap-1 rounded-md border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-900">
          <div className="rounded-xs bg-blue-500/75" />
          <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
          <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
          <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
        </div>
      );
    // ================= HALF / SECTION TEMPLATES =================
    case 'half-hero-banner':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col justify-center gap-1 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="h-5 w-full rounded-xs bg-blue-500/85" />
          <div className="h-1.5 w-8 rounded-xs bg-slate-300 dark:bg-slate-700" />
        </div>
      );
    case 'half-bento-1plus2':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-12 gap-1 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="col-span-7 rounded-xs bg-blue-500/80" />
          <div className="col-span-5 flex flex-col gap-1">
            <div className="flex-1 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="flex-1 rounded-xs bg-slate-300 dark:bg-slate-600" />
          </div>
        </div>
      );
    case 'half-bento-2plus1':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-12 gap-1 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="col-span-5 flex flex-col gap-1">
            <div className="flex-1 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="flex-1 rounded-xs bg-slate-300 dark:bg-slate-600" />
          </div>
          <div className="col-span-7 rounded-xs bg-blue-500/80" />
        </div>
      );
    case 'half-3col-row':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-3 items-center gap-1 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="h-6 rounded-xs bg-blue-500/80" />
          <div className="h-6 rounded-xs bg-slate-300 dark:bg-slate-600" />
          <div className="h-6 rounded-xs bg-slate-300 dark:bg-slate-600" />
        </div>
      );
    case 'half-4col-circles':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-4 items-center gap-0.5 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="aspect-square rounded-full bg-blue-500/80" />
          <div className="aspect-square rounded-full bg-slate-300 dark:bg-slate-600" />
          <div className="aspect-square rounded-full bg-slate-300 dark:bg-slate-600" />
          <div className="aspect-square rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>
      );
    case 'half-2col-pair':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-2 items-center gap-1 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="h-8 rounded-xs bg-blue-500/80" />
          <div className="h-8 rounded-xs bg-slate-300 dark:bg-slate-600" />
        </div>
      );
    case 'half-swipe-row':
      return (
        <div className="flex h-12 w-14 shrink-0 items-center gap-1 overflow-hidden rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="h-6 w-5 shrink-0 rounded-xs bg-blue-500/80" />
          <div className="h-6 w-5 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
          <div className="h-6 w-3 shrink-0 rounded-xs bg-slate-200 dark:bg-slate-700" />
        </div>
      );
    case 'half-overlap-collage':
      return (
        <div className="relative flex h-12 w-14 shrink-0 items-center rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="h-8 w-8 rounded-xs bg-blue-500/80" />
          <div className="absolute right-1.5 bottom-1.5 h-5 w-6 rounded-xs border-2 border-white bg-slate-400 shadow-xs dark:border-slate-900 dark:bg-slate-500" />
        </div>
      );
    case 'half-framed-trio':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-3 items-center gap-1 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="h-6 -rotate-3 rounded-xs border border-white bg-blue-500/80 shadow-2xs" />
          <div className="h-7 rounded-xs border border-white bg-slate-300 shadow-2xs dark:bg-slate-600" />
          <div className="h-6 rotate-3 rounded-xs border border-white bg-slate-300 shadow-2xs dark:bg-slate-600" />
        </div>
      );
    case 'half-4grid-quad':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-2 gap-1 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="rounded-xs bg-blue-500/80" />
          <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
          <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
          <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
        </div>
      );
    case 'half-center-spotlight':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-12 items-center gap-0.5 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="col-span-3 h-6 rounded-xs bg-slate-300 dark:bg-slate-600" />
          <div className="col-span-6 h-8 rounded-xs border border-white bg-blue-500/85 shadow-2xs" />
          <div className="col-span-3 h-6 rounded-xs bg-slate-300 dark:bg-slate-600" />
        </div>
      );
    case 'half-split-showcase':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-2 gap-1 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="mb-1.5 rounded-xs border border-white bg-blue-500/80 shadow-2xs" />
          <div className="mt-1.5 flex flex-col gap-0.5 rounded-xs border border-white bg-slate-300 p-0.5 shadow-2xs dark:border-slate-700 dark:bg-slate-600">
            <div className="flex-1 rounded-2xs bg-slate-400/70 dark:bg-slate-500" />
            <div className="h-1 w-4 rounded-2xs bg-slate-700 dark:bg-slate-300" />
          </div>
        </div>
      );
    case 'half-filmstrip-5':
      return (
        <div className="flex h-12 w-14 shrink-0 items-center gap-0.5 rounded-md border border-slate-800 bg-slate-950 p-1">
          <div className="h-5 flex-1 rounded-2xs bg-blue-500/85" />
          <div className="h-5 flex-1 rounded-2xs bg-slate-700" />
          <div className="h-5 flex-1 rounded-2xs bg-slate-700" />
          <div className="h-5 flex-1 rounded-2xs bg-slate-700" />
          <div className="h-5 flex-1 rounded-2xs bg-slate-700" />
        </div>
      );
    case 'half-circle-plus-banner':
      return (
        <div className="relative flex h-12 w-14 shrink-0 flex-col rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="h-6 w-full rounded-xs bg-blue-500/80" />
          <div className="-mt-2 flex justify-center gap-1 px-1">
            <div className="h-3.5 w-3.5 rounded-full border border-white bg-slate-400 shadow-2xs dark:bg-slate-500" />
            <div className="h-3.5 w-3.5 rounded-full border border-white bg-slate-400 shadow-2xs dark:bg-slate-500" />
            <div className="h-3.5 w-3.5 rounded-full border border-white bg-slate-400 shadow-2xs dark:bg-slate-500" />
          </div>
        </div>
      );
    case 'half-staircase-3':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-3 gap-0.5 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="h-5 self-start rounded-xs bg-blue-500/80" />
          <div className="h-5 self-center rounded-xs bg-slate-400 dark:bg-slate-500" />
          <div className="h-5 self-end rounded-xs bg-slate-300 dark:bg-slate-600" />
        </div>
      );
    case 'half-arched-trio':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-3 items-center gap-1 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="mt-1 h-7 rounded-full border border-white bg-slate-300 dark:bg-slate-600" />
          <div className="h-8 rounded-full border border-white bg-blue-500/85" />
          <div className="mt-1 h-7 rounded-full border border-white bg-slate-300 dark:bg-slate-600" />
        </div>
      );
    case 'half-mosaic-1plus4':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-2 gap-1 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="rounded-xs bg-blue-500/80" />
          <div className="grid grid-cols-2 gap-0.5">
            <div className="rounded-2xs bg-slate-300 dark:bg-slate-600" />
            <div className="rounded-2xs bg-slate-300 dark:bg-slate-600" />
            <div className="rounded-2xs bg-slate-300 dark:bg-slate-600" />
            <div className="rounded-2xs bg-slate-300 dark:bg-slate-600" />
          </div>
        </div>
      );
    case 'half-dark-banner-swipe':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-1 rounded-md border border-slate-700 bg-slate-950 p-1">
          <div className="h-4 w-full rounded-xs bg-indigo-500/85" />
          <div className="flex flex-1 gap-0.5 overflow-hidden">
            <div className="w-4 shrink-0 rounded-xs bg-slate-800 ring-1 ring-slate-700" />
            <div className="w-4 shrink-0 rounded-xs bg-slate-800 ring-1 ring-slate-700" />
            <div className="w-3 shrink-0 rounded-xs bg-slate-800/70" />
          </div>
        </div>
      );
    case 'half-scrapbook-stack':
      return (
        <div className="relative flex h-12 w-14 shrink-0 items-center rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="h-8 w-6 -rotate-6 rounded-xs border border-white bg-blue-500/85 shadow-xs" />
          <div className="absolute top-1.5 right-1.5 h-4.5 w-5 rotate-6 rounded-xs border border-white bg-slate-300 shadow-xs dark:bg-slate-600" />
          <div className="absolute right-2.5 bottom-1.5 h-4 w-5 -rotate-3 rounded-xs border border-white bg-slate-400 shadow-xs dark:bg-slate-500" />
        </div>
      );
    case 'half-panoramic-strip':
      return (
        <div className="flex h-12 w-14 shrink-0 items-center gap-1 overflow-hidden rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="h-5 w-8 shrink-0 rounded-xs bg-blue-500/85" />
          <div className="h-5 w-4 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
        </div>
      );
    case 'half-product-cards-2':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-2 gap-1 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="flex flex-col gap-0.5 rounded-xs border border-white bg-white p-0.5 shadow-2xs dark:border-slate-700 dark:bg-slate-800">
            <div className="flex-1 rounded-2xs bg-blue-500/80" />
            <div className="h-1 w-full rounded-2xs bg-slate-700 dark:bg-slate-300" />
          </div>
          <div className="flex flex-col gap-0.5 rounded-xs border border-white bg-white p-0.5 shadow-2xs dark:border-slate-700 dark:bg-slate-800">
            <div className="flex-1 rounded-2xs bg-slate-300 dark:bg-slate-600" />
            <div className="h-1 w-full rounded-2xs bg-slate-700 dark:bg-slate-300" />
          </div>
        </div>
      );
    case 'half-6pack-mini':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-3 grid-rows-2 gap-0.5 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="rounded-2xs bg-blue-500/80" />
          <div className="rounded-2xs bg-slate-300 dark:bg-slate-600" />
          <div className="rounded-2xs bg-slate-300 dark:bg-slate-600" />
          <div className="rounded-2xs bg-slate-300 dark:bg-slate-600" />
          <div className="rounded-2xs bg-slate-300 dark:bg-slate-600" />
          <div className="rounded-2xs bg-slate-300 dark:bg-slate-600" />
        </div>
      );
    case 'half-diamond-cascade':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-2 gap-1 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="flex flex-col gap-0.5">
            <div className="h-5 rounded-xs bg-blue-500/80" />
            <div className="flex-1 rounded-xs bg-slate-300 dark:bg-slate-600" />
          </div>
          <div className="flex flex-col gap-0.5 pt-1.5">
            <div className="h-3.5 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="flex-1 rounded-xs bg-slate-400 dark:bg-slate-500" />
          </div>
        </div>
      );
    case 'half-duo-overlap-reverse':
      return (
        <div className="relative flex h-12 w-14 shrink-0 items-center justify-end rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="h-6 w-9 rounded-xs bg-blue-500/80" />
          <div className="absolute top-1.5 left-1.5 h-4 w-4 rounded-xs border border-white bg-slate-400 shadow-xs dark:bg-slate-500" />
          <div className="absolute right-2 bottom-1.5 h-3.5 w-4 rounded-xs border border-white bg-slate-300 shadow-xs dark:bg-slate-600" />
        </div>
      );
    // ================= MOTION FULL & HALF TEMPLATES =================
    case 'motion-kinetic-runway':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-1 overflow-hidden rounded-md border border-blue-300 bg-slate-50 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="gitcdn-anim-shimmer-sweep h-4 w-full overflow-hidden rounded-xs bg-blue-600/85" />
          <div className="flex flex-1 gap-1 overflow-hidden">
            <div className="gitcdn-anim-float-y w-4 shrink-0 rounded-xs bg-blue-400/70" />
            <div className="w-4 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="w-3 shrink-0 rounded-xs bg-slate-200 dark:bg-slate-700" />
          </div>
        </div>
      );
    case 'motion-floating-editorial':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-1 overflow-hidden rounded-md border border-blue-300 bg-stone-50 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="gitcdn-anim-shimmer-sweep h-4 w-full overflow-hidden rounded-xs border border-white bg-blue-500/80" />
          <div className="grid flex-1 grid-cols-3 gap-0.5">
            <div className="gitcdn-anim-tilt-sway rounded-xs border border-white bg-slate-300 dark:bg-slate-600" />
            <div className="gitcdn-anim-float-y rounded-xs border border-white bg-blue-500/75" />
            <div className="gitcdn-anim-tilt-sway rounded-xs border border-white bg-slate-300 dark:bg-slate-600" />
          </div>
        </div>
      );
    case 'motion-dark-cyber-drop':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-1 overflow-hidden rounded-md border border-indigo-500/60 bg-slate-950 p-1">
          <div className="gitcdn-anim-pulse-glow h-4 w-full rounded-xs bg-indigo-500/90" />
          <div className="grid flex-1 grid-cols-2 gap-1">
            <div className="rounded-xs bg-slate-800 ring-1 ring-indigo-500/40" />
            <div className="rounded-xs bg-slate-800 ring-1 ring-indigo-500/40" />
          </div>
        </div>
      );
    case 'motion-story-orbit':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-1 overflow-hidden rounded-md border border-blue-300 bg-slate-50 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="grid grid-cols-4 gap-0.5">
            <div className="gitcdn-anim-float-y aspect-square rounded-full bg-blue-500/85" />
            <div className="aspect-square rounded-full bg-slate-300 dark:bg-slate-600" />
            <div className="gitcdn-anim-float-y aspect-square rounded-full bg-blue-400/75" />
            <div className="aspect-square rounded-full bg-slate-300 dark:bg-slate-600" />
          </div>
          <div className="gitcdn-anim-shimmer-sweep h-5 w-full overflow-hidden rounded-xs bg-slate-800/80 dark:bg-slate-600" />
        </div>
      );
    case 'motion-glass-lookbook':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-1 overflow-hidden rounded-md border border-blue-300 bg-slate-50 p-1 dark:border-blue-800 dark:bg-slate-900">
          <div className="grid h-6 grid-cols-12 gap-0.5">
            <div className="gitcdn-anim-pulse-glow col-span-7 rounded-xs border border-white bg-blue-500/85" />
            <div className="col-span-5 flex flex-col gap-0.5">
              <div className="flex-1 rounded-xs bg-slate-300 dark:bg-slate-600" />
              <div className="flex-1 rounded-xs bg-slate-300 dark:bg-slate-600" />
            </div>
          </div>
          <div className="h-2.5 w-full rounded-xs bg-slate-300 dark:bg-slate-700" />
        </div>
      );
    case 'half-motion-marquee':
      return (
        <div className="flex h-12 w-14 shrink-0 items-center gap-1 overflow-hidden rounded-md border border-dashed border-blue-400 bg-blue-50/60 p-1 dark:border-blue-700 dark:bg-slate-900">
          <div className="gitcdn-anim-float-y h-6 w-4 shrink-0 rounded-xs bg-blue-500/85" />
          <div className="h-6 w-4 shrink-0 rounded-xs bg-slate-300 dark:bg-slate-600" />
          <div className="gitcdn-anim-float-y h-6 w-4 shrink-0 rounded-xs bg-blue-400/75" />
        </div>
      );
    case 'half-motion-kenburns-hero':
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col justify-center gap-1 overflow-hidden rounded-md border border-dashed border-blue-400 bg-blue-50/60 p-1 dark:border-blue-700 dark:bg-slate-900">
          <div className="gitcdn-anim-shimmer-sweep h-6 w-full overflow-hidden rounded-xs bg-blue-600/85" />
        </div>
      );
    case 'half-motion-floating-trio':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-3 items-center gap-1 overflow-hidden rounded-md border border-dashed border-blue-400 bg-blue-50/60 p-1 dark:border-blue-700 dark:bg-slate-900">
          <div className="gitcdn-anim-tilt-sway h-6 rounded-xs border border-white bg-slate-300 dark:bg-slate-600" />
          <div className="gitcdn-anim-float-y h-7 rounded-xs border border-white bg-blue-500/85" />
          <div className="gitcdn-anim-tilt-sway h-6 rounded-xs border border-white bg-slate-300 dark:bg-slate-600" />
        </div>
      );
    case 'half-motion-orbit-banner':
      return (
        <div className="relative flex h-12 w-14 shrink-0 flex-col overflow-hidden rounded-md border border-dashed border-blue-400 bg-blue-50/60 p-1 dark:border-blue-700 dark:bg-slate-900">
          <div className="gitcdn-anim-shimmer-sweep h-6 w-full overflow-hidden rounded-xs bg-blue-500/85" />
          <div className="-mt-2 flex justify-center gap-1 px-1">
            <div className="gitcdn-anim-float-y h-3.5 w-3.5 rounded-full border border-white bg-blue-400 shadow-2xs" />
            <div className="h-3.5 w-3.5 rounded-full border border-white bg-slate-400 shadow-2xs" />
            <div className="gitcdn-anim-float-y h-3.5 w-3.5 rounded-full border border-white bg-blue-400 shadow-2xs" />
          </div>
        </div>
      );
    case 'half-motion-reveal-bento':
      return (
        <div className="grid h-12 w-14 shrink-0 grid-cols-12 gap-1 overflow-hidden rounded-md border border-dashed border-blue-400 bg-blue-50/60 p-1 dark:border-blue-700 dark:bg-slate-900">
          <div className="gitcdn-anim-shimmer-sweep col-span-7 overflow-hidden rounded-xs bg-blue-500/85" />
          <div className="col-span-5 flex flex-col gap-1">
            <div className="gitcdn-anim-float-y flex-1 rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="flex-1 rounded-xs bg-slate-300 dark:bg-slate-600" />
          </div>
        </div>
      );
    default:
      return (
        <div className="flex h-12 w-14 shrink-0 flex-col gap-1 rounded-md border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-900">
          <div className="h-4 w-full rounded-xs bg-blue-500/80" />
          <div className="grid flex-1 grid-cols-2 gap-1">
            <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
            <div className="rounded-xs bg-slate-300 dark:bg-slate-600" />
          </div>
        </div>
      );
  }
}

function getBlockMotionClass(preset?: MotionPreset): string {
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

function hashPageHtml(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) {
    h = ((h << 5) + h) ^ text.charCodeAt(i);
  }
  return `${text.length}:${(h >>> 0).toString(36)}`;
}

function loadSyncedHashes(): Record<string, string> {
  try {
    const raw = localStorage.getItem(SYNCED_HASHES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, string>;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

const DEFAULT_MOBILE_CONFIG: MobilePageConfig = {
  deviceWidth: 390,
  pageBg: '#ffffff',
  pagePadding: 14,
  blockGap: 10,
  showHeaderBar: false,
  headerTitle: 'Mobile Page Preview',
};

const DEFAULT_DESKTOP_CONFIG: MobilePageConfig = {
  deviceWidth: 1280,
  pageBg: '#ffffff',
  pagePadding: 32,
  blockGap: 16,
  showHeaderBar: false,
  headerTitle: 'Desktop Page Preview',
};

function makePageSlug(takenSlugs: Iterable<string> = []): string {
  return generateUniqueRandomSlug(takenSlugs);
}

function createBlankPageRecord(
  indexNumber: number,
  customName?: string,
  takenSlugs: Iterable<string> = []
): SavedPageRecord {
  const name = customName?.trim() || `Page ${indexNumber}`;
  return {
    id: `page-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    slug: makePageSlug(takenSlugs),
    mobileBlocks: [],
    mobileConfig: { ...DEFAULT_MOBILE_CONFIG },
    desktopBlocks: [],
    desktopConfig: { ...DEFAULT_DESKTOP_CONFIG },
    desktopAutoSync: true,
    updatedAt: Date.now(),
  };
}

function loadInitialPagesState(): { pages: SavedPageRecord[]; activeId: string } {
  try {
    const raw = localStorage.getItem(PAGES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedPageRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const savedActive = localStorage.getItem(ACTIVE_PAGE_STORAGE_KEY);
        const match = parsed.find((p) => p.id === savedActive) ?? parsed[0];
        return { pages: parsed, activeId: match.id };
      }
    }
  } catch {
    // fallback to clean initial page
  }
  const first = createBlankPageRecord(1, 'Page 1');
  return { pages: [first], activeId: first.id };
}

function formatShortTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

const CROP_PRESETS: Array<{ id: CropPreset; label: string }> = [
  { id: 'original', label: 'Full' },
  { id: 'free', label: 'Free' },
  { id: '1:1', label: '1:1' },
  { id: '4:5', label: '4:5' },
  { id: '4:3', label: '4:3' },
  { id: '16:9', label: '16:9' },
  { id: '9:16', label: '9:16' },
];

const MOBILE_WIDTH_PRESETS = [
  { label: '92%', value: 92 },
  { label: '60%', value: 60 },
  { label: '46%', value: 46 },
  { label: '30%', value: 30 },
  { label: '22%', value: 22 },
];

const DESKTOP_WIDTH_PRESETS = [
  { label: '96%', value: 96 },
  { label: '48%', value: 48 },
  { label: '31%', value: 31 },
  { label: '23%', value: 23 },
  { label: '16%', value: 16 },
];

const EXPORT_PIXEL_PRESETS: Array<{ label: string; maxW: number | null }> = [
  { label: 'Original', maxW: null },
  { label: '1200px', maxW: 1200 },
  { label: '800px', maxW: 800 },
  { label: '480px', maxW: 480 },
  { label: '320px', maxW: 320 },
];

const FRAME_BG_SWATCHES = [
  { label: 'None', value: 'transparent' },
  { label: 'White', value: '#ffffff' },
  { label: 'Slate', value: '#f8fafc' },
  { label: 'Warm', value: '#fef3c7' },
  { label: 'Sky', value: '#e0f2fe' },
  { label: 'Dark', value: '#0f172a' },
];

/** Renders a block's rotated, flipped, cropped image cleanly inside a DOM slot */
const RenderedBlockImage: React.FC<{
  block: MobileImageBlock;
  onMeasured?: (w: number, h: number) => void;
}> = ({ block, onMeasured }) => {
  const natW = block.naturalWidth || 1000;
  const natH = block.naturalHeight || 1000;
  const { rotW, rotH } = getRotatedDimensions(natW, natH, block.rotation);
  const croppedAspect = `${Math.max(1, (block.crop.width / 100) * rotW)} / ${Math.max(
    1,
    (block.crop.height / 100) * rotH
  )}`;
  const innerRadius = Math.max(0, block.borderRadius - Math.round(block.padding * 0.35));

  return (
    <div
      style={{
        aspectRatio: croppedAspect,
        borderRadius: `${innerRadius}px`,
      }}
      className="relative w-full overflow-hidden"
    >
      <div className="gitcdn-kb-inner relative h-full w-full">
        <div
          style={{
            position: 'absolute',
            width: `${(100 / Math.max(1, block.crop.width)) * 100}%`,
            height: `${(100 / Math.max(1, block.crop.height)) * 100}%`,
            left: `${-(block.crop.x / Math.max(1, block.crop.width)) * 100}%`,
            top: `${-(block.crop.y / Math.max(1, block.crop.height)) * 100}%`,
          }}
        >
          <img
            src={block.srcUrl}
            alt={block.sourceName}
            referrerPolicy="no-referrer"
            draggable={false}
            onLoad={(e) => {
              const w = e.currentTarget.naturalWidth;
              const h = e.currentTarget.naturalHeight;
              if (w > 0 && h > 0 && (block.naturalWidth !== w || block.naturalHeight !== h)) {
                onMeasured?.(w, h);
              }
            }}
            onError={(e) => {
              if (block.fallbackUrl && e.currentTarget.src !== block.fallbackUrl) {
                e.currentTarget.src = block.fallbackUrl;
              }
            }}
              style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              maxWidth: 'none',
              width: `${(natW / rotW) * 100}%`,
              height: `${(natH / rotH) * 100}%`,
              transform: `translate(-50%, -50%) rotate(${block.rotation}deg) scaleX(${block.flipH ? -1 : 1}) scaleY(${block.flipV ? -1 : 1})`,
              objectFit: block.fitMode,
              filter: `brightness(${block.brightness}%) contrast(${block.contrast}%) saturate(${block.saturate}%)`,
            }}
          />
        </div>
      </div>
      {block.showCaption &&
        block.captionStyle === 'overlay' &&
        (block.captionTitle || block.captionSubtitle || block.ctaLabel || block.captionBadge) && (
          <div
            style={{
              background:
                'linear-gradient(180deg, rgba(9,13,22,0) 32%, rgba(9,13,22,0.84) 100%)',
            }}
            className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end p-3.5"
          >
            {block.captionBadge && (
              <span className="mb-1.5 self-start rounded bg-white/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur-xs">
                {block.captionBadge}
              </span>
            )}
            {block.captionTitle && (
              <div className="text-[15px] leading-tight font-extrabold tracking-tight text-white drop-shadow-xs">
                {block.captionTitle}
              </div>
            )}
            {block.captionSubtitle && (
              <div className="mt-0.5 text-[11px] text-slate-100/90">{block.captionSubtitle}</div>
            )}
            {block.ctaLabel && (
              <span className="mt-2 self-start rounded-md bg-white px-2.5 py-1 text-[10px] font-bold text-slate-900 shadow-sm">
                {block.ctaLabel}
              </span>
            )}
          </div>
        )}
    </div>
  );
};

/** Interactive Left-Right Horizontally Scrollable Carousel Block */
const RenderedCarouselBlock: React.FC<{
  block: MobileImageBlock;
  pageBg: string;
  cleanPreview: boolean;
}> = ({ block, pageBg, cleanPreview }) => {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const hoveredRef = useRef<boolean>(false);
  const slides = block.carouselSlides ?? [];
  const slideWidthPct = Math.max(18, Math.min(95, block.carouselCardWidthPct ?? 46));
  const gapPx = block.carouselGapPx ?? 10;
  const aspectRatio = block.carouselAspectRatio ?? '1:1';
  const cssAspect = aspectRatio.replace(':', ' / ');
  const slideRadius = Math.max(4, block.borderRadius);
  const isDarkBg = isDarkHexColor(pageBg);
  const shadowClass =
    block.shadow === 'elevated'
      ? 'shadow-md'
      : block.shadow === 'soft'
        ? 'shadow-xs'
        : block.shadow === 'border'
          ? 'border border-slate-300'
          : '';

  useEffect(() => {
    if (!block.carouselAutoPlay) return;
    let rafId = 0;
    let dir = 1;
    const tick = () => {
      const el = stripRef.current;
      if (el && !hoveredRef.current && el.scrollWidth > el.clientWidth + 4) {
        el.scrollLeft += 0.55 * dir;
        if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 2) dir = -1;
        else if (el.scrollLeft <= 1) dir = 1;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [block.carouselAutoPlay, slides.length]);

  const scrollStrip = (dir: -1 | 1, e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();
    const el = stripRef.current;
    if (!el) return;
    const step = Math.max(120, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <div
      className="group/strip relative w-full"
      onPointerEnter={() => {
        hoveredRef.current = true;
      }}
      onPointerLeave={() => {
        hoveredRef.current = false;
      }}
    >
      {block.showCaption && block.captionTitle && (
        <div
          className={`mb-1.5 flex items-center justify-between px-0.5 text-xs font-bold ${
            isDarkBg ? 'text-white' : 'text-slate-900'
          }`}
        >
          <span className="truncate">{block.captionTitle}</span>
          {!cleanPreview && (
            <span className="font-mono text-[9px] font-normal text-slate-400">
              {slides.length} slides{block.carouselAutoPlay ? ' · Auto' : ''}
            </span>
          )}
        </div>
      )}

      <div className="relative">
        <div
          ref={stripRef}
          onPointerDown={(e) => {
            if (cleanPreview) e.stopPropagation();
          }}
          style={{ gap: `${gapPx}px` }}
          className={`no-scrollbar flex w-full overflow-x-auto py-0.5 ${
            block.carouselAutoPlay ? '' : 'snap-x snap-mandatory'
          }`}
        >
          {slides.length === 0 ? (
            <div className="flex h-24 w-full items-center justify-center rounded-lg border border-dashed border-slate-300 text-[11px] text-slate-400">
              Empty swipe strip — add images from left panel
            </div>
          ) : (
            slides.map((s) => (
              <div
                key={s.id}
                style={{
                  flex: `0 0 ${slideWidthPct}%`,
                  borderRadius: `${slideRadius}px`,
                  backgroundColor: block.frameBg === 'transparent' ? '#ffffff' : block.frameBg,
                }}
                className={`gitcdn-anim-hover-lift snap-start overflow-hidden ${shadowClass}`}
              >
                <div
                  style={{ aspectRatio: cssAspect, borderRadius: `${slideRadius}px` }}
                  className="relative w-full overflow-hidden bg-slate-100"
                >
                  <img
                    src={s.srcUrl}
                    alt={s.sourceName}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={(e) => {
                      if (s.fallbackUrl && e.currentTarget.src !== s.fallbackUrl) {
                        e.currentTarget.src = s.fallbackUrl;
                      }
                    }}
                    style={{
                      filter: `brightness(${block.brightness}%) contrast(${block.contrast}%) saturate(${block.saturate}%)`,
                    }}
                    className="h-full w-full object-cover"
                  />
                </div>
                {(s.captionTitle || s.captionSubtitle || s.ctaLabel) && (
                  <div className="px-1.5 pt-1 pb-1">
                    {s.captionTitle && (
                      <div
                        className={`truncate text-[11px] font-semibold ${
                          isDarkBg ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {s.captionTitle}
                      </div>
                    )}
                    {s.captionSubtitle && (
                      <div className="truncate text-[10px] text-slate-500">{s.captionSubtitle}</div>
                    )}
                    {s.ctaLabel && (
                      <span className="mt-0.5 inline-block rounded bg-slate-900 px-1.5 py-0.5 text-[9px] font-medium text-white">
                        {s.ctaLabel}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Scroll left"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => scrollStrip(-1, e)}
              className="absolute top-1/2 left-1 z-20 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/70 text-white opacity-0 shadow transition-opacity group-hover/strip:opacity-100 hover:bg-slate-900"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Scroll right"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => scrollStrip(1, e)}
              className="absolute top-1/2 right-1 z-20 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/70 text-white opacity-0 shadow transition-opacity group-hover/strip:opacity-100 hover:bg-slate-900"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export const PageBuilderView: React.FC<PageBuilderViewProps> = ({
  isUnlocked,
  token,
  owner,
  repo,
  branch,
  repoImages,
  repoLivePages = [],
  creatorLabel = '',
  externalHistory,
  sidebarHidden = false,
  onToggleSidebar,
  darkMode = false,
  onToggleDarkMode,
  onSavedToGitHub,
  onRefreshLivePages,
  onNavigateVault,
}) => {
  const localFileInputRef = useRef<HTMLInputElement | null>(null);
  const cropStageRef = useRef<HTMLDivElement | null>(null);
  const stageCanvasRef = useRef<HTMLDivElement | null>(null);
  const localObjectUrlsRef = useRef<string[]>([]);

  const [initialBoot] = useState(() => loadInitialPagesState());
  const [savedPages, setSavedPages] = useState<SavedPageRecord[]>(initialBoot.pages);
  const [activePageId, setActivePageId] = useState<string>(initialBoot.activeId);
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);
  const [historySearch, setHistorySearch] = useState<string>('');
  const [copiedPageId, setCopiedPageId] = useState<string | null>(null);
  const [ownedSlugs, setOwnedSlugs] = useState<Record<string, string>>(() => loadOwnedSlugs());
  const [remoteCheckResult, setRemoteCheckResult] = useState<{
    slug: string;
    exists: boolean;
    ownerLabel?: string;
    checking: boolean;
  }>({ slug: '', exists: false, checking: false });

  const initialActivePage =
    initialBoot.pages.find((p) => p.id === initialBoot.activeId) ?? initialBoot.pages[0];

  const [localImages, setLocalImages] = useState<CatalogImageItem[]>([]);
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [insertMode, setInsertMode] = useState<'crop' | 'replace'>('crop');
  const [showUrlInput, setShowUrlInput] = useState<boolean>(false);
  const [customUrlInput, setCustomUrlInput] = useState<string>('');

  // Single Screen per Viewport ('mobile' or 'desktop') — 100% independent state
  const [viewportMode, setViewportMode] = useState<ViewportMode>('mobile');
  const [cleanPreview, setCleanPreview] = useState<boolean>(false);

  // Left workbench draft
  const [draftBlock, setDraftBlock] = useState<MobileImageBlock | null>(null);
  const [editingSource, setEditingSource] = useState<EditingSource>('draft');

  // Active Page Mobile & Desktop State
  const [mobileBlocks, setMobileBlocks] = useState<MobileImageBlock[]>(
    initialActivePage.mobileBlocks
  );
  const [selectedMobileId, setSelectedMobileId] = useState<string | null>(
    initialActivePage.mobileBlocks[0]?.id ?? null
  );
  const [mobileConfig, setMobileConfig] = useState<MobilePageConfig>(
    initialActivePage.mobileConfig
  );

  const [desktopAutoSync, setDesktopAutoSync] = useState<boolean>(
    () => initialActivePage.desktopAutoSync ?? initialActivePage.desktopBlocks.length === 0
  );

  const [desktopBlocks, setDesktopBlocks] = useState<MobileImageBlock[]>(() => {
    const isAuto =
      initialActivePage.desktopAutoSync ?? initialActivePage.desktopBlocks.length === 0;
    return isAuto
      ? buildAutoDesktopFromMobile(initialActivePage.mobileBlocks, initialActivePage.desktopConfig)
      : initialActivePage.desktopBlocks;
  });
  const [selectedDesktopId, setSelectedDesktopId] = useState<string | null>(
    initialActivePage.desktopBlocks[0]?.id ?? null
  );
  const [desktopConfig, setDesktopConfig] = useState<MobilePageConfig>(
    initialActivePage.desktopConfig
  );

  const [studioTab, setStudioTab] = useState<StudioTab>('crop');

  // Templates modal state
  const [showTemplatesModal, setShowTemplatesModal] = useState<boolean>(false);
  const [templateCategoryFilter, setTemplateCategoryFilter] = useState<
    'all' | 'full' | 'half' | 'motion'
  >('all');
  const [selectedTemplateId, setSelectedTemplateId] = useState<PageTemplateId>('hero-swipe');
  const [templateImageIds, setTemplateImageIds] = useState<string[]>([]);
  const [templateApplyMode, setTemplateApplyMode] = useState<'replace' | 'append'>('replace');
  const [templateTargetScope, setTemplateTargetScope] = useState<'both' | 'active'>('both');
  const [templateSearch, setTemplateSearch] = useState<string>('');
  const [templateFolder, setTemplateFolder] = useState<string>('all');

  // Active-mode aliases
  const activeBlocks = viewportMode === 'desktop' ? desktopBlocks : mobileBlocks;
  const setActiveBlocks = viewportMode === 'desktop' ? setDesktopBlocks : setMobileBlocks;
  const activeConfig = viewportMode === 'desktop' ? desktopConfig : mobileConfig;
  const setActiveConfig = viewportMode === 'desktop' ? setDesktopConfig : setMobileConfig;
  const activeSelectedId = viewportMode === 'desktop' ? selectedDesktopId : selectedMobileId;
  const setActiveSelectedId =
    viewportMode === 'desktop' ? setSelectedDesktopId : setSelectedMobileId;

  const activePage = useMemo(
    () => savedPages.find((p) => p.id === activePageId) ?? savedPages[0],
    [savedPages, activePageId]
  );

  // Output check & GitHub save state
  const [checkedOutput, setCheckedOutput] = useState<RenderedImageOutput | null>(null);
  const [isCheckingOutput, setIsCheckingOutput] = useState<boolean>(false);
  const [outputError, setOutputError] = useState<string | null>(null);
  const [isExportingPage, setIsExportingPage] = useState<boolean>(false);
  const [copiedHtml, setCopiedHtml] = useState<boolean>(false);
  const [showSaveGitHub, setShowSaveGitHub] = useState<boolean>(false);
  const [saveFolder, setSaveFolder] = useState<string>('page-assets');
  const [saveName, setSaveName] = useState<string>('');
  const [isSavingToGitHub, setIsSavingToGitHub] = useState<boolean>(false);
  const [savedCdnNotice, setSavedCdnNotice] = useState<string | null>(null);

  // Live QR Preview + Manual GitHub HTML Sync (zero background/edit requests)
  const [serverLiveReady, setServerLiveReady] = useState<boolean>(false);
  const [showQrModal, setShowQrModal] = useState<boolean>(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedLiveUrl, setCopiedLiveUrl] = useState<boolean>(false);
  const [syncedHashes, setSyncedHashes] = useState<Record<string, string>>(() =>
    loadSyncedHashes()
  );
  const [ghSyncStatus, setGhSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [ghSyncUrl, setGhSyncUrl] = useState<string>('');
  const [ghSyncError, setGhSyncError] = useState<string | null>(null);
  const ghHtmlShaRef = useRef<string | null>(null);
  const ghSyncInFlightRef = useRef<boolean>(false);
  const serverLiveCheckedRef = useRef<'unknown' | 'ready' | 'unavailable'>('unknown');
  const isSwitchingPageRef = useRef<boolean>(false);

  // Interactive crop drag state (Left Workbench)
  const [dragState, setDragState] = useState<{
    handle: DragHandle;
    startX: number;
    startY: number;
    startCrop: CropRect;
  } | null>(null);

  // Interactive Canvas free-form transform state (move / resize corners / rotate card)
  const [stageTransform, setStageTransform] = useState<{
    mode: StageTransformMode;
    blockId: string;
    targetViewport: ViewportMode;
    startX: number;
    startY: number;
    startWidthPct: number;
    startXPercent: number;
    startYPx: number;
    canvasWidthPx: number;
    centerX: number;
    centerY: number;
  } | null>(null);

  // Magnetic alignment guide lines shown ONLY during active drag
  const [snapGuides, setSnapGuides] = useState<{
    verticalPct: number | null;
    horizontalPx: number | null;
  }>({ verticalPct: null, horizontalPx: null });

  const canvasHeightPx = useMemo(
    () => computeFreeCanvasHeightPx(activeBlocks, activeConfig),
    [activeBlocks, activeConfig]
  );

  const sortedActiveBlocks = useMemo(
    () => [...activeBlocks].sort((a, b) => a.zIndex - b.zIndex),
    [activeBlocks]
  );

  // Automatic responsive sync: keep Desktop synced with Mobile until user customizes Desktop
  useEffect(() => {
    if (!desktopAutoSync) return;
    setDesktopBlocks(buildAutoDesktopFromMobile(mobileBlocks, desktopConfig));
  }, [desktopAutoSync, mobileBlocks, desktopConfig]);

  // Auto-persist active page changes into Saved Pages History (localStorage)
  useEffect(() => {
    if (isSwitchingPageRef.current) {
      isSwitchingPageRef.current = false;
      return;
    }
    setSavedPages((prev) =>
      prev.map((pg) =>
        pg.id === activePageId
          ? {
              ...pg,
              mobileBlocks,
              mobileConfig,
              desktopBlocks,
              desktopConfig,
              desktopAutoSync,
              updatedAt: Date.now(),
            }
          : pg
      )
    );
  }, [activePageId, mobileBlocks, mobileConfig, desktopBlocks, desktopConfig, desktopAutoSync]);

  useEffect(() => {
    try {
      localStorage.setItem(PAGES_STORAGE_KEY, JSON.stringify(savedPages));
      localStorage.setItem(ACTIVE_PAGE_STORAGE_KEY, activePageId);
    } catch {
      // ignore storage quota errors
    }
  }, [savedPages, activePageId]);

  const buildPageLiveUrl = useCallback((slug: string): string => {
    return buildShortLiveUrl(slug);
  }, []);

  const liveMobileUrl = useMemo(
    () => buildPageLiveUrl(activePage.slug),
    [buildPageLiveUrl, activePage.slug]
  );

  const portableFallbackUrl = useMemo(
    () =>
      buildPortableLiveUrl(
        activePage.slug,
        isUnlocked && owner && repo ? { owner, repo, branch: branch || 'main' } : undefined
      ),
    [activePage.slug, isUnlocked, owner, repo, branch]
  );

  // Collect all taken slugs across local saved pages & repo live pages (for random generation + duplicate guard)
  const allTakenSlugsSet = useMemo(() => {
    const set = new Set<string>();
    for (const pg of savedPages) {
      if (pg.slug) set.add(pg.slug.toLowerCase());
    }
    for (const rp of repoLivePages) {
      if (rp.slug) set.add(rp.slug.toLowerCase());
    }
    return set;
  }, [savedPages, repoLivePages]);

  // Remote duplicate check on Express / GitHub registry whenever slug changes
  useEffect(() => {
    const slug = (activePage.slug || '').trim().toLowerCase();
    const formatErr = validateSlugFormat(slug);
    if (!slug || formatErr) {
      setRemoteCheckResult({ slug, exists: false, checking: false });
      return;
    }
    const ownedByThisPage = (ownedSlugs[activePage.id] || '').toLowerCase() === slug;
    if (ownedByThisPage) {
      setRemoteCheckResult({ slug, exists: false, checking: false });
      return;
    }

    let cancelled = false;
    setRemoteCheckResult({ slug, exists: false, checking: true });
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ slug });
        if (owner && repo) {
          params.set('owner', owner);
          params.set('repo', repo);
          params.set('branch', branch || 'main');
        }
        const res = await fetch(`/api/live-links/check?${params.toString()}`, { cache: 'no-store' });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const data = (await res.json()) as {
            exists?: boolean;
            ownerLabel?: string;
          };
          if (!cancelled) {
            setRemoteCheckResult({
              slug,
              exists: Boolean(data.exists),
              ownerLabel: data.ownerLabel,
              checking: false,
            });
            return;
          }
        }
      } catch {
        // fallback handled by local + repoLivePages check below
      }
      if (!cancelled) {
        setRemoteCheckResult({ slug, exists: false, checking: false });
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activePage.id, activePage.slug, ownedSlugs, owner, repo, branch]);

  const slugValidation = useMemo(() => {
    const clean = (activePage.slug || '').trim().toLowerCase();
    const formatErr = validateSlugFormat(clean);
    if (formatErr) {
      return { valid: false, status: 'error' as const, message: formatErr };
    }

    const localDup = savedPages.find(
      (pg) => pg.id !== activePage.id && pg.slug.toLowerCase() === clean
    );
    if (localDup) {
      return {
        valid: false,
        status: 'duplicate' as const,
        message: `Already used by your page "${localDup.name}".`,
      };
    }

    const ownedByThisPage = (ownedSlugs[activePage.id] || '').toLowerCase() === clean;
    const remoteRepoDup = repoLivePages.find((rp) => rp.slug.toLowerCase() === clean);
    if (remoteRepoDup && !ownedByThisPage) {
      return {
        valid: false,
        status: 'duplicate' as const,
        message: `/${clean} is already taken (${remoteRepoDup.ownerLabel || 'another user'})! Pick another URL.`,
      };
    }

    if (
      !ownedByThisPage &&
      remoteCheckResult.slug === clean &&
      !remoteCheckResult.checking &&
      remoteCheckResult.exists
    ) {
      return {
        valid: false,
        status: 'duplicate' as const,
        message: `/${clean} is already taken (${remoteCheckResult.ownerLabel || 'another PC'})! Pick another URL.`,
      };
    }

    if (remoteCheckResult.slug === clean && remoteCheckResult.checking && !ownedByThisPage) {
      return {
        valid: true,
        status: 'checking' as const,
        message: `Checking /${clean}...`,
      };
    }

    return {
      valid: true,
      status: 'available' as const,
      message: ownedByThisPage ? `Synced: /${clean}` : `Available: /${clean}`,
    };
  }, [activePage.id, activePage.slug, savedPages, repoLivePages, ownedSlugs, remoteCheckResult]);

  useEffect(() => {
    try {
      localStorage.setItem(SYNCED_HASHES_STORAGE_KEY, JSON.stringify(syncedHashes));
    } catch {
      // ignore storage quota errors
    }
  }, [syncedHashes]);

  useEffect(() => {
    try {
      localStorage.setItem(OWNED_SLUGS_STORAGE_KEY, JSON.stringify(ownedSlugs));
    } catch {
      // ignore storage quota errors
    }
  }, [ownedSlugs]);

  const loadSavedPageIntoEditor = (pg: SavedPageRecord) => {
    isSwitchingPageRef.current = true;
    ghHtmlShaRef.current = null;
    setGhSyncStatus('idle');
    setGhSyncUrl('');
    setGhSyncError(null);

    const nextAutoSync = pg.desktopAutoSync ?? pg.desktopBlocks.length === 0;
    const nextDesktopBlocks = nextAutoSync
      ? buildAutoDesktopFromMobile(pg.mobileBlocks, pg.desktopConfig)
      : pg.desktopBlocks;

    setActivePageId(pg.id);
    setDesktopAutoSync(nextAutoSync);
    setMobileBlocks(pg.mobileBlocks);
    setMobileConfig(pg.mobileConfig);
    setSelectedMobileId(pg.mobileBlocks[0]?.id ?? null);
    setDesktopBlocks(nextDesktopBlocks);
    setDesktopConfig(pg.desktopConfig);
    setSelectedDesktopId(nextDesktopBlocks[0]?.id ?? null);
    setEditingSource(
      (viewportMode === 'desktop' ? nextDesktopBlocks.length : pg.mobileBlocks.length) > 0
        ? 'stage'
        : 'draft'
    );
    setShowHistoryModal(false);
  };

  const handleCreateNewPage = (customName?: string) => {
    const nextNum = savedPages.length + 1;
    const freshPage = createBlankPageRecord(nextNum, customName, allTakenSlugsSet);
    if (creatorLabel) {
      freshPage.ownerLabel = creatorLabel;
    }
    setSavedPages((prev) => [freshPage, ...prev]);
    loadSavedPageIntoEditor(freshPage);
    setDraftBlock(null);
  };

  const handleDuplicatePage = (pg: SavedPageRecord) => {
    const copyName = `${pg.name} Copy`;
    const cloned: SavedPageRecord = {
      id: `page-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: copyName,
      slug: makePageSlug(allTakenSlugsSet),
      ownerLabel: pg.ownerLabel || creatorLabel || undefined,
      mobileBlocks: pg.mobileBlocks.map((b) => ({ ...b, crop: { ...b.crop } })),
      mobileConfig: { ...pg.mobileConfig },
      desktopBlocks: pg.desktopBlocks.map((b) => ({ ...b, crop: { ...b.crop } })),
      desktopConfig: { ...pg.desktopConfig },
      desktopAutoSync: pg.desktopAutoSync ?? pg.desktopBlocks.length === 0,
      updatedAt: Date.now(),
    };
    setSavedPages((prev) => [cloned, ...prev]);
    loadSavedPageIntoEditor(cloned);
  };

  const handleDeleteSavedPage = (id: string) => {
    if (savedPages.length <= 1) {
      const fresh = createBlankPageRecord(1, 'Page 1');
      setSavedPages([fresh]);
      loadSavedPageIntoEditor(fresh);
      return;
    }
    const remaining = savedPages.filter((p) => p.id !== id);
    setSavedPages(remaining);
    if (id === activePageId && remaining[0]) {
      loadSavedPageIntoEditor(remaining[0]);
    }
  };

  useEffect(() => {
    return () => {
      for (const u of localObjectUrlsRef.current) {
        URL.revokeObjectURL(u);
      }
    };
  }, []);

  const catalogImages = useMemo<CatalogImageItem[]>(() => {
    const ghItems: CatalogImageItem[] = repoImages.map((img) => ({
      id: `gh:${img.path}`,
      name: img.name,
      folder: img.folder || 'root',
      provider: 'github',
      srcUrl: img.cdnUrl,
      fallbackUrl: img.rawUrl,
      sizeBytes: img.size,
    }));

    const extItems: CatalogImageItem[] = externalHistory.map((rec) => ({
      id: `ext:${rec.id}`,
      name: rec.name,
      folder: rec.folder || rec.provider,
      provider: rec.provider,
      srcUrl: rec.url,
      fallbackUrl: rec.thumbnailUrl,
      sizeBytes: rec.sizeBytes,
      width: rec.width,
      height: rec.height,
    }));

    return [...localImages, ...ghItems, ...extItems];
  }, [localImages, repoImages, externalHistory]);

  const sourceOptions = useMemo(
    () => ({
      all: catalogImages.length,
      github: catalogImages.filter((i) => i.provider === 'github').length,
      imgbb: catalogImages.filter((i) => i.provider === 'imgbb').length,
      imagekit: catalogImages.filter((i) => i.provider === 'imagekit').length,
      cloudinary: catalogImages.filter((i) => i.provider === 'cloudinary').length,
      local: catalogImages.filter((i) => i.provider === 'local').length,
    }),
    [catalogImages]
  );

  const folderOptions = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of catalogImages) {
      if (sourceFilter !== 'all' && item.provider !== sourceFilter) continue;
      map.set(item.folder, (map.get(item.folder) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [catalogImages, sourceFilter]);

  useEffect(() => {
    if (folderFilter !== 'all' && !folderOptions.some(([name]) => name === folderFilter)) {
      setFolderFilter('all');
    }
  }, [folderFilter, folderOptions]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogImages.filter((item) => {
      if (sourceFilter !== 'all' && item.provider !== sourceFilter) return false;
      if (folderFilter !== 'all' && item.folder !== folderFilter) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.folder.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [catalogImages, sourceFilter, folderFilter, searchQuery]);

  const selectedStageBlock = useMemo(
    () =>
      activeBlocks.find((b) => b.id === activeSelectedId) ??
      activeBlocks[activeBlocks.length - 1] ??
      null,
    [activeBlocks, activeSelectedId]
  );

  const activeSource: EditingSource = useMemo(() => {
    if (editingSource === 'stage' && selectedStageBlock) return 'stage';
    if (draftBlock) return 'draft';
    return 'stage';
  }, [editingSource, draftBlock, selectedStageBlock]);

  const selectedBlock = useMemo(() => {
    if (activeSource === 'draft') return draftBlock;
    return selectedStageBlock;
  }, [activeSource, draftBlock, selectedStageBlock]);

  useEffect(() => {
    if (!selectedBlock) return;
    const dot = selectedBlock.sourceName.lastIndexOf('.');
    const base = dot > 0 ? selectedBlock.sourceName.slice(0, dot) : selectedBlock.sourceName;
    setSaveName(`${sanitizeFileStem(base)}-edited`);
    setCheckedOutput(null);
    setOutputError(null);
    setSavedCdnNotice(null);
  }, [selectedBlock?.id]);

  useEffect(() => {
    setCheckedOutput(null);
    setOutputError(null);
  }, [
    selectedBlock?.rotation,
    selectedBlock?.flipH,
    selectedBlock?.flipV,
    selectedBlock?.crop.x,
    selectedBlock?.crop.y,
    selectedBlock?.crop.width,
    selectedBlock?.crop.height,
    selectedBlock?.targetMaxWidth,
    selectedBlock?.outputFormat,
    selectedBlock?.outputQuality,
    selectedBlock?.borderRadius,
    selectedBlock?.padding,
    selectedBlock?.frameBg,
    selectedBlock?.brightness,
    selectedBlock?.contrast,
    selectedBlock?.saturate,
  ]);

  const updateSelectedBlock = (updater: (blk: MobileImageBlock) => MobileImageBlock) => {
    if (!selectedBlock) return;
    if (activeSource === 'draft') {
      setDraftBlock((prev) => (prev ? updater(prev) : prev));
    } else {
      if (viewportMode === 'desktop') setDesktopAutoSync(false);
      setActiveBlocks((prev) => prev.map((b) => (b.id === selectedBlock.id ? updater(b) : b)));
    }
  };

  const updateBlockMeasuredSize = (
    target: 'draft' | 'stage',
    id: string,
    w: number,
    h: number,
    targetMode: ViewportMode = viewportMode
  ) => {
    if (target === 'draft') {
      setDraftBlock((prev) =>
        prev && prev.id === id ? { ...prev, naturalWidth: w, naturalHeight: h } : prev
      );
      return;
    }
    const setter = targetMode === 'desktop' ? setDesktopBlocks : setMobileBlocks;
    setter((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const wasUnmeasured =
          item.naturalWidth <= 0 || (item.naturalWidth === 1000 && item.naturalHeight === 1000);
        const shouldRecomputePreset =
          wasUnmeasured &&
          item.cropPreset !== 'original' &&
          item.cropPreset !== 'free' &&
          w > 0 &&
          h > 0;
        return {
          ...item,
          naturalWidth: w,
          naturalHeight: h,
          ...(shouldRecomputePreset
            ? {
                crop: computeCenteredCropForPreset(item.cropPreset, w, h, item.rotation),
                fitMode: 'cover' as const,
              }
            : {}),
        };
      })
    );
  };

  const toCarouselSlideItem = (item: CatalogImageItem): CarouselSlideItem => ({
    id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sourceName: item.name,
    sourceFolder: item.folder,
    sourceProvider: item.provider,
    srcUrl: item.srcUrl,
    fallbackUrl: item.fallbackUrl,
    naturalWidth: item.width || 1000,
    naturalHeight: item.height || 1000,
  });

  const handleSelectCatalogImage = (item: CatalogImageItem) => {
    // If a carousel swipe strip is currently selected on stage, clicking an image appends it as a slide
    if (selectedBlock?.blockType === 'carousel' && activeSource === 'stage') {
      const nextSlide = toCarouselSlideItem(item);
      updateSelectedBlock((blk) => ({
        ...blk,
        carouselSlides: [...(blk.carouselSlides ?? []), nextSlide],
      }));
      return;
    }

    const fresh = createDefaultBlock({
      sourceName: item.name,
      sourceFolder: item.folder,
      sourceProvider: item.provider,
      srcUrl: item.srcUrl,
      fallbackUrl: item.fallbackUrl,
      naturalWidth: item.width,
      naturalHeight: item.height,
    });
    if (viewportMode === 'desktop') {
      fresh.widthPercent = 31;
    }

    if (insertMode === 'replace' && selectedBlock && activeSource === 'stage') {
      if (viewportMode === 'desktop') setDesktopAutoSync(false);
      const merged: MobileImageBlock = {
        ...fresh,
        id: selectedBlock.id,
        widthPercent: selectedBlock.widthPercent,
        xPercent: selectedBlock.xPercent,
        yPx: selectedBlock.yPx,
        zIndex: selectedBlock.zIndex,
        canvasRotation: selectedBlock.canvasRotation,
        borderRadius: selectedBlock.borderRadius,
        padding: selectedBlock.padding,
        frameBg: selectedBlock.frameBg,
        shadow: selectedBlock.shadow,
      };
      setActiveBlocks((prev) => prev.map((b) => (b.id === selectedBlock.id ? merged : b)));
      return;
    }

    setDraftBlock(fresh);
    setEditingSource('draft');
  };

  const getPadPercent = useCallback(
    (cfg: MobilePageConfig = activeConfig) =>
      Number(((cfg.pagePadding / cfg.deviceWidth) * 100).toFixed(2)),
    [activeConfig]
  );

  const getGapPercent = useCallback(
    (cfg: MobilePageConfig = activeConfig) =>
      Number(((cfg.blockGap / cfg.deviceWidth) * 100).toFixed(2)),
    [activeConfig]
  );

  const handleInsertSwipeStrip = () => {
    const sourceItems = (filteredCatalog.length > 0 ? filteredCatalog : catalogImages).slice(0, 12);
    if (sourceItems.length === 0) return;

    setCleanPreview(false);
    if (viewportMode === 'desktop') setDesktopAutoSync(false);
    const padPct = getPadPercent(activeConfig);
    const usablePct = Number(Math.max(50, 100 - padPct * 2).toFixed(2));
    const headerBottom = activeConfig.showHeaderBar ? 44 : activeConfig.pagePadding;

    setActiveBlocks((prev) => {
      const maxZ = prev.reduce((m, b) => Math.max(m, b.zIndex), 0);
      const lowestBottom = prev.reduce((max, b) => {
        const h = estimateBlockHeightPx(b, activeConfig.deviceWidth);
        return Math.max(max, b.yPx + h);
      }, 0);
      const nextY = prev.length === 0 ? headerBottom : Math.round(lowestBottom + activeConfig.blockGap);
      const strip = createCarouselBlock({
        slides: sourceItems.map(toCarouselSlideItem),
        title: folderFilter !== 'all' ? folderFilter.split('/').pop() || 'Swipe Gallery' : 'Swipe Gallery',
        widthPercent: usablePct,
        xPercent: padPct,
        yPx: nextY,
        zIndex: maxZ + 1,
        cardWidthPct: viewportMode === 'desktop' ? 24 : 46,
        gapPx: Math.max(8, activeConfig.blockGap),
        aspectRatio: '1:1',
      });
      strip.showCaption = true;
      setActiveSelectedId(strip.id);
      setEditingSource('stage');
      return [...prev, strip];
    });
  };

  const selectedTemplateDef = useMemo<PageTemplateDefinition>(
    () => PAGE_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? PAGE_TEMPLATES[0],
    [selectedTemplateId]
  );

  const visibleTemplates = useMemo(
    () =>
      PAGE_TEMPLATES.filter((tpl) => {
        if (templateCategoryFilter === 'motion') return Boolean(tpl.hasMotion);
        if (templateCategoryFilter === 'all') return true;
        return tpl.category === templateCategoryFilter;
      }),
    [templateCategoryFilter]
  );

  const handleSelectTemplateCard = (tpl: PageTemplateDefinition) => {
    setSelectedTemplateId(tpl.id);
    if (tpl.category === 'half') {
      setTemplateApplyMode(activeBlocks.length > 0 ? 'append' : 'replace');
    } else {
      setTemplateApplyMode('replace');
    }
  };

  const openTemplatesModal = () => {
    const usedUrls = new Set<string>();
    for (const b of activeBlocks) {
      if (b.blockType === 'carousel') {
        for (const s of b.carouselSlides ?? []) usedUrls.add(s.srcUrl);
      } else {
        usedUrls.add(b.srcUrl);
      }
    }
    const matchingCatalog = catalogImages.filter((c) => usedUrls.has(c.srcUrl)).map((c) => c.id);
    if (matchingCatalog.length > 0) {
      setTemplateImageIds(matchingCatalog);
    } else {
      const defaults = (filteredCatalog.length > 0 ? filteredCatalog : catalogImages)
        .slice(0, selectedTemplateDef.recommendedImages)
        .map((c) => c.id);
      setTemplateImageIds(defaults);
    }
    if (selectedTemplateDef.category === 'half' && activeBlocks.length > 0) {
      setTemplateApplyMode('append');
    }
    setTemplateFolder(folderFilter);
    setShowTemplatesModal(true);
  };

  const appendBlocksBelowExisting = (
    existing: MobileImageBlock[],
    incoming: MobileImageBlock[],
    cfg: MobilePageConfig
  ): MobileImageBlock[] => {
    if (existing.length === 0) return incoming;
    if (incoming.length === 0) return existing;
    const maxZ = existing.reduce((m, b) => Math.max(m, b.zIndex), 0);
    const lowestBottom = existing.reduce(
      (max, b) => Math.max(max, b.yPx + estimateBlockHeightPx(b, cfg.deviceWidth)),
      0
    );
    const minNewY = Math.min(...incoming.map((b) => b.yPx));
    const yShift = Math.max(0, Math.round(lowestBottom + cfg.blockGap - minNewY));
    const shifted = incoming.map((b, idx) => ({
      ...b,
      yPx: b.yPx + yShift,
      zIndex: maxZ + idx + 1,
    }));
    return [...existing, ...shifted];
  };

  const handleApplySelectedTemplate = () => {
    const selectedCatalog = templateImageIds
      .map((id) => catalogImages.find((c) => c.id === id))
      .filter((c): c is CatalogImageItem => Boolean(c));
    if (selectedCatalog.length === 0) return;

    const inputImgs: TemplateInputImage[] = selectedCatalog.map((item) => ({
      id: item.id,
      sourceName: item.name,
      sourceFolder: item.folder,
      sourceProvider: item.provider,
      srcUrl: item.srcUrl,
      fallbackUrl: item.fallbackUrl,
      naturalWidth: item.width,
      naturalHeight: item.height,
    }));

    const generated = applyPageTemplate(
      selectedTemplateId,
      inputImgs,
      mobileConfig,
      desktopConfig
    );

    const isAppend = templateApplyMode === 'append';
    setCleanPreview(false);

    if (templateTargetScope === 'active') {
      if (viewportMode === 'mobile') {
        const nextMobile = isAppend
          ? appendBlocksBelowExisting(mobileBlocks, generated.mobileBlocks, mobileConfig)
          : generated.mobileBlocks;
        setMobileBlocks(nextMobile);
        if (!isAppend && generated.recommendedPageBg) {
          setMobileConfig((prev) => ({ ...prev, pageBg: generated.recommendedPageBg! }));
        }
        setSelectedMobileId(generated.mobileBlocks[0]?.id ?? nextMobile[0]?.id ?? null);
        if (desktopAutoSync) {
          const syncedDesk = buildAutoDesktopFromMobile(nextMobile, desktopConfig);
          setDesktopBlocks(syncedDesk);
          setSelectedDesktopId(syncedDesk[0]?.id ?? null);
        }
      } else {
        const nextDesktop = isAppend
          ? appendBlocksBelowExisting(desktopBlocks, generated.desktopBlocks, desktopConfig)
          : generated.desktopBlocks;
        setDesktopAutoSync(false);
        setDesktopBlocks(nextDesktop);
        if (!isAppend && generated.recommendedPageBg) {
          setDesktopConfig((prev) => ({ ...prev, pageBg: generated.recommendedPageBg! }));
        }
        setSelectedDesktopId(generated.desktopBlocks[0]?.id ?? nextDesktop[0]?.id ?? null);
      }
    } else {
      const nextMobile = isAppend
        ? appendBlocksBelowExisting(mobileBlocks, generated.mobileBlocks, mobileConfig)
        : generated.mobileBlocks;
      const nextDesktop = isAppend
        ? appendBlocksBelowExisting(desktopBlocks, generated.desktopBlocks, desktopConfig)
        : generated.desktopBlocks;

      setDesktopAutoSync(false);
      setMobileBlocks(nextMobile);
      setDesktopBlocks(nextDesktop);
      if (!isAppend && generated.recommendedPageBg) {
        setMobileConfig((prev) => ({ ...prev, pageBg: generated.recommendedPageBg! }));
        setDesktopConfig((prev) => ({ ...prev, pageBg: generated.recommendedPageBg! }));
      }
      setSelectedMobileId(generated.mobileBlocks[0]?.id ?? nextMobile[0]?.id ?? null);
      setSelectedDesktopId(generated.desktopBlocks[0]?.id ?? nextDesktop[0]?.id ?? null);
    }

    setEditingSource('stage');
    setShowTemplatesModal(false);
  };

  const handleSendCurrentPartToStage = (placement: 'below' | 'beside' = 'below') => {
    if (!selectedBlock) return;
    setCleanPreview(false);
    if (viewportMode === 'desktop') setDesktopAutoSync(false);
    const padPct = getPadPercent(activeConfig);
    const gapPct = getGapPercent(activeConfig);
    const headerBottom = activeConfig.showHeaderBar ? 44 : activeConfig.pagePadding;

    const initialW =
      viewportMode === 'desktop' && selectedBlock.widthPercent > 75
        ? 31
        : selectedBlock.widthPercent;

    setActiveBlocks((prev) => {
      const maxZ = prev.reduce((m, b) => Math.max(m, b.zIndex), 0);
      const maxWidthAvail = Math.max(15, 100 - padPct * 2);

      if (placement === 'beside' && prev.length > 0) {
        const anchor = prev.find((b) => b.id === activeSelectedId) ?? prev[prev.length - 1];
        const anchorRight = anchor.xPercent + anchor.widthPercent;
        const nextX = Number((anchorRight + gapPct).toFixed(2));
        const spaceRemaining = 100 - padPct - nextX;

        if (spaceRemaining >= 12) {
          const fitWidth = Number(Math.min(initialW, spaceRemaining).toFixed(2));
          const partCopy: MobileImageBlock = {
            ...selectedBlock,
            crop: { ...selectedBlock.crop },
            id: `${viewportMode === 'desktop' ? 'dsk' : 'mob'}-${Date.now()}-${Math.random()
              .toString(36)
              .slice(2, 7)}`,
            xPercent: nextX,
            yPx: anchor.yPx,
            widthPercent: fitWidth,
            zIndex: maxZ + 1,
          };
          setActiveSelectedId(partCopy.id);
          setEditingSource('stage');
          return [...prev, partCopy];
        }
      }

      const lowestBottom = prev.reduce((max, b) => {
        const h = estimateBlockHeightPx(b, activeConfig.deviceWidth);
        return Math.max(max, b.yPx + h);
      }, 0);

      const widthPct = Math.min(initialW, maxWidthAvail);
      const nextX =
        viewportMode === 'desktop' && prev.length === 0
          ? padPct
          : Number(
              Math.max(padPct, Math.min(100 - widthPct - padPct, (100 - widthPct) / 2)).toFixed(2)
            );
      const nextY =
        prev.length === 0 ? headerBottom : Math.round(lowestBottom + activeConfig.blockGap);

      const partCopy: MobileImageBlock = {
        ...selectedBlock,
        crop: { ...selectedBlock.crop },
        id: `${viewportMode === 'desktop' ? 'dsk' : 'mob'}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 7)}`,
        xPercent: nextX,
        yPx: nextY,
        widthPercent: widthPct,
        zIndex: maxZ + 1,
      };
      setActiveSelectedId(partCopy.id);
      setEditingSource('stage');
      return [...prev, partCopy];
    });
  };

  const handleCopyLayoutFromOtherViewport = () => {
    const sourceBlocks = viewportMode === 'desktop' ? mobileBlocks : desktopBlocks;
    if (sourceBlocks.length === 0) return;

    if (viewportMode === 'desktop') {
      const mapped = buildAutoDesktopFromMobile(mobileBlocks, desktopConfig);
      setDesktopAutoSync(true);
      setDesktopBlocks(mapped);
      setSelectedDesktopId(mapped[0]?.id ?? null);
      setEditingSource('stage');
      return;
    }

    const targetCfg = activeConfig;
    const padPct = getPadPercent(targetCfg);
    const gapPct = getGapPercent(targetCfg);
    let cursorX = padPct;
    let cursorY = targetCfg.showHeaderBar ? 44 : targetCfg.pagePadding;
    let rowMaxH = 0;

    const mapped = sourceBlocks.map((src, idx) => {
      if (src.blockType === 'carousel') {
        const nextCarousel: MobileImageBlock = {
          ...src,
          crop: { ...src.crop },
          carouselSlides: src.carouselSlides?.map((s) => ({ ...s })),
          carouselCardWidthPct: 46,
          id: `mob-${Date.now()}-${idx}`,
          widthPercent: Number(Math.max(50, 100 - padPct * 2).toFixed(2)),
          xPercent: padPct,
          yPx: cursorY,
          zIndex: idx + 1,
        };
        cursorX = padPct;
        cursorY = Math.round(
          cursorY + estimateBlockHeightPx(nextCarousel, targetCfg.deviceWidth) + targetCfg.blockGap
        );
        rowMaxH = 0;
        return nextCarousel;
      }

      const targetW = Math.min(92, Math.max(28, Number((src.widthPercent * 2.2).toFixed(1))));

      if (cursorX > padPct && cursorX + targetW > 100 - padPct + 0.5) {
        cursorX = padPct;
        cursorY = Math.round(cursorY + rowMaxH + targetCfg.blockGap);
        rowMaxH = 0;
      }

      const nextBlk: MobileImageBlock = {
        ...src,
        crop: { ...src.crop },
        id: `mob-${Date.now()}-${idx}`,
        widthPercent: targetW,
        xPercent: Number(cursorX.toFixed(2)),
        yPx: cursorY,
        zIndex: idx + 1,
      };
      const h = estimateBlockHeightPx(nextBlk, targetCfg.deviceWidth);
      if (h > rowMaxH) rowMaxH = h;
      cursorX += targetW + gapPct;
      return nextBlk;
    });

    setActiveBlocks(mapped);
    setActiveSelectedId(mapped[0]?.id ?? null);
    setEditingSource('stage');
  };

  const handleStartAnotherPartFromCurrent = () => {
    if (!selectedBlock) return;
    const freshDraft = createDefaultBlock({
      sourceName: selectedBlock.sourceName,
      sourceFolder: selectedBlock.sourceFolder,
      sourceProvider: selectedBlock.sourceProvider,
      srcUrl: selectedBlock.srcUrl,
      fallbackUrl: selectedBlock.fallbackUrl,
      naturalWidth: selectedBlock.naturalWidth,
      naturalHeight: selectedBlock.naturalHeight,
    });
    if (viewportMode === 'desktop') {
      freshDraft.widthPercent = 31;
    }
    setDraftBlock(freshDraft);
    setEditingSource('draft');
    setStudioTab('crop');
  };

  const handleAutoArrangeRows = () => {
    if (activeBlocks.length === 0) return;
    if (viewportMode === 'desktop') setDesktopAutoSync(false);
    const padPct = getPadPercent(activeConfig);
    const gapPct = getGapPercent(activeConfig);
    const startY = activeConfig.showHeaderBar ? 44 : activeConfig.pagePadding;

    const ordered = [...activeBlocks].sort((a, b) =>
      Math.abs(a.yPx - b.yPx) <= 18 ? a.xPercent - b.xPercent : a.yPx - b.yPx
    );

    let cursorX = padPct;
    let cursorY = startY;
    let rowMaxH = 0;

    const updatedMap = new Map<string, MobileImageBlock>();
    for (const blk of ordered) {
      const wPct = Math.min(blk.widthPercent, 100 - padPct * 2);
      if (cursorX > padPct && cursorX + wPct > 100 - padPct + 0.5) {
        cursorX = padPct;
        cursorY = Math.round(cursorY + rowMaxH + activeConfig.blockGap);
        rowMaxH = 0;
      }
      const nextBlk: MobileImageBlock = {
        ...blk,
        xPercent: Number(cursorX.toFixed(2)),
        yPx: cursorY,
        widthPercent: Number(wPct.toFixed(2)),
      };
      updatedMap.set(blk.id, nextBlk);
      const h = estimateBlockHeightPx(nextBlk, activeConfig.deviceWidth);
      if (h > rowMaxH) rowMaxH = h;
      cursorX += wPct + gapPct;
    }

    setActiveBlocks((prev) => prev.map((b) => updatedMap.get(b.id) ?? b));
  };

  const handleStackBlocksWithGap = () => {
    if (activeBlocks.length === 0) return;
    if (viewportMode === 'desktop') setDesktopAutoSync(false);
    const startY = activeConfig.showHeaderBar ? 44 : activeConfig.pagePadding;
    const ordered = [...activeBlocks].sort((a, b) => a.yPx - b.yPx);
    let cursorY = startY;

    const updatedMap = new Map<string, MobileImageBlock>();
    for (const blk of ordered) {
      const nextX = Number(Math.max(0, (100 - blk.widthPercent) / 2).toFixed(2));
      const nextBlk: MobileImageBlock = {
        ...blk,
        xPercent: nextX,
        yPx: Math.round(cursorY),
      };
      updatedMap.set(blk.id, nextBlk);
      cursorY += estimateBlockHeightPx(nextBlk, activeConfig.deviceWidth) + activeConfig.blockGap;
    }
    setActiveBlocks((prev) => prev.map((b) => updatedMap.get(b.id) ?? b));
  };

  const bringBlockToFront = (id: string) => {
    if (viewportMode === 'desktop') setDesktopAutoSync(false);
    setActiveBlocks((prev) => {
      const maxZ = prev.reduce((m, b) => Math.max(m, b.zIndex), 1);
      return prev.map((b) => (b.id === id ? { ...b, zIndex: maxZ + 1 } : b));
    });
  };

  const sendBlockToBack = (id: string) => {
    if (viewportMode === 'desktop') setDesktopAutoSync(false);
    setActiveBlocks((prev) => {
      const minZ = prev.reduce((m, b) => Math.min(m, b.zIndex), 1);
      const targetZ = minZ > 1 ? minZ - 1 : 1;
      if (minZ <= 1) {
        return prev.map((b) => (b.id === id ? { ...b, zIndex: 1 } : { ...b, zIndex: b.zIndex + 1 }));
      }
      return prev.map((b) => (b.id === id ? { ...b, zIndex: targetZ } : b));
    });
  };

  const removeStageBlock = useCallback(
    (id: string) => {
      if (viewportMode === 'desktop') setDesktopAutoSync(false);
      setActiveBlocks((prev) => {
        const next = prev.filter((b) => b.id !== id);
        if (activeSelectedId === id) {
          setActiveSelectedId(next[next.length - 1]?.id ?? null);
        }
        return next;
      });
    },
    [viewportMode, activeSelectedId, setActiveBlocks, setActiveSelectedId]
  );

  // Keyboard Delete / Backspace to remove selected card
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (cleanPreview || activeSource !== 'stage' || !selectedStageBlock) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        removeStageBlock(selectedStageBlock.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cleanPreview, activeSource, selectedStageBlock, removeStageBlock]);

  const handleAddLocalFiles = (files: FileList | File[]) => {
    const valid = Array.from(files).filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg|avif|bmp)$/i.test(f.name)
    );
    if (valid.length === 0) return;

    const added: CatalogImageItem[] = valid.map((f) => {
      const objUrl = URL.createObjectURL(f);
      localObjectUrlsRef.current.push(objUrl);
      return {
        id: `local:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: f.name,
        folder: 'local',
        provider: 'local',
        srcUrl: objUrl,
        sizeBytes: f.size,
      };
    });

    setLocalImages((prev) => [...added, ...prev]);
    handleSelectCatalogImage(added[0]);
  };

  const handleAddCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = customUrlInput.trim();
    if (!raw) return;
    let parsed: URL;
    try {
      parsed = new URL(raw);
    } catch {
      return;
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return;
    const leaf = parsed.pathname.split('/').filter(Boolean).pop() || 'custom-image.webp';
    const item: CatalogImageItem = {
      id: `url:${Date.now()}`,
      name: leaf,
      folder: parsed.hostname,
      provider: 'local',
      srcUrl: parsed.toString(),
      sizeBytes: 0,
    };
    setLocalImages((prev) => [item, ...prev]);
    handleSelectCatalogImage(item);
    setCustomUrlInput('');
    setShowUrlInput(false);
  };

  // Interactive crop drag handlers in Left Workbench
  useEffect(() => {
    if (!dragState || !selectedBlock) return;

    const handlePointerMove = (e: PointerEvent) => {
      const stage = cropStageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dxPct = ((e.clientX - dragState.startX) / rect.width) * 100;
      const dyPct = ((e.clientY - dragState.startY) / rect.height) * 100;
      const s = dragState.startCrop;
      const minSize = 10;

      let next: CropRect = { ...s };

      if (dragState.handle === 'move') {
        next.x = Math.max(0, Math.min(100 - s.width, s.x + dxPct));
        next.y = Math.max(0, Math.min(100 - s.height, s.y + dyPct));
      } else if (dragState.handle === 'se') {
        const w = Math.max(minSize, Math.min(100 - s.x, s.width + dxPct));
        const h = Math.max(minSize, Math.min(100 - s.y, s.height + dyPct));
        next = { ...s, width: w, height: h };
      } else if (dragState.handle === 'sw') {
        const maxLeftShift = s.width - minSize;
        const leftShift = Math.max(-s.x, Math.min(maxLeftShift, dxPct));
        next.x = s.x + leftShift;
        next.width = s.width - leftShift;
        next.height = Math.max(minSize, Math.min(100 - s.y, s.height + dyPct));
      } else if (dragState.handle === 'ne') {
        const maxTopShift = s.height - minSize;
        const topShift = Math.max(-s.y, Math.min(maxTopShift, dyPct));
        next.y = s.y + topShift;
        next.height = s.height - topShift;
        next.width = Math.max(minSize, Math.min(100 - s.x, s.width + dxPct));
      } else if (dragState.handle === 'nw') {
        const maxLeftShift = s.width - minSize;
        const leftShift = Math.max(-s.x, Math.min(maxLeftShift, dxPct));
        const maxTopShift = s.height - minSize;
        const topShift = Math.max(-s.y, Math.min(maxTopShift, dyPct));
        next.x = s.x + leftShift;
        next.width = s.width - leftShift;
        next.y = s.y + topShift;
        next.height = s.height - topShift;
      }

      const lockedRatio = getPresetAspectRatio(selectedBlock.cropPreset);
      if (
        lockedRatio &&
        dragState.handle !== 'move' &&
        selectedBlock.naturalWidth > 0 &&
        selectedBlock.naturalHeight > 0
      ) {
        const { rotW, rotH } = getRotatedDimensions(
          selectedBlock.naturalWidth,
          selectedBlock.naturalHeight,
          selectedBlock.rotation
        );
        const rotRatio = rotW / rotH;
        let desiredH = next.width * (rotRatio / lockedRatio);
        if (next.y + desiredH > 100) {
          desiredH = 100 - next.y;
          next.width = Math.max(minSize, desiredH * (lockedRatio / rotRatio));
        }
        next.height = Math.max(minSize, desiredH);
      }

      updateSelectedBlock((blk) => ({
        ...blk,
        crop: next,
      }));
    };

    const handlePointerUp = () => setDragState(null);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [
    dragState,
    selectedBlock?.id,
    activeSource,
    selectedBlock?.cropPreset,
    selectedBlock?.rotation,
    selectedBlock?.naturalWidth,
    selectedBlock?.naturalHeight,
  ]);

  const startStageTransform = (
    e: React.PointerEvent<HTMLElement>,
    mode: StageTransformMode,
    blk: MobileImageBlock
  ) => {
    if (cleanPreview) return;
    e.stopPropagation();
    e.preventDefault();
    if (viewportMode === 'desktop') setDesktopAutoSync(false);
    setActiveSelectedId(blk.id);
    setEditingSource('stage');

    const canvasRect = stageCanvasRef.current?.getBoundingClientRect();
    const canvasWidthPx =
      canvasRect && canvasRect.width > 0 ? canvasRect.width : activeConfig.deviceWidth;

    const cardEl = e.currentTarget.closest('[data-stage-card]') as HTMLElement | null;
    const cardRect = cardEl?.getBoundingClientRect();
    const centerX = cardRect ? cardRect.left + cardRect.width / 2 : e.clientX;
    const centerY = cardRect ? cardRect.top + cardRect.height / 2 : e.clientY;

    setStageTransform({
      mode,
      blockId: blk.id,
      targetViewport: viewportMode,
      startX: e.clientX,
      startY: e.clientY,
      startWidthPct: blk.widthPercent,
      startXPercent: blk.xPercent,
      startYPx: blk.yPx,
      canvasWidthPx,
      centerX,
      centerY,
    });
  };

  // Free-form pointer drag / 4-corner resize / rotate for whichever viewport initiated it
  useEffect(() => {
    if (!stageTransform) return;

    const cfg = stageTransform.targetViewport === 'desktop' ? desktopConfig : mobileConfig;
    const targetSetter =
      stageTransform.targetViewport === 'desktop' ? setDesktopBlocks : setMobileBlocks;

    const scale = stageTransform.canvasWidthPx / cfg.deviceWidth;
    const padPct = (cfg.pagePadding / cfg.deviceWidth) * 100;
    const gapPct = (cfg.blockGap / cfg.deviceWidth) * 100;
    const headerTop = cfg.showHeaderBar ? 44 : cfg.pagePadding;

    const handlePointerMove = (e: PointerEvent) => {
      const dxPx = e.clientX - stageTransform.startX;
      const dyPx = e.clientY - stageTransform.startY;
      const dxPct = (dxPx / Math.max(120, stageTransform.canvasWidthPx)) * 100;
      const dyRefPx = dyPx / Math.max(0.2, scale);

      let activeVGuide: number | null = null;
      let activeHGuide: number | null = null;

      targetSetter((prev) => {
        const current = prev.find((b) => b.id === stageTransform.blockId);
        if (!current) return prev;
        const others = prev.filter((b) => b.id !== stageTransform.blockId);

        if (stageTransform.mode === 'move') {
          const maxLeft = Math.max(0, 100 - current.widthPercent);
          let nextX = Math.max(0, Math.min(maxLeft, stageTransform.startXPercent + dxPct));
          let nextY = Math.max(0, Math.min(4000, stageTransform.startYPx + dyRefPx));

          if (!e.shiftKey) {
            const snapXPctThreshold = (10 / cfg.deviceWidth) * 100;
            const centerTargetX = (100 - current.widthPercent) / 2;
            const rightPadTargetX = Math.max(0, 100 - padPct - current.widthPercent);
            const xCandidates: Array<{ x: number; guidePct: number }> = [
              { x: padPct, guidePct: padPct },
              { x: centerTargetX, guidePct: 50 },
              { x: rightPadTargetX, guidePct: 100 - padPct },
            ];
            for (const o of others) {
              xCandidates.push({ x: o.xPercent, guidePct: o.xPercent });
              xCandidates.push({
                x: o.xPercent + o.widthPercent + gapPct,
                guidePct: o.xPercent + o.widthPercent + gapPct,
              });
              xCandidates.push({
                x: o.xPercent - current.widthPercent - gapPct,
                guidePct: o.xPercent - gapPct,
              });
            }

            let bestXDist = snapXPctThreshold;
            for (const cand of xCandidates) {
              if (cand.x < 0 || cand.x > maxLeft) continue;
              const d = Math.abs(nextX - cand.x);
              if (d < bestXDist) {
                bestXDist = d;
                nextX = cand.x;
                activeVGuide = cand.guidePct;
              }
            }

            const snapYPxThreshold = cfg.deviceWidth >= 768 ? 10 : 7;
            const yCandidates: Array<{ y: number; guidePx: number }> = [
              { y: headerTop, guidePx: headerTop },
            ];
            for (const o of others) {
              const oh = estimateBlockHeightPx(o, cfg.deviceWidth);
              yCandidates.push({ y: o.yPx, guidePx: o.yPx });
              yCandidates.push({
                y: o.yPx + oh + cfg.blockGap,
                guidePx: o.yPx + oh + cfg.blockGap,
              });
            }
            let bestYDist = snapYPxThreshold;
            for (const cand of yCandidates) {
              const d = Math.abs(nextY - cand.y);
              if (d < bestYDist) {
                bestYDist = d;
                nextY = cand.y;
                activeHGuide = cand.guidePx;
              }
            }
          }

          const snappedX = Number(nextX.toFixed(2));
          const snappedY = Math.round(nextY);
          return prev.map((blk) =>
            blk.id === stageTransform.blockId
              ? { ...blk, xPercent: snappedX, yPx: snappedY }
              : blk
          );
        }

        if (stageTransform.mode === 'rotate') {
          const rad = Math.atan2(
            e.clientY - stageTransform.centerY,
            e.clientX - stageTransform.centerX
          );
          let deg = normalizeRotation((rad * 180) / Math.PI + 90);
          if (!e.shiftKey) {
            for (const snap of [0, 90, -90, 180, -180]) {
              if (Math.abs(deg - snap) <= 4) {
                deg = snap === -180 ? 180 : snap;
                break;
              }
            }
          }
          return prev.map((blk) =>
            blk.id === stageTransform.blockId ? { ...blk, canvasRotation: deg } : blk
          );
        }

        const minWidthPct = cfg.deviceWidth >= 768 ? 6 : 10;

        if (stageTransform.mode === 'ne' || stageTransform.mode === 'se') {
          const maxW = Math.max(minWidthPct, 100 - stageTransform.startXPercent);
          const nextW = Number(
            Math.max(minWidthPct, Math.min(maxW, stageTransform.startWidthPct + dxPct)).toFixed(1)
          );
          return prev.map((blk) =>
            blk.id === stageTransform.blockId ? { ...blk, widthPercent: nextW } : blk
          );
        }

        const rightEdge = Math.min(
          100,
          stageTransform.startXPercent + stageTransform.startWidthPct
        );
        const nextX = Math.max(
          0,
          Math.min(rightEdge - minWidthPct, stageTransform.startXPercent + dxPct)
        );
        const nextW = Number(Math.max(minWidthPct, Math.min(100, rightEdge - nextX)).toFixed(1));
        return prev.map((blk) =>
          blk.id === stageTransform.blockId
            ? { ...blk, widthPercent: nextW, xPercent: Number(nextX.toFixed(2)) }
            : blk
        );
      });

      setSnapGuides({ verticalPct: activeVGuide, horizontalPx: activeHGuide });
    };

    const handlePointerUp = () => {
      setStageTransform(null);
      setSnapGuides({ verticalPct: null, horizontalPx: null });
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [stageTransform, mobileConfig, desktopConfig]);

  const handleCheckOutputSize = async (): Promise<RenderedImageOutput | null> => {
    if (!selectedBlock) return null;
    setIsCheckingOutput(true);
    setOutputError(null);
    try {
      const rendered = await renderBlockImageOutput(selectedBlock, {
        includeDesignFrame: selectedBlock.padding > 0 || selectedBlock.frameBg !== 'transparent',
      });
      setCheckedOutput(rendered);
      return rendered;
    } catch (err) {
      setOutputError(err instanceof Error ? err.message : 'Unable to generate output.');
      return null;
    } finally {
      setIsCheckingOutput(false);
    }
  };

  const handleDownloadEditedImage = async () => {
    if (!selectedBlock) return;
    const output = checkedOutput ?? (await handleCheckOutputSize());
    if (!output) return;
    const url = URL.createObjectURL(output.blob);
    const a = document.createElement('a');
    const cleanStem = sanitizeFileStem(saveName || selectedBlock.sourceName);
    a.href = url;
    a.download = `${cleanStem}.${output.extension}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSaveEditedToGitHub = async () => {
    if (!selectedBlock || !isUnlocked || !token || !owner || !repo) return;
    setIsSavingToGitHub(true);
    setOutputError(null);
    setSavedCdnNotice(null);
    try {
      const output =
        checkedOutput ??
        (await renderBlockImageOutput(selectedBlock, {
          includeDesignFrame: selectedBlock.padding > 0 || selectedBlock.frameBg !== 'transparent',
        }));
      setCheckedOutput(output);
      const cleanDir = sanitizeFolderPath(saveFolder) || 'page-assets';
      const cleanStem = sanitizeFileStem(saveName || selectedBlock.sourceName);
      const fullPath = `${cleanDir}/${cleanStem}.${output.extension}`;

      const res = await uploadImageToGitHub({
        token,
        owner,
        repo,
        branch,
        fullPath,
        base64Content: output.base64,
        commitMessage: `Add cropped/designed ${fullPath} via GitCDN Studio Page`,
      });
      setSavedCdnNotice(res.cdnUrl);
      onSavedToGitHub(cleanDir);
    } catch (err) {
      setOutputError(err instanceof Error ? err.message : 'Failed to save to GitHub.');
    } finally {
      setIsSavingToGitHub(false);
    }
  };

  const handleDownloadActivePng = async () => {
    if (activeBlocks.length === 0) return;
    setIsExportingPage(true);
    setOutputError(null);
    try {
      const blob = await renderMobilePageToPng(activeBlocks, activeConfig);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${sanitizeFileStem(activePage.name)}-${viewportMode}-${activeConfig.deviceWidth}px.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setOutputError(err instanceof Error ? err.message : 'Unable to export PNG.');
    } finally {
      setIsExportingPage(false);
    }
  };

  const totalCombinedBlocks = mobileBlocks.length + desktopBlocks.length;

  const handleCopyResponsiveHtml = async () => {
    if (totalCombinedBlocks === 0) return;
    const html = generateStandaloneResponsiveHtml({
      mobileBlocks,
      mobileConfig,
      desktopBlocks,
      desktopConfig,
    });
    await navigator.clipboard.writeText(html);
    setCopiedHtml(true);
    setTimeout(() => setCopiedHtml(false), 1800);
  };

  const hasLocalOnlyImages = useMemo(
    () =>
      [...mobileBlocks, ...desktopBlocks].some(
        (b) => b.srcUrl.startsWith('blob:') || b.srcUrl.startsWith('data:')
      ),
    [mobileBlocks, desktopBlocks]
  );

  const currentStandaloneHtml = useMemo(
    () =>
      generateStandaloneResponsiveHtml({
        mobileBlocks,
        mobileConfig,
        desktopBlocks,
        desktopConfig,
      }),
    [mobileBlocks, mobileConfig, desktopBlocks, desktopConfig]
  );

  const currentHtmlHash = useMemo(
    () => hashPageHtml(currentStandaloneHtml),
    [currentStandaloneHtml]
  );

  const isCurrentPageSynced = syncedHashes[activePage.id] === currentHtmlHash;

  // Manual Sync ONLY: pushes finished HTML to GitHub (and Express live room if running) ONLY when user clicks Sync
  const handleSyncPageNow = useCallback(async () => {
    if (ghSyncInFlightRef.current) return;

    if (!slugValidation.valid) {
      setGhSyncStatus('error');
      setGhSyncError(slugValidation.message);
      return;
    }

    const cleanSlug = activePage.slug.trim().toLowerCase();
    const resolvedOwnerLabel =
      (activePage.ownerLabel || creatorLabel || owner || 'Studio User').trim();
    const ghRefString = owner && repo ? `${owner}/${repo}/${branch || 'main'}` : '';
    const ghFilePath = `live-page/${cleanSlug}/index.html`;

    if (!isUnlocked || !token || !owner || !repo) {
      // If running on local Express without GitHub connected, still allow syncing the Express live room
      if (serverLiveCheckedRef.current !== 'unavailable') {
        try {
          const innerHtml = generateResponsivePageHtml({
            mobileBlocks,
            mobileConfig,
            desktopBlocks,
            desktopConfig,
          });
          const res = await fetch(`/api/live-page/${encodeURIComponent(cleanSlug)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              innerHtml,
              pageBg: activeConfig.pageBg,
              deviceWidth: mobileConfig.deviceWidth,
              count: totalCombinedBlocks,
              title: activePage.name || 'Live Page',
              ownerLabel: resolvedOwnerLabel,
              ghRef: ghRefString,
              ghPath: ghFilePath,
            }),
          });
          const contentType = res.headers.get('content-type') || '';
          if (res.ok && contentType.includes('application/json')) {
            serverLiveCheckedRef.current = 'ready';
            setServerLiveReady(true);
            setOwnedSlugs((prev) => ({ ...prev, [activePage.id]: cleanSlug }));
            setSyncedHashes((prev) => ({ ...prev, [activePage.id]: currentHtmlHash }));
            setGhSyncStatus('synced');
            return;
          }
          serverLiveCheckedRef.current = 'unavailable';
          setServerLiveReady(false);
        } catch {
          serverLiveCheckedRef.current = 'unavailable';
          setServerLiveReady(false);
        }
      }
      onNavigateVault();
      return;
    }

    ghSyncInFlightRef.current = true;
    setGhSyncStatus('syncing');
    setGhSyncError(null);

    try {
      // Best-effort local Express room update only if Express is available
      if (serverLiveCheckedRef.current !== 'unavailable') {
        try {
          const innerHtml = generateResponsivePageHtml({
            mobileBlocks,
            mobileConfig,
            desktopBlocks,
            desktopConfig,
          });
          const roomRes = await fetch(`/api/live-page/${encodeURIComponent(cleanSlug)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              innerHtml,
              pageBg: activeConfig.pageBg,
              deviceWidth: mobileConfig.deviceWidth,
              count: totalCombinedBlocks,
              title: activePage.name || 'Live Page',
              ownerLabel: resolvedOwnerLabel,
              ghRef: ghRefString,
              ghPath: ghFilePath,
            }),
          });
          const ct = roomRes.headers.get('content-type') || '';
          if (roomRes.ok && ct.includes('application/json')) {
            serverLiveCheckedRef.current = 'ready';
            setServerLiveReady(true);
          } else {
            serverLiveCheckedRef.current = 'unavailable';
            setServerLiveReady(false);
          }
        } catch {
          serverLiveCheckedRef.current = 'unavailable';
          setServerLiveReady(false);
        }
      }

      const res = await uploadTextFileToGitHub({
        token,
        owner,
        repo,
        branch: branch || 'main',
        fullPath: ghFilePath,
        contentText: currentStandaloneHtml,
        knownSha: ghHtmlShaRef.current,
        commitMessage:
          totalCombinedBlocks === 0
            ? `Init ${ghFilePath} (${activePage.name})`
            : `Sync "${activePage.name}" (M:${mobileBlocks.length}, D:${desktopBlocks.length}) to ${ghFilePath}`,
      });

      const previousSlug = ownedSlugs[activePage.id];
      await upsertLiveRegistryInGitHub({
        token,
        owner,
        repo,
        branch: branch || 'main',
        entry: {
          slug: cleanSlug,
          name: activePage.name || cleanSlug,
          ownerLabel: resolvedOwnerLabel,
          path: ghFilePath,
          updatedAt: Date.now(),
        },
        removeSlug: previousSlug && previousSlug !== cleanSlug ? previousSlug : undefined,
      }).catch(() => undefined);

      ghHtmlShaRef.current = res.sha;
      setGhSyncUrl(res.htmlUrl);
      setGhSyncStatus('synced');
      setOwnedSlugs((prev) => ({ ...prev, [activePage.id]: cleanSlug }));
      setSyncedHashes((prev) => ({ ...prev, [activePage.id]: currentHtmlHash }));
      if (onRefreshLivePages) {
        void onRefreshLivePages();
      }
    } catch (err) {
      setGhSyncStatus('error');
      setGhSyncError(err instanceof Error ? err.message : 'GitHub live HTML sync failed.');
    } finally {
      ghSyncInFlightRef.current = false;
    }
  }, [
    slugValidation,
    isUnlocked,
    token,
    owner,
    repo,
    branch,
    activePage.id,
    activePage.slug,
    activePage.name,
    activePage.ownerLabel,
    creatorLabel,
    ownedSlugs,
    mobileBlocks,
    mobileConfig,
    desktopBlocks,
    desktopConfig,
    activeConfig.pageBg,
    totalCombinedBlocks,
    currentStandaloneHtml,
    currentHtmlHash,
    onRefreshLivePages,
    onNavigateVault,
  ]);

  useEffect(() => {
    if (!showQrModal || !liveMobileUrl) return;
    let active = true;
    QRCode.toDataURL(liveMobileUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [showQrModal, liveMobileUrl]);

  const filteredHistoryPages = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    const sorted = [...savedPages].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (pg) => pg.name.toLowerCase().includes(q) || pg.slug.toLowerCase().includes(q)
    );
  }, [savedPages, historySearch]);

  const selectedDims = selectedBlock ? getCroppedPixelDimensions(selectedBlock) : null;
  const stageSelectedRot = selectedBlock
    ? getRotatedDimensions(
        selectedBlock.naturalWidth || 1000,
        selectedBlock.naturalHeight || 1000,
        selectedBlock.rotation
      )
    : null;

  const widthPresets = viewportMode === 'desktop' ? DESKTOP_WIDTH_PRESETS : MOBILE_WIDTH_PRESETS;
  const widthChoices: DeviceCanvasWidth[] =
    viewportMode === 'desktop' ? [1024, 1280, 1440] : [360, 390, 430];

  /** Single Interactive Canvas Surface (with optional Clean Preview toggle) */
  const renderSingleCanvas = () => (
    <div
      style={{ backgroundColor: activeConfig.pageBg }}
      className="no-scrollbar flex-1 overflow-x-hidden overflow-y-auto"
    >
      <div
        ref={stageCanvasRef}
        onClick={() => setActiveSelectedId(null)}
        style={{
          backgroundColor: activeConfig.pageBg,
          aspectRatio: `${activeConfig.deviceWidth} / ${canvasHeightPx}`,
        }}
        className="relative w-full select-none overflow-hidden"
      >
        {activeConfig.showHeaderBar && (
          <div
            style={{
              paddingLeft: `${activeConfig.pagePadding}px`,
              paddingRight: `${activeConfig.pagePadding}px`,
            }}
            className={`relative z-[999] flex h-[42px] items-center border-b text-xs font-semibold ${
              activeConfig.pageBg === '#0f172a'
                ? 'border-slate-800 text-white'
                : 'border-slate-200 text-slate-900'
            }`}
          >
            {activeConfig.headerTitle || activePage.name}
          </div>
        )}

        {activeBlocks.length === 0 ? (
          <div className="absolute inset-4 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300/80 p-5 text-center">
            {viewportMode === 'desktop' ? (
              <Monitor className="h-7 w-7 text-slate-400" />
            ) : (
              <Layers className="h-7 w-7 text-slate-400" />
            )}
            <div className="mt-2 text-xs font-semibold text-slate-700">
              {viewportMode === 'desktop'
                ? `${activePage.name} · Desktop Screen`
                : `${activePage.name} · Mobile Screen`}
            </div>
            <p className="mt-1 max-w-xs text-[11px] text-slate-500">
              Left se images bhejein ya ready-made Template choose karein. Mobile layout automatic Desktop responsive ban jata hai.
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openTemplatesModal();
              }}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Choose Template
            </button>
          </div>
        ) : (
          <>
            {snapGuides.verticalPct !== null && !cleanPreview && (
              <div
                style={{ left: `${snapGuides.verticalPct}%` }}
                className="pointer-events-none absolute top-0 bottom-0 z-[950] w-px bg-blue-500/80"
              />
            )}
            {snapGuides.horizontalPx !== null && !cleanPreview && (
              <div
                style={{ top: `${(snapGuides.horizontalPx / canvasHeightPx) * 100}%` }}
                className="pointer-events-none absolute right-0 left-0 z-[950] h-px bg-blue-500/80"
              />
            )}

            {sortedActiveBlocks.map((blk) => {
              const isActive =
                !cleanPreview && activeSource === 'stage' && selectedStageBlock?.id === blk.id;
              const isDraggingThis =
                stageTransform?.blockId === blk.id &&
                stageTransform?.targetViewport === viewportMode;
              const topPct = (blk.yPx / canvasHeightPx) * 100;
              const shadowClass =
                blk.shadow === 'elevated'
                  ? 'shadow-lg'
                  : blk.shadow === 'soft'
                    ? 'shadow-sm'
                    : blk.shadow === 'border'
                      ? 'border border-slate-300'
                      : '';

              return (
                <div
                  key={blk.id}
                  data-stage-card={blk.id}
                  onPointerDown={(e) => startStageTransform(e, 'move', blk)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!cleanPreview) {
                      setActiveSelectedId(blk.id);
                      setEditingSource('stage');
                    }
                  }}
                  style={{
                    position: 'absolute',
                    left: `${blk.xPercent}%`,
                    top: `${topPct}%`,
                    width: `${blk.widthPercent}%`,
                    zIndex: blk.zIndex,
                    transform:
                      blk.canvasRotation !== 0 ? `rotate(${blk.canvasRotation}deg)` : undefined,
                    transformOrigin: 'center center',
                    touchAction: 'none',
                  }}
                  className={`overflow-visible ${
                    cleanPreview ? 'cursor-default' : 'cursor-move'
                  } ${isDraggingThis ? '' : 'transition-[box-shadow]'}`}
                >
                  <div
                    style={{
                      padding: `${blk.padding}px`,
                      backgroundColor: blk.frameBg,
                      borderRadius: `${blk.borderRadius}px`,
                      ...(blk.motionDelayMs && !isDraggingThis
                        ? { animationDelay: `${blk.motionDelayMs}ms` }
                        : {}),
                    }}
                    className={`overflow-hidden ${blk.blockType === 'carousel' ? '' : shadowClass} ${
                      !isDraggingThis ? getBlockMotionClass(blk.motionPreset) : ''
                    } ${
                      cleanPreview
                        ? ''
                        : isActive
                          ? 'ring-2 ring-blue-600'
                          : 'hover:ring-1 hover:ring-blue-400'
                    }`}
                  >
                    {blk.blockType === 'carousel' ? (
                      <RenderedCarouselBlock
                        block={blk}
                        pageBg={activeConfig.pageBg}
                        cleanPreview={cleanPreview}
                      />
                    ) : (
                      <>
                        <RenderedBlockImage
                          block={blk}
                          onMeasured={(w, h) =>
                            updateBlockMeasuredSize('stage', blk.id, w, h, viewportMode)
                          }
                        />
                        {blk.showCaption &&
                          blk.captionStyle !== 'overlay' &&
                          (blk.captionTitle || blk.captionSubtitle || blk.ctaLabel) && (
                            <div className="px-1 pt-1.5 pb-0.5">
                              {blk.captionTitle && (
                                <div
                                  className={`text-[11px] font-semibold ${
                                    isDarkHexColor(
                                      blk.frameBg === 'transparent' ? activeConfig.pageBg : blk.frameBg
                                    )
                                      ? 'text-white'
                                      : 'text-slate-900'
                                  }`}
                                >
                                  {blk.captionTitle}
                                </div>
                              )}
                              {blk.captionSubtitle && (
                                <div className="text-[10px] text-slate-500">
                                  {blk.captionSubtitle}
                                </div>
                              )}
                              {blk.ctaLabel && (
                                <span
                                  className={`mt-1 inline-block rounded px-2 py-0.5 text-[10px] font-medium ${
                                    isDarkHexColor(
                                      blk.frameBg === 'transparent' ? activeConfig.pageBg : blk.frameBg
                                    )
                                      ? 'bg-white text-slate-900'
                                      : 'bg-slate-900 text-white'
                                  }`}
                                >
                                  {blk.ctaLabel}
                                </span>
                              )}
                            </div>
                          )}
                      </>
                    )}
                  </div>

                  {isActive && (
                    <>
                      <div className="pointer-events-none absolute -top-5 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center">
                        <button
                          type="button"
                          title="Drag to rotate card (Shift for free angle)"
                          onPointerDown={(e) => startStageTransform(e, 'rotate', blk)}
                          style={{ touchAction: 'none' }}
                          className="pointer-events-auto flex h-4 w-4 items-center justify-center rounded-full border border-white bg-blue-600 text-white shadow cursor-grab active:cursor-grabbing"
                        >
                          <RotateCw className="h-2.5 w-2.5" />
                        </button>
                      </div>

                      {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                        <div
                          key={corner}
                          title="Drag corner to shrink or enlarge"
                          onPointerDown={(e) => startStageTransform(e, corner, blk)}
                          style={{ touchAction: 'none' }}
                          className={`absolute z-30 h-3 w-3 rounded-[2px] border-2 border-blue-600 bg-white shadow-sm ${
                            corner === 'nw'
                              ? '-top-1.5 -left-1.5 cursor-nwse-resize'
                              : corner === 'ne'
                                ? '-top-1.5 -right-1.5 cursor-nesw-resize'
                                : corner === 'sw'
                                  ? '-bottom-1.5 -left-1.5 cursor-nesw-resize'
                                  : '-bottom-1.5 -right-1.5 cursor-nwse-resize'
                          }`}
                        />
                      ))}

                      {isDraggingThis && (
                        <div className="pointer-events-none absolute -bottom-5 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded bg-slate-950/90 px-1.5 py-0.5 font-mono text-[9px] font-medium text-white tabular-nums shadow">
                          {Math.round(blk.xPercent)}%, {Math.round(blk.yPx)}px ·{' '}
                          {Math.round(blk.widthPercent)}% · {blk.canvasRotation}°
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="grid h-full grid-cols-1 gap-2.5 xl:grid-cols-12">
      {/* LEFT PANE (5/12): IMAGE PICKER + PART CROP & DESIGN WORKBENCH */}
      <div className="flex min-h-0 flex-col gap-2.5 xl:col-span-5">
        {/* 1. Compact Image Selector */}
        <section className="shrink-0 rounded-xl border border-slate-200 bg-white p-2.5 space-y-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              {onToggleSidebar && (
                <button
                  type="button"
                  onClick={onToggleSidebar}
                  title={sidebarHidden ? 'Show sidebar' : 'Expand full workspace'}
                  className="hidden rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 lg:inline-flex dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {sidebarHidden ? (
                    <PanelLeftOpen className="h-3.5 w-3.5" />
                  ) : (
                    <PanelLeftClose className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
              {onToggleDarkMode && (
                <button
                  type="button"
                  onClick={onToggleDarkMode}
                  title={darkMode ? 'Light theme' : 'Dark theme'}
                  className="hidden rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 lg:inline-flex dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                </button>
              )}
              <FolderOpen className="h-3.5 w-3.5 text-slate-500" />
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Images
              </span>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                ({filteredCatalog.length})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <div className="inline-flex rounded-md bg-slate-100 p-0.5 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setInsertMode('crop')}
                  className={`rounded px-2 py-0.5 text-[10px] font-medium whitespace-nowrap ${
                    insertMode === 'crop'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  + New Part
                </button>
                <button
                  type="button"
                  onClick={() => setInsertMode('replace')}
                  disabled={!selectedBlock || activeSource === 'draft'}
                  className={`rounded px-2 py-0.5 text-[10px] font-medium whitespace-nowrap disabled:opacity-45 ${
                    insertMode === 'replace'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Replace
                </button>
              </div>

              <input
                ref={localFileInputRef}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    handleAddLocalFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                onClick={handleInsertSwipeStrip}
                disabled={catalogImages.length === 0}
                title="Create a left-right scrollable swipe strip from filtered images"
                className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-45 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
              >
                <Sparkles className="h-3 w-3" />
                Swipe Strip
              </button>
              <button
                type="button"
                onClick={() => localFileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <ImagePlus className="h-3 w-3" />
                File
              </button>
              <button
                type="button"
                onClick={() => setShowUrlInput((p) => !p)}
                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Link2 className="h-3 w-3" />
                URL
              </button>
            </div>
          </div>

          {showUrlInput && (
            <form onSubmit={handleAddCustomUrl} className="flex items-center gap-1.5">
              <input
                type="url"
                value={customUrlInput}
                onChange={(e) => setCustomUrlInput(e.target.value)}
                placeholder="https://cdn.jsdelivr.net/gh/..."
                className="flex-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
              >
                Add
              </button>
            </form>
          )}

          {/* Tight 3-control Dropdown Bar */}
          <div className="grid grid-cols-3 gap-1.5">
            <select
              aria-label="Source dropdown"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-800 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All ({sourceOptions.all})</option>
              <option value="github">GitHub ({sourceOptions.github})</option>
              <option value="imgbb">ImgBB ({sourceOptions.imgbb})</option>
              <option value="imagekit">ImageKit ({sourceOptions.imagekit})</option>
              <option value="cloudinary">Cloudinary ({sourceOptions.cloudinary})</option>
              <option value="local">Local ({sourceOptions.local})</option>
            </select>

            <select
              aria-label="Folder dropdown"
              value={folderFilter}
              onChange={(e) => setFolderFilter(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] font-medium text-slate-800 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All Folders</option>
              {folderOptions.map(([folderName, count]) => (
                <option key={folderName} value={folderName}>
                  {folderName} ({count})
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                aria-label="Search images"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="w-full rounded-md border border-slate-200 bg-slate-50 py-1 pr-2 pl-6 text-[11px] text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {filteredCatalog.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <span>
                {catalogImages.length === 0
                  ? 'Unlock GitHub or pick a Device Photo.'
                  : 'No images match this filter.'}
              </span>
              {!isUnlocked && (
                <button
                  type="button"
                  onClick={onNavigateVault}
                  className="rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white dark:bg-blue-600"
                >
                  Connect GitHub
                </button>
              )}
            </div>
          ) : (
            <div className="grid max-h-28 grid-cols-5 gap-1.5 overflow-y-auto pr-0.5">
              {filteredCatalog.map((item) => {
                const isDrafting =
                  activeSource === 'draft' && draftBlock?.srcUrl === item.srcUrl;
                const inActiveCanvas = activeBlocks.some((b) => b.srcUrl === item.srcUrl);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectCatalogImage(item)}
                    title={`${item.folder}/${item.name}`}
                    className={`group relative flex flex-col overflow-hidden rounded-md border text-left transition-colors ${
                      isDrafting
                        ? 'border-blue-600 ring-1 ring-blue-600'
                        : inActiveCanvas
                          ? 'border-emerald-500 bg-emerald-50/30 dark:border-emerald-500'
                          : 'border-slate-200 bg-white hover:border-slate-400 dark:border-slate-800 dark:bg-slate-950'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                      <img
                        src={item.srcUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => {
                          if (item.fallbackUrl && e.currentTarget.src !== item.fallbackUrl) {
                            e.currentTarget.src = item.fallbackUrl;
                          }
                        }}
                        className="h-full w-full object-cover transition-transform duration-150 group-hover:scale-105"
                      />
                      <span className="absolute right-0.5 bottom-0.5 flex h-4 w-4 items-center justify-center rounded bg-slate-900/80 text-white opacity-0 group-hover:opacity-100">
                        <Plus className="h-2.5 w-2.5" />
                      </span>
                    </div>
                    <div className="truncate px-1 py-0.5 font-mono text-[9px] text-slate-700 dark:text-slate-300">
                      {item.name}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 2. Crop, Rotate, Free Canvas Size & Design Workbench */}
        <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          {!selectedBlock ? (
            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center space-y-2">
              <Scissors className="h-6 w-6 text-slate-400" />
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Upar kisi image par click karein
              </div>
              <p className="max-w-xs text-[11px] text-slate-500 dark:text-slate-400">
                Image ko crop/design karke{' '}
                <strong className="text-slate-700 dark:text-slate-200">
                  {viewportMode === 'desktop' ? 'Desktop' : 'Mobile'}
                </strong>{' '}
                canvas me bhejein. Upar{' '}
                <strong className="text-slate-700 dark:text-slate-200">History</strong> se aap alag-alag logon ke liye naye pages &amp; alag URLs bana aur edit kar sakte hain.
              </p>
            </div>
          ) : (
            <>
              {/* Active Block Header + Workbench Tabs */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        activeSource === 'draft'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : viewportMode === 'desktop'
                            ? 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                      }`}
                    >
                      {activeSource === 'draft'
                        ? 'Draft Part'
                        : viewportMode === 'desktop'
                          ? 'Desktop Layer'
                          : 'Mobile Layer'}
                    </span>
                    <span className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {selectedBlock.sourceName}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
                    <span>
                      Out: {selectedDims?.exportW}×{selectedDims?.exportH}px
                    </span>
                    <span>·</span>
                    <span>W: {Math.round(selectedBlock.widthPercent)}%</span>
                    {activeSource === 'stage' && (
                      <>
                        <span>·</span>
                        <span>
                          X:{Math.round(selectedBlock.xPercent)}% Y:{Math.round(selectedBlock.yPx)}px
                        </span>
                        {selectedBlock.canvasRotation !== 0 && (
                          <>
                            <span>·</span>
                            <span>Tilt:{selectedBlock.canvasRotation}°</span>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                  {(
                    [
                      {
                        id: 'crop',
                        label: selectedBlock.blockType === 'carousel' ? 'Slides' : 'Crop',
                        icon: selectedBlock.blockType === 'carousel' ? Layers : Crop,
                      },
                      { id: 'size', label: 'Size & Fit', icon: Minimize2 },
                      { id: 'design', label: 'Design', icon: Palette },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStudioTab(tab.id)}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
                          studioTab === tab.id
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable Workbench Body */}
              <div className="flex-1 overflow-y-auto py-2.5 space-y-2.5 pr-0.5">
                {/* TAB 1: CAROUSEL SLIDES EDITOR OR CROP & ROTATE */}
                {studioTab === 'crop' && selectedBlock.blockType === 'carousel' && (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-2 text-[11px] text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
                      Click any image above to append it into this Left-Right Swipe Strip.
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                      <div>
                        <div className="flex justify-between">
                          <span className="text-slate-600 dark:text-slate-400">Card Width</span>
                          <span className="font-mono font-semibold text-blue-600 tabular-nums">
                            {Math.round(selectedBlock.carouselCardWidthPct ?? 46)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={22}
                          max={88}
                          value={Math.round(selectedBlock.carouselCardWidthPct ?? 46)}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateSelectedBlock((blk) => ({
                              ...blk,
                              carouselCardWidthPct: val,
                            }));
                          }}
                          className="mt-1 h-1.5 w-full accent-blue-600"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between">
                          <span className="text-slate-600 dark:text-slate-400">Slide Gap</span>
                          <span className="font-mono tabular-nums">
                            {selectedBlock.carouselGapPx ?? 10}px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={4}
                          max={24}
                          value={selectedBlock.carouselGapPx ?? 10}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateSelectedBlock((blk) => ({
                              ...blk,
                              carouselGapPx: val,
                            }));
                          }}
                          className="mt-1 h-1.5 w-full accent-blue-600"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-medium text-slate-500">Aspect</span>
                        {(['1:1', '4:5', '4:3', '16:9'] as CarouselAspect[]).map((asp) => (
                          <button
                            key={asp}
                            type="button"
                            onClick={() =>
                              updateSelectedBlock((blk) => ({
                                ...blk,
                                carouselAspectRatio: asp,
                              }))
                            }
                            className={`rounded px-2 py-0.5 font-mono text-[10px] font-medium ${
                              (selectedBlock.carouselAspectRatio ?? '1:1') === asp
                                ? 'bg-slate-900 text-white dark:bg-blue-600'
                                : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {asp}
                          </button>
                        ))}
                      </div>

                      <input
                        type="text"
                        value={selectedBlock.captionTitle}
                        onChange={(e) =>
                          updateSelectedBlock((blk) => ({
                            ...blk,
                            showCaption: e.target.value.trim().length > 0,
                            captionTitle: e.target.value,
                          }))
                        }
                        placeholder="Strip Heading (optional)"
                        className="min-w-[120px] flex-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-950"
                      />

                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedBlock.carouselAutoPlay)}
                          onChange={(e) =>
                            updateSelectedBlock((blk) => ({
                              ...blk,
                              carouselAutoPlay: e.target.checked,
                            }))
                          }
                          className="rounded border-slate-300 text-blue-600"
                        />
                        <span>Auto-Glide</span>
                      </label>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Slides ({selectedBlock.carouselSlides?.length ?? 0})
                        </span>
                        {filteredCatalog.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const extra = filteredCatalog.slice(0, 8).map(toCarouselSlideItem);
                              updateSelectedBlock((blk) => ({
                                ...blk,
                                carouselSlides: [...(blk.carouselSlides ?? []), ...extra],
                              }));
                            }}
                            className="text-[10px] font-semibold text-blue-600 hover:underline dark:text-blue-400"
                          >
                            + Add Filtered ({Math.min(8, filteredCatalog.length)})
                          </button>
                        )}
                      </div>

                      <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                        {(selectedBlock.carouselSlides ?? []).map((slide, idx) => (
                          <div
                            key={slide.id}
                            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-1.5 dark:border-slate-800 dark:bg-slate-950"
                          >
                            <img
                              src={slide.srcUrl}
                              alt={slide.sourceName}
                              referrerPolicy="no-referrer"
                              className="h-9 w-9 shrink-0 rounded object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-mono text-[10px] font-medium text-slate-800 dark:text-slate-200">
                                {slide.sourceName}
                              </div>
                              <div className="truncate font-mono text-[9px] text-slate-400">
                                #{idx + 1} · {slide.sourceFolder}
                              </div>
                            </div>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() =>
                                  updateSelectedBlock((blk) => {
                                    const arr = [...(blk.carouselSlides ?? [])];
                                    if (idx <= 0) return blk;
                                    [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                                    return { ...blk, carouselSlides: arr };
                                  })
                                }
                                className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-800"
                              >
                                <ChevronLeft className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx >= (selectedBlock.carouselSlides?.length ?? 0) - 1}
                                onClick={() =>
                                  updateSelectedBlock((blk) => {
                                    const arr = [...(blk.carouselSlides ?? [])];
                                    if (idx >= arr.length - 1) return blk;
                                    [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
                                    return { ...blk, carouselSlides: arr };
                                  })
                                }
                                className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-800"
                              >
                                <ChevronRight className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateSelectedBlock((blk) => ({
                                    ...blk,
                                    carouselSlides: (blk.carouselSlides ?? []).filter(
                                      (s) => s.id !== slide.id
                                    ),
                                  }))
                                }
                                className="rounded p-1 text-red-500 hover:bg-red-100 dark:hover:bg-red-950/40"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {studioTab === 'crop' && selectedBlock.blockType !== 'carousel' && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <div className="flex flex-wrap items-center gap-1">
                        {CROP_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              const nextCrop = computeCenteredCropForPreset(
                                preset.id,
                                selectedBlock.naturalWidth || 1000,
                                selectedBlock.naturalHeight || 1000,
                                selectedBlock.rotation
                              );
                              updateSelectedBlock((blk) => ({
                                ...blk,
                                cropPreset: preset.id,
                                crop: nextCrop,
                              }));
                            }}
                            className={`rounded px-2 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                              selectedBlock.cropPreset === preset.id
                                ? 'bg-slate-900 text-white dark:bg-blue-600'
                                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedBlock((blk) => ({
                            ...blk,
                            rotation: 0,
                            canvasRotation: 0,
                            flipH: false,
                            flipV: false,
                            cropPreset: 'original',
                            crop: { ...DEFAULT_CROP },
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reset
                      </button>
                    </div>

                    {/* Rotation & Flip Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-950">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedBlock((blk) => ({
                              ...blk,
                              rotation: normalizeRotation(blk.rotation - 90),
                            }))
                          }
                          title="Rotate Source 90° Left"
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          <RotateCcw className="h-3 w-3" />
                          -90°
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedBlock((blk) => ({
                              ...blk,
                              rotation: normalizeRotation(blk.rotation + 90),
                            }))
                          }
                          title="Rotate Source 90° Right"
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          <RotateCw className="h-3 w-3" />
                          +90°
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedBlock((blk) => ({ ...blk, flipH: !blk.flipH }))
                          }
                          title="Flip Horizontal"
                          className={`rounded border px-1.5 py-0.5 text-[11px] ${
                            selectedBlock.flipH
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                          }`}
                        >
                          <FlipHorizontal2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedBlock((blk) => ({ ...blk, flipV: !blk.flipV }))
                          }
                          title="Flip Vertical"
                          className={`rounded border px-1.5 py-0.5 text-[11px] ${
                            selectedBlock.flipV
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                          }`}
                        >
                          <FlipVertical2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-1 items-center gap-2 min-w-[130px]">
                        <span className="text-[10px] font-medium text-slate-500">Angle</span>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          value={selectedBlock.rotation}
                          onChange={(e) => {
                            const deg = Number(e.target.value);
                            updateSelectedBlock((blk) => ({ ...blk, rotation: deg }));
                          }}
                          className="h-1.5 flex-1 accent-blue-600"
                        />
                        <span className="w-8 text-right font-mono text-[11px] tabular-nums text-slate-800 dark:text-slate-200">
                          {selectedBlock.rotation}°
                        </span>
                      </div>
                    </div>

                    {/* Visual Drag Crop Stage */}
                    <div className="flex justify-center rounded-lg border border-slate-200 bg-slate-950 p-2 dark:border-slate-800">
                      <div
                        ref={cropStageRef}
                        style={{
                          aspectRatio: stageSelectedRot
                            ? `${stageSelectedRot.rotW} / ${stageSelectedRot.rotH}`
                            : '4 / 3',
                        }}
                        className="relative h-48 max-w-full select-none overflow-hidden"
                      >
                        <img
                          src={selectedBlock.srcUrl}
                          alt={selectedBlock.sourceName}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          onLoad={(e) => {
                            const w = e.currentTarget.naturalWidth;
                            const h = e.currentTarget.naturalHeight;
                            if (
                              w > 0 &&
                              h > 0 &&
                              (selectedBlock.naturalWidth !== w ||
                                selectedBlock.naturalHeight !== h)
                            ) {
                              updateBlockMeasuredSize(activeSource, selectedBlock.id, w, h);
                            }
                          }}
                          style={{
                            position: 'absolute',
                            left: '50%',
                            top: '50%',
                            maxWidth: 'none',
                            width: `${((selectedBlock.naturalWidth || 1000) / (stageSelectedRot?.rotW || 1000)) * 100}%`,
                            height: `${((selectedBlock.naturalHeight || 1000) / (stageSelectedRot?.rotH || 1000)) * 100}%`,
                            transform: `translate(-50%, -50%) rotate(${selectedBlock.rotation}deg) scaleX(${selectedBlock.flipH ? -1 : 1}) scaleY(${selectedBlock.flipV ? -1 : 1})`,
                          }}
                          className="opacity-35 pointer-events-none"
                        />

                        {/* Active Crop Region */}
                        <div
                          onPointerDown={(e) => {
                            e.preventDefault();
                            setDragState({
                              handle: 'move',
                              startX: e.clientX,
                              startY: e.clientY,
                              startCrop: { ...selectedBlock.crop },
                            });
                          }}
                          style={{
                            left: `${selectedBlock.crop.x}%`,
                            top: `${selectedBlock.crop.y}%`,
                            width: `${selectedBlock.crop.width}%`,
                            height: `${selectedBlock.crop.height}%`,
                          }}
                          className="absolute cursor-move border-2 border-white shadow-[0_0_0_9999px_rgba(2,6,23,0.58)]"
                        >
                          <div className="relative h-full w-full overflow-hidden">
                            <div
                              style={{
                                position: 'absolute',
                                width: `${(100 / Math.max(1, selectedBlock.crop.width)) * 100}%`,
                                height: `${(100 / Math.max(1, selectedBlock.crop.height)) * 100}%`,
                                left: `${-(selectedBlock.crop.x / Math.max(1, selectedBlock.crop.width)) * 100}%`,
                                top: `${-(selectedBlock.crop.y / Math.max(1, selectedBlock.crop.height)) * 100}%`,
                              }}
                            >
                              <img
                                src={selectedBlock.srcUrl}
                                alt=""
                                referrerPolicy="no-referrer"
                                draggable={false}
                                style={{
                                  position: 'absolute',
                                  left: '50%',
                                  top: '50%',
                                  maxWidth: 'none',
                                  width: `${((selectedBlock.naturalWidth || 1000) / (stageSelectedRot?.rotW || 1000)) * 100}%`,
                                  height: `${((selectedBlock.naturalHeight || 1000) / (stageSelectedRot?.rotH || 1000)) * 100}%`,
                                  transform: `translate(-50%, -50%) rotate(${selectedBlock.rotation}deg) scaleX(${selectedBlock.flipH ? -1 : 1}) scaleY(${selectedBlock.flipV ? -1 : 1})`,
                                }}
                                className="pointer-events-none select-none"
                              />
                            </div>
                            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                              {Array.from({ length: 9 }).map((_, idx) => (
                                <div key={idx} className="border border-white/25" />
                              ))}
                            </div>
                          </div>

                          {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                            <div
                              key={corner}
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                setDragState({
                                  handle: corner,
                                  startX: e.clientX,
                                  startY: e.clientY,
                                  startCrop: { ...selectedBlock.crop },
                                });
                              }}
                              className={`absolute h-3 w-3 rounded-xs border border-slate-900 bg-white shadow-sm ${
                                corner === 'nw'
                                  ? '-top-1.5 -left-1.5 cursor-nwse-resize'
                                  : corner === 'ne'
                                    ? '-top-1.5 -right-1.5 cursor-nesw-resize'
                                    : corner === 'sw'
                                      ? '-bottom-1.5 -left-1.5 cursor-nesw-resize'
                                      : '-bottom-1.5 -right-1.5 cursor-nwse-resize'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Fine Crop Sliders */}
                    <div className="grid grid-cols-4 gap-2 text-[10px]">
                      <div>
                        <span className="text-slate-500">X</span>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0, Math.round(100 - selectedBlock.crop.width))}
                          value={Math.round(selectedBlock.crop.x)}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateSelectedBlock((blk) => ({ ...blk, crop: { ...blk.crop, x: val } }));
                          }}
                          className="h-1.5 w-full accent-blue-600"
                        />
                      </div>
                      <div>
                        <span className="text-slate-500">Y</span>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0, Math.round(100 - selectedBlock.crop.height))}
                          value={Math.round(selectedBlock.crop.y)}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateSelectedBlock((blk) => ({ ...blk, crop: { ...blk.crop, y: val } }));
                          }}
                          className="h-1.5 w-full accent-blue-600"
                        />
                      </div>
                      <div>
                        <span className="text-slate-500">W {Math.round(selectedBlock.crop.width)}%</span>
                        <input
                          type="range"
                          min={10}
                          max={Math.round(100 - selectedBlock.crop.x)}
                          value={Math.round(selectedBlock.crop.width)}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateSelectedBlock((blk) => ({
                              ...blk,
                              cropPreset: 'free',
                              crop: { ...blk.crop, width: val },
                            }));
                          }}
                          className="h-1.5 w-full accent-blue-600"
                        />
                      </div>
                      <div>
                        <span className="text-slate-500">H {Math.round(selectedBlock.crop.height)}%</span>
                        <input
                          type="range"
                          min={10}
                          max={Math.round(100 - selectedBlock.crop.y)}
                          value={Math.round(selectedBlock.crop.height)}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateSelectedBlock((blk) => ({
                              ...blk,
                              cropPreset: 'free',
                              crop: { ...blk.crop, height: val },
                            }));
                          }}
                          className="h-1.5 w-full accent-blue-600"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: SIZE, FREE POSITION, OVERLAP & FIT */}
                {studioTab === 'size' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                      <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                        Fit Mode
                      </span>
                      <div className="inline-flex rounded-md bg-slate-200/70 p-0.5 dark:bg-slate-800">
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedBlock((blk) => ({
                              ...blk,
                              fitMode: 'contain',
                              cropPreset: 'original',
                              crop: { ...DEFAULT_CROP },
                            }))
                          }
                          className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
                            selectedBlock.fitMode === 'contain'
                              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <Minimize2 className="h-3 w-3" />
                          Full Image
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSelectedBlock((blk) => ({ ...blk, fitMode: 'cover' }))}
                          className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
                            selectedBlock.fitMode === 'cover'
                              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <Maximize2 className="h-3 w-3" />
                          Fill Frame
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[11px]">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {viewportMode === 'desktop' ? 'Desktop Width' : 'Mobile Width'}
                          </span>
                          <span className="font-mono font-semibold text-blue-600 tabular-nums">
                            {Math.round(selectedBlock.widthPercent)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={6}
                          max={100}
                          value={Math.round(selectedBlock.widthPercent)}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateSelectedBlock((blk) => ({
                              ...blk,
                              widthPercent: val,
                              xPercent: Math.min(blk.xPercent, Math.max(0, 100 - val)),
                            }));
                          }}
                          className="h-1.5 w-full accent-blue-600"
                        />
                        <div className="flex flex-wrap gap-1">
                          {widthPresets.map((p) => (
                            <button
                              key={p.value}
                              type="button"
                              onClick={() =>
                                updateSelectedBlock((blk) => ({
                                  ...blk,
                                  widthPercent: p.value,
                                  xPercent: Math.min(blk.xPercent, Math.max(0, 100 - p.value)),
                                }))
                              }
                              className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                                Math.round(selectedBlock.widthPercent) === p.value
                                  ? 'border-slate-900 bg-slate-900 text-white dark:border-blue-600 dark:bg-blue-600'
                                  : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            Overlap Layer &amp; Tilt
                          </span>
                          <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                            Z:{selectedBlock.zIndex} · {selectedBlock.canvasRotation}°
                          </span>
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={activeSource !== 'stage'}
                            onClick={() => bringBlockToFront(selectedBlock.id)}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-slate-200 bg-white py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            <ArrowUp className="h-3 w-3" />
                            Bring Front
                          </button>
                          <button
                            type="button"
                            disabled={activeSource !== 'stage'}
                            onClick={() => sendBlockToBack(selectedBlock.id)}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-slate-200 bg-white py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            <ArrowDown className="h-3 w-3" />
                            Send Back
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-500">Tilt</span>
                          <input
                            type="range"
                            min={-180}
                            max={180}
                            value={selectedBlock.canvasRotation}
                            onChange={(e) => {
                              const deg = Number(e.target.value);
                              updateSelectedBlock((blk) => ({ ...blk, canvasRotation: deg }));
                            }}
                            className="h-1.5 flex-1 accent-blue-600"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateSelectedBlock((blk) => ({ ...blk, canvasRotation: 0 }))
                            }
                            className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] text-slate-600 dark:border-slate-700 dark:text-slate-300"
                          >
                            0°
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Free Coordinates + Image Gap */}
                    <div className="grid grid-cols-3 gap-2 border-t border-slate-200 pt-2.5 text-[11px] dark:border-slate-800">
                      <div>
                        <div className="flex justify-between">
                          <span className="text-slate-600 dark:text-slate-400">Left X</span>
                          <span className="font-mono tabular-nums">{Math.round(selectedBlock.xPercent)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0, Math.round(100 - selectedBlock.widthPercent))}
                          value={Math.round(selectedBlock.xPercent)}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateSelectedBlock((blk) => ({ ...blk, xPercent: val }));
                          }}
                          className="mt-1 h-1.5 w-full accent-blue-600"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between">
                          <span className="text-slate-600 dark:text-slate-400">Top Y</span>
                          <span className="font-mono tabular-nums">{Math.round(selectedBlock.yPx)}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(700, canvasHeightPx)}
                          value={Math.round(selectedBlock.yPx)}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateSelectedBlock((blk) => ({ ...blk, yPx: val }));
                          }}
                          className="mt-1 h-1.5 w-full accent-blue-600"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between">
                          <span className="text-slate-600 dark:text-slate-400">Image Gap</span>
                          <span className="font-mono tabular-nums">{activeConfig.blockGap}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={64}
                          value={activeConfig.blockGap}
                          onChange={(e) =>
                            setActiveConfig((p) => ({ ...p, blockGap: Number(e.target.value) }))
                          }
                          className="mt-1 h-1.5 w-full accent-blue-600"
                        />
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-2 dark:border-slate-800">
                      <div className="mb-1 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        Export Resolution &amp; Format
                      </div>
                      <div className="flex flex-wrap gap-1 mb-2">
                        {EXPORT_PIXEL_PRESETS.map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() =>
                              updateSelectedBlock((blk) => ({ ...blk, targetMaxWidth: opt.maxW }))
                            }
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                              selectedBlock.targetMaxWidth === opt.maxW
                                ? 'bg-slate-900 text-white dark:bg-blue-600'
                                : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="inline-flex rounded-md bg-slate-100 p-0.5 dark:bg-slate-800">
                          {(['webp', 'png', 'jpeg'] as OutputFormat[]).map((fmt) => (
                            <button
                              key={fmt}
                              type="button"
                              onClick={() =>
                                updateSelectedBlock((blk) => ({ ...blk, outputFormat: fmt }))
                              }
                              className={`flex-1 rounded py-1 font-mono text-[10px] font-medium uppercase ${
                                selectedBlock.outputFormat === fmt
                                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                                  : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {fmt}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-500">Qual</span>
                          <input
                            type="range"
                            min={40}
                            max={100}
                            disabled={selectedBlock.outputFormat === 'png'}
                            value={selectedBlock.outputQuality}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              updateSelectedBlock((blk) => ({ ...blk, outputQuality: val }));
                            }}
                            className="h-1.5 flex-1 accent-blue-600 disabled:opacity-40"
                          />
                          <span className="w-8 text-right font-mono text-[10px] tabular-nums">
                            {selectedBlock.outputFormat === 'png'
                              ? 'Max'
                              : `${selectedBlock.outputQuality}%`}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 3: DESIGN */}
                {studioTab === 'design' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3 text-[11px]">
                      <div>
                        <div className="flex justify-between">
                          <span className="text-slate-600 dark:text-slate-400">Radius</span>
                          <span className="font-mono tabular-nums">{selectedBlock.borderRadius}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={32}
                          value={selectedBlock.borderRadius}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateSelectedBlock((blk) => ({ ...blk, borderRadius: val }));
                          }}
                          className="mt-1 h-1.5 w-full accent-blue-600"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between">
                          <span className="text-slate-600 dark:text-slate-400">Padding</span>
                          <span className="font-mono tabular-nums">{selectedBlock.padding}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={24}
                          value={selectedBlock.padding}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateSelectedBlock((blk) => ({ ...blk, padding: val }));
                          }}
                          className="mt-1 h-1.5 w-full accent-blue-600"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1">
                        {FRAME_BG_SWATCHES.map((sw) => (
                          <button
                            key={sw.value}
                            type="button"
                            onClick={() =>
                              updateSelectedBlock((blk) => ({ ...blk, frameBg: sw.value }))
                            }
                            className={`rounded border px-2 py-0.5 text-[10px] font-medium ${
                              selectedBlock.frameBg === sw.value
                                ? 'border-blue-600 text-blue-700 dark:text-blue-400'
                                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {sw.label}
                          </button>
                        ))}
                      </div>

                      <div className="inline-flex rounded-md bg-slate-100 p-0.5 dark:bg-slate-800">
                        {(
                          [
                            { id: 'none', label: 'None' },
                            { id: 'border', label: 'Line' },
                            { id: 'soft', label: 'Soft' },
                            { id: 'elevated', label: 'Deep' },
                          ] as Array<{ id: ShadowPreset; label: string }>
                        ).map((sh) => (
                          <button
                            key={sh.id}
                            type="button"
                            onClick={() => updateSelectedBlock((blk) => ({ ...blk, shadow: sh.id }))}
                            className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                              selectedBlock.shadow === sh.id
                                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {sh.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      <div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Bright</span>
                          <span className="font-mono">{selectedBlock.brightness}%</span>
                        </div>
                        <input
                          type="range"
                          min={60}
                          max={140}
                          value={selectedBlock.brightness}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            updateSelectedBlock((blk) => ({ ...blk, brightness: v }));
                          }}
                          className="h-1.5 w-full accent-blue-600"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Contrast</span>
                          <span className="font-mono">{selectedBlock.contrast}%</span>
                        </div>
                        <input
                          type="range"
                          min={60}
                          max={140}
                          value={selectedBlock.contrast}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            updateSelectedBlock((blk) => ({ ...blk, contrast: v }));
                          }}
                          className="h-1.5 w-full accent-blue-600"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Color</span>
                          <span className="font-mono">{selectedBlock.saturate}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={160}
                          value={selectedBlock.saturate}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            updateSelectedBlock((blk) => ({ ...blk, saturate: v }));
                          }}
                          className="h-1.5 w-full accent-blue-600"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-slate-200 pt-2 dark:border-slate-800">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={selectedBlock.showCaption}
                          onChange={(e) =>
                            updateSelectedBlock((blk) => ({ ...blk, showCaption: e.target.checked }))
                          }
                          className="rounded border-slate-300 text-blue-600"
                        />
                        <span>Add Caption / Price / Button</span>
                      </label>

                      {selectedBlock.showCaption && (
                        <div className="grid grid-cols-3 gap-1.5">
                          <input
                            type="text"
                            value={selectedBlock.captionTitle}
                            onChange={(e) =>
                              updateSelectedBlock((blk) => ({ ...blk, captionTitle: e.target.value }))
                            }
                            placeholder="Title"
                            className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-950"
                          />
                          <input
                            type="text"
                            value={selectedBlock.captionSubtitle}
                            onChange={(e) =>
                              updateSelectedBlock((blk) => ({
                                ...blk,
                                captionSubtitle: e.target.value,
                              }))
                            }
                            placeholder="Subtitle"
                            className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-950"
                          />
                          <input
                            type="text"
                            value={selectedBlock.ctaLabel}
                            onChange={(e) =>
                              updateSelectedBlock((blk) => ({ ...blk, ctaLabel: e.target.value }))
                            }
                            placeholder="Button"
                            className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-950"
                          />
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5 border-t border-slate-200 pt-2 dark:border-slate-800">
                      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        <span>Motion Effect</span>
                        <span className="font-mono text-slate-500">
                          {selectedBlock.motionPreset ?? 'none'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            { id: 'none', label: 'Static' },
                            { id: 'fade-up', label: 'Fade Up' },
                            { id: 'float-y', label: 'Float' },
                            { id: 'ken-burns', label: 'Ken Burns' },
                            { id: 'shimmer-sweep', label: 'Shimmer' },
                            { id: 'pulse-glow', label: 'Pulse' },
                            { id: 'hover-lift', label: 'Hover Lift' },
                            { id: 'tilt-sway', label: 'Tilt Sway' },
                          ] as Array<{ id: MotionPreset; label: string }>
                        ).map((mp) => (
                          <button
                            key={mp.id}
                            type="button"
                            onClick={() =>
                              updateSelectedBlock((blk) => ({ ...blk, motionPreset: mp.id }))
                            }
                            className={`whitespace-nowrap rounded border px-2 py-0.5 text-[10px] font-medium ${
                              (selectedBlock.motionPreset ?? 'none') === mp.id
                                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                            }`}
                          >
                            {mp.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Check Size / Download / GitHub Save */}
                {selectedBlock.blockType !== 'carousel' && (
                <div className="space-y-2 border-t border-slate-200 pt-2 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCheckOutputSize()}
                        disabled={isCheckingOutput}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        {isCheckingOutput ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <SlidersHorizontal className="h-3 w-3" />
                        )}
                        Check Size
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDownloadEditedImage()}
                        disabled={isCheckingOutput}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <Download className="h-3 w-3" />
                        Download
                      </button>
                      {isUnlocked && owner && repo && (
                        <button
                          type="button"
                          onClick={() => setShowSaveGitHub((p) => !p)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                        >
                          <Save className="h-3 w-3" />
                          GitHub
                        </button>
                      )}
                    </div>

                    {checkedOutput && (
                      <span className="font-mono text-[11px] font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                        {checkedOutput.width}×{checkedOutput.height} · {formatBytes(checkedOutput.sizeBytes)}
                      </span>
                    )}
                  </div>

                  {showSaveGitHub && isUnlocked && owner && repo && (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-950">
                      <input
                        type="text"
                        value={saveFolder}
                        onChange={(e) => setSaveFolder(e.target.value)}
                        placeholder="folder"
                        className="w-24 rounded border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-900"
                      />
                      <span className="font-mono text-xs text-slate-400">/</span>
                      <input
                        type="text"
                        value={saveName}
                        onChange={(e) => setSaveName(e.target.value)}
                        placeholder="filename"
                        className="min-w-[110px] flex-1 rounded border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveEditedToGitHub()}
                        disabled={isSavingToGitHub}
                        className="inline-flex items-center gap-1 rounded bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white dark:bg-blue-600"
                      >
                        {isSavingToGitHub ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Save className="h-3 w-3" />
                        )}
                        Push
                      </button>
                    </div>
                  )}

                  {outputError && (
                    <div className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
                      {outputError}
                    </div>
                  )}

                  {savedCdnNotice && (
                    <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
                      <span className="truncate font-mono">{savedCdnNotice}</span>
                      <button
                        type="button"
                        onClick={() => void navigator.clipboard.writeText(savedCdnNotice)}
                        className="inline-flex items-center gap-1 font-medium underline shrink-0"
                      >
                        <Copy className="h-3 w-3" />
                        Copy
                      </button>
                    </div>
                  )}
                </div>
                )}
              </div>

              {/* Sticky Primary Send-Part Footer */}
              <div className="flex shrink-0 items-center justify-between gap-1.5 border-t border-slate-200 pt-2 dark:border-slate-800">
                {activeSource === 'draft' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSendCurrentPartToStage('below')}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white ${
                        viewportMode === 'desktop'
                          ? 'bg-violet-600 hover:bg-violet-700'
                          : 'bg-blue-600 hover:bg-blue-700'
                      }`}
                    >
                      <Send className="h-3.5 w-3.5" />
                      {viewportMode === 'desktop' ? 'Send to Desktop' : 'Send to Mobile'}
                    </button>
                    {activeBlocks.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleSendCurrentPartToStage('beside')}
                        title="Place beside selected image in the same row"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        Same Row
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleStartAnotherPartFromCurrent}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-blue-600 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-300"
                    >
                      <Scissors className="h-3.5 w-3.5" />
                      Crop Another Part
                    </button>
                    <button
                      type="button"
                      onClick={() => removeStageBlock(selectedBlock.id)}
                      title="Delete selected layer"
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {/* RIGHT PANE (7/12): FULL-HEIGHT SINGLE CANVAS + RIGHT VERTICAL NAV RAIL */}
      <div className="flex min-h-0 flex-col gap-2 lg:flex-row xl:col-span-7">
        {/* 1. FULL-HEIGHT SINGLE CANVAS AREA (Top-aligned so bottom is never clipped) */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {viewportMode === 'mobile' ? (
            <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex min-h-0 flex-1 items-stretch justify-center overflow-hidden">
                <div
                  style={{ maxWidth: `${mobileConfig.deviceWidth}px` }}
                  className="flex h-full min-h-[540px] lg:min-h-0 w-full flex-col overflow-hidden rounded-[26px] border-[4px] border-slate-900 bg-slate-900 shadow-lg dark:border-slate-700"
                >
                  <div className="flex h-5 shrink-0 items-center justify-between bg-slate-900 px-4 text-[10px] font-medium text-slate-200">
                    <span className="font-mono truncate max-w-[120px]">
                      {cleanPreview ? 'Preview' : activePage.name}
                    </span>
                    <div className="h-2 w-14 rounded-full bg-slate-950" />
                    <span className="font-mono tabular-nums">{mobileConfig.deviceWidth}w</span>
                  </div>

                  {renderSingleCanvas()}

                  <div className="flex h-3 shrink-0 items-center justify-center bg-slate-900">
                    <div className="h-1 w-16 rounded-full bg-slate-700" />
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-8 shrink-0 items-center justify-between border-b border-slate-200 bg-slate-100 px-3 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    {activePage.name}
                  </span>
                </div>
                <div className="max-w-[50%] truncate rounded bg-white px-2.5 py-0.5 font-mono text-[10px] text-slate-500 shadow-2xs dark:bg-slate-900 dark:text-slate-400">
                  {liveMobileUrl}
                </div>
                <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                  {desktopConfig.deviceWidth}px · {desktopBlocks.length}
                </span>
              </div>

              {renderSingleCanvas()}
            </section>
          )}
        </div>

        {/* 2. RIGHT VERTICAL NAV RAIL (All Page Manager, Sync, URL/QR, Canvas & Layer Tools) */}
        <aside className="flex w-full shrink-0 flex-col gap-2.5 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2.5 lg:w-[200px] dark:border-slate-800 dark:bg-slate-900">
          {/* Page Identity, Custom Short URL & History */}
          <div className="space-y-1.5 border-b border-slate-100 pb-2.5 dark:border-slate-800">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Page &amp; Short URL
            </div>
            <input
              type="text"
              aria-label="Current Page Name"
              value={activePage.name}
              onChange={(e) => {
                const nextName = e.target.value;
                setSavedPages((prev) =>
                  prev.map((p) => (p.id === activePageId ? { ...p, name: nextName } : p))
                );
              }}
              placeholder="Page Name"
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />

            {/* Custom Short URL Editor (/aman, /7868d, /akhileshgarg) + Random */}
            <div className="space-y-1">
              <div className="flex items-center gap-1">
                <div
                  className={`flex min-w-0 flex-1 items-center rounded-md border bg-slate-50 px-1.5 py-0.5 dark:bg-slate-950 ${
                    !slugValidation.valid
                      ? 'border-red-500 ring-1 ring-red-500/30'
                      : 'border-slate-200 focus-within:border-blue-600 dark:border-slate-700'
                  }`}
                >
                  <span className="font-mono text-[10px] font-semibold text-slate-400">/</span>
                  <input
                    type="text"
                    aria-label="Custom Page URL Slug"
                    value={activePage.slug}
                    onChange={(e) => {
                      const nextSlug = normalizeSlugInput(e.target.value);
                      ghHtmlShaRef.current = null;
                      setGhSyncStatus('idle');
                      setGhSyncError(null);
                      setSavedPages((prev) =>
                        prev.map((p) => (p.id === activePageId ? { ...p, slug: nextSlug } : p))
                      );
                    }}
                    placeholder="aman"
                    className="min-w-0 flex-1 bg-transparent px-1 py-0.5 font-mono text-[11px] font-semibold text-slate-900 focus:outline-none dark:text-slate-100"
                  />
                </div>
                <button
                  type="button"
                  title="Generate a unique random short URL"
                  onClick={() => {
                    const randSlug = generateUniqueRandomSlug(allTakenSlugsSet);
                    ghHtmlShaRef.current = null;
                    setGhSyncStatus('idle');
                    setGhSyncError(null);
                    setSavedPages((prev) =>
                      prev.map((p) => (p.id === activePageId ? { ...p, slug: randSlug } : p))
                    );
                  }}
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Shuffle className="h-3 w-3" />
                </button>
              </div>

              <div
                className={`flex items-start gap-1 text-[9px] leading-tight ${
                  !slugValidation.valid
                    ? 'font-semibold text-red-600 dark:text-red-400'
                    : slugValidation.status === 'checking'
                      ? 'text-slate-500'
                      : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {!slugValidation.valid && <AlertCircle className="mt-0.5 h-2.5 w-2.5 shrink-0" />}
                <span className="break-words">{slugValidation.message}</span>
              </div>
            </div>

            <input
              type="text"
              aria-label="Creator or Owner Label"
              value={activePage.ownerLabel ?? creatorLabel}
              onChange={(e) => {
                const nextOwner = e.target.value;
                setSavedPages((prev) =>
                  prev.map((p) => (p.id === activePageId ? { ...p, ownerLabel: nextOwner } : p))
                );
              }}
              placeholder="Creator name (for URL list)"
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] text-slate-700 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
            />

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setShowHistoryModal(true)}
                title="Open saved pages history (each page has its own URL)"
                className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[10px] font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <History className="h-3 w-3 text-blue-600 shrink-0" />
                <span className="truncate">Pages ({savedPages.length})</span>
              </button>

              <button
                type="button"
                onClick={() => handleCreateNewPage()}
                title="Create a brand-new blank page with its own unique URL"
                className="inline-flex items-center justify-center gap-1 rounded-md bg-slate-900 px-1.5 py-1 text-[10px] font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
              >
                <FilePlus2 className="h-3 w-3 shrink-0" />
                <span>New</span>
              </button>
            </div>

            <button
              type="button"
              onClick={openTemplatesModal}
              title="Full page templates and modular half sections for fast page building"
              className="flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-blue-200 bg-blue-50/70 px-2 py-1 text-[10px] font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800/70 dark:bg-blue-950/40 dark:text-blue-300"
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>Templates &amp; Half</span>
            </button>
          </div>

          {/* Mobile / Desktop Mode Tabs */}
          <div className="space-y-1.5 border-b border-slate-100 pb-2.5 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Screen
              </span>
              {desktopAutoSync ? (
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Auto-Sync
                </span>
              ) : (
                <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[9px] font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                  Custom Desk
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setViewportMode('mobile');
                  if (editingSource === 'stage') {
                    setEditingSource(mobileBlocks.length > 0 ? 'stage' : 'draft');
                  }
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-semibold transition-colors ${
                  viewportMode === 'mobile'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                <Smartphone className="h-3 w-3 text-blue-600 shrink-0" />
                <span>Mob ({mobileBlocks.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setViewportMode('desktop');
                  if (editingSource === 'stage') {
                    setEditingSource(desktopBlocks.length > 0 ? 'stage' : 'draft');
                  }
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-semibold transition-colors ${
                  viewportMode === 'desktop'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                <Monitor className="h-3 w-3 text-violet-600 shrink-0" />
                <span>Desk ({desktopBlocks.length})</span>
              </button>
            </div>

            {viewportMode === 'desktop' && mobileBlocks.length > 0 && !desktopAutoSync && (
              <button
                type="button"
                onClick={handleCopyLayoutFromOtherViewport}
                title="Re-enable automatic responsive sync from Mobile layout"
                className="flex w-full items-center justify-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <RefreshCw className="h-3 w-3 text-blue-600" />
                Auto-Sync From Mobile
              </button>
            )}
            {viewportMode === 'desktop' && desktopAutoSync && mobileBlocks.length > 0 && (
              <div className="rounded bg-slate-50 px-2 py-1 text-[9px] text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                Auto-responsive from Mobile. Drag any card to customize Desktop separately.
              </div>
            )}
            {viewportMode === 'mobile' && desktopBlocks.length > 0 && !desktopAutoSync && (
              <button
                type="button"
                onClick={handleCopyLayoutFromOtherViewport}
                title="Copy images from Desktop into Mobile"
                className="flex w-full items-center justify-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Copy className="h-3 w-3 text-violet-600" />
                Copy From Desktop
              </button>
            )}
          </div>

          {/* Sync, Live URL, QR & HTML */}
          <div className="space-y-1.5 border-b border-slate-100 pb-2.5 dark:border-slate-800">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Publish &amp; Share
            </div>
            <button
              type="button"
              onClick={() => void handleSyncPageNow()}
              disabled={ghSyncStatus === 'syncing' || !slugValidation.valid}
              title={
                !slugValidation.valid
                  ? slugValidation.message
                  : isCurrentPageSynced
                    ? 'Page GitHub par synced hai (dobara sync karne ke liye click karein)'
                    : 'Page banne ke baad GitHub par ek click me sync karein'
              }
              className={`flex w-full items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                ghSyncStatus === 'syncing'
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : isCurrentPageSynced
                    ? 'border-emerald-600/60 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {ghSyncStatus === 'syncing' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : isCurrentPageSynced ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <UploadCloud className="h-3.5 w-3.5" />
              )}
              {ghSyncStatus === 'syncing'
                ? 'Syncing...'
                : isCurrentPageSynced
                  ? 'Synced'
                  : 'Sync Page'}
            </button>

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(liveMobileUrl);
                  setCopiedPageId(activePage.id);
                  setTimeout(() => setCopiedPageId(null), 1600);
                }}
                title="Copy this page's own unique live URL"
                className="inline-flex items-center justify-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {copiedPageId === activePage.id ? (
                  <Check className="h-3 w-3 text-emerald-600" />
                ) : (
                  <Link2 className="h-3 w-3 text-blue-600" />
                )}
                {copiedPageId === activePage.id ? 'Copied' : 'URL'}
              </button>

              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                title="Show QR code & live URL for this page"
                className={`inline-flex items-center justify-center gap-1 rounded border px-1.5 py-1 text-[10px] font-semibold ${
                  showQrModal
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <QrCode className="h-3 w-3 text-emerald-600" />
                QR Live
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyResponsiveHtml()}
              disabled={totalCombinedBlocks === 0}
              title="Copy combined Mobile + Desktop HTML for this page"
              className="flex w-full items-center justify-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {copiedHtml ? (
                <Check className="h-3 w-3 text-emerald-600" />
              ) : (
                <Code2 className="h-3 w-3" />
              )}
              {copiedHtml ? 'Copied HTML' : 'Copy HTML'}
            </button>

            {ghSyncError && !showQrModal && (
              <div className="rounded border border-red-200 bg-red-50 p-1.5 text-[10px] text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
                <div className="break-words">{ghSyncError}</div>
                <button
                  type="button"
                  onClick={() => setGhSyncError(null)}
                  className="mt-1 font-semibold underline"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>

          {/* Canvas Width, Background & Gap */}
          <div className="space-y-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Canvas
            </div>
            <div className="grid grid-cols-3 gap-1">
              {widthChoices.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setActiveConfig((p) => ({ ...p, deviceWidth: w }))}
                  className={`rounded py-0.5 font-mono text-[10px] ${
                    activeConfig.deviceWidth === w
                      ? 'bg-slate-900 text-white dark:bg-blue-600'
                      : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1">
                {['#ffffff', '#f8fafc', '#fefce8', '#0f172a'].map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    aria-label={`Set canvas background ${bg}`}
                    onClick={() => setActiveConfig((p) => ({ ...p, pageBg: bg }))}
                    style={{ backgroundColor: bg }}
                    className={`h-4 w-4 rounded-xs border ${
                      activeConfig.pageBg === bg
                        ? 'border-blue-600 ring-1 ring-blue-600'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  />
                ))}
              </div>

              <label
                title="Gap between images (px)"
                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <span>Gap</span>
                <input
                  type="number"
                  min={0}
                  max={64}
                  value={activeConfig.blockGap}
                  onChange={(e) =>
                    setActiveConfig((p) => ({
                      ...p,
                      blockGap: Math.max(0, Math.min(64, Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-7 bg-transparent text-center font-mono text-[10px] font-semibold text-slate-900 focus:outline-none dark:text-slate-100"
                />
              </label>
            </div>
          </div>

          {/* Layering, Auto-Arrange, Preview & Export */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Tools
            </div>

            {selectedStageBlock && !cleanPreview && (
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  title="Bring Forward (Overlay Top)"
                  onClick={() => bringBlockToFront(selectedStageBlock.id)}
                  className="rounded border border-slate-200 bg-slate-50 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Front
                </button>
                <button
                  type="button"
                  title="Send Backward"
                  onClick={() => sendBlockToBack(selectedStageBlock.id)}
                  className="rounded border border-slate-200 bg-slate-50 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Back
                </button>
                <button
                  type="button"
                  title="Remove selected image"
                  onClick={() => removeStageBlock(selectedStageBlock.id)}
                  className="inline-flex items-center justify-center rounded border border-red-200 bg-red-50 py-1 text-red-600 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )}

            {activeBlocks.length > 1 && (
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  title="Auto-arrange images side by side into rows with exact Gap"
                  onClick={handleAutoArrangeRows}
                  className="inline-flex items-center justify-center gap-1 rounded border border-slate-200 bg-slate-50 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <LayoutGrid className="h-3 w-3" />
                  Rows
                </button>
                <button
                  type="button"
                  title="Stack images vertically with exact Gap"
                  onClick={handleStackBlocksWithGap}
                  className="inline-flex items-center justify-center gap-1 rounded border border-slate-200 bg-slate-50 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Rows3 className="h-3 w-3" />
                  Stack
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setCleanPreview((p) => !p)}
                title="Toggle clean output preview without selection outlines"
                className={`inline-flex items-center justify-center gap-1 rounded border py-1 text-[10px] font-medium ${
                  cleanPreview
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {cleanPreview ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                {cleanPreview ? 'Edit' : 'Preview'}
              </button>

              <button
                type="button"
                onClick={() => void handleDownloadActivePng()}
                disabled={activeBlocks.length === 0 || isExportingPage}
                title={`Download ${viewportMode} PNG`}
                className="inline-flex items-center justify-center gap-1 rounded bg-slate-900 py-1 text-[10px] font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-blue-600"
              >
                {isExportingPage ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Download className="h-3 w-3" />
                )}
                PNG
              </button>
            </div>

            {activeBlocks.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (viewportMode === 'desktop') setDesktopAutoSync(false);
                  setActiveBlocks([]);
                  setActiveSelectedId(null);
                }}
                title={`Clear ${viewportMode} screen`}
                className="flex w-full items-center justify-center gap-1 rounded border border-red-200/70 bg-red-50/50 py-1 text-[10px] font-medium text-red-600 hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300"
              >
                <Trash2 className="h-3 w-3" />
                Clear Screen
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* SAVED PAGES HISTORY MODAL (Multiple Pages + Individual Unique URLs + Instant Load) */}
      {showHistoryModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setShowHistoryModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-blue-600" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Saved Pages History ({savedPages.length})
                  </h3>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Har page ka apna alag URL hota hai. Kisi bhi page par click karke turant load, edit ya uska link share karein.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleCreateNewPage();
                    setShowHistoryModal(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  New Page
                </button>
                <button
                  type="button"
                  onClick={() => setShowHistoryModal(false)}
                  aria-label="Close history modal"
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative my-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search saved pages by name or slug..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto pr-1">
              {filteredHistoryPages.map((pg) => {
                const pageUrl = buildPageLiveUrl(pg.slug);
                const isCurrent = pg.id === activePageId;
                const pgHash = hashPageHtml(
                  generateStandaloneResponsiveHtml({
                    mobileBlocks: pg.mobileBlocks,
                    mobileConfig: pg.mobileConfig,
                    desktopBlocks: pg.desktopBlocks,
                    desktopConfig: pg.desktopConfig,
                  })
                );
                const isPgSynced = syncedHashes[pg.id] === pgHash;
                return (
                  <div
                    key={pg.id}
                    onClick={() => loadSavedPageIntoEditor(pg)}
                    className={`group cursor-pointer rounded-xl border p-3 transition-colors ${
                      isCurrent
                        ? 'border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/20'
                        : 'border-slate-200 bg-white hover:border-slate-400 dark:border-slate-800 dark:bg-slate-950'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {pg.name}
                        </span>
                        {isCurrent && (
                          <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                            Active
                          </span>
                        )}
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                            isPgSynced
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {isPgSynced ? 'Synced' : 'Local Draft'}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          M:{pg.mobileBlocks.length} · D:{pg.desktopBlocks.length}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {formatShortTime(pg.updatedAt)}
                      </span>
                    </div>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-2 flex flex-wrap items-center justify-between gap-1.5"
                    >
                      <code className="min-w-0 flex-1 truncate rounded bg-slate-100 px-2 py-1 font-mono text-[10px] text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                        {pageUrl}
                      </code>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => loadSavedPageIntoEditor(pg)}
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(pageUrl);
                            setCopiedPageId(pg.id);
                            setTimeout(() => setCopiedPageId(null), 1600);
                          }}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {copiedPageId === pg.id ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {copiedPageId === pg.id ? 'Copied' : 'URL'}
                        </button>
                        <a
                          href={pageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Open
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDuplicatePage(pg)}
                          title="Duplicate for another person/campaign"
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          Clone
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSavedPage(pg.id)}
                          aria-label={`Delete ${pg.name}`}
                          className="rounded border border-red-200 bg-red-50 p-1 text-red-600 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* LIVE QR + SHORT URL + MANUAL GITHUB HTML SYNC MODAL */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setShowQrModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <QrCode className="h-4 w-4 text-emerald-600" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {activePage.name} · Short Live URL &amp; QR
                  </h3>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Is page ka clean short link — phone par Mobile design aur desktop par Desktop layout live khulega.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                aria-label="Close QR modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Editable Custom Slug inside QR Modal */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-700 dark:text-slate-300">
                <span>Custom Short Path</span>
                <span
                  className={
                    !slugValidation.valid
                      ? 'font-semibold text-red-600 dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }
                >
                  {slugValidation.message}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div
                  className={`flex min-w-0 flex-1 items-center rounded-lg border bg-slate-50 px-2.5 py-1.5 dark:bg-slate-950 ${
                    !slugValidation.valid
                      ? 'border-red-500 ring-1 ring-red-500/30'
                      : 'border-slate-200 focus-within:border-blue-600 dark:border-slate-700'
                  }`}
                >
                  <span className="truncate font-mono text-[11px] text-slate-400">
                    {typeof window !== 'undefined' ? window.location.origin : ''}/
                  </span>
                  <input
                    type="text"
                    value={activePage.slug}
                    onChange={(e) => {
                      const nextSlug = normalizeSlugInput(e.target.value);
                      ghHtmlShaRef.current = null;
                      setGhSyncStatus('idle');
                      setGhSyncError(null);
                      setSavedPages((prev) =>
                        prev.map((p) => (p.id === activePageId ? { ...p, slug: nextSlug } : p))
                      );
                    }}
                    placeholder="aman"
                    className="min-w-0 flex-1 bg-transparent font-mono text-xs font-semibold text-slate-900 focus:outline-none dark:text-slate-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const randSlug = generateUniqueRandomSlug(allTakenSlugsSet);
                    ghHtmlShaRef.current = null;
                    setGhSyncStatus('idle');
                    setGhSyncError(null);
                    setSavedPages((prev) =>
                      prev.map((p) => (p.id === activePageId ? { ...p, slug: randSlug } : p))
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Shuffle className="h-3 w-3" />
                  Random
                </button>
              </div>
            </div>

            <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Page Live Preview QR Code"
                  className="h-48 w-48 rounded-lg border border-slate-200 bg-white p-1"
                />
              ) : (
                <div className="flex h-48 w-48 items-center justify-center rounded-lg border border-slate-200 bg-white">
                  <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
                </div>
              )}

              <div className="mt-3 flex w-full items-center gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={liveMobileUrl}
                  className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                />
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(liveMobileUrl);
                    setCopiedLiveUrl(true);
                    setTimeout(() => setCopiedLiveUrl(false), 1600);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {copiedLiveUrl ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  {copiedLiveUrl ? 'Copied' : 'Copy'}
                </button>
                <a
                  href={liveMobileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-slate-800 dark:bg-blue-600"
                >
                  <ExternalLink className="h-3 w-3" />
                  Open
                </a>
              </div>

              {portableFallbackUrl !== liveMobileUrl && (
                <div className="mt-2 flex w-full items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                  <span className="truncate">Need explicit repo query fallback?</span>
                  <button
                    type="button"
                    onClick={() => void navigator.clipboard.writeText(portableFallbackUrl)}
                    className="font-mono underline hover:text-slate-800 dark:hover:text-slate-200 shrink-0"
                  >
                    Copy ?gh= Link
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  Page Layouts
                </span>
                <span className="font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  Mobile: {mobileBlocks.length} · Desktop: {desktopBlocks.length}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                <div className="text-[11px]">
                  <div className="font-medium text-slate-800 dark:text-slate-200">
                    Manual GitHub Sync
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {isCurrentPageSynced
                      ? 'Latest design GitHub par synced hai.'
                      : 'Page edit complete hone par Sync dabaye — bina zaroorat request nahi jayegi.'}
                  </div>
                </div>

                {isUnlocked && owner && repo ? (
                  <button
                    type="button"
                    onClick={() => void handleSyncPageNow()}
                    disabled={ghSyncStatus === 'syncing' || !slugValidation.valid}
                    className={`inline-flex shrink-0 items-center gap-1 rounded px-2.5 py-1 text-[11px] font-semibold disabled:opacity-45 ${
                      isCurrentPageSynced
                        ? 'border border-emerald-600/50 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {ghSyncStatus === 'syncing' ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : isCurrentPageSynced ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <RefreshCw className="h-3 w-3" />
                    )}
                    {ghSyncStatus === 'syncing'
                      ? 'Syncing...'
                      : isCurrentPageSynced
                        ? 'Synced'
                        : 'Sync Now'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShowQrModal(false);
                      onNavigateVault();
                    }}
                    className="shrink-0 rounded bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white dark:bg-blue-600"
                  >
                    Connect GitHub
                  </button>
                )}
              </div>

              {isUnlocked && owner && repo && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-mono truncate">
                    {owner}/{repo}/live-page/{activePage.slug}/index.html
                  </span>
                  {ghSyncStatus === 'syncing' && (
                    <span className="text-blue-600 dark:text-blue-400">Saving to GitHub...</span>
                  )}
                  {isCurrentPageSynced && (
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      {ghSyncUrl ? (
                        <a href={ghSyncUrl} target="_blank" rel="noreferrer" className="underline">
                          Synced on GitHub
                        </a>
                      ) : (
                        'Synced on GitHub'
                      )}
                    </span>
                  )}
                </div>
              )}

              {ghSyncError && (
                <div className="rounded bg-red-50 px-2 py-1 text-[11px] text-red-700 dark:bg-red-950/40 dark:text-red-300">
                  {ghSyncError}
                </div>
              )}

              {hasLocalOnlyImages && (
                <div className="rounded bg-amber-50 px-2 py-1.5 text-[11px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                  Note: Local device photos (blob URLs) won&apos;t load on another phone. Use GitHub, ImgBB, ImageKit, or Cloudinary images for live view.
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleCreateNewPage()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                <FilePlus2 className="h-3 w-3" />
                New Blank Page
              </button>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
      {/* TEMPLATES & HALF-SECTIONS MODAL (Bespoke Mobile + Desktop Layouts) */}
      {showTemplatesModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
          onClick={() => setShowTemplatesModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-[90vh] max-h-[820px] w-full max-w-6xl flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Pro Templates &amp; Modular Half Sections
                  </h3>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Full Page layouts se pura page ek click me banayein, ya Half Sections se existing page me kahin bhi modular blocks jodein.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTemplatesModal(false)}
                aria-label="Close templates modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-hidden md:grid-cols-12">
              {/* Left: Category Filter Tabs + Template Cards with Visual Wireframes */}
              <div className="flex min-h-0 flex-col gap-2.5 overflow-hidden md:col-span-5">
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    1. Choose Layout ({visibleTemplates.length})
                  </div>
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                    {(
                      [
                        { id: 'all', label: `All (${PAGE_TEMPLATES.length})` },
                        {
                          id: 'motion',
                          label: `Motion (${PAGE_TEMPLATES.filter((t) => t.hasMotion).length})`,
                        },
                        {
                          id: 'full',
                          label: `Full (${PAGE_TEMPLATES.filter((t) => t.category === 'full').length})`,
                        },
                        {
                          id: 'half',
                          label: `Half (${PAGE_TEMPLATES.filter((t) => t.category === 'half').length})`,
                        },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setTemplateCategoryFilter(tab.id)}
                        className={`whitespace-nowrap rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${
                          templateCategoryFilter === tab.id
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
                  {visibleTemplates.map((tpl) => {
                    const active = selectedTemplateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSelectTemplateCard(tpl)}
                        className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600 dark:border-blue-500 dark:bg-blue-950/30'
                            : 'border-slate-200 bg-white hover:border-slate-400 dark:border-slate-800 dark:bg-slate-950'
                        }`}
                      >
                        {renderTemplateWireframe(tpl.id)}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {tpl.name}
                            </span>
                            <span
                              className={`shrink-0 text-[10px] font-semibold ${
                                active
                                  ? 'text-blue-600 dark:text-blue-400'
                                  : tpl.hasMotion
                                    ? 'text-indigo-600 dark:text-indigo-400'
                                    : tpl.category === 'half'
                                      ? 'text-violet-600 dark:text-violet-400'
                                      : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {tpl.badge}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                            {tpl.subtitle}
                          </p>
                          <div className="mt-1.5 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                            {tpl.category === 'half' ? 'Half Section' : 'Full Page'}
                            {tpl.hasMotion ? ' · Kinetic Motion' : ''} · Best {tpl.recommendedImages} imgs · Min {tpl.minImages}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Image Multi-Picker */}
              <div className="flex min-h-0 flex-col gap-2.5 overflow-hidden md:col-span-7">
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    2. Pick Images ({templateImageIds.length} selected · Best {selectedTemplateDef.recommendedImages})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const q = templateSearch.trim().toLowerCase();
                        const visible = catalogImages.filter((item) => {
                          if (templateFolder !== 'all' && item.folder !== templateFolder) return false;
                          if (
                            q &&
                            !item.name.toLowerCase().includes(q) &&
                            !item.folder.toLowerCase().includes(q)
                          ) {
                            return false;
                          }
                          return true;
                        });
                        setTemplateImageIds(
                          visible.slice(0, selectedTemplateDef.recommendedImages).map((v) => v.id)
                        );
                      }}
                      className="whitespace-nowrap rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
                    >
                      Pick {selectedTemplateDef.recommendedImages} Best
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const q = templateSearch.trim().toLowerCase();
                        const visible = catalogImages.filter((item) => {
                          if (templateFolder !== 'all' && item.folder !== templateFolder) return false;
                          if (
                            q &&
                            !item.name.toLowerCase().includes(q) &&
                            !item.folder.toLowerCase().includes(q)
                          ) {
                            return false;
                          }
                          return true;
                        });
                        setTemplateImageIds(visible.slice(0, 16).map((v) => v.id));
                      }}
                      className="whitespace-nowrap rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      Select Visible
                    </button>
                    <button
                      type="button"
                      onClick={() => setTemplateImageIds([])}
                      className="whitespace-nowrap rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="grid shrink-0 grid-cols-2 gap-2">
                  <select
                    value={templateFolder}
                    onChange={(e) => setTemplateFolder(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-800 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="all">All Folders ({catalogImages.length})</option>
                    {folderOptions.map(([fname, count]) => (
                      <option key={fname} value={fname}>
                        {fname} ({count})
                      </option>
                    ))}
                  </select>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={templateSearch}
                      onChange={(e) => setTemplateSearch(e.target.value)}
                      placeholder="Filter images..."
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-2.5 pl-8 text-[11px] text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950">
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                    {catalogImages
                      .filter((item) => {
                        if (templateFolder !== 'all' && item.folder !== templateFolder) return false;
                        const q = templateSearch.trim().toLowerCase();
                        if (
                          q &&
                          !item.name.toLowerCase().includes(q) &&
                          !item.folder.toLowerCase().includes(q)
                        ) {
                          return false;
                        }
                        return true;
                      })
                      .map((item) => {
                        const orderIdx = templateImageIds.indexOf(item.id);
                        const checked = orderIdx !== -1;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              setTemplateImageIds((prev) =>
                                prev.includes(item.id)
                                  ? prev.filter((id) => id !== item.id)
                                  : [...prev, item.id]
                              )
                            }
                            className={`group relative flex flex-col overflow-hidden rounded-lg border text-left transition-colors ${
                              checked
                                ? 'border-blue-600 ring-2 ring-blue-600/30 bg-white dark:bg-slate-900'
                                : 'border-slate-200 bg-white hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900'
                            }`}
                          >
                            <div className="relative aspect-square w-full shrink-0 overflow-hidden bg-slate-100 dark:bg-slate-800">
                              <img
                                src={item.srcUrl}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                              <span
                                className={`absolute top-1.5 right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold shadow ${
                                  checked
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-slate-900/55 text-white opacity-0 group-hover:opacity-100'
                                }`}
                              >
                                {checked ? orderIdx + 1 : '+'}
                              </span>
                            </div>
                            <div className="truncate px-2 py-1.5 font-mono text-[10px] font-medium text-slate-700 dark:text-slate-300">
                              {item.name}
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setTemplateApplyMode('replace')}
                    className={`whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium ${
                      templateApplyMode === 'replace'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Replace Page
                  </button>
                  <button
                    type="button"
                    onClick={() => setTemplateApplyMode('append')}
                    className={`whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium ${
                      templateApplyMode === 'append'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Add Below Existing
                  </button>
                </div>

                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setTemplateTargetScope('both')}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${
                      templateTargetScope === 'both'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Mob + Desk
                  </button>
                  <button
                    type="button"
                    onClick={() => setTemplateTargetScope('active')}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${
                      templateTargetScope === 'active'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Only {viewportMode === 'desktop' ? 'Desktop' : 'Mobile'}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTemplatesModal(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={templateImageIds.length === 0}
                  onClick={handleApplySelectedTemplate}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-45"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {templateApplyMode === 'append'
                    ? `Add Section (${templateImageIds.length})`
                    : `Apply ${selectedTemplateDef.category === 'half' ? 'Section' : 'Page'} (${templateImageIds.length})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
