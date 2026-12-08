import { env } from '../../config/env.js';
import { AppError } from '../../errors/AppError.js';

export interface GitHubSyncMetrics {
  username: string;
  name: string | null;
  bio: string | null;
  profileUrl: string;
  publicRepos: number;
  followers: number;
  following: number;
  totalStars: number;
  totalForks: number;
  topLanguages: { language: string; repoCount: number }[];
  recentRepos: {
    name: string;
    fullName: string;
    description: string | null;
    language: string | null;
    stars: number;
    forks: number;
    updatedAt: string;
    url: string;
  }[];
  syncedAt: string;
  apiSource: 'github_rest_v3';
}

export interface GitHubRepoAnalysis {
  owner: string;
  repo: string;
  fullName: string;
  url: string;
  description: string | null;
  defaultBranch: string;
  topics: string[];
  license: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  archived: boolean;
  pushedAt: string;
  languages: { name: string; bytes: number; percentage: number }[];
  structure: {
    totalFilesSampled: number;
    truncatedTree: boolean;
    topLevelDirectories: string[];
    hasSrcDirectory: boolean;
    hasTestsDirectory: boolean;
    hasDocsDirectory: boolean;
    hasCiWorkflow: boolean;
    hasDockerConfig: boolean;
    hasDependencyManifest: boolean;
  };
  commitHistory: {
    sampledCount: number;
    uniqueAuthors: number;
    latestCommitDate: string | null;
    oldestSampledDate: string | null;
    descriptiveMessageRatioPct: number;
    recentMessages: string[];
  };
  documentation: {
    hasReadme: boolean;
    readmeLengthChars: number;
    headings: string[];
    hasSetupSection: boolean;
    hasUsageOrApiSection: boolean;
  };
  complexityIndicators: {
    level: 'Introductory' | 'Moderate' | 'Substantial';
    signals: string[];
    notes: string[];
  };
  disclaimer: string;
  analyzedAt: string;
}

function buildGitHubHeaders(tokenOverride?: string): Record<string, string> {
  const token = tokenOverride || env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'PlacementIQ-PlaceX-Backend',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token && token.trim().length > 0) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }
  return headers;
}

async function fetchGitHubJson<T>(url: string, headers: Record<string, string>): Promise<T> {
  const response = await fetch(url, { headers });
  if (response.status === 404) {
    throw AppError.notFound('GitHub user or repository was not found (or is private).', 'GITHUB_NOT_FOUND');
  }
  if (response.status === 403 || response.status === 429) {
    throw AppError.tooManyRequests(
      'GitHub API rate limit reached. Provide an authorized GITHUB_TOKEN or OAuth token for higher quotas.'
    );
  }
  if (!response.ok) {
    throw AppError.badRequest(`GitHub API error (${response.status})`, undefined, 'GITHUB_API_ERROR');
  }
  return (await response.json()) as T;
}

export function parseGitHubRepoInput(repoInput: string): { owner: string; repo: string } {
  const trimmed = repoInput.trim().replace(/\.git$/i, '').replace(/\/+$/, '');
  const urlMatch = trimmed.match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/i);
  if (urlMatch) {
    return { owner: urlMatch[1], repo: urlMatch[2] };
  }
  const slugMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (slugMatch) {
    return { owner: slugMatch[1], repo: slugMatch[2] };
  }
  throw AppError.badRequest(
    'Provide repository as "owner/repo" or full GitHub URL (e.g. https://github.com/owner/repo).',
    undefined,
    'INVALID_GITHUB_REPO'
  );
}

export async function syncGitHubProfile(username: string, tokenOverride?: string): Promise<GitHubSyncMetrics> {
  const headers = buildGitHubHeaders(tokenOverride);
  const safeUser = encodeURIComponent(username.trim());

  const user = await fetchGitHubJson<{
    login: string;
    name: string | null;
    bio: string | null;
    html_url: string;
    public_repos: number;
    followers: number;
    following: number;
  }>(`https://api.github.com/users/${safeUser}`, headers);

  const repos = await fetchGitHubJson<
    {
      name: string;
      full_name: string;
      description: string | null;
      language: string | null;
      stargazers_count: number;
      forks_count: number;
      fork: boolean;
      updated_at: string;
      html_url: string;
    }[]
  >(`https://api.github.com/users/${safeUser}/repos?sort=updated&per_page=100`, headers);

  const nonForks = repos.filter((r) => !r.fork);
  const langCounts = new Map<string, number>();
  let totalStars = 0;
  let totalForks = 0;

  for (const r of nonForks) {
    totalStars += r.stargazers_count;
    totalForks += r.forks_count;
    if (r.language) {
      langCounts.set(r.language, (langCounts.get(r.language) ?? 0) + 1);
    }
  }

  const topLanguages = Array.from(langCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([language, repoCount]) => ({ language, repoCount }));

  return {
    username: user.login,
    name: user.name,
    bio: user.bio,
    profileUrl: user.html_url,
    publicRepos: user.public_repos,
    followers: user.followers,
    following: user.following,
    totalStars,
    totalForks,
    topLanguages,
    recentRepos: nonForks.slice(0, 6).map((r) => ({
      name: r.name,
      fullName: r.full_name,
      description: r.description,
      language: r.language,
      stars: r.stargazers_count,
      forks: r.forks_count,
      updatedAt: r.updated_at,
      url: r.html_url,
    })),
    syncedAt: new Date().toISOString(),
    apiSource: 'github_rest_v3',
  };
}

export async function analyzeGitHubRepository(
  repoInput: string,
  tokenOverride?: string
): Promise<GitHubRepoAnalysis> {
  const { owner, repo } = parseGitHubRepoInput(repoInput);
  const headers = buildGitHubHeaders(tokenOverride);
  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

  const repoMeta = await fetchGitHubJson<{
    name: string;
    full_name: string;
    html_url: string;
    description: string | null;
    default_branch: string;
    topics?: string[];
    license: { spdx_id?: string; name?: string } | null;
    stargazers_count: number;
    forks_count: number;
    open_issues_count: number;
    archived: boolean;
    pushed_at: string;
  }>(base, headers);

  const [languagesMap, commitsList] = await Promise.all([
    fetchGitHubJson<Record<string, number>>(`${base}/languages`, headers),
    fetchGitHubJson<
      {
        commit: {
          message: string;
          author: { name?: string; email?: string; date?: string } | null;
        };
      }[]
    >(`${base}/commits?per_page=30`, headers).catch(() => []),
  ]);

  // Tree inspection (best-effort)
  let treeEntries: { path: string; type: string }[] = [];
  let truncatedTree = false;
  try {
    const treeResp = await fetchGitHubJson<{
      truncated?: boolean;
      tree?: { path: string; type: string }[];
    }>(`${base}/git/trees/${encodeURIComponent(repoMeta.default_branch)}?recursive=1`, headers);
    treeEntries = treeResp.tree ?? [];
    truncatedTree = Boolean(treeResp.truncated);
  } catch {
    const rootContents = await fetchGitHubJson<{ path: string; type: string }[]>(`${base}/contents`, headers).catch(
      () => []
    );
    treeEntries = rootContents;
  }

  // README inspection (best-effort; 404 means missing README)
  let hasReadme = false;
  let readmeText = '';
  try {
    const readmeResp = await fetch(`${base}/readme`, { headers });
    if (readmeResp.ok) {
      const json = (await readmeResp.json()) as { content?: string; encoding?: string };
      if (json.content && json.encoding === 'base64') {
        readmeText = Buffer.from(json.content, 'base64').toString('utf8');
        hasReadme = true;
      }
    }
  } catch {
    hasReadme = false;
  }

  // Language shares
  const totalBytes = Object.values(languagesMap).reduce((a, b) => a + b, 0);
  const languages = Object.entries(languagesMap)
    .sort((a, b) => b[1] - a[1])
    .map(([name, bytes]) => ({
      name,
      bytes,
      percentage: totalBytes > 0 ? Number(((bytes / totalBytes) * 100).toFixed(1)) : 0,
    }));

  // Structure signals
  const pathsLower = treeEntries.map((t) => t.path.toLowerCase());
  const topLevelDirs = Array.from(
    new Set(
      treeEntries
        .filter((t) => t.type === 'tree' && !t.path.includes('/'))
        .map((t) => t.path)
    )
  ).slice(0, 15);

  const hasSrcDirectory = pathsLower.some((p) => p === 'src' || p.startsWith('src/') || p.startsWith('app/'));
  const hasTestsDirectory = pathsLower.some(
    (p) =>
      p.includes('test') ||
      p.includes('spec') ||
      p.includes('__tests__')
  );
  const hasDocsDirectory = pathsLower.some((p) => p === 'docs' || p.startsWith('docs/'));
  const hasCiWorkflow = pathsLower.some((p) => p.startsWith('.github/workflows/'));
  const hasDockerConfig = pathsLower.some(
    (p) => p.endsWith('dockerfile') || p.endsWith('docker-compose.yml') || p.endsWith('docker-compose.yaml')
  );
  const hasDependencyManifest = pathsLower.some((p) =>
    ['package.json', 'pyproject.toml', 'requirements.txt', 'go.mod', 'cargo.toml', 'pom.xml'].includes(p)
  );

  // Commit history (never equated alone to coding ability)
  const uniqueAuthors = new Set(
    commitsList.map((c) => c.commit.author?.email || c.commit.author?.name || 'unknown')
  ).size;
  const latestCommitDate = commitsList[0]?.commit.author?.date ?? null;
  const oldestSampledDate = commitsList[commitsList.length - 1]?.commit.author?.date ?? null;
  const descriptiveMessages = commitsList.filter((c) => {
    const firstLine = (c.commit.message || '').split('\n')[0].trim();
    return firstLine.length >= 12 && !/^(wip|fix|update|test|commit)$/i.test(firstLine);
  }).length;
  const descriptiveMessageRatioPct =
    commitsList.length > 0 ? Math.round((descriptiveMessages / commitsList.length) * 100) : 0;

  // Documentation headings
  const headings = readmeText
    .split('\n')
    .filter((line) => /^#{1,3}\s+/.test(line))
    .map((h) => h.replace(/^#{1,3}\s+/, '').trim())
    .slice(0, 12);
  const readmeLower = readmeText.toLowerCase();
  const hasSetupSection = /(install|setup|getting started|prerequisites)/i.test(readmeLower);
  const hasUsageOrApiSection = /(usage|api|architecture|examples|endpoints)/i.test(readmeLower);

  // Complexity indicators
  const signals: string[] = [];
  const notes: string[] = [];
  if (languages.length >= 2) signals.push(`Multi-language stack (${languages.slice(0, 3).map((l) => l.name).join(', ')})`);
  if (hasSrcDirectory) signals.push('Modular source layout (src/ or app/)');
  if (hasTestsDirectory) signals.push('Automated tests detected');
  if (hasCiWorkflow) signals.push('CI/CD workflow configuration (.github/workflows)');
  if (hasDockerConfig) signals.push('Containerized setup (Dockerfile/Compose)');
  if (hasDocsDirectory || (hasReadme && readmeText.length >= 400)) {
    signals.push('Substantial project documentation');
  }

  if (!hasReadme) notes.push('Missing README documentation — add setup, architecture, and verification steps.');
  if (!hasTestsDirectory) notes.push('No automated test files detected in sampled repository tree.');
  if (!repoMeta.description) notes.push('Repository description is empty — add a concise summary for recruiters.');

  const level: GitHubRepoAnalysis['complexityIndicators']['level'] =
    signals.length >= 4 ? 'Substantial' : signals.length >= 2 ? 'Moderate' : 'Introductory';

  return {
    owner,
    repo: repoMeta.name,
    fullName: repoMeta.full_name,
    url: repoMeta.html_url,
    description: repoMeta.description,
    defaultBranch: repoMeta.default_branch,
    topics: repoMeta.topics ?? [],
    license: repoMeta.license?.spdx_id || repoMeta.license?.name || null,
    stars: repoMeta.stargazers_count,
    forks: repoMeta.forks_count,
    openIssues: repoMeta.open_issues_count,
    archived: repoMeta.archived,
    pushedAt: repoMeta.pushed_at,
    languages,
    structure: {
      totalFilesSampled: treeEntries.filter((t) => t.type === 'blob').length,
      truncatedTree,
      topLevelDirectories: topLevelDirs,
      hasSrcDirectory,
      hasTestsDirectory,
      hasDocsDirectory,
      hasCiWorkflow,
      hasDockerConfig,
      hasDependencyManifest,
    },
    commitHistory: {
      sampledCount: commitsList.length,
      uniqueAuthors,
      latestCommitDate,
      oldestSampledDate,
      descriptiveMessageRatioPct,
      recentMessages: commitsList.slice(0, 5).map((c) => (c.commit.message || '').split('\n')[0].trim()),
    },
    documentation: {
      hasReadme,
      readmeLengthChars: readmeText.length,
      headings,
      hasSetupSection,
      hasUsageOrApiSection,
    },
    complexityIndicators: {
      level,
      signals,
      notes,
    },
    disclaimer:
      'Commit count and repository metadata alone do not measure coding ability or engineering depth; indicators summarize structure, documentation, testing signals, and recent activity.',
    analyzedAt: new Date().toISOString(),
  };
}
