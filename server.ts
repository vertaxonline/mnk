import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

interface LivePageRoom {
  id: string;
  innerHtml: string;
  pageBg: string;
  deviceWidth: number;
  count: number;
  title: string;
  ownerLabel: string;
  ghRef: string;
  ghPath: string;
  version: number;
  updatedAt: number;
}

const livePages = new Map<string, LivePageRoom>();
const LIVE_CACHE_FILE = path.resolve(__dirname, '.gitcdn-live-pages.json');

try {
  if (fs.existsSync(LIVE_CACHE_FILE)) {
    const raw = fs.readFileSync(LIVE_CACHE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as LivePageRoom[];
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (item && typeof item.id === 'string') {
          livePages.set(item.id, item);
        }
      }
    }
  }
} catch {
  // ignore local cache restore errors
}

function persistLivePagesToDisk() {
  try {
    const arr = Array.from(livePages.values()).slice(-120);
    fs.writeFileSync(LIVE_CACHE_FILE, JSON.stringify(arr), 'utf-8');
  } catch {
    // ignore ephemeral filesystem errors
  }
}

function resolveDefaultGitHubRepo(): { owner: string; repo: string; branch: string } {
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

function isValidRoomId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{2,48}$/.test(id);
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderLiveMobileViewerHtml(
  roomId: string,
  ghParam: string,
  ghPathParam = 'live-page/index.html'
): string {
  const safeRoomId = JSON.stringify(roomId);
  const safeGh = JSON.stringify(ghParam);
  const safeGhPath = JSON.stringify(ghPathParam);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>Live Mobile View</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      min-height: 100dvh;
      background: #ffffff;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      -webkit-text-size-adjust: 100%;
      transition: background-color 180ms ease;
    }
    #live-root {
      width: 100%;
      min-height: 100dvh;
    }
    .gitcdn-scroll-strip {
      scrollbar-width: none;
      -ms-overflow-style: none;
    }
    .gitcdn-scroll-strip::-webkit-scrollbar {
      display: none;
    }
    .gitcdn-mobile-canvas {
      width: 100% !important;
      max-width: 100% !important;
      margin: 0 auto !important;
    }
    @media (min-width: 640px) {
      .gitcdn-mobile-canvas {
        max-width: var(--desktop-max-w, 390px) !important;
      }
    }
    .gitcdn-view-mobile {
      display: block;
      width: 100%;
    }
    .gitcdn-view-desktop {
      display: none;
      width: 100%;
    }
    @media (min-width: 768px) {
      .gitcdn-view-mobile {
        display: none !important;
      }
      .gitcdn-view-desktop {
        display: block !important;
      }
    }
  </style>
</head>
<body>
  <div id="live-root"></div>
  <script>
    (function () {
      var roomId = ${safeRoomId};
      var ghRef = ${safeGh};
      var ghPath = ${safeGhPath};
      var root = document.getElementById('live-root');
      var lastVersion = -1;
      var lastHash = '';
      var lastGhSha = '';
      var serverMissCount = 0;

      function applyState(state) {
        if (!state) return;
        if (state.pageBg) {
          document.documentElement.style.background = state.pageBg;
          document.body.style.background = state.pageBg;
        }
        if (state.deviceWidth) {
          document.documentElement.style.setProperty('--desktop-max-w', state.deviceWidth + 'px');
        }
        if (state.title) {
          document.title = state.title;
        }
        var nextHtml = state.count > 0 ? (state.innerHtml || '') : '';
        var sig = String(state.version || 0) + ':' + nextHtml.length + ':' + nextHtml.slice(0, 64);
        if (sig !== lastHash || state.version !== lastVersion) {
          lastHash = sig;
          lastVersion = state.version || 0;
          root.innerHTML = nextHtml;
        }
      }

      var lastCheckAt = 0;

      async function pollGitHubFallback() {
        if (!ghRef) return;
        var parts = ghRef.split('/');
        if (parts.length < 3) return;
        var owner = encodeURIComponent(parts[0]);
        var repo = encodeURIComponent(parts[1]);
        var branch = encodeURIComponent(parts.slice(2).join('/'));
        var apiUrl = '/api/gh-live?owner=' + owner + '&repo=' + repo + '&branch=' + branch + '&path=' + encodeURIComponent(ghPath) + '&lastSha=' + encodeURIComponent(lastGhSha);
        var res = await fetch(apiUrl, { cache: 'no-store' });
        if (!res.ok) return;
        var json = await res.json();
        if (!json || !json.changed || !json.html) return;
        lastGhSha = json.commitSha || '';
        var html = String(json.html);
        var wMatch = html.match(/@media\s*\(min-width:\s*640px\)\s*\{\s*\.gitcdn-mobile-canvas\s*\{\s*max-width:\s*(\d+)px/i);
        if (wMatch && wMatch[1]) {
          document.documentElement.style.setProperty('--desktop-max-w', wMatch[1] + 'px');
        }
        var match = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        var bodyContent = match ? match[1] : html;
        if (bodyContent.indexOf('<img') === -1) {
          root.innerHTML = '';
        } else {
          root.innerHTML = bodyContent;
        }
      }

      async function tick() {
        lastCheckAt = Date.now();
        try {
          var res = await fetch('/api/live-page/' + encodeURIComponent(roomId) + '/state', {
            cache: 'no-store'
          });
          if (res.ok) {
            var data = await res.json();
            if (data && data.exists) {
              serverMissCount = 0;
              applyState(data);
              return;
            }
          }
          serverMissCount++;
          if (ghRef) {
            await pollGitHubFallback();
          }
        } catch (err) {
          if (ghRef) {
            try { await pollGitHubFallback(); } catch (_) {}
          }
        }
      }

      tick();
      function onFocusOrVisible() {
        if (document.visibilityState !== 'visible') return;
        if (Date.now() - lastCheckAt < 15000) return;
        tick();
      }
      document.addEventListener('visibilitychange', onFocusOrVisible);
      window.addEventListener('focus', onFocusOrVisible);
    })();
  </script>
</body>
</html>`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/live-page/:id', (req, res) => {
    const id = req.params.id.toLowerCase();
    if (!isValidRoomId(id)) {
      res.status(400).json({ error: 'Invalid room ID' });
      return;
    }

    const body = (req.body ?? {}) as {
      innerHtml?: string;
      pageBg?: string;
      deviceWidth?: number;
      count?: number;
      title?: string;
      ownerLabel?: string;
      ghRef?: string;
      ghPath?: string;
    };

    const existing = livePages.get(id);
    const nextVersion = (existing?.version ?? 0) + 1;
    const room: LivePageRoom = {
      id,
      innerHtml: typeof body.innerHtml === 'string' ? body.innerHtml : '',
      pageBg: typeof body.pageBg === 'string' ? body.pageBg : '#ffffff',
      deviceWidth: typeof body.deviceWidth === 'number' ? body.deviceWidth : 390,
      count: typeof body.count === 'number' ? body.count : 0,
      title: typeof body.title === 'string' ? body.title : id,
      ownerLabel: typeof body.ownerLabel === 'string' ? body.ownerLabel : '',
      ghRef: typeof body.ghRef === 'string' ? body.ghRef : '',
      ghPath: typeof body.ghPath === 'string' ? body.ghPath : `live-page/${id}/index.html`,
      version: nextVersion,
      updatedAt: Date.now(),
    };

    livePages.set(id, room);

    // Keep memory bounded cleanly
    if (livePages.size > 120) {
      const oldestKey = livePages.keys().next().value;
      if (oldestKey) livePages.delete(oldestKey);
    }
    persistLivePagesToDisk();

    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, version: room.version, updatedAt: room.updatedAt });
  });

  app.get('/api/live-links', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const items = Array.from(livePages.values())
      .map((r) => ({
        slug: r.id,
        title: r.title,
        ownerLabel: r.ownerLabel,
        ghRef: r.ghRef,
        ghPath: r.ghPath,
        count: r.count,
        updatedAt: r.updatedAt,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
    res.json({ ok: true, links: items });
  });

  app.get('/api/live-links/check', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const slug = typeof req.query.slug === 'string' ? req.query.slug.trim().toLowerCase() : '';
    const exists = Boolean(slug && livePages.has(slug));
    res.json({ ok: true, slug, exists });
  });

  app.delete('/api/live-page/:id', (req, res) => {
    const id = req.params.id.toLowerCase();
    livePages.delete(id);
    persistLivePagesToDisk();
    res.json({ ok: true });
  });

  app.get('/api/live-page/:id/state', (req, res) => {
    const id = req.params.id.toLowerCase();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (!isValidRoomId(id)) {
      res.status(400).json({ exists: false });
      return;
    }
    const room = livePages.get(id);
    if (!room) {
      res.json({ exists: false, version: 0, count: 0, pageBg: '#ffffff', innerHtml: '' });
      return;
    }
    res.json({
      exists: true,
      version: room.version,
      updatedAt: room.updatedAt,
      count: room.count,
      pageBg: room.pageBg,
      deviceWidth: room.deviceWidth,
      title: room.title,
      ownerLabel: room.ownerLabel,
      ghRef: room.ghRef,
      ghPath: room.ghPath,
      innerHtml: room.innerHtml,
    });
  });

  app.get('/api/gh-live', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const fallbackRepo = resolveDefaultGitHubRepo();
    const owner =
      (typeof req.query.owner === 'string' ? req.query.owner.trim() : '') || fallbackRepo.owner;
    const repo =
      (typeof req.query.repo === 'string' ? req.query.repo.trim() : '') || fallbackRepo.repo;
    const branch =
      (typeof req.query.branch === 'string' && req.query.branch.trim()
        ? req.query.branch.trim()
        : fallbackRepo.branch) || 'main';
    const slugParam = typeof req.query.slug === 'string' ? req.query.slug.trim() : '';
    const listRegistry = req.query.list === '1';
    const rawPath =
      typeof req.query.path === 'string' && req.query.path.trim()
        ? req.query.path.replace(/^\/+/, '').trim()
        : '';
    const filePath = listRegistry
      ? 'live-page/registry.json'
      : rawPath || (slugParam ? `live-page/${slugParam}/index.html` : 'live-page/index.html');
    const lastSha = typeof req.query.lastSha === 'string' ? req.query.lastSha.trim() : '';

    if (!owner || !repo) {
      res.json({ ok: false, missingRepo: true, exists: false, changed: false, html: '' });
      return;
    }

    if (
      !/^[a-zA-Z0-9._-]{1,100}$/.test(owner) ||
      !/^[a-zA-Z0-9._-]{1,100}$/.test(repo) ||
      !/^[a-zA-Z0-9._/-]{1,200}$/.test(branch) ||
      !/^[a-zA-Z0-9._/-]{1,200}$/.test(filePath) ||
      branch.includes('..') ||
      filePath.includes('..')
    ) {
      res.status(400).json({ error: 'Invalid repository parameters' });
      return;
    }

    try {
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
        if (match?.[1]) commitSha = match[1];
      }

      if (commitSha && lastSha && commitSha === lastSha) {
        res.json({ ok: true, changed: false, commitSha });
        return;
      }

      const refSeg = commitSha || encodeURIComponent(branch);
      const encodedFile = filePath
        .split('/')
        .filter(Boolean)
        .map((s) => encodeURIComponent(s))
        .join('/');
      const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${refSeg}/${encodedFile}?_t=${Date.now()}`;
      const rawRes = await fetch(rawUrl, {
        cache: 'no-store',
        headers: { 'User-Agent': 'GitCDN-Studio-LivePreview/1.0' },
      });

      if (rawRes.status === 404) {
        res.json({ ok: true, exists: false, changed: false, commitSha, html: '' });
        return;
      }
      if (!rawRes.ok) {
        res.status(502).json({ error: `Upstream raw returned ${rawRes.status}` });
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
        res.json({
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
      res.json({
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
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to fetch GitHub HTML.' });
    }
  });

  app.get('/live/:id', (req, res) => {
    const id = req.params.id;
    const safeId = isValidRoomId(id) ? id : 'default-live';
    const ghParam = typeof req.query.gh === 'string' ? req.query.gh : '';
    const ghPathParam =
      typeof req.query.p === 'string' && req.query.p.trim()
        ? req.query.p.trim()
        : 'live-page/index.html';
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.send(renderLiveMobileViewerHtml(escapeHtmlAttr(safeId), ghParam, ghPathParam));
  });

  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GitCDN Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
