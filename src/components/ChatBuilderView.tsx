import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Copy,
  ExternalLink,
  FolderOpen,
  Globe,
  ImagePlus,
  KeyRound,
  Layers,
  Loader2,
  Maximize2,
  MessageSquarePlus,
  Monitor,
  PenSquare,
  RefreshCw,
  Rocket,
  Send,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import type { ExternalUploadRecord } from '../lib/externalHostsApi';
import {
  uploadImageToGitHub,
  uploadTextFileToGitHub,
  upsertLiveRegistryInGitHub,
  type RepoImageItem,
  type RepoLivePageEntry,
} from '../lib/githubApi';
import { processImageForUpload, sanitizeFileStem } from '../lib/imageUtils';
import {
  buildPortableLiveUrl,
  buildShortLiveUrl,
  generateUniqueRandomSlug,
  normalizeSlugInput,
  validateSlugFormat,
} from '../lib/liveSlugUtils';
import {
  generateResponsivePageHtml,
  generateStandaloneResponsiveHtml,
  type MobileImageBlock,
  type MobilePageConfig,
} from '../lib/pageCanvasUtils';
import {
  classifyOrientation,
  curateTemplatesForChat,
  extractImageUrlsFromText,
  measureImageDimensions,
  parseChatPromptDirectives,
  type ChatImageAsset,
  type CuratedTemplateCandidate,
} from '../lib/chatTemplateEngine';
import { PageStagePreview } from './PageStagePreview';

const PAGES_STORAGE_KEY = 'gitcdn_studio_pages_v1';
const ACTIVE_PAGE_STORAGE_KEY = 'gitcdn_studio_active_page_v1';
const SYNCED_HASHES_STORAGE_KEY = 'gitcdn_studio_synced_hashes_v1';
const OWNED_SLUGS_STORAGE_KEY = 'gitcdn_studio_owned_slugs_v1';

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

function hashPageHtml(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) {
    h = ((h << 5) + h) ^ text.charCodeAt(i);
  }
  return `${text.length}:${(h >>> 0).toString(36)}`;
}

type ChatMessage =
  | {
      id: string;
      role: 'user';
      promptText: string;
      newlyAddedAssets: ChatImageAsset[];
      totalProjectCount: number;
      createdAt: number;
    }
  | {
      id: string;
      role: 'assistant-templates';
      projectAssetsSnapshot: ChatImageAsset[];
      newlyAddedCount: number;
      promptText: string;
      candidates: CuratedTemplateCandidate[];
      requestedSlug: string | null;
      createdAt: number;
    }
  | {
      id: string;
      role: 'assistant-deployed';
      templateName: string;
      slug: string;
      shortUrl: string;
      portableUrl: string;
      pageId: string;
      uploadedImagesCount: number;
      gitHubSynced: boolean;
      createdAt: number;
    }
  | {
      id: string;
      role: 'assistant-notice';
      tone: 'error' | 'info';
      message: string;
      needsVaultUnlock?: boolean;
      createdAt: number;
    };

interface ChatProjectThread {
  id: string;
  title: string;
  customSlug: string;
  projectAssets: ChatImageAsset[];
  pinnedHeroId: string | null;
  messages: ChatMessage[];
  updatedAt: number;
}

function createEmptyProjectThread(indexNumber: number): ChatProjectThread {
  return {
    id: `chat-proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `Project ${indexNumber}`,
    customSlug: '',
    projectAssets: [],
    pinnedHeroId: null,
    messages: [],
    updatedAt: Date.now(),
  };
}

interface ChatBuilderViewProps {
  isUnlocked: boolean;
  token: string | null;
  owner: string;
  repo: string;
  branch: string;
  repoImages: RepoImageItem[];
  repoLivePages: RepoLivePageEntry[];
  creatorLabel?: string;
  externalHistory: ExternalUploadRecord[];
  onSavedToGitHub: (folder: string) => void;
  onRefreshLivePages?: () => Promise<void>;
  onNavigateVault: () => void;
  onOpenInBuilder: (pageId: string) => void;
}

export const ChatBuilderView: React.FC<ChatBuilderViewProps> = ({
  isUnlocked,
  token,
  owner,
  repo,
  branch,
  repoImages,
  repoLivePages,
  creatorLabel = '',
  externalHistory,
  onSavedToGitHub,
  onRefreshLivePages,
  onNavigateVault,
  onOpenInBuilder,
}) => {
  const [threads, setThreads] = useState<ChatProjectThread[]>(() => [createEmptyProjectThread(1)]);
  const [activeThreadId, setActiveThreadId] = useState<string>(() => '');
  const [pendingComposerAssets, setPendingComposerAssets] = useState<ChatImageAsset[]>([]);
  const [promptInput, setPromptInput] = useState('');
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<'mobile' | 'desktop'>('mobile');
  const [showProjectPool, setShowProjectPool] = useState(true);
  const [deployingKey, setDeployingKey] = useState<string | null>(null);
  const [deployStatusText, setDeployStatusText] = useState<string>('');
  const [copiedUrlId, setCopiedUrlId] = useState<string | null>(null);

  // Full Preview Modal state
  const [expandedCandidate, setExpandedCandidate] = useState<{
    candidate: CuratedTemplateCandidate;
    messageId: string;
    threadId: string;
  } | null>(null);
  const [expandedMode, setExpandedMode] = useState<'mobile' | 'desktop'>('mobile');

  // CDN Picker Modal state
  const [showCdnPicker, setShowCdnPicker] = useState(false);
  const [cdnSearch, setCdnSearch] = useState('');
  const [cdnFolder, setCdnFolder] = useState('all');
  const [cdnSelection, setCdnSelection] = useState<Set<string>>(new Set());

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const createdBlobUrlsRef = useRef<string[]>([]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? threads[0],
    [threads, activeThreadId]
  );

  useEffect(() => {
    if (!activeThreadId && threads[0]) {
      setActiveThreadId(threads[0].id);
    }
  }, [activeThreadId, threads]);

  useEffect(() => {
    return () => {
      createdBlobUrlsRef.current.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // ignore
        }
      });
    };
  }, []);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [activeThread?.messages.length, activeThread?.id, deployingKey]);

  const updateActiveThread = useCallback(
    (updater: (thread: ChatProjectThread) => ChatProjectThread) => {
      setThreads((prev) =>
        prev.map((t) => (t.id === activeThread.id ? { ...updater(t), updatedAt: Date.now() } : t))
      );
    },
    [activeThread?.id]
  );

  const handleStartNewChat = () => {
    const nextNum = threads.length + 1;
    const fresh = createEmptyProjectThread(nextNum);
    setThreads((prev) => [...prev, fresh]);
    setActiveThreadId(fresh.id);
    setPendingComposerAssets([]);
    setPromptInput('');
  };

  const handleDeleteThread = (threadId: string) => {
    if (threads.length <= 1) {
      const fresh = createEmptyProjectThread(1);
      setThreads([fresh]);
      setActiveThreadId(fresh.id);
      setPendingComposerAssets([]);
      setPromptInput('');
      return;
    }
    const remaining = threads.filter((t) => t.id !== threadId);
    setThreads(remaining);
    if (activeThread.id === threadId && remaining[0]) {
      setActiveThreadId(remaining[0].id);
    }
  };

  const takenSlugs = useMemo(() => {
    const set = new Set<string>();
    repoLivePages.forEach((p) => set.add(p.slug.toLowerCase()));
    try {
      const raw = localStorage.getItem(PAGES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedPageRecord[];
        parsed.forEach((p) => {
          if (p.slug) set.add(p.slug.toLowerCase());
        });
      }
    } catch {
      // ignore
    }
    return set;
  }, [repoLivePages]);

  const slugCheck = useMemo(() => {
    const trimmed = activeThread?.customSlug.trim() ?? '';
    if (!trimmed) return { status: 'auto' as const, message: 'Auto-generates unique short link' };
    const clean = normalizeSlugInput(trimmed);
    const fmtErr = validateSlugFormat(clean);
    if (fmtErr) return { status: 'invalid' as const, message: fmtErr };
    if (takenSlugs.has(clean)) {
      return {
        status: 'taken' as const,
        message: `"/${clean}" already exists — pick another name`,
      };
    }
    return { status: 'available' as const, message: `/${clean} is available`, cleanSlug: clean };
  }, [activeThread?.customSlug, takenSlugs]);

  const cdnCatalog = useMemo(() => {
    const ghItems = repoImages.map((img) => ({
      id: `gh:${img.path}`,
      name: img.name,
      folder: img.folder,
      provider: 'github' as const,
      srcUrl: img.cdnUrl,
      fallbackUrl: img.rawUrl,
    }));
    const extItems = externalHistory.map((ext) => ({
      id: `ext:${ext.id}`,
      name: ext.name,
      folder: ext.provider.toUpperCase(),
      provider: ext.provider,
      srcUrl: ext.url,
      fallbackUrl: ext.url,
    }));
    return [...ghItems, ...extItems];
  }, [repoImages, externalHistory]);

  const cdnFolders = useMemo(() => {
    return Array.from(new Set(cdnCatalog.map((c) => c.folder))).sort();
  }, [cdnCatalog]);

  const filteredCdnCatalog = useMemo(() => {
    const q = cdnSearch.trim().toLowerCase();
    return cdnCatalog.filter((item) => {
      if (cdnFolder !== 'all' && item.folder !== cdnFolder) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.folder.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [cdnCatalog, cdnFolder, cdnSearch]);

  const appendImageFiles = useCallback(async (files: File[]) => {
    const imageFiles = files.filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg|avif|bmp)$/i.test(f.name)
    );
    if (imageFiles.length === 0) return;

    setIsMeasuring(true);
    try {
      const prepared = await Promise.all(
        imageFiles.map(async (file, idx) => {
          const blobUrl = URL.createObjectURL(file);
          createdBlobUrlsRef.current.push(blobUrl);
          const dims = await measureImageDimensions(blobUrl);
          const { orientation, aspectRatio } = classifyOrientation(dims.width, dims.height);
          const fallbackName =
            file.name && file.name !== 'image.png'
              ? file.name
              : `pasted-shot-${Date.now().toString(36).slice(-4)}-${idx + 1}.png`;
          return {
            id: `chat-img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            sourceName: fallbackName,
            sourceFolder: 'chat-uploads',
            sourceProvider: 'local' as const,
            srcUrl: blobUrl,
            naturalWidth: dims.width,
            naturalHeight: dims.height,
            aspectRatio,
            orientation,
            file,
          } satisfies ChatImageAsset;
        })
      );
      setPendingComposerAssets((prev) => [...prev, ...prepared]);
    } finally {
      setIsMeasuring(false);
    }
  }, []);

  const appendImageUrls = useCallback(async (urls: string[]) => {
    if (urls.length === 0) return;
    setIsMeasuring(true);
    try {
      const prepared = await Promise.all(
        urls.map(async (url, idx) => {
          const dims = await measureImageDimensions(url);
          const { orientation, aspectRatio } = classifyOrientation(dims.width, dims.height);
          let guessedName = `image-${idx + 1}`;
          try {
            const pathPart = new URL(url).pathname.split('/').pop();
            if (pathPart) guessedName = decodeURIComponent(pathPart);
          } catch {
            // ignore
          }
          const provider: ChatImageAsset['sourceProvider'] =
            url.includes('jsdelivr') || url.includes('githubusercontent')
              ? 'github'
              : url.includes('imgbb') || url.includes('ibb.co')
                ? 'imgbb'
                : url.includes('imagekit')
                  ? 'imagekit'
                  : url.includes('cloudinary')
                    ? 'cloudinary'
                    : 'local';
          return {
            id: `chat-url-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            sourceName: guessedName,
            sourceFolder: 'pasted-url',
            sourceProvider: provider,
            srcUrl: url,
            naturalWidth: dims.width,
            naturalHeight: dims.height,
            aspectRatio,
            orientation,
          } satisfies ChatImageAsset;
        })
      );
      setPendingComposerAssets((prev) => {
        const existingUrls = new Set(prev.map((a) => a.srcUrl));
        return [...prev, ...prepared.filter((p) => !existingUrls.has(p.srcUrl))];
      });
    } finally {
      setIsMeasuring(false);
    }
  }, []);

  const handlePasteEvent = useCallback(
    (e: React.ClipboardEvent) => {
      const files: File[] = [];
      if (e.clipboardData?.files && e.clipboardData.files.length > 0) {
        for (let i = 0; i < e.clipboardData.files.length; i++) {
          const f = e.clipboardData.files[i];
          if (f && f.type.startsWith('image/')) files.push(f);
        }
      } else if (e.clipboardData?.items) {
        for (let i = 0; i < e.clipboardData.items.length; i++) {
          const item = e.clipboardData.items[i];
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            const f = item.getAsFile();
            if (f) files.push(f);
          }
        }
      }

      if (files.length > 0) {
        e.preventDefault();
        void appendImageFiles(files);
        return;
      }

      const text = e.clipboardData?.getData('text/plain') || '';
      if (text && /https?:\/\//i.test(text)) {
        const { urls, remainingText } = extractImageUrlsFromText(text);
        if (urls.length > 0) {
          e.preventDefault();
          void appendImageUrls(urls);
          if (remainingText) {
            setPromptInput((prev) => (prev ? `${prev} ${remainingText}` : remainingText));
          }
        }
      }
    },
    [appendImageFiles, appendImageUrls]
  );

  const handleDropFiles = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDraggingOver(false);
      const dropped = Array.from(e.dataTransfer.files || []);
      if (dropped.length > 0) {
        void appendImageFiles(dropped);
      }
    },
    [appendImageFiles]
  );

  const handleConfirmCdnPick = async () => {
    if (cdnSelection.size === 0) {
      setShowCdnPicker(false);
      return;
    }
    const chosen = cdnCatalog.filter((c) => cdnSelection.has(c.id));
    setShowCdnPicker(false);
    setCdnSelection(new Set());
    setIsMeasuring(true);
    try {
      const assets = await Promise.all(
        chosen.map(async (item) => {
          const dims = await measureImageDimensions(item.srcUrl, item.fallbackUrl);
          const { orientation, aspectRatio } = classifyOrientation(dims.width, dims.height);
          return {
            id: `chat-cdn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            sourceName: item.name,
            sourceFolder: item.folder,
            sourceProvider: item.provider,
            srcUrl: item.srcUrl,
            fallbackUrl: item.fallbackUrl,
            naturalWidth: dims.width,
            naturalHeight: dims.height,
            aspectRatio,
            orientation,
          } satisfies ChatImageAsset;
        })
      );
      setPendingComposerAssets((prev) => [...prev, ...assets]);
    } finally {
      setIsMeasuring(false);
    }
  };

  const handleLoadQuickCdnSample = async () => {
    if (cdnCatalog.length === 0) return;
    const sample = cdnCatalog.slice(0, 7);
    setIsMeasuring(true);
    try {
      const assets = await Promise.all(
        sample.map(async (item) => {
          const dims = await measureImageDimensions(item.srcUrl, item.fallbackUrl);
          const { orientation, aspectRatio } = classifyOrientation(dims.width, dims.height);
          return {
            id: `chat-sample-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            sourceName: item.name,
            sourceFolder: item.folder,
            sourceProvider: item.provider,
            srcUrl: item.srcUrl,
            fallbackUrl: item.fallbackUrl,
            naturalWidth: dims.width,
            naturalHeight: dims.height,
            aspectRatio,
            orientation,
          } satisfies ChatImageAsset;
        })
      );
      setPendingComposerAssets((prev) => [...prev, ...assets]);
    } finally {
      setIsMeasuring(false);
    }
  };

  const handleSendMessage = async () => {
    let newlyAdded = [...pendingComposerAssets];
    let cleanPrompt = promptInput.trim();

    if (/https?:\/\//i.test(cleanPrompt)) {
      const extracted = extractImageUrlsFromText(cleanPrompt);
      if (extracted.urls.length > 0) {
        setIsMeasuring(true);
        try {
          const added = await Promise.all(
            extracted.urls.map(async (url, idx) => {
              const dims = await measureImageDimensions(url);
              const { orientation, aspectRatio } = classifyOrientation(dims.width, dims.height);
              return {
                id: `chat-txturl-${Date.now()}-${idx}`,
                sourceName: `url-image-${idx + 1}`,
                sourceFolder: 'pasted-url',
                sourceProvider: 'local' as const,
                srcUrl: url,
                naturalWidth: dims.width,
                naturalHeight: dims.height,
                aspectRatio,
                orientation,
              } satisfies ChatImageAsset;
            })
          );
          newlyAdded = [...newlyAdded, ...added];
        } finally {
          setIsMeasuring(false);
        }
        cleanPrompt = extracted.remainingText;
      }
    }

    // Combine earlier images in THIS chat thread + newly added images = ONE unified project!
    const existingSrcUrls = new Set(activeThread.projectAssets.map((a) => a.srcUrl));
    const uniqueNew = newlyAdded.filter((a) => !existingSrcUrls.has(a.srcUrl));
    const combinedProjectAssets = [...activeThread.projectAssets, ...uniqueNew];

    if (combinedProjectAssets.length === 0) {
      updateActiveThread((t) => ({
        ...t,
        messages: [
          ...t.messages,
          {
            id: `notice-${Date.now()}`,
            role: 'assistant-notice',
            tone: 'info',
            message:
              'Pehle images upload karein, drag-drop karein, CDN se pick karein, ya Ctrl+V se copy-paste karein. Ek chat ke andar jitni bhi images aap add karte rahenge wo sab ek hi project me combine hongi (new project ke liye + New Chat dabayein).',
            createdAt: Date.now(),
          },
        ],
      }));
      return;
    }

    const directives = parseChatPromptDirectives(cleanPrompt);
    const candidates = curateTemplatesForChat(
      combinedProjectAssets,
      cleanPrompt,
      activeThread.pinnedHeroId
    );

    const nextTitle =
      directives.customTitle ||
      (activeThread.messages.length === 0 && cleanPrompt
        ? cleanPrompt.slice(0, 26)
        : activeThread.title);

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      promptText: cleanPrompt,
      newlyAddedAssets: uniqueNew,
      totalProjectCount: combinedProjectAssets.length,
      createdAt: Date.now(),
    };

    const replyMsg: ChatMessage = {
      id: `tpl-${Date.now() + 1}`,
      role: 'assistant-templates',
      projectAssetsSnapshot: combinedProjectAssets,
      newlyAddedCount: uniqueNew.length,
      promptText: cleanPrompt,
      candidates,
      requestedSlug:
        directives.requestedSlug ||
        (activeThread.customSlug.trim() ? normalizeSlugInput(activeThread.customSlug) : null),
      createdAt: Date.now() + 1,
    };

    updateActiveThread((t) => ({
      ...t,
      title: nextTitle,
      projectAssets: combinedProjectAssets,
      messages: [...t.messages, userMsg, replyMsg],
    }));

    setPendingComposerAssets([]);
    setPromptInput('');
  };

  const handleRegenerateCurrentProject = () => {
    if (activeThread.projectAssets.length === 0) return;
    const candidates = curateTemplatesForChat(
      activeThread.projectAssets,
      '',
      activeThread.pinnedHeroId
    );
    const replyMsg: ChatMessage = {
      id: `tpl-regen-${Date.now()}`,
      role: 'assistant-templates',
      projectAssetsSnapshot: activeThread.projectAssets,
      newlyAddedCount: 0,
      promptText: 'Refreshed from updated project image pool',
      candidates,
      requestedSlug: activeThread.customSlug.trim()
        ? normalizeSlugInput(activeThread.customSlug)
        : null,
      createdAt: Date.now(),
    };
    updateActiveThread((t) => ({
      ...t,
      messages: [...t.messages, replyMsg],
    }));
  };

  const handleRemoveProjectAsset = (assetId: string) => {
    updateActiveThread((t) => ({
      ...t,
      projectAssets: t.projectAssets.filter((a) => a.id !== assetId),
      pinnedHeroId: t.pinnedHeroId === assetId ? null : t.pinnedHeroId,
    }));
  };

  const handleSelectAndDeploy = async (
    candidate: CuratedTemplateCandidate,
    messageAssets: ChatImageAsset[],
    msgRequestedSlug: string | null,
    keyId: string,
    targetThreadId: string
  ) => {
    if (deployingKey) return;

    const targetThread = threads.find((t) => t.id === targetThreadId) ?? activeThread;

    let finalSlug = '';
    const userDesired = targetThread.customSlug.trim()
      ? normalizeSlugInput(targetThread.customSlug)
      : msgRequestedSlug;

    if (userDesired) {
      const fmtErr = validateSlugFormat(userDesired);
      if (fmtErr) {
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThread.id
              ? {
                  ...t,
                  messages: [
                    ...t.messages,
                    {
                      id: `err-${Date.now()}`,
                      role: 'assistant-notice',
                      tone: 'error',
                      message: `Invalid slug "${userDesired}": ${fmtErr}`,
                      createdAt: Date.now(),
                    },
                  ],
                }
              : t
          )
        );
        return;
      }
      let isTakenRemotely = false;
      try {
        const chk = await fetch(`/api/live-links/check?slug=${encodeURIComponent(userDesired)}`, {
          cache: 'no-store',
        });
        if (chk.ok && (chk.headers.get('content-type') || '').includes('application/json')) {
          const j = (await chk.json()) as { exists?: boolean };
          if (j.exists) isTakenRemotely = true;
        }
      } catch {
        // ignore if server endpoint unavailable
      }
      if (takenSlugs.has(userDesired) || isTakenRemotely) {
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThread.id
              ? {
                  ...t,
                  messages: [
                    ...t.messages,
                    {
                      id: `dup-${Date.now()}`,
                      role: 'assistant-notice',
                      tone: 'error',
                      message: `"/${userDesired}" pehle se use ho raha hai (duplicate slug). Top bar me koi naya slug daalein ya box khaali chhodein auto-unique URL ke liye.`,
                      createdAt: Date.now(),
                    },
                  ],
                }
              : t
          )
        );
        return;
      }
      finalSlug = userDesired;
    } else {
      finalSlug = generateUniqueRandomSlug(takenSlugs);
    }

    const localAssets = messageAssets.filter(
      (a) => a.file && (a.srcUrl.startsWith('blob:') || a.srcUrl.startsWith('data:'))
    );

    if (localAssets.length > 0 && (!isUnlocked || !token || !owner || !repo)) {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThread.id
            ? {
                ...t,
                messages: [
                  ...t.messages,
                  {
                    id: `vault-req-${Date.now()}`,
                    role: 'assistant-notice',
                    tone: 'error',
                    message: `${localAssets.length} pasted/local image(s) ko permanent live URL par host karne ke liye pehle Token Vault unlock/connect karein — phir dubara "Select & Deploy Live" click karein (aapke saare project images yahin safe hain).`,
                    needsVaultUnlock: true,
                    createdAt: Date.now(),
                  },
                ],
              }
            : t
        )
      );
      return;
    }

    setDeployingKey(keyId);
    setDeployStatusText(
      localAssets.length > 0
        ? `Uploading ${localAssets.length} image(s) to GitHub CDN...`
        : 'Preparing responsive flagship HTML...'
    );

    try {
      const urlMap = new Map<string, { cdnUrl: string; rawUrl: string }>();
      const uploadFolder = `hostingImages/chat-pages/${finalSlug}`;

      for (let i = 0; i < localAssets.length; i++) {
        const asset = localAssets[i];
        if (!asset.file || !token) continue;
        setDeployStatusText(
          `Uploading ${i + 1}/${localAssets.length} (${asset.sourceName}) to CDN...`
        );
        const processed = await processImageForUpload(asset.file, {
          mode: 'optimize-webp',
          quality: 0.9,
        });
        const stem = sanitizeFileStem(asset.sourceName.replace(/\.[^.]+$/, '')) || `img-${i + 1}`;
        const fullPath = `${uploadFolder}/${stem}-${i + 1}.${processed.extension}`;
        const uploaded = await uploadImageToGitHub({
          token,
          owner,
          repo,
          branch: branch || 'main',
          fullPath,
          base64Content: processed.base64,
          commitMessage: `Chat Builder upload ${fullPath}`,
        });
        urlMap.set(asset.srcUrl, { cdnUrl: uploaded.cdnUrl, rawUrl: uploaded.rawUrl });
      }

      const remapBlock = (blk: MobileImageBlock): MobileImageBlock => {
        const remappedMain = urlMap.get(blk.srcUrl);
        return {
          ...blk,
          crop: { ...blk.crop },
          srcUrl: remappedMain ? remappedMain.cdnUrl : blk.srcUrl,
          fallbackUrl: remappedMain ? remappedMain.rawUrl : blk.fallbackUrl,
          sourceProvider: remappedMain ? 'github' : blk.sourceProvider,
          carouselSlides: blk.carouselSlides?.map((s) => {
            const remappedSlide = urlMap.get(s.srcUrl);
            return {
              ...s,
              srcUrl: remappedSlide ? remappedSlide.cdnUrl : s.srcUrl,
              fallbackUrl: remappedSlide ? remappedSlide.rawUrl : s.fallbackUrl,
              sourceProvider: remappedSlide ? 'github' : s.sourceProvider,
            };
          }),
        };
      };

      const finalMobileBlocks = candidate.mobileBlocks.map(remapBlock);
      const finalDesktopBlocks = candidate.desktopBlocks.map(remapBlock);

      setDeployStatusText(`Deploying /${finalSlug} live...`);

      const standaloneHtml = generateStandaloneResponsiveHtml({
        mobileBlocks: finalMobileBlocks,
        mobileConfig: candidate.mobileConfig,
        desktopBlocks: finalDesktopBlocks,
        desktopConfig: candidate.desktopConfig,
      });

      const innerHtml = generateResponsivePageHtml({
        mobileBlocks: finalMobileBlocks,
        mobileConfig: candidate.mobileConfig,
        desktopBlocks: finalDesktopBlocks,
        desktopConfig: candidate.desktopConfig,
      });

      const ghRefString = owner && repo ? `${owner}/${repo}/${branch || 'main'}` : '';
      const ghFilePath = `live-page/${finalSlug}/index.html`;
      const resolvedOwnerLabel = (creatorLabel || owner || 'Chat Studio').trim();
      const pageTitle = candidate.mobileConfig.headerTitle || `${candidate.template.name}`;

      try {
        await fetch(`/api/live-page/${encodeURIComponent(finalSlug)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            innerHtml,
            pageBg: candidate.mobileConfig.pageBg,
            deviceWidth: candidate.mobileConfig.deviceWidth,
            count: finalMobileBlocks.length + finalDesktopBlocks.length,
            title: pageTitle,
            ownerLabel: resolvedOwnerLabel,
            ghRef: ghRefString,
            ghPath: ghFilePath,
          }),
        });
      } catch {
        // Express optional when deployed statically
      }

      let gitHubSynced = false;
      if (isUnlocked && token && owner && repo) {
        await uploadTextFileToGitHub({
          token,
          owner,
          repo,
          branch: branch || 'main',
          fullPath: ghFilePath,
          contentText: standaloneHtml,
          commitMessage: `Chat Builder deploy "${pageTitle}" to /${finalSlug}`,
        });

        await upsertLiveRegistryInGitHub({
          token,
          owner,
          repo,
          branch: branch || 'main',
          entry: {
            slug: finalSlug,
            name: pageTitle,
            ownerLabel: resolvedOwnerLabel,
            path: ghFilePath,
            updatedAt: Date.now(),
          },
        }).catch(() => undefined);

        gitHubSynced = true;
      }

      const newPageId = `page-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newRecord: SavedPageRecord = {
        id: newPageId,
        name: pageTitle,
        slug: finalSlug,
        ownerLabel: resolvedOwnerLabel,
        mobileBlocks: finalMobileBlocks,
        mobileConfig: candidate.mobileConfig,
        desktopBlocks: finalDesktopBlocks,
        desktopConfig: candidate.desktopConfig,
        desktopAutoSync: false,
        updatedAt: Date.now(),
      };

      try {
        const rawPages = localStorage.getItem(PAGES_STORAGE_KEY);
        const existingPages: SavedPageRecord[] = rawPages ? JSON.parse(rawPages) : [];
        const updatedPages = [newRecord, ...(Array.isArray(existingPages) ? existingPages : [])];
        localStorage.setItem(PAGES_STORAGE_KEY, JSON.stringify(updatedPages));
        localStorage.setItem(ACTIVE_PAGE_STORAGE_KEY, newPageId);

        const rawHashes = localStorage.getItem(SYNCED_HASHES_STORAGE_KEY);
        const hashes: Record<string, string> = rawHashes ? JSON.parse(rawHashes) : {};
        hashes[newPageId] = hashPageHtml(standaloneHtml);
        localStorage.setItem(SYNCED_HASHES_STORAGE_KEY, JSON.stringify(hashes));

        const rawOwned = localStorage.getItem(OWNED_SLUGS_STORAGE_KEY);
        const owned: Record<string, string> = rawOwned ? JSON.parse(rawOwned) : {};
        owned[newPageId] = finalSlug;
        localStorage.setItem(OWNED_SLUGS_STORAGE_KEY, JSON.stringify(owned));
      } catch {
        // ignore storage quota errors
      }

      if (localAssets.length > 0 && isUnlocked) {
        onSavedToGitHub(uploadFolder);
      }
      if (gitHubSynced && onRefreshLivePages) {
        void onRefreshLivePages();
      }

      const shortUrl = buildShortLiveUrl(finalSlug);
      const portableUrl =
        owner && repo ? buildPortableLiveUrl(finalSlug, { owner, repo, branch: branch || 'main' }) : shortUrl;

      setExpandedCandidate(null);

      // Update project assets with hosted CDN URLs so future edits don't re-upload the same blobs!
      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== targetThread.id) return t;
          const promotedAssets = t.projectAssets.map((a) => {
            const mapped = urlMap.get(a.srcUrl);
            if (!mapped) return a;
            return {
              ...a,
              srcUrl: mapped.cdnUrl,
              fallbackUrl: mapped.rawUrl,
              sourceProvider: 'github' as const,
              file: undefined,
            };
          });
          return {
            ...t,
            customSlug: '',
            projectAssets: promotedAssets,
            messages: [
              ...t.messages,
              {
                id: `dep-${Date.now()}`,
                role: 'assistant-deployed',
                templateName: candidate.template.name,
                slug: finalSlug,
                shortUrl,
                portableUrl,
                pageId: newPageId,
                uploadedImagesCount: localAssets.length,
                gitHubSynced,
                createdAt: Date.now(),
              },
            ],
          };
        })
      );
    } catch (err) {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThread.id
            ? {
                ...t,
                messages: [
                  ...t.messages,
                  {
                    id: `dep-err-${Date.now()}`,
                    role: 'assistant-notice',
                    tone: 'error',
                    message:
                      err instanceof Error ? err.message : 'Deployment failed. Please try again.',
                    createdAt: Date.now(),
                  },
                ],
              }
            : t
        )
      );
    } finally {
      setDeployingKey(null);
      setDeployStatusText('');
    }
  };

  const handleCopyUrl = async (url: string, key: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedUrlId(key);
    setTimeout(() => setCopiedUrlId(null), 1800);
  };

  const pendingCounts = useMemo(() => {
    let landscape = 0;
    let portrait = 0;
    let square = 0;
    pendingComposerAssets.forEach((a) => {
      if (a.orientation === 'landscape') landscape++;
      else if (a.orientation === 'portrait') portrait++;
      else square++;
    });
    return { landscape, portrait, square };
  }, [pendingComposerAssets]);

  if (!activeThread) return null;

  return (
    <div
      onPaste={handlePasteEvent}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingOver(false);
      }}
      onDrop={handleDropFiles}
      className="relative flex h-full flex-col overflow-hidden bg-slate-50 dark:bg-slate-950"
    >
      {/* Drag Drop Overlay */}
      {isDraggingOver && (
        <div
          onDragLeave={() => setIsDraggingOver(false)}
          className="absolute inset-0 z-40 m-2 flex items-center justify-center rounded-2xl border-2 border-dashed border-blue-500 bg-blue-600/15 backdrop-blur-xs"
        >
          <div className="rounded-2xl bg-white px-6 py-4 text-center shadow-xl dark:bg-slate-900">
            <UploadCloud className="mx-auto h-8 w-8 text-blue-600" />
            <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              Drop images into {activeThread.title}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Added to this chat project automatically
            </p>
          </div>
        </div>
      )}

      {/* Top Project Chat Switcher + Subdomain Slug Bar */}
      <div className="shrink-0 border-b border-slate-200 bg-white px-4 py-2 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5">
          {/* Chat Thread Tabs (Each Chat = Separate Unified Project) */}
          <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
            {threads.map((t) => {
              const isCurrent = t.id === activeThread.id;
              return (
                <div
                  key={t.id}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    isCurrent
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-blue-600 dark:bg-blue-600'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveThreadId(t.id)}
                    className="flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span className="max-w-28 truncate">{t.title}</span>
                    <span
                      className={`font-mono text-[10px] ${
                        isCurrent ? 'text-slate-300 dark:text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      ({t.projectAssets.length})
                    </span>
                  </button>
                  {threads.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteThread(t.id);
                      }}
                      aria-label={`Close ${t.title}`}
                      className="ml-0.5 rounded p-0.5 opacity-70 hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={handleStartNewChat}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-dashed border-blue-400 bg-blue-50/70 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              New Chat
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Custom Slug Input for This Chat */}
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800">
              <Globe className="mr-1.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="text-xs text-slate-400 select-none">/</span>
              <input
                type="text"
                value={activeThread.customSlug}
                onChange={(e) =>
                  updateActiveThread((t) => ({
                    ...t,
                    customSlug: normalizeSlugInput(e.target.value),
                  }))
                }
                placeholder="auto-slug (e.g. aman)"
                className="w-32 bg-transparent pl-0.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
              />
              {slugCheck.status === 'available' && (
                <span className="ml-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  OK
                </span>
              )}
              {slugCheck.status === 'taken' && (
                <span
                  className="ml-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400"
                  title={slugCheck.message}
                >
                  Taken
                </span>
              )}
            </div>

            {!isUnlocked && (
              <button
                type="button"
                onClick={onNavigateVault}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Connect Vault
              </button>
            )}

            {activeThread.messages.length > 0 && (
              <button
                type="button"
                onClick={() => handleDeleteThread(activeThread.id)}
                title="Reset current project chat"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Active Project Unified Asset Bar (Accumulates All Images in This Chat) */}
        {activeThread.projectAssets.length > 0 && (
          <div className="mx-auto mt-2 max-w-6xl rounded-xl border border-slate-200 bg-slate-50/90 px-3 py-2 dark:border-slate-700/80 dark:bg-slate-800/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowProjectPool((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                <Layers className="h-3.5 w-3.5 text-blue-600" />
                <span>
                  {activeThread.title} · Unified Project Pool ({activeThread.projectAssets.length}{' '}
                  images)
                </span>
                {showProjectPool ? (
                  <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                )}
              </button>

              <div className="flex items-center gap-2">
                <span className="hidden text-[11px] text-slate-500 sm:inline dark:text-slate-400">
                  Click ★ to pin any Hero · All images stay together in this chat
                </span>
                <button
                  type="button"
                  onClick={handleRegenerateCurrentProject}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <RefreshCw className="h-3 w-3" />
                  Refresh Designs
                </button>
              </div>
            </div>

            {showProjectPool && (
              <div className="no-scrollbar mt-2 flex items-center gap-2 overflow-x-auto pb-0.5">
                {activeThread.projectAssets.map((asset) => {
                  const isPinned = activeThread.pinnedHeroId === asset.id;
                  return (
                    <div
                      key={asset.id}
                      className={`group relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border bg-white dark:bg-slate-900 ${
                        isPinned
                          ? 'border-amber-500 ring-2 ring-amber-400/50'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                      title={`${asset.sourceName} (${asset.naturalWidth}×${asset.naturalHeight} · ${asset.orientation})`}
                    >
                      <img
                        src={asset.srcUrl}
                        alt={asset.sourceName}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveThread((t) => ({
                            ...t,
                            pinnedHeroId: t.pinnedHeroId === asset.id ? null : asset.id,
                          }))
                        }
                        title={isPinned ? 'Unpin Hero' : 'Pin as Primary Hero'}
                        className={`absolute top-0.5 left-0.5 flex h-4 w-4 items-center justify-center rounded-full text-[9px] ${
                          isPinned
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-950/65 text-slate-200 opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        <Star className="h-2.5 w-2.5 fill-current" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveProjectAsset(asset.id)}
                        title="Remove from project"
                        className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-slate-950/75 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-rose-600"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                      <span className="absolute right-0.5 bottom-0.5 rounded bg-slate-950/75 px-1 py-0.5 text-[8px] font-medium text-white">
                        {asset.orientation === 'landscape'
                          ? 'Wide'
                          : asset.orientation === 'portrait'
                            ? 'Tall'
                            : '1:1'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Chat Message Stream */}
      <div ref={chatScrollRef} className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-6">
          {activeThread.messages.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-xl space-y-2">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                    {activeThread.title}: Add Unlimited Images or Paste (Ctrl+V)
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Is chat me aap jitni bhi images (ek baar me ya baad me aur images add karke) bhejenge,{' '}
                    <span className="font-semibold text-slate-900 dark:text-white">
                      wo sab milkar ek hi Project banati hain
                    </span>
                    . Har turn par aapki saari images ko use karke 8 high-level flagship designs (Vogue Ivory, Obsidian Noir, Swiss Bento, Kinetic Runway, Polaroid Collage, Storefront Drop, Couture Rose, Royal Emerald) taiyar milenge!
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 dark:bg-slate-800">
                      <ClipboardPaste className="h-3.5 w-3.5 text-blue-600" />
                      Ctrl+V Screenshots or URLs
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 dark:bg-slate-800">
                      <Layers className="h-3.5 w-3.5 text-blue-600" />
                      1 Chat = 1 Unified Project
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 dark:bg-slate-800">
                      <Rocket className="h-3.5 w-3.5 text-blue-600" />
                      Click Select → Live Subdomain URL
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    <ImagePlus className="h-4 w-4" />
                    Upload Images
                  </button>
                  {cdnCatalog.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowCdnPicker(true)}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <FolderOpen className="h-4 w-4" />
                        Pick from CDN ({cdnCatalog.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleLoadQuickCdnSample()}
                        className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                      >
                        <Sparkles className="h-4 w-4" />
                        Load 7 Sample Images
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeThread.messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-3xl rounded-2xl rounded-br-xs bg-slate-900 px-4 py-3 text-white shadow-xs dark:bg-blue-600">
                    {msg.promptText && (
                      <p className="mb-1.5 text-sm whitespace-pre-wrap">{msg.promptText}</p>
                    )}
                    <div className="text-[11px] text-slate-300 dark:text-blue-100">
                      {msg.newlyAddedAssets.length > 0
                        ? `+${msg.newlyAddedAssets.length} new image(s) added · Project total: ${msg.totalProjectCount} image(s)`
                        : `Updated layout prompt across all ${msg.totalProjectCount} project image(s)`}
                    </div>
                    {msg.newlyAddedAssets.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {msg.newlyAddedAssets.map((asset) => (
                          <div
                            key={asset.id}
                            className="relative h-14 w-14 overflow-hidden rounded-lg border border-white/20 bg-slate-800"
                            title={`${asset.sourceName} (${asset.naturalWidth}×${asset.naturalHeight})`}
                          >
                            <img
                              src={asset.srcUrl}
                              alt={asset.sourceName}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute right-0.5 bottom-0.5 rounded bg-slate-950/80 px-1 py-0.5 text-[8px] font-medium text-white">
                              {asset.orientation === 'landscape'
                                ? 'Wide'
                                : asset.orientation === 'portrait'
                                  ? 'Tall'
                                  : '1:1'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            if (msg.role === 'assistant-notice') {
              return (
                <div key={msg.id} className="flex justify-start">
                  <div
                    className={`max-w-2xl rounded-2xl border px-4 py-3 text-sm ${
                      msg.tone === 'error'
                        ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200'
                        : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    <p>{msg.message}</p>
                    {msg.needsVaultUnlock && (
                      <button
                        type="button"
                        onClick={onNavigateVault}
                        className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Open Token Vault
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            if (msg.role === 'assistant-deployed') {
              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="w-full max-w-2xl rounded-2xl rounded-bl-xs border border-emerald-200 bg-emerald-50/80 p-4 shadow-xs dark:border-emerald-800/60 dark:bg-emerald-950/40">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div>
                          <div className="text-sm font-bold text-emerald-950 dark:text-emerald-100">
                            Live Deployed: {msg.templateName}
                          </div>
                          <div className="text-xs text-emerald-800/80 dark:text-emerald-300">
                            Slug <span className="font-mono font-semibold">/{msg.slug}</span>
                            {msg.uploadedImagesCount > 0 &&
                              ` · ${msg.uploadedImagesCount} image(s) hosted to CDN`}
                            {msg.gitHubSynced
                              ? ' · Saved to GitHub Live Registry'
                              : ' · Active in Local Live Room'}
                          </div>
                        </div>

                        <div className="space-y-2 rounded-xl border border-emerald-200 bg-white p-3 dark:border-emerald-800/60 dark:bg-slate-900">
                          <div>
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              Live Subdomain / Short URL
                            </div>
                            <div className="mt-0.5 flex items-center justify-between gap-2">
                              <a
                                href={msg.shortUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="truncate font-mono text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                              >
                                {msg.shortUrl}
                              </a>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleCopyUrl(msg.shortUrl, `${msg.id}-short`)}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                >
                                  {copiedUrlId === `${msg.id}-short` ? (
                                    <>
                                      <Check className="h-3 w-3 text-emerald-600" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" />
                                      Copy
                                    </>
                                  )}
                                </button>
                                <a
                                  href={msg.shortUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
                                >
                                  Open Live
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              </div>
                            </div>
                          </div>

                          {msg.portableUrl !== msg.shortUrl && (
                            <div className="border-t border-slate-100 pt-2 dark:border-slate-800">
                              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                Cross-Device Share URL (with GitHub Sync Ref)
                              </div>
                              <div className="mt-0.5 flex items-center justify-between gap-2">
                                <a
                                  href={msg.portableUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="truncate font-mono text-[11px] text-slate-600 hover:text-blue-600 dark:text-slate-400"
                                >
                                  {msg.portableUrl}
                                </a>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopyUrl(msg.portableUrl, `${msg.id}-port`)
                                  }
                                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                >
                                  {copiedUrlId === `${msg.id}-port` ? (
                                    <>
                                      <Check className="h-3 w-3 text-emerald-600" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" />
                                      Copy
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenInBuilder(msg.pageId)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-200"
                          >
                            <PenSquare className="h-3.5 w-3.5" />
                            Edit in Page Builder
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            // assistant-templates bubble
            const wideCount = msg.projectAssetsSnapshot.filter(
              (a) => a.orientation === 'landscape'
            ).length;
            const tallCount = msg.projectAssetsSnapshot.filter(
              (a) => a.orientation === 'portrait'
            ).length;
            const sqCount = msg.projectAssetsSnapshot.filter(
              (a) => a.orientation === 'square'
            ).length;

            return (
              <div key={msg.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="space-y-0.5">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {msg.candidates.length} Flagship High-Level Designs · All{' '}
                      {msg.projectAssetsSnapshot.length} Project Image(s) Fitted
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Pool: {wideCount} Wide · {tallCount} Portrait · {sqCount} Square — each card
                      is scrollable & responsive across Mobile and Desktop.
                    </div>
                  </div>

                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setPreviewViewport('mobile')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        previewViewport === 'mobile'
                          ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      Mobile
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewViewport('desktop')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        previewViewport === 'desktop'
                          ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                      }`}
                    >
                      <Monitor className="h-3.5 w-3.5" />
                      Desktop Auto
                    </button>
                  </div>
                </div>

                {/* Flagship Gallery Grid */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {msg.candidates.map((cand) => {
                    const cardKey = `${msg.id}:${cand.template.id}`;
                    const isDeployingThis = deployingKey === cardKey;
                    const blocks =
                      previewViewport === 'mobile' ? cand.mobileBlocks : cand.desktopBlocks;
                    const cfg =
                      previewViewport === 'mobile' ? cand.mobileConfig : cand.desktopConfig;

                    return (
                      <div
                        key={cardKey}
                        className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                      >
                        {/* Live Scaled Interactive Preview */}
                        <div className="relative flex items-start justify-center border-b border-slate-100 bg-slate-100/80 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                          <div className="overflow-hidden rounded-xl border border-slate-200/80 shadow-sm dark:border-slate-700">
                            <PageStagePreview
                              blocks={blocks}
                              config={cfg}
                              targetWidthPx={previewViewport === 'mobile' ? 232 : 280}
                              maxViewportHeightPx={365}
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setExpandedCandidate({
                                candidate: cand,
                                messageId: msg.id,
                                threadId: activeThread.id,
                              });
                              setExpandedMode(previewViewport);
                            }}
                            title="Expand Mobile & Desktop Full Preview"
                            className="absolute top-2.5 right-2.5 rounded-lg border border-slate-200 bg-white/95 p-1.5 text-slate-600 shadow-xs hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-300"
                          >
                            <Maximize2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-1.5">
                                <span
                                  style={{ backgroundColor: cand.themeBg }}
                                  className="h-3 w-3 shrink-0 rounded-full border border-slate-300 dark:border-slate-600"
                                  title={`Canvas theme ${cand.themeBg}`}
                                />
                                <h3 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                                  {cand.template.name}
                                </h3>
                              </div>
                              <span className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                                {cand.accentLabel}
                              </span>
                            </div>
                            <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                              {cand.fitSummary}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={Boolean(deployingKey)}
                            onClick={() =>
                              void handleSelectAndDeploy(
                                cand,
                                msg.projectAssetsSnapshot,
                                msg.requestedSlug,
                                cardKey,
                                activeThread.id
                              )
                            }
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
                          >
                            {isDeployingThis ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                <span className="truncate">{deployStatusText || 'Deploying...'}</span>
                              </>
                            ) : (
                              <>
                                <Rocket className="h-3.5 w-3.5" />
                                <span>Select & Deploy Live</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Multi-Modal Composer */}
      <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-6xl space-y-2.5">
          {(pendingComposerAssets.length > 0 || isMeasuring) && (
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/60">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  +{pendingComposerAssets.length} new image(s) queued to add to {activeThread.title}
                  {pendingComposerAssets.length > 0 &&
                    ` (${pendingCounts.landscape} Wide · ${pendingCounts.portrait} Tall · ${pendingCounts.square} Sq)`}
                  {isMeasuring && ' · Measuring...'}
                </span>
                {pendingComposerAssets.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPendingComposerAssets([])}
                    className="text-[11px] font-medium text-rose-600 hover:underline dark:text-rose-400"
                  >
                    Clear Queue
                  </button>
                )}
              </div>
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                {pendingComposerAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className="group relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
                    title={`${asset.sourceName} (${asset.naturalWidth}×${asset.naturalHeight})`}
                  >
                    <img
                      src={asset.srcUrl}
                      alt={asset.sourceName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-0.5 left-0.5 rounded bg-slate-950/75 px-1 py-0.5 text-[8px] font-medium text-white">
                      {asset.orientation === 'landscape'
                        ? 'Wide'
                        : asset.orientation === 'portrait'
                          ? 'Tall'
                          : '1:1'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingComposerAssets((prev) =>
                          prev.filter((item) => item.id !== asset.id)
                        )
                      }
                      aria-label={`Remove ${asset.sourceName}`}
                      className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-slate-950/80 text-white hover:bg-rose-600"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                if (files.length > 0) void appendImageFiles(files);
                e.target.value = '';
              }}
            />

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Upload unlimited images into this chat project"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ImagePlus className="h-4 w-4 text-blue-600" />
                <span className="whitespace-nowrap">Add Images</span>
              </button>
              {cdnCatalog.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowCdnPicker(true)}
                  title="Pick images from uploaded CDN library"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <FolderOpen className="h-4 w-4 text-slate-500" />
                  <span className="whitespace-nowrap">CDN</span>
                </button>
              )}
            </div>

            <div className="relative flex-1">
              <textarea
                rows={1}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSendMessage();
                  }
                }}
                placeholder={
                  activeThread.projectAssets.length > 0
                    ? `Add more images or paste URLs into ${activeThread.title}, or write e.g. "dark noir, title: Eid Drop"`
                    : 'Paste images (Ctrl+V) or URLs, drop unlimited files, or type style e.g. "title: Festive Edit, slug: diwali"'
                }
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
              />
            </div>

            <button
              type="button"
              disabled={isMeasuring}
              onClick={() => void handleSendMessage()}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Send className="h-4 w-4" />
              <span className="whitespace-nowrap">
                {activeThread.projectAssets.length > 0 && pendingComposerAssets.length === 0
                  ? 'Update Designs'
                  : 'Build Flagship'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Expanded Full Preview Modal */}
      {expandedCandidate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={() => setExpandedCandidate(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {expandedCandidate.candidate.template.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {expandedCandidate.candidate.fitSummary}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setExpandedMode('mobile')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                      expandedMode === 'mobile'
                        ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-500'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Mobile (390px)
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedMode('desktop')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                      expandedMode === 'desktop'
                        ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-500'
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    Desktop (1280px)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedCandidate(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-100 p-6 dark:bg-slate-950">
              <div className="overflow-hidden rounded-2xl border border-slate-300 shadow-xl dark:border-slate-700">
                <PageStagePreview
                  blocks={
                    expandedMode === 'mobile'
                      ? expandedCandidate.candidate.mobileBlocks
                      : expandedCandidate.candidate.desktopBlocks
                  }
                  config={
                    expandedMode === 'mobile'
                      ? expandedCandidate.candidate.mobileConfig
                      : expandedCandidate.candidate.desktopConfig
                  }
                  targetWidthPx={expandedMode === 'mobile' ? 360 : 740}
                  maxViewportHeightPx={580}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setExpandedCandidate(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                Close
              </button>
              <button
                type="button"
                disabled={Boolean(deployingKey)}
                onClick={() => {
                  const targetThread = threads.find((t) => t.id === expandedCandidate.threadId);
                  const sourceMsg = targetThread?.messages.find(
                    (m): m is Extract<ChatMessage, { role: 'assistant-templates' }> =>
                      m.id === expandedCandidate.messageId && m.role === 'assistant-templates'
                  );
                  if (!sourceMsg || !targetThread) return;
                  const cardKey = `${sourceMsg.id}:${expandedCandidate.candidate.template.id}`;
                  void handleSelectAndDeploy(
                    expandedCandidate.candidate,
                    sourceMsg.projectAssetsSnapshot,
                    sourceMsg.requestedSlug,
                    cardKey,
                    targetThread.id
                  );
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
              >
                <Rocket className="h-3.5 w-3.5" />
                Select & Deploy Live
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CDN Picker Modal */}
      {showCdnPicker && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setShowCdnPicker(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Pick Images from CDN Library
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select any number of images to add into {activeThread.title}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCdnPicker(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-2.5 dark:border-slate-800">
              <select
                value={cdnFolder}
                onChange={(e) => setCdnFolder(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="all">All Folders ({cdnCatalog.length})</option>
                {cdnFolders.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={cdnSearch}
                onChange={(e) => setCdnSearch(e.target.value)}
                placeholder="Search filenames..."
                className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  const next = new Set(cdnSelection);
                  filteredCdnCatalog.forEach((c) => next.add(c.id));
                  setCdnSelection(next);
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                Select All Visible
              </button>
            </div>

            <div className="grid flex-1 grid-cols-3 gap-2.5 overflow-y-auto p-4 sm:grid-cols-5">
              {filteredCdnCatalog.map((item) => {
                const selected = cdnSelection.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      const next = new Set(cdnSelection);
                      if (selected) next.delete(item.id);
                      else next.add(item.id);
                      setCdnSelection(next);
                    }}
                    className={`group relative overflow-hidden rounded-xl border text-left transition-all ${
                      selected
                        ? 'border-blue-600 ring-2 ring-blue-500/40'
                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800">
                      <img
                        src={item.srcUrl}
                        alt={item.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          if (item.fallbackUrl && e.currentTarget.src !== item.fallbackUrl) {
                            e.currentTarget.src = item.fallbackUrl;
                          }
                        }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="truncate px-1.5 py-1 text-[10px] font-medium text-slate-700 dark:text-slate-200">
                      {item.name}
                    </div>
                    {selected && (
                      <div className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white shadow-xs">
                        <Check className="h-3 w-3" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 dark:border-slate-800">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {cdnSelection.size} selected
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowCdnPicker(false)}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirmCdnPick()}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
                >
                  Add Selected ({cdnSelection.size})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
