export const RESERVED_SLUGS = new Set([
  'api',
  'assets',
  'src',
  'live',
  'live-page',
  'public',
  'birthday',
  'flowers',
  'shirt',
  'pant',
  'choklate',
  'screenshot',
  'x',
  'node_modules',
  'index',
  'favicon',
  'robots',
  'sitemap',
]);

export function normalizeSlugInput(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_-]+/g, '')
    .replace(/^[-_]+/, '')
    .slice(0, 48);
}

export function validateSlugFormat(slug: string): string | null {
  const clean = slug.trim().toLowerCase();
  if (!clean) return 'Enter a URL name (e.g. aman, hello, 7868d).';
  if (clean.length < 2) return 'URL name must be at least 2 characters.';
  if (clean.length > 48) return 'URL name must be 48 characters or less.';
  if (!/^[a-z0-9][a-z0-9_-]{1,47}$/.test(clean)) {
    return 'Only lowercase letters, numbers, - and _ allowed (must start with letter/number).';
  }
  if (RESERVED_SLUGS.has(clean)) {
    return `"${clean}" is a reserved system path. Choose another name.`;
  }
  return null;
}

export function generateUniqueRandomSlug(takenSlugs: Iterable<string>): string {
  const taken = new Set(Array.from(takenSlugs, (s) => s.toLowerCase()));
  const letters = 'abcdefghjkmnpqrstuvwxyz';
  const digits = '23456789';
  const all = `${letters}${digits}`;

  for (let attempt = 0; attempt < 80; attempt++) {
    let candidate = '';
    if (attempt % 2 === 0) {
      // Short number + letter mix like 7868d / 4921k
      for (let i = 0; i < 4; i++) {
        candidate += digits[Math.floor(Math.random() * digits.length)];
      }
      candidate += letters[Math.floor(Math.random() * letters.length)];
    } else {
      // Short 5-6 char alphanumeric code like k7m3p
      for (let i = 0; i < 5; i++) {
        candidate += all[Math.floor(Math.random() * all.length)];
      }
    }
    if (!taken.has(candidate) && !RESERVED_SLUGS.has(candidate)) {
      return candidate;
    }
  }
  return `p${Date.now().toString(36).slice(-5)}`;
}

export function buildShortLiveUrl(slug: string, origin?: string): string {
  const resolvedOrigin =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  const cleanSlug = encodeURIComponent(slug.trim().toLowerCase());
  return `${resolvedOrigin}/${cleanSlug}`;
}

export function buildPortableLiveUrl(
  slug: string,
  gh?: { owner?: string; repo?: string; branch?: string },
  origin?: string
): string {
  const base = buildShortLiveUrl(slug, origin);
  if (gh?.owner && gh?.repo) {
    const ghRef = `${gh.owner}/${gh.repo}/${gh.branch || 'main'}`;
    return `${base}?gh=${encodeURIComponent(ghRef)}`;
  }
  return base;
}

export function extractLiveRouteFromLocation(
  pathname: string,
  search: string
): { liveId: string | null; ghRef: string; ghPath: string } {
  const params = new URLSearchParams(search);
  const queryLive = params.get('live');
  const legacyPathMatch = pathname.match(/^\/live\/([a-zA-Z0-9_-]{2,64})\/?$/);
  const rootSlugMatch = pathname.match(/^\/([a-zA-Z0-9_-]{2,64})\/?$/);

  let rootSlug: string | null = null;
  if (rootSlugMatch?.[1]) {
    const cand = rootSlugMatch[1].toLowerCase();
    if (!RESERVED_SLUGS.has(cand)) {
      rootSlug = cand;
    }
  }

  const liveId = queryLive || legacyPathMatch?.[1] || rootSlug || null;
  const ghRef = params.get('gh') ?? '';
  const defaultPath = liveId ? `live-page/${liveId}/index.html` : 'live-page/index.html';
  const ghPath = params.get('p') || defaultPath;

  return { liveId, ghRef, ghPath };
}
