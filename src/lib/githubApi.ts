import { isImagePath } from './imageUtils';

const GITHUB_API_BASE = 'https://api.github.com';

export interface GitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  oauthScopes?: string[];
  tokenKind?: 'classic' | 'fine-grained' | 'unknown';
}

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  owner: {
    login: string;
  };
  private: boolean;
  default_branch: string;
  html_url: string;
  description: string | null;
  license: {
    key: string;
    name: string;
    spdx_id: string | null;
  } | null;
  permissions?: {
    admin?: boolean;
    maintain?: boolean;
    push?: boolean;
    triage?: boolean;
    pull?: boolean;
  };
  updated_at: string;
}

export interface RepoImageItem {
  path: string;
  name: string;
  folder: string;
  sha: string;
  size: number;
  cdnUrl: string;
  rawUrl: string;
}

export interface MitLicenseStatus {
  exists: boolean;
  isMit: boolean;
  fileName: string | null;
  sha: string | null;
  content: string | null;
}

function getHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

async function parseGitHubError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { message?: string; errors?: Array<{ message?: string }> };
    const rawMsg =
      data?.errors && data.errors.length > 0 && data.errors[0]?.message
        ? `${data.message ?? 'GitHub API Error'}: ${data.errors[0].message}`
        : data?.message || `GitHub API returned status ${res.status}`;

    if (res.status === 403 && /resource not accessible by personal access token/i.test(rawMsg)) {
      return `${rawMsg}. Your Fine-grained PAT needs Repository Access set to "All repositories" (or "Only select repositories" with this repo chosen) AND Repository permissions → Contents set to "Read and write" (not "Public Repositories (read-only)").`;
    }
    return rawMsg;
  } catch {
    return `GitHub API returned status ${res.status}`;
  }
}

function encodeRepoPath(path: string): string {
  return path
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export function buildJsDelivrUrl(owner: string, repo: string, branch: string, path: string): string {
  const cleanPath = path.replace(/^\/+/, '');
  return `https://cdn.jsdelivr.net/gh/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}@${encodeURIComponent(branch)}/${encodeRepoPath(cleanPath)}`;
}

export function buildRawGitHubUrl(owner: string, repo: string, branch: string, path: string): string {
  const cleanPath = path.replace(/^\/+/, '');
  return `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/${encodeRepoPath(cleanPath)}`;
}

export function generateMitLicenseText(copyrightHolder: string, year = new Date().getFullYear()): string {
  const holder = copyrightHolder.trim() || 'Repository Contributors';
  return `MIT License

Copyright (c) ${year} ${holder}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;
}

function textToBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToTextUtf8(base64: string): string {
  const clean = base64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export async function verifyGitHubToken(token: string): Promise<GitHubUser> {
  const res = await fetch(`${GITHUB_API_BASE}/user`, {
    headers: getHeaders(token),
  });
  if (!res.ok) {
    throw new Error(await parseGitHubError(res));
  }
  const user = (await res.json()) as GitHubUser;
  const rawScopes = res.headers.get('X-OAuth-Scopes');
  const trimmed = token.trim();
  const tokenKind: GitHubUser['tokenKind'] = trimmed.startsWith('github_pat_')
    ? 'fine-grained'
    : trimmed.startsWith('ghp_')
      ? 'classic'
      : 'unknown';

  const oauthScopes = rawScopes
    ? rawScopes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return {
    ...user,
    tokenKind,
    oauthScopes,
  };
}

export async function listUserRepositories(token: string): Promise<GitHubRepo[]> {
  const res = await fetch(`${GITHUB_API_BASE}/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator`, {
    headers: getHeaders(token),
  });
  if (!res.ok) {
    throw new Error(await parseGitHubError(res));
  }
  return (await res.json()) as GitHubRepo[];
}

export async function getRepository(token: string, owner: string, repo: string): Promise<GitHubRepo> {
  const res = await fetch(`${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
    headers: getHeaders(token),
  });
  if (!res.ok) {
    throw new Error(await parseGitHubError(res));
  }
  return (await res.json()) as GitHubRepo;
}

export async function createPublicMitRepository(
  token: string,
  name: string,
  description: string
): Promise<GitHubRepo> {
  const res = await fetch(`${GITHUB_API_BASE}/user/repos`, {
    method: 'POST',
    headers: {
      ...getHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: name.trim(),
      description: description.trim() || 'Public image CDN repository served via jsDelivr under MIT License.',
      private: false,
      auto_init: true,
      license_template: 'mit',
    }),
  });
  if (!res.ok) {
    throw new Error(await parseGitHubError(res));
  }
  return (await res.json()) as GitHubRepo;
}

export async function checkMitLicense(
  token: string,
  owner: string,
  repo: string,
  branch: string
): Promise<MitLicenseStatus> {
  const candidates = ['LICENSE', 'LICENSE.md', 'LICENSE.txt'];
  for (const fileName of candidates) {
    const res = await fetch(
      `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(fileName)}?ref=${encodeURIComponent(branch)}`,
      { headers: getHeaders(token) }
    );
    if (res.ok) {
      const data = (await res.json()) as { sha?: string; content?: string };
      const decoded = data.content ? base64ToTextUtf8(data.content) : '';
      const isMit = /\bMIT License\b/i.test(decoded) || /Permission is hereby granted, free of charge/i.test(decoded);
      return {
        exists: true,
        isMit,
        fileName,
        sha: data.sha ?? null,
        content: decoded,
      };
    }
  }

  return {
    exists: false,
    isMit: false,
    fileName: null,
    sha: null,
    content: null,
  };
}

export async function commitMitLicense(
  token: string,
  owner: string,
  repo: string,
  branch: string,
  copyrightHolder: string,
  existingSha?: string | null
): Promise<void> {
  const licenseText = generateMitLicenseText(copyrightHolder);
  const res = await fetch(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/LICENSE`,
    {
      method: 'PUT',
      headers: {
        ...getHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: 'Add MIT License for open CDN asset usage',
        content: textToBase64Utf8(licenseText),
        branch,
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    }
  );
  if (!res.ok) {
    throw new Error(await parseGitHubError(res));
  }
}

export async function listRepoImages(
  token: string,
  owner: string,
  repo: string,
  branch: string
): Promise<{ images: RepoImageItem[]; folders: string[] }> {
  const res = await fetch(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
    { headers: getHeaders(token) }
  );

  if (res.status === 404 || res.status === 409) {
    // Empty repo or branch not found yet
    return { images: [], folders: [] };
  }

  if (!res.ok) {
    throw new Error(await parseGitHubError(res));
  }

  const data = (await res.json()) as {
    tree?: Array<{ path: string; type: string; sha: string; size?: number }>;
  };

  const folderSet = new Set<string>();
  const images: RepoImageItem[] = [];

  for (const item of data.tree ?? []) {
    if (item.type === 'blob' && isImagePath(item.path)) {
      const parts = item.path.split('/');
      const name = parts[parts.length - 1];
      const folder = parts.length > 1 ? parts.slice(0, -1).join('/') : 'root';
      if (folder !== 'root') {
        folderSet.add(folder);
      }
      images.push({
        path: item.path,
        name,
        folder,
        sha: item.sha,
        size: item.size ?? 0,
        cdnUrl: buildJsDelivrUrl(owner, repo, branch, item.path),
        rawUrl: buildRawGitHubUrl(owner, repo, branch, item.path),
      });
    }
  }

  images.sort((a, b) => a.path.localeCompare(b.path));
  const folders = Array.from(folderSet).sort((a, b) => a.localeCompare(b));
  return { images, folders };
}

export async function getExistingFileSha(
  token: string,
  owner: string,
  repo: string,
  branch: string,
  fullPath: string
): Promise<string | null> {
  const res = await fetch(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeRepoPath(fullPath)}?ref=${encodeURIComponent(branch)}`,
    { headers: getHeaders(token) }
  );
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    return null;
  }
  const data = (await res.json()) as { sha?: string };
  return data.sha ?? null;
}

export async function uploadImageToGitHub(params: {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  fullPath: string;
  base64Content: string;
  commitMessage?: string;
}): Promise<{ sha: string; cdnUrl: string; rawUrl: string }> {
  const { token, owner, repo, branch, fullPath, base64Content, commitMessage } = params;
  const cleanPath = fullPath.replace(/^\/+/, '');
  const existingSha = await getExistingFileSha(token, owner, repo, branch, cleanPath);

  const res = await fetch(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeRepoPath(cleanPath)}`,
    {
      method: 'PUT',
      headers: {
        ...getHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: commitMessage || `Upload ${cleanPath} via GitCDN Studio`,
        content: base64Content,
        branch,
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    }
  );

  if (!res.ok) {
    throw new Error(await parseGitHubError(res));
  }

  const data = (await res.json()) as { content?: { sha?: string } };
  return {
    sha: data.content?.sha ?? '',
    cdnUrl: buildJsDelivrUrl(owner, repo, branch, cleanPath),
    rawUrl: buildRawGitHubUrl(owner, repo, branch, cleanPath),
  };
}

export async function uploadTextFileToGitHub(params: {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  fullPath: string;
  contentText: string;
  knownSha?: string | null;
  commitMessage?: string;
}): Promise<{ sha: string; htmlUrl: string; cdnUrl: string; rawUrl: string }> {
  const { token, owner, repo, branch, fullPath, contentText, knownSha, commitMessage } = params;
  const cleanPath = fullPath.replace(/^\/+/, '');
  const base64 = textToBase64Utf8(contentText);

  const attemptPut = async (shaToUse: string | null) =>
    fetch(
      `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeRepoPath(cleanPath)}`,
      {
        method: 'PUT',
        headers: {
          ...getHeaders(token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: commitMessage || `Live sync ${cleanPath} via GitCDN Studio`,
          content: base64,
          branch,
          ...(shaToUse ? { sha: shaToUse } : {}),
        }),
      }
    );

  let sha = knownSha !== undefined ? knownSha : await getExistingFileSha(token, owner, repo, branch, cleanPath);
  let res = await attemptPut(sha);

  // Recover automatically if SHA changed remotely between updates
  if (res.status === 409 || res.status === 422) {
    sha = await getExistingFileSha(token, owner, repo, branch, cleanPath);
    res = await attemptPut(sha);
  }

  if (!res.ok) {
    throw new Error(await parseGitHubError(res));
  }

  const data = (await res.json()) as { content?: { sha?: string; html_url?: string } };
  return {
    sha: data.content?.sha ?? '',
    htmlUrl:
      data.content?.html_url ??
      `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/blob/${encodeURIComponent(branch)}/${cleanPath}`,
    cdnUrl: buildJsDelivrUrl(owner, repo, branch, cleanPath),
    rawUrl: buildRawGitHubUrl(owner, repo, branch, cleanPath),
  };
}

export async function deleteImageFromGitHub(params: {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  fullPath: string;
  sha: string;
}): Promise<void> {
  const { token, owner, repo, branch, fullPath, sha } = params;
  const cleanPath = fullPath.replace(/^\/+/, '');

  const res = await fetch(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeRepoPath(cleanPath)}`,
    {
      method: 'DELETE',
      headers: {
        ...getHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: `Remove ${cleanPath} via GitCDN Studio`,
        sha,
        branch,
      }),
    }
  );

  if (!res.ok) {
    throw new Error(await parseGitHubError(res));
  }
}

export async function deleteMultipleFilesFromGitHub(params: {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  paths: string[];
  commitMessage?: string;
}): Promise<void> {
  const { token, owner, repo, branch, paths, commitMessage } = params;
  const cleanPaths = Array.from(new Set(paths.map((p) => p.replace(/^\/+/, '')).filter(Boolean)));
  if (cleanPaths.length === 0) return;

  // 1. Get branch ref -> latest commit SHA
  const refRes = await fetch(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodeRepoPath(branch)}`,
    { headers: getHeaders(token) }
  );
  if (!refRes.ok) {
    throw new Error(await parseGitHubError(refRes));
  }
  const refData = (await refRes.json()) as { object?: { sha?: string } };
  const headCommitSha = refData.object?.sha;
  if (!headCommitSha) {
    throw new Error('Unable to resolve branch HEAD commit for batch delete.');
  }

  // 2. Get base tree SHA from HEAD commit
  const commitRes = await fetch(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/commits/${headCommitSha}`,
    { headers: getHeaders(token) }
  );
  if (!commitRes.ok) {
    throw new Error(await parseGitHubError(commitRes));
  }
  const commitData = (await commitRes.json()) as { tree?: { sha?: string } };
  const baseTreeSha = commitData.tree?.sha;
  if (!baseTreeSha) {
    throw new Error('Unable to resolve base git tree for batch delete.');
  }

  // 3. Create new tree deleting all selected paths (sha: null) in one atomic commit
  const treeRes = await fetch(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees`,
    {
      method: 'POST',
      headers: {
        ...getHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: cleanPaths.map((filePath) => ({
          path: filePath,
          mode: '100644',
          type: 'blob',
          sha: null,
        })),
      }),
    }
  );
  if (!treeRes.ok) {
    throw new Error(await parseGitHubError(treeRes));
  }
  const treeData = (await treeRes.json()) as { sha?: string };
  if (!treeData.sha) {
    throw new Error('Failed to create updated git tree.');
  }

  // 4. Create commit & update branch ref
  const newCommitRes = await fetch(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/commits`,
    {
      method: 'POST',
      headers: {
        ...getHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: commitMessage || `Batch delete ${cleanPaths.length} files via GitCDN Studio`,
        tree: treeData.sha,
        parents: [headCommitSha],
      }),
    }
  );
  if (!newCommitRes.ok) {
    throw new Error(await parseGitHubError(newCommitRes));
  }
  const newCommitData = (await newCommitRes.json()) as { sha?: string };
  if (!newCommitData.sha) {
    throw new Error('Failed to create batch delete commit.');
  }

  const updateRefRes = await fetch(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/refs/heads/${encodeRepoPath(branch)}`,
    {
      method: 'PATCH',
      headers: {
        ...getHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sha: newCommitData.sha, force: false }),
    }
  );
  if (!updateRefRes.ok) {
    throw new Error(await parseGitHubError(updateRefRes));
  }
}

export interface RepoLivePageEntry {
  slug: string;
  path: string;
  sha: string;
  name: string;
  ownerLabel: string;
  updatedAt: number;
  cdnUrl: string;
  rawUrl: string;
}

interface LiveRegistryJson {
  pages?: Record<
    string,
    {
      slug?: string;
      name?: string;
      ownerLabel?: string;
      path?: string;
      updatedAt?: number;
    }
  >;
}

export async function listRepoLivePages(
  token: string,
  owner: string,
  repo: string,
  branch: string
): Promise<RepoLivePageEntry[]> {
  const treeRes = await fetch(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
    { headers: getHeaders(token) }
  );

  if (treeRes.status === 404 || treeRes.status === 409 || !treeRes.ok) {
    return [];
  }

  const treeData = (await treeRes.json()) as {
    tree?: Array<{ path: string; type: string; sha: string }>;
  };

  let registryMap: LiveRegistryJson['pages'] = {};
  const hasRegistry = (treeData.tree ?? []).some(
    (item) => item.type === 'blob' && item.path === 'live-page/registry.json'
  );

  if (hasRegistry) {
    try {
      const regRes = await fetch(
        `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/live-page/registry.json?ref=${encodeURIComponent(branch)}`,
        { headers: getHeaders(token) }
      );
      if (regRes.ok) {
        const regJson = (await regRes.json()) as { content?: string };
        if (regJson.content) {
          const parsed = JSON.parse(base64ToTextUtf8(regJson.content)) as LiveRegistryJson;
          if (parsed && parsed.pages && typeof parsed.pages === 'object') {
            registryMap = parsed.pages;
          }
        }
      }
    } catch {
      // ignore invalid registry JSON and fall back to folder scanning
    }
  }

  const entries: RepoLivePageEntry[] = [];
  for (const item of treeData.tree ?? []) {
    if (item.type !== 'blob') continue;
    const match = item.path.match(/^live-page\/([a-zA-Z0-9_-]{2,64})\/index\.html$/);
    if (!match?.[1]) continue;
    const slug = match[1];
    const meta = registryMap?.[slug];
    entries.push({
      slug,
      path: item.path,
      sha: item.sha,
      name: meta?.name?.trim() || slug,
      ownerLabel: meta?.ownerLabel?.trim() || owner,
      updatedAt: typeof meta?.updatedAt === 'number' ? meta.updatedAt : 0,
      cdnUrl: buildJsDelivrUrl(owner, repo, branch, item.path),
      rawUrl: buildRawGitHubUrl(owner, repo, branch, item.path),
    });
  }

  entries.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0) || a.slug.localeCompare(b.slug));
  return entries;
}

export async function upsertLiveRegistryInGitHub(params: {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  entry: {
    slug: string;
    name: string;
    ownerLabel: string;
    path: string;
    updatedAt: number;
  };
  removeSlug?: string;
}): Promise<void> {
  const { token, owner, repo, branch, entry, removeSlug } = params;
  const regPath = 'live-page/registry.json';

  let existingSha: string | null = null;
  let pages: Record<
    string,
    { slug: string; name: string; ownerLabel: string; path: string; updatedAt: number }
  > = {};

  try {
    const res = await fetch(
      `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${regPath}?ref=${encodeURIComponent(branch)}`,
      { headers: getHeaders(token) }
    );
    if (res.ok) {
      const data = (await res.json()) as { sha?: string; content?: string };
      existingSha = data.sha ?? null;
      if (data.content) {
        const parsed = JSON.parse(base64ToTextUtf8(data.content)) as LiveRegistryJson;
        if (parsed?.pages && typeof parsed.pages === 'object') {
          for (const [k, v] of Object.entries(parsed.pages)) {
            if (v && typeof v === 'object') {
              pages[k] = {
                slug: v.slug || k,
                name: v.name || k,
                ownerLabel: v.ownerLabel || owner,
                path: v.path || `live-page/${k}/index.html`,
                updatedAt: typeof v.updatedAt === 'number' ? v.updatedAt : 0,
              };
            }
          }
        }
      }
    }
  } catch {
    // start fresh registry if unreadable
  }

  if (removeSlug && removeSlug !== entry.slug) {
    delete pages[removeSlug];
  }
  pages[entry.slug] = entry;

  await uploadTextFileToGitHub({
    token,
    owner,
    repo,
    branch,
    fullPath: regPath,
    contentText: JSON.stringify({ updatedAt: Date.now(), pages }, null, 2),
    knownSha: existingSha,
    commitMessage: `Update live URL registry (${entry.slug})`,
  });
}

export async function deleteLivePageFromGitHub(params: {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  slug: string;
  sha?: string;
}): Promise<void> {
  const { token, owner, repo, branch, slug, sha } = params;
  const fullPath = `live-page/${slug}/index.html`;
  const targetSha = sha || (await getExistingFileSha(token, owner, repo, branch, fullPath));
  if (targetSha) {
    await deleteImageFromGitHub({
      token,
      owner,
      repo,
      branch,
      fullPath,
      sha: targetSha,
    });
  }

  // Also clean up registry entry if present
  try {
    const regPath = 'live-page/registry.json';
    const res = await fetch(
      `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${regPath}?ref=${encodeURIComponent(branch)}`,
      { headers: getHeaders(token) }
    );
    if (res.ok) {
      const data = (await res.json()) as { sha?: string; content?: string };
      if (data.content && data.sha) {
        const parsed = JSON.parse(base64ToTextUtf8(data.content)) as LiveRegistryJson;
        if (parsed?.pages && parsed.pages[slug]) {
          delete parsed.pages[slug];
          await uploadTextFileToGitHub({
            token,
            owner,
            repo,
            branch,
            fullPath: regPath,
            contentText: JSON.stringify({ updatedAt: Date.now(), pages: parsed.pages }, null, 2),
            knownSha: data.sha,
            commitMessage: `Remove ${slug} from live URL registry`,
          });
        }
      }
    }
  } catch {
    // registry cleanup is best-effort
  }
}
