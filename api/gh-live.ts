interface VercelReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
}

function getQueryString(
  query: Record<string, string | string[] | undefined> | undefined,
  key: string
): string {
  const val = query?.[key];
  if (Array.isArray(val)) return val[0] ?? '';
  return val ?? '';
}

function isSafeSlug(val: string): boolean {
  return /^[a-zA-Z0-9._-]{1,100}$/.test(val);
}

function isSafePath(val: string): boolean {
  return /^[a-zA-Z0-9._/-]{1,200}$/.test(val) && !val.includes('..');
}

function resolveDefaultRepo(): { owner: string; repo: string; branch: string } {
  const combined = (process.env.LIVE_GH_REPO || process.env.VITE_LIVE_GH_REPO || '').trim();
  if (combined) {
    const parts = combined.split('/').filter(Boolean);
    if (parts.length >= 2) {
      return {
        owner: parts[0],
        repo: parts[1],
        branch: parts.slice(2).join('/') || 'main',
      };
    }
  }

  const vOwner = (process.env.VERCEL_GIT_REPO_OWNER || '').trim();
  const vRepo = (process.env.VERCEL_GIT_REPO_SLUG || '').trim();
  const vBranch = (process.env.VERCEL_GIT_COMMIT_REF || 'main').trim();
  if (vOwner && vRepo) {
    return { owner: vOwner, repo: vRepo, branch: vBranch || 'main' };
  }

  return { owner: '', repo: '', branch: 'main' };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=5, stale-while-revalidate=25');

  if (req.method !== 'GET') {
    res.setHeader('Cache-Control', 'no-store');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const fallback = resolveDefaultRepo();
  const owner = (getQueryString(req.query, 'owner') || fallback.owner).trim();
  const repo = (getQueryString(req.query, 'repo') || fallback.repo).trim();
  const branch = (getQueryString(req.query, 'branch') || fallback.branch || 'main').trim();
  const slugParam = getQueryString(req.query, 'slug').trim();
  const rawPath = getQueryString(req.query, 'path').replace(/^\/+/, '').trim();
  const listRegistry = getQueryString(req.query, 'list') === '1';

  const filePath = listRegistry
    ? 'live-page/registry.json'
    : rawPath || (slugParam ? `live-page/${slugParam}/index.html` : 'live-page/index.html');
  const lastSha = getQueryString(req.query, 'lastSha').trim();

  if (!owner || !repo) {
    res.status(200).json({
      ok: false,
      missingRepo: true,
      exists: false,
      changed: false,
      html: '',
    });
    return;
  }

  if (!isSafeSlug(owner) || !isSafeSlug(repo) || !isSafePath(branch) || !isSafePath(filePath)) {
    res.status(400).json({ error: 'Invalid repository parameters' });
    return;
  }

  try {
    // 1. Read branch Atom feed (no GitHub REST API 60/hr limit, max-age=0 cache header)
    const atomUrl = `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits/${encodeURIComponent(branch)}.atom?_t=${Date.now()}`;
    const atomRes = await fetch(atomUrl, {
      cache: 'no-store',
      headers: {
        'User-Agent': 'GitCDN-Studio-LivePreview/1.0',
        Accept: 'application/atom+xml, text/xml',
      },
    });

    let commitSha = '';
    if (atomRes.ok) {
      const atomXml = await atomRes.text();
      const match = atomXml.match(/Commit\/([0-9a-f]{40})/i);
      if (match?.[1]) {
        commitSha = match[1];
      }
    }

    if (commitSha && lastSha && commitSha === lastSha) {
      res.status(200).json({ ok: true, changed: false, commitSha });
      return;
    }

    // 2. Fetch pinned commit file so CDN never serves stale branch-cached content
    const refSegment = commitSha || encodeURIComponent(branch);
    const encodedFile = filePath
      .split('/')
      .filter(Boolean)
      .map((s) => encodeURIComponent(s))
      .join('/');
    const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${refSegment}/${encodedFile}?_t=${Date.now()}`;
    const rawRes = await fetch(rawUrl, {
      cache: 'no-store',
      headers: { 'User-Agent': 'GitCDN-Studio-LivePreview/1.0' },
    });

    if (rawRes.status === 404) {
      res.status(200).json({
        ok: true,
        exists: false,
        changed: false,
        commitSha,
        html: '',
        registry: listRegistry ? {} : undefined,
      });
      return;
    }

    if (!rawRes.ok) {
      res.status(502).json({ error: `Upstream GitHub raw returned ${rawRes.status}` });
      return;
    }

    const content = await rawRes.text();
    if (listRegistry) {
      let parsed: unknown = {};
      try {
        parsed = JSON.parse(content);
      } catch {
        parsed = {};
      }
      res.status(200).json({
        ok: true,
        exists: true,
        commitSha: commitSha || 'branch',
        owner,
        repo,
        branch,
        registry: parsed,
      });
      return;
    }

    res.status(200).json({
      ok: true,
      exists: true,
      changed: true,
      commitSha: commitSha || 'branch',
      owner,
      repo,
      branch,
      html: content,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to fetch live GitHub HTML.',
    });
  }
}
