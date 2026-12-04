import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Monitor,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
  User,
} from 'lucide-react';
import type { RepoLivePageEntry } from '../lib/githubApi';
import { buildPortableLiveUrl, buildShortLiveUrl } from '../lib/liveSlugUtils';
import { generateStandaloneResponsiveHtml, type MobileImageBlock, type MobilePageConfig } from '../lib/pageCanvasUtils';

interface LocalSavedPageSummary {
  id: string;
  name: string;
  slug: string;
  ownerLabel?: string;
  mobileBlocks: MobileImageBlock[];
  mobileConfig: MobilePageConfig;
  desktopBlocks: MobileImageBlock[];
  desktopConfig: MobilePageConfig;
  updatedAt: number;
}

interface ServerLiveLinkItem {
  slug: string;
  title: string;
  ownerLabel: string;
  ghRef: string;
  ghPath: string;
  count: number;
  updatedAt: number;
}

export interface UnifiedLiveSiteItem {
  slug: string;
  title: string;
  ownerLabel: string;
  updatedAt: number;
  source: 'github' | 'server' | 'local';
  shortUrl: string;
  portableUrl: string;
  rawUrl?: string;
  ghPath?: string;
  ghSha?: string;
  localHtml?: string;
}

interface LiveUrlsDirectoryViewProps {
  isUnlocked: boolean;
  owner: string;
  repo: string;
  branch: string;
  repoLivePages: RepoLivePageEntry[];
  onRefreshRepoLivePages: () => Promise<void>;
  onDeleteRepoLivePage?: (entry: RepoLivePageEntry) => Promise<void>;
  onOpenInBuilder?: () => void;
}

function formatDateTime(ts: number): string {
  if (!ts) return 'Synced';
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

export const LiveUrlsDirectoryView: React.FC<LiveUrlsDirectoryViewProps> = ({
  isUnlocked,
  owner,
  repo,
  branch,
  repoLivePages,
  onRefreshRepoLivePages,
  onDeleteRepoLivePage,
  onOpenInBuilder,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [serverLinks, setServerLinks] = useState<ServerLiveLinkItem[]>([]);
  const [publicRegistryLinks, setPublicRegistryLinks] = useState<
    Array<{ slug: string; name: string; ownerLabel: string; path: string; updatedAt: number; owner?: string; repo?: string; branch?: string }>
  >([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'mobile' | 'desktop'>('mobile');
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [isLoadingPreview, setIsLoadingPreview] = useState<boolean>(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);

  const loadDirectorySources = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const promises: Promise<void>[] = [];

      if (isUnlocked && owner && repo) {
        promises.push(onRefreshRepoLivePages().catch(() => undefined));
      }

      promises.push(
        fetch('/api/live-links', { cache: 'no-store' })
          .then(async (res) => {
            const ct = res.headers.get('content-type') || '';
            if (res.ok && ct.includes('application/json')) {
              const data = (await res.json()) as { ok?: boolean; links?: ServerLiveLinkItem[] };
              if (Array.isArray(data.links)) setServerLinks(data.links);
            }
          })
          .catch(() => undefined)
      );

      const ghQuery =
        owner && repo
          ? `list=1&owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}&branch=${encodeURIComponent(branch || 'main')}`
          : 'list=1';
      promises.push(
        fetch(`/api/gh-live?${ghQuery}`, { cache: 'no-store' })
          .then(async (res) => {
            const ct = res.headers.get('content-type') || '';
            if (!res.ok || !ct.includes('application/json')) return;
            const data = (await res.json()) as {
              ok?: boolean;
              owner?: string;
              repo?: string;
              branch?: string;
              registry?: {
                pages?: Record<
                  string,
                  { slug?: string; name?: string; ownerLabel?: string; path?: string; updatedAt?: number }
                >;
              };
            };
            const pagesObj = data.registry?.pages;
            if (pagesObj && typeof pagesObj === 'object') {
              const arr = Object.entries(pagesObj).map(([k, v]) => ({
                slug: v?.slug || k,
                name: v?.name || k,
                ownerLabel: v?.ownerLabel || data.owner || 'User',
                path: v?.path || `live-page/${k}/index.html`,
                updatedAt: typeof v?.updatedAt === 'number' ? v.updatedAt : 0,
                owner: data.owner,
                repo: data.repo,
                branch: data.branch,
              }));
              setPublicRegistryLinks(arr);
            }
          })
          .catch(() => undefined)
      );

      await Promise.all(promises);
    } finally {
      setIsRefreshing(false);
    }
  }, [isUnlocked, owner, repo, branch, onRefreshRepoLivePages]);

  useEffect(() => {
    void loadDirectorySources();
  }, [loadDirectorySources]);

  const localSavedPages = useMemo<LocalSavedPageSummary[]>(() => {
    try {
      const raw = localStorage.getItem('gitcdn_studio_pages_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw) as LocalSavedPageSummary[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [isRefreshing]);

  const allSites = useMemo<UnifiedLiveSiteItem[]>(() => {
    const map = new Map<string, UnifiedLiveSiteItem>();

    // 1. GitHub authenticated repo scan (includes all PCs pushed to repo)
    for (const pg of repoLivePages) {
      const key = pg.slug.toLowerCase();
      map.set(key, {
        slug: pg.slug,
        title: pg.name || pg.slug,
        ownerLabel: pg.ownerLabel || owner || 'GitHub User',
        updatedAt: pg.updatedAt || 0,
        source: 'github',
        shortUrl: buildShortLiveUrl(pg.slug),
        portableUrl: buildPortableLiveUrl(pg.slug, { owner, repo, branch }),
        rawUrl: pg.rawUrl,
        ghPath: pg.path,
        ghSha: pg.sha,
      });
    }

    // 2. Public GitHub registry fallback
    for (const pg of publicRegistryLinks) {
      const key = pg.slug.toLowerCase();
      if (map.has(key)) continue;
      map.set(key, {
        slug: pg.slug,
        title: pg.name || pg.slug,
        ownerLabel: pg.ownerLabel || pg.owner || 'User',
        updatedAt: pg.updatedAt || 0,
        source: 'github',
        shortUrl: buildShortLiveUrl(pg.slug),
        portableUrl: buildPortableLiveUrl(pg.slug, {
          owner: pg.owner || owner,
          repo: pg.repo || repo,
          branch: pg.branch || branch,
        }),
        ghPath: pg.path,
      });
    }

    // 3. Server active links
    for (const srv of serverLinks) {
      const key = srv.slug.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        if (!existing.ownerLabel && srv.ownerLabel) existing.ownerLabel = srv.ownerLabel;
        if (srv.updatedAt > existing.updatedAt) existing.updatedAt = srv.updatedAt;
        continue;
      }
      map.set(key, {
        slug: srv.slug,
        title: srv.title || srv.slug,
        ownerLabel: srv.ownerLabel || 'Live Server',
        updatedAt: srv.updatedAt || 0,
        source: 'server',
        shortUrl: buildShortLiveUrl(srv.slug),
        portableUrl: buildShortLiveUrl(srv.slug),
        ghPath: srv.ghPath,
      });
    }

    // 4. Local browser drafts
    for (const loc of localSavedPages) {
      const key = (loc.slug || '').toLowerCase();
      if (!key) continue;
      const total = (loc.mobileBlocks?.length || 0) + (loc.desktopBlocks?.length || 0);
      if (total === 0) continue;
      const html = generateStandaloneResponsiveHtml({
        mobileBlocks: loc.mobileBlocks,
        mobileConfig: loc.mobileConfig,
        desktopBlocks: loc.desktopBlocks,
        desktopConfig: loc.desktopConfig,
      });
      const existing = map.get(key);
      if (existing) {
        existing.localHtml = html;
        continue;
      }
      map.set(key, {
        slug: loc.slug,
        title: loc.name || loc.slug,
        ownerLabel: loc.ownerLabel || 'This Browser',
        updatedAt: loc.updatedAt || 0,
        source: 'local',
        shortUrl: buildShortLiveUrl(loc.slug),
        portableUrl: owner && repo ? buildPortableLiveUrl(loc.slug, { owner, repo, branch }) : buildShortLiveUrl(loc.slug),
        localHtml: html,
      });
    }

    return Array.from(map.values()).sort(
      (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0) || a.slug.localeCompare(b.slug)
    );
  }, [repoLivePages, publicRegistryLinks, serverLinks, localSavedPages, owner, repo, branch]);

  const filteredSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allSites;
    return allSites.filter(
      (s) =>
        s.slug.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.ownerLabel.toLowerCase().includes(q)
    );
  }, [allSites, searchQuery]);

  const activeSite = useMemo(
    () => allSites.find((s) => s.slug === selectedSlug) ?? filteredSites[0] ?? null,
    [allSites, selectedSlug, filteredSites]
  );

  useEffect(() => {
    if (!activeSite) {
      setPreviewHtml('');
      setPreviewError(null);
      return;
    }

    let cancelled = false;
    const loadSiteHtml = async () => {
      setIsLoadingPreview(true);
      setPreviewError(null);
      try {
        // Try GitHub live endpoint first if repo path exists
        if (activeSite.source === 'github') {
          const ghParams = new URLSearchParams();
          if (owner && repo) {
            ghParams.set('owner', owner);
            ghParams.set('repo', repo);
            ghParams.set('branch', branch || 'main');
          }
          ghParams.set('path', activeSite.ghPath || `live-page/${activeSite.slug}/index.html`);
          const res = await fetch(`/api/gh-live?${ghParams.toString()}`, { cache: 'no-store' });
          const ct = res.headers.get('content-type') || '';
          if (res.ok && ct.includes('application/json')) {
            const json = (await res.json()) as { html?: string };
            if (!cancelled && json.html) {
              setPreviewHtml(json.html);
              return;
            }
          }
          if (activeSite.rawUrl) {
            const rawRes = await fetch(activeSite.rawUrl, { cache: 'no-store' });
            if (rawRes.ok) {
              const rawHtml = await rawRes.text();
              if (!cancelled && rawHtml) {
                setPreviewHtml(rawHtml);
                return;
              }
            }
          }
        }

        // Try Express server state
        const srvRes = await fetch(`/api/live-page/${encodeURIComponent(activeSite.slug)}/state`, {
          cache: 'no-store',
        });
        const ct = srvRes.headers.get('content-type') || '';
        if (srvRes.ok && ct.includes('application/json')) {
          const json = (await srvRes.json()) as { exists?: boolean; innerHtml?: string; pageBg?: string; title?: string };
          if (!cancelled && json.exists && json.innerHtml) {
            setPreviewHtml(
              `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><style>*{box-sizing:border-box}body{margin:0;background:${json.pageBg || '#fff'};font-family:system-ui,sans-serif}.gitcdn-scroll-strip{scrollbar-width:none;-ms-overflow-style:none}.gitcdn-scroll-strip::-webkit-scrollbar{display:none}</style></head><body>${json.innerHtml}</body></html>`
            );
            return;
          }
        }

        if (!cancelled && activeSite.localHtml) {
          setPreviewHtml(activeSite.localHtml);
          return;
        }

        if (!cancelled) {
          setPreviewHtml('');
          setPreviewError('No live HTML preview available yet for this URL.');
        }
      } catch (err) {
        if (!cancelled) {
          setPreviewError(err instanceof Error ? err.message : 'Unable to load site preview.');
        }
      } finally {
        if (!cancelled) setIsLoadingPreview(false);
      }
    };

    void loadSiteHtml();
    return () => {
      cancelled = true;
    };
  }, [activeSite, owner, repo, branch]);

  const copyLink = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1600);
  };

  const handleDeleteGitHubSite = async (site: UnifiedLiveSiteItem) => {
    if (!onDeleteRepoLivePage) return;
    const match = repoLivePages.find((r) => r.slug.toLowerCase() === site.slug.toLowerCase());
    if (!match) return;
    setDeletingSlug(site.slug);
    try {
      await onDeleteRepoLivePage(match);
      setConfirmDeleteSlug(null);
      if (selectedSlug === site.slug) setSelectedSlug(null);
    } finally {
      setDeletingSlug(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Live URLs &amp; Published Sites
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            All custom short links across users &amp; PCs — click any URL to view the live site directly here.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadDirectorySources()}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh Links
          </button>
          {onOpenInBuilder && (
            <button
              type="button"
              onClick={onOpenInBuilder}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
            >
              Open Page Builder
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left List: All Users' URLs */}
        <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search URL (/aman, /7868d), title, or creator..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {filteredSites.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <Globe className="mx-auto mb-2 h-7 w-7 text-slate-400" />
              No live URLs published yet. Sync a page from Page Builder to see its link here.
            </div>
          ) : (
            <div className="max-h-[68vh] space-y-2 overflow-y-auto pr-1">
              {filteredSites.map((site) => {
                const isSelected = activeSite?.slug === site.slug;
                return (
                  <div
                    key={site.slug}
                    onClick={() => setSelectedSlug(site.slug)}
                    className={`cursor-pointer rounded-xl border p-3 transition-colors ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/20 dark:border-blue-500 dark:bg-blue-950/25'
                        : 'border-slate-200 bg-white hover:border-slate-400 dark:border-slate-800 dark:bg-slate-950'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {site.title}
                          </span>
                          <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white dark:bg-blue-600">
                            /{site.slug}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                              site.source === 'github'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : site.source === 'server'
                                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            }`}
                          >
                            {site.source === 'github'
                              ? 'Synced'
                              : site.source === 'server'
                                ? 'Server'
                                : 'Local'}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                            <User className="h-3 w-3" />
                            {site.ownerLabel}
                          </span>
                          <span>·</span>
                          <span>{formatDateTime(site.updatedAt)}</span>
                        </div>
                      </div>
                    </div>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5"
                    >
                      <code className="min-w-0 flex-1 truncate rounded bg-slate-100 px-2 py-1 font-mono text-[10px] text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                        {site.shortUrl}
                      </code>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void copyLink(`short:${site.slug}`, site.shortUrl)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {copiedKey === `short:${site.slug}` ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {copiedKey === `short:${site.slug}` ? 'Copied' : 'Copy'}
                        </button>

                        <a
                          href={site.shortUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-1 text-[10px] font-medium text-white hover:bg-slate-800 dark:bg-blue-600"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Open
                        </a>

                        {site.source === 'github' && isUnlocked && onDeleteRepoLivePage && (
                          confirmDeleteSlug === site.slug ? (
                            <button
                              type="button"
                              disabled={deletingSlug === site.slug}
                              onClick={() => void handleDeleteGitHubSite(site)}
                              className="rounded bg-red-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              {deletingSlug === site.slug ? '...' : 'Confirm'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Delete ${site.slug}`}
                              onClick={() => setConfirmDeleteSlug(site.slug)}
                              className="rounded border border-red-200 p-1 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Pane: Embedded Live Site Preview */}
        <section className="flex min-h-[540px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          {activeSite ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-950">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Globe className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                    <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {activeSite.title}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">/{activeSite.slug}</span>
                  </div>
                  <div className="truncate font-mono text-[10px] text-slate-500">
                    {activeSite.shortUrl}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('mobile')}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold ${
                        previewMode === 'mobile'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Smartphone className="h-3 w-3" />
                      Mobile
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('desktop')}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold ${
                        previewMode === 'desktop'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Monitor className="h-3 w-3" />
                      Desktop
                    </button>
                  </div>

                  <a
                    href={activeSite.shortUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Visit Site
                  </a>
                </div>
              </div>

              <div className="flex flex-1 items-stretch justify-center overflow-auto bg-slate-100 p-3 dark:bg-slate-950">
                {isLoadingPreview ? (
                  <div className="flex items-center justify-center text-xs text-slate-500">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading live site...
                  </div>
                ) : previewError || !previewHtml ? (
                  <div className="flex flex-col items-center justify-center text-center text-xs text-slate-500">
                    <Globe className="mb-2 h-6 w-6 text-slate-400" />
                    <p>{previewError || 'Preview unavailable.'}</p>
                  </div>
                ) : previewMode === 'mobile' ? (
                  <div className="flex w-full max-w-[390px] flex-col overflow-hidden rounded-[26px] border-4 border-slate-900 bg-white shadow-xl">
                    <div className="flex h-5 shrink-0 items-center justify-between bg-slate-900 px-4 text-[10px] font-mono text-slate-300">
                      <span>/{activeSite.slug}</span>
                      <span>390w</span>
                    </div>
                    <iframe
                      title={`Mobile preview of ${activeSite.slug}`}
                      srcDoc={previewHtml}
                      className="h-[600px] w-full flex-1 border-0 bg-white"
                    />
                  </div>
                ) : (
                  <div className="flex w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800">
                    <iframe
                      title={`Desktop preview of ${activeSite.slug}`}
                      srcDoc={previewHtml}
                      className="h-[620px] w-full flex-1 border-0 bg-white"
                    />
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-xs text-slate-500">
              <Globe className="mb-2 h-8 w-8 text-slate-400" />
              Select any live URL on the left to inspect its published site here.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
