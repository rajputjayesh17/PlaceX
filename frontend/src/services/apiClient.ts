import {
  CertificateRecord,
  EvidenceWalletItem,
  GitHubRepoAnalysis,
  InternshipRecord,
  PlatformConnectionRecord,
  PlatformDescriptor,
  SalaryBenchmark,
  SupportedPlatformId,
} from '../types';
import { SkillIntelligenceReport } from '../intelligence/skillIntelligenceEngine';
import { CompanyRoleMatchResult, SalaryEstimatorReport } from '../intelligence/careerSalaryEngine';
import {
  AdaptiveRoadmapReport,
  AdaptiveRoadmapTask,
  CareerAssistantReply,
  PersonalizedCourseRecommendation,
  ResumeJdAnalysisResult,
} from '../intelligence/aiCareerEngine';

const CONFIGURED_API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim().replace(/\/+$/, '') || '';
const IS_LOCAL_HOST =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const API_BASE = CONFIGURED_API_BASE || (IS_LOCAL_HOST ? 'http://localhost:4000/api/v1' : '');
const ROOT_ORIGIN = API_BASE ? API_BASE.replace(/\/api\/v\d+\/?$/, '') : '';

export function isBackendConfigured(): boolean {
  return Boolean(API_BASE);
}

export interface BackendHealthStatus {
  reachable: boolean;
  status?: 'ok' | 'degraded';
  supabaseConfigured?: boolean;
  databaseReachable?: boolean;
  authReachable?: boolean;
  note?: string;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(path: string, options: RequestInit = {}, accessToken?: string | null): Promise<T> {
  if (!API_BASE) {
    throw new ApiClientError(
      503,
      'BACKEND_UNCONFIGURED',
      'Backend API URL (VITE_API_BASE_URL) is not configured for this deployment.'
    );
  }
  const headers = new Headers(options.headers);
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const resp = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const json = (await resp.json().catch(() => null)) as {
    success?: boolean;
    data?: T;
    error?: { code?: string; message?: string };
  } | null;

  if (!resp.ok || !json?.success) {
    throw new ApiClientError(
      resp.status,
      json?.error?.code ?? 'REQUEST_FAILED',
      json?.error?.message ?? `Request failed (${resp.status})`
    );
  }
  return json.data as T;
}

export async function checkBackendHealth(): Promise<BackendHealthStatus> {
  if (!ROOT_ORIGIN) {
    return {
      reachable: false,
      note: 'VITE_API_BASE_URL is not configured for this environment.',
    };
  }
  try {
    const resp = await fetch(`${ROOT_ORIGIN}/api/health`);
    const json = (await resp.json()) as {
      data?: {
        status?: 'ok' | 'degraded';
        note?: string;
        supabase?: { configured?: boolean; databaseReachable?: boolean; authReachable?: boolean };
      };
    };
    return {
      reachable: resp.ok,
      status: json.data?.status,
      supabaseConfigured: json.data?.supabase?.configured,
      databaseReachable: json.data?.supabase?.databaseReachable,
      authReachable: json.data?.supabase?.authReachable,
      note: json.data?.note,
    };
  } catch {
    return { reachable: false };
  }
}

export async function loginToBackend(email: string, password: string) {
  return requestJson<{
    user: { id: string; email: string; fullName: string; role: string };
    session: { accessToken: string; refreshToken: string; expiresAt: number };
  }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function fetchSupportedPlatforms(): Promise<PlatformDescriptor[]> {
  return requestJson<PlatformDescriptor[]>('/integrations/platforms');
}

export async function getGitHubOAuthUrlFromBackend(accessToken: string, redirectUri?: string) {
  const qs = redirectUri ? `?redirectUri=${encodeURIComponent(redirectUri)}` : '';
  return requestJson<{ authorizeUrl: string }>(`/integrations/github/oauth-url${qs}`, {}, accessToken);
}

export async function fetchProfileFromBackend(accessToken: string) {
  return requestJson<{
    id: string;
    email: string;
    full_name: string;
    college: string | null;
    degree: string | null;
    branch: string | null;
    graduation_year: number | null;
    cgpa: number | null;
    target_role: string | null;
    target_companies: string[] | null;
    technical_skills: string[] | null;
    preferred_locations: string[] | null;
    headline: string | null;
    bio: string | null;
    github_url: string | null;
    linkedin_url: string | null;
    portfolio_url: string | null;
  }>('/profile/me', {}, accessToken);
}

export async function fetchPlatformsFromBackend(accessToken: string): Promise<PlatformConnectionRecord[]> {
  const rows = await requestJson<Record<string, unknown>[]>('/profile/platforms', {}, accessToken);
  return rows.map((r) => ({
    id: String(r.id),
    platform: r.platform as SupportedPlatformId,
    username: String(r.username ?? ''),
    profileUrl: String(r.profile_url ?? ''),
    connectionStatus: (r.connection_status as PlatformConnectionRecord['connectionStatus']) ?? 'connected',
    capabilityMode: (r.capability_mode as PlatformConnectionRecord['capabilityMode']) ?? 'url_upload_import_only',
    verificationStatus: (r.verification_status as PlatformConnectionRecord['verificationStatus']) ?? 'unverified',
    verifiedAt: (r.verified_at as string | null) ?? null,
    lastSyncedAt: (r.last_synced_at as string | null) ?? null,
    metricsJson: (r.metrics_json as Record<string, unknown>) ?? {},
    limitationsNote: String(r.limitations_note ?? ''),
  }));
}

export async function fetchCertificatesFromBackend(accessToken: string): Promise<CertificateRecord[]> {
  const rows = await requestJson<Record<string, unknown>[]>('/profile/certificates', {}, accessToken);
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    issuer: String(r.issuer),
    credentialId: (r.credential_id as string | undefined) ?? undefined,
    credentialUrl: (r.credential_url as string | undefined) ?? undefined,
    issuedOn: (r.issued_on as string | undefined) ?? undefined,
    fileName: (r.file_name as string | undefined) ?? undefined,
    mimeType: (r.mime_type as string | undefined) ?? undefined,
    fileSizeBytes: typeof r.file_size_bytes === 'number' ? r.file_size_bytes : undefined,
    sourcePlatform: String(r.source_platform ?? 'direct'),
    verificationStatus: (r.verification_status as CertificateRecord['verificationStatus']) ?? 'manually_submitted',
    verifiedAt: (r.verified_at as string | null) ?? null,
    createdAt: String(r.created_at),
  }));
}

export async function fetchProjectsFromBackend(accessToken: string) {
  const rows = await requestJson<Record<string, unknown>[]>('/profile/projects', {}, accessToken);
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    stack: Array.isArray(r.tech_stack) ? (r.tech_stack as string[]) : [],
    summary: String(r.summary ?? ''),
    impactMetric: String(r.impact_metric ?? ''),
    repoUrl: String(r.repo_url ?? ''),
  }));
}

export async function updateProfileOnBackend(accessToken: string, patch: Record<string, unknown>) {
  return requestJson('/profile/me', { method: 'PATCH', body: JSON.stringify(patch) }, accessToken);
}

export async function connectPlatformOnBackend(
  accessToken: string,
  payload: { platform: SupportedPlatformId; username: string; profileUrl: string }
) {
  return requestJson<PlatformConnectionRecord>(
    '/integrations/connect',
    { method: 'POST', body: JSON.stringify(payload) },
    accessToken
  );
}

export async function syncPlatformOnBackend(
  accessToken: string,
  platform: SupportedPlatformId,
  username?: string
) {
  return requestJson<PlatformConnectionRecord>(
    `/integrations/${platform}/sync`,
    { method: 'POST', body: JSON.stringify({ username }) },
    accessToken
  );
}

export async function importPlatformOnBackend(
  accessToken: string,
  platform: SupportedPlatformId,
  payload: Record<string, unknown>
) {
  return requestJson<{
    connection: PlatformConnectionRecord;
    importedCertificatesCount: number;
    importedInternshipsCount: number;
    classification: 'imported';
  }>(`/integrations/${platform}/import`, { method: 'POST', body: JSON.stringify(payload) }, accessToken);
}

export async function analyzeGitHubRepoOnBackend(
  accessToken: string,
  repository: string,
  saveToProjects = false
) {
  return requestJson<{ analysis: GitHubRepoAnalysis; savedProject: unknown }>(
    '/integrations/github/analyze',
    { method: 'POST', body: JSON.stringify({ repository, saveToProjects }) },
    accessToken
  );
}

export async function uploadCertificateOnBackend(accessToken: string, formData: FormData) {
  return requestJson<CertificateRecord>(
    '/profile/certificates/upload',
    { method: 'POST', body: formData },
    accessToken
  );
}

export async function getCertificateDownloadUrlOnBackend(accessToken: string, certificateId: string) {
  return requestJson<{ signedUrl: string; fileName: string; expiresInSeconds: number }>(
    `/profile/certificates/${certificateId}/download-url`,
    {},
    accessToken
  );
}

export async function fetchEvidenceWalletOnBackend(accessToken: string) {
  return requestJson<{
    summary: {
      total: number;
      verified: number;
      imported: number;
      manually_submitted: number;
      unverified: number;
    };
    items: EvidenceWalletItem[];
  }>('/profile/evidence-wallet', {}, accessToken);
}

export async function fetchLearningSessionsFromBackend(accessToken: string) {
  const rows = await requestJson<Record<string, unknown>[]>('/learning/sessions', {}, accessToken);
  return rows.map((r) => ({
    id: String(r.id),
    date: String(r.session_date),
    topic: String(r.topic),
    category: (r.category as import('../types').SkillCategory) || 'DSA & Algorithms',
    minutes: Number(r.duration_minutes ?? 1),
    resourceType: (r.resource_type as import('../types').StudySession['resourceType']) || 'Manual Study Entry',
    notes: String(r.notes ?? ''),
    source: (r.source === 'extension' ? 'extension' : 'manual') as 'manual' | 'extension',
    platform: String(r.platform ?? 'manual'),
  }));
}

export async function createManualSessionOnBackend(
  accessToken: string,
  payload: { sessionDate: string; topic: string; category: string; durationMinutes: number; resourceType: string; notes: string }
) {
  return requestJson('/learning/sessions', { method: 'POST', body: JSON.stringify({ ...payload, source: 'manual', platform: 'manual' }) }, accessToken);
}

export async function clearExtensionSessionsOnBackend(accessToken: string) {
  return requestJson('/learning/sessions?source=extension', { method: 'DELETE' }, accessToken);
}

export interface CodingCaseResultDto {
  caseIndex: number;
  isHidden: boolean;
  passed: boolean;
  statusId: number;
  statusLabel: string;
  stdin?: string;
  expectedOutput?: string;
  actualOutput?: string;
  stderr?: string;
  compileOutput?: string;
  runtimeMs: number | null;
  memoryKb: number | null;
}

export interface CodingExecutionResultDto {
  executionMode: 'judge0_isolated' | 'demo_mode';
  language: 'python' | 'c' | 'cpp' | 'javascript';
  passedCount: number;
  totalCount: number;
  scorePercentage: number;
  verdict: string;
  maxRuntimeMs: number | null;
  maxMemoryKb: number | null;
  cases: CodingCaseResultDto[];
  demoNotice?: string;
}

export async function runSampleCodeOnBackend(
  accessToken: string,
  assessmentId: string,
  questionId: string,
  language: 'python' | 'c' | 'cpp' | 'javascript',
  sourceCode: string
) {
  return requestJson<CodingExecutionResultDto>(
    `/assessments/${assessmentId}/questions/${questionId}/run`,
    { method: 'POST', body: JSON.stringify({ language, sourceCode }) },
    accessToken
  );
}

export async function submitCodeOnBackend(
  accessToken: string,
  assessmentId: string,
  questionId: string,
  language: 'python' | 'c' | 'cpp' | 'javascript',
  sourceCode: string
) {
  return requestJson<{ execution: CodingExecutionResultDto; submission: unknown; result: unknown }>(
    `/assessments/${assessmentId}/questions/${questionId}/submit-code`,
    { method: 'POST', body: JSON.stringify({ language, sourceCode }) },
    accessToken
  );
}

export async function fetchInternshipsFromBackend(accessToken: string): Promise<InternshipRecord[]> {
  const rows = await requestJson<Record<string, unknown>[]>('/profile/internships', {}, accessToken);
  return rows.map((r) => ({
    id: String(r.id),
    companyName: String(r.company_name ?? ''),
    roleTitle: String(r.role_title ?? ''),
    location: (r.location as string | undefined) ?? undefined,
    startDate: String(r.start_date ?? ''),
    endDate: (r.end_date as string | null) ?? null,
    isCurrent: Boolean(r.is_current),
    highlights: String(r.highlights ?? ''),
    sourcePlatform: String(r.source_platform ?? 'direct'),
    verificationStatus: (r.verification_status as InternshipRecord['verificationStatus']) ?? 'manually_submitted',
    verifiedByOfficer: Boolean(r.verified_by_officer),
  }));
}

export async function createInternshipOnBackend(
  accessToken: string,
  payload: {
    companyName: string;
    roleTitle: string;
    location?: string;
    startDate: string;
    endDate?: string;
    isCurrent?: boolean;
    highlights: string;
  }
) {
  return requestJson<Record<string, unknown>>(
    '/profile/internships',
    { method: 'POST', body: JSON.stringify(payload) },
    accessToken
  );
}

export async function deleteInternshipOnBackend(accessToken: string, id: string) {
  return requestJson<{ id: string }>(`/profile/internships/${id}`, { method: 'DELETE' }, accessToken);
}

export async function fetchSkillIntelligenceFromBackend(
  accessToken: string,
  role?: string
): Promise<SkillIntelligenceReport> {
  const qs = role ? `?role=${encodeURIComponent(role)}` : '';
  return requestJson<SkillIntelligenceReport>(`/skills/intelligence${qs}`, {}, accessToken);
}

export async function fetchCompanyRoleMatchesFromBackend(
  accessToken: string,
  params: { category?: string; role?: string; city?: string } = {}
) {
  const sp = new URLSearchParams();
  if (params.category) sp.set('category', params.category);
  if (params.role) sp.set('role', params.role);
  if (params.city) sp.set('city', params.city);
  const qs = sp.toString() ? `?${sp.toString()}` : '';
  return requestJson<{
    targetRole: string;
    studentCgpa: number | null;
    dataMode: string;
    matches: CompanyRoleMatchResult[];
  }>(`/companies/matches${qs}`, {}, accessToken);
}

export async function fetchSalaryIntelligenceFromBackend(
  accessToken: string,
  params: { role?: string; city?: string; experienceBand?: string; company?: string } = {}
) {
  const sp = new URLSearchParams();
  if (params.role) sp.set('role', params.role);
  if (params.city) sp.set('city', params.city);
  if (params.experienceBand) sp.set('experienceBand', params.experienceBand);
  if (params.company) sp.set('company', params.company);
  const qs = sp.toString() ? `?${sp.toString()}` : '';
  return requestJson<{
    verifiedDbRecordsCount: number;
    studentReportedDbRecordsCount: number;
    referenceRecordsCount: number;
    records: Array<{
      id: string;
      companyName: string | null;
      companyCategory?: import('../types').CompanyCategory;
      role: string;
      location: string;
      experienceBand: SalaryBenchmark['experienceBand'];
      year: number;
      p25Lpa: number;
      p50Lpa: number;
      p75Lpa: number;
      p90Lpa: number;
      baseSharePct: number;
      bonusSharePct: number;
      equitySharePct: number;
      fixedBaseMedianLpa: number;
      variableMedianLpa: number;
      equityAnnualMedianLpa: number;
      source: string;
      compensationType: SalaryBenchmark['compensationType'];
      verificationStatus: SalaryBenchmark['verificationStatus'];
      sampleSize: number;
    }>;
    estimate: SalaryEstimatorReport;
  }>(`/companies/salary-intelligence${qs}`, {}, accessToken);
}

export async function simulateSalaryOnBackend(
  accessToken: string,
  payload: {
    targetRole?: string;
    targetCity?: string;
    experienceBand?: 'Campus Fresher' | '0-1 Years' | '1-3 Years';
    dsaScore?: number;
    devScore?: number;
    assessmentReadinessPct?: number;
    verifiedProjectsCount?: number;
    internshipsCount?: number;
  }
) {
  return requestJson<{ baseline: SalaryEstimatorReport; simulated: SalaryEstimatorReport }>(
    '/companies/salary-simulate',
    { method: 'POST', body: JSON.stringify(payload) },
    accessToken
  );
}

export async function createSalaryRecordOnBackend(
  accessToken: string,
  payload: {
    companyName?: string;
    roleTitle: string;
    city: string;
    experienceBand: string;
    p25Lpa: number;
    p50Lpa: number;
    p75Lpa: number;
    p90Lpa: number;
    baseSharePct: number;
    bonusSharePct: number;
    equitySharePct: number;
    recordedYear: number;
    source: string;
    compensationType: string;
  }
) {
  return requestJson<Record<string, unknown>>(
    '/companies/salaries',
    { method: 'POST', body: JSON.stringify(payload) },
    accessToken
  );
}

export async function fetchCoursesFromBackend(accessToken: string, targetCompany?: string) {
  const qs = targetCompany ? `?targetCompany=${encodeURIComponent(targetCompany)}` : '';
  return requestJson<PersonalizedCourseRecommendation[]>(`/learning/courses${qs}`, {}, accessToken);
}

export async function generateAdaptivePlanOnBackend(
  accessToken: string,
  payload: {
    targetCompany?: string;
    targetRole?: string;
    weakTopics?: string[];
    weeklyHoursAvailable: number;
    placementDeadline: string;
    referenceDate?: string;
    persist?: boolean;
  }
) {
  return requestJson<AdaptiveRoadmapReport>(
    '/learning/plans/adaptive',
    { method: 'POST', body: JSON.stringify(payload) },
    accessToken
  );
}

export async function rebalancePlanOnBackend(
  accessToken: string,
  payload: {
    targetCompany: string;
    targetRole: string;
    weeklyHoursAvailable: number;
    placementDeadline: string;
    referenceDate?: string;
    existingTasks: AdaptiveRoadmapTask[];
  }
) {
  return requestJson<AdaptiveRoadmapReport>(
    '/learning/plans/rebalance',
    { method: 'POST', body: JSON.stringify(payload) },
    accessToken
  );
}

export async function askCareerAssistantOnBackend(
  accessToken: string,
  payload: {
    question: string;
    targetCompany?: string;
    targetRole?: string;
    untrustedContextText?: string;
  }
) {
  return requestJson<CareerAssistantReply>(
    '/learning/assistant/chat',
    { method: 'POST', body: JSON.stringify(payload) },
    accessToken
  );
}

export async function analyzeResumeJdOnBackend(
  accessToken: string,
  payload: {
    resumeText: string;
    jobDescriptionText: string;
    targetRole: string;
    targetCompany?: string;
  }
) {
  return requestJson<ResumeJdAnalysisResult>(
    '/resumes/analyze-jd',
    { method: 'POST', body: JSON.stringify(payload) },
    accessToken
  );
}

/**
 * Direct read-only public GitHub API call used strictly when the local backend
 * server is not running; never fabricates mock repository metrics.
 */
export async function analyzePublicGitHubDirect(repoInput: string): Promise<GitHubRepoAnalysis> {
  const clean = repoInput.trim().replace(/\.git$/i, '').replace(/\/+$/, '');
  const m = clean.match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/i) || clean.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (!m) {
    throw new Error('Enter repository as "owner/repo" or https://github.com/owner/repo');
  }
  const [, owner, repo] = m;
  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const [metaResp, langResp, commitsResp] = await Promise.all([
    fetch(base),
    fetch(`${base}/languages`),
    fetch(`${base}/commits?per_page=20`),
  ]);
  if (!metaResp.ok) {
    throw new Error(`GitHub public API returned ${metaResp.status} (repo may not exist, is private, or rate limit hit).`);
  }
  const meta = (await metaResp.json()) as {
    name: string;
    full_name: string;
    html_url: string;
    description: string | null;
    default_branch: string;
    topics?: string[];
    license?: { spdx_id?: string; name?: string } | null;
    stargazers_count: number;
    forks_count: number;
    open_issues_count: number;
    archived: boolean;
    pushed_at: string;
  };
  const langsRaw = langResp.ok ? ((await langResp.json()) as Record<string, number>) : {};
  const commitsRaw = commitsResp.ok
    ? ((await commitsResp.json()) as { commit: { message: string; author?: { email?: string; name?: string; date?: string } } }[])
    : [];
  const treeResp = await fetch(`${base}/git/trees/${encodeURIComponent(meta.default_branch)}?recursive=1`);
  const treeJson = treeResp.ok ? ((await treeResp.json()) as { truncated?: boolean; tree?: { path: string; type: string }[] }) : { tree: [] };
  const entries = treeJson.tree ?? [];
  const pathsLower = entries.map((e) => e.path.toLowerCase());
  const readmeResp = await fetch(`${base}/readme`);
  let readmeText = '';
  if (readmeResp.ok) {
    const rj = (await readmeResp.json()) as { content?: string; encoding?: string };
    if (rj.content && rj.encoding === 'base64') readmeText = atob(rj.content.replace(/\n/g, ''));
  }

  const totalBytes = Object.values(langsRaw).reduce((a, b) => a + b, 0);
  const languages = Object.entries(langsRaw)
    .sort((a, b) => b[1] - a[1])
    .map(([name, bytes]) => ({
      name,
      bytes,
      percentage: totalBytes > 0 ? Number(((bytes / totalBytes) * 100).toFixed(1)) : 0,
    }));

  const hasSrcDirectory = pathsLower.some((p) => p === 'src' || p.startsWith('src/') || p.startsWith('app/'));
  const hasTestsDirectory = pathsLower.some((p) => p.includes('test') || p.includes('spec') || p.includes('__tests__'));
  const hasDocsDirectory = pathsLower.some((p) => p === 'docs' || p.startsWith('docs/'));
  const hasCiWorkflow = pathsLower.some((p) => p.startsWith('.github/workflows/'));
  const hasDockerConfig = pathsLower.some((p) => p.endsWith('dockerfile') || p.endsWith('docker-compose.yml'));
  const hasDependencyManifest = pathsLower.some((p) => ['package.json', 'pyproject.toml', 'requirements.txt', 'go.mod'].includes(p));

  const signals: string[] = [];
  if (languages.length >= 2) signals.push(`Multi-language stack (${languages.slice(0, 3).map((l) => l.name).join(', ')})`);
  if (hasSrcDirectory) signals.push('Modular source directory');
  if (hasTestsDirectory) signals.push('Automated tests detected');
  if (hasCiWorkflow) signals.push('CI/CD workflow detected');
  if (hasDockerConfig) signals.push('Container config detected');
  if (readmeText.length >= 400 || hasDocsDirectory) signals.push('Documented project');

  return {
    owner,
    repo: meta.name,
    fullName: meta.full_name,
    url: meta.html_url,
    description: meta.description,
    defaultBranch: meta.default_branch,
    topics: meta.topics ?? [],
    license: meta.license?.spdx_id ?? meta.license?.name ?? null,
    stars: meta.stargazers_count,
    forks: meta.forks_count,
    openIssues: meta.open_issues_count,
    archived: meta.archived,
    pushedAt: meta.pushed_at,
    languages,
    structure: {
      totalFilesSampled: entries.filter((e) => e.type === 'blob').length,
      truncatedTree: Boolean(treeJson.truncated),
      topLevelDirectories: Array.from(new Set(entries.filter((e) => e.type === 'tree' && !e.path.includes('/')).map((e) => e.path))).slice(0, 12),
      hasSrcDirectory,
      hasTestsDirectory,
      hasDocsDirectory,
      hasCiWorkflow,
      hasDockerConfig,
      hasDependencyManifest,
    },
    commitHistory: {
      sampledCount: commitsRaw.length,
      uniqueAuthors: new Set(commitsRaw.map((c) => c.commit.author?.email || c.commit.author?.name || 'unknown')).size,
      latestCommitDate: commitsRaw[0]?.commit.author?.date ?? null,
      oldestSampledDate: commitsRaw[commitsRaw.length - 1]?.commit.author?.date ?? null,
      descriptiveMessageRatioPct: commitsRaw.length
        ? Math.round((commitsRaw.filter((c) => (c.commit.message || '').split('\n')[0].trim().length >= 12).length / commitsRaw.length) * 100)
        : 0,
      recentMessages: commitsRaw.slice(0, 5).map((c) => (c.commit.message || '').split('\n')[0].trim()),
    },
    documentation: {
      hasReadme: readmeText.length > 0,
      readmeLengthChars: readmeText.length,
      headings: readmeText.split('\n').filter((l) => /^#{1,3}\s+/.test(l)).map((h) => h.replace(/^#{1,3}\s+/, '').trim()).slice(0, 10),
      hasSetupSection: /(install|setup|getting started)/i.test(readmeText),
      hasUsageOrApiSection: /(usage|api|architecture|endpoints)/i.test(readmeText),
    },
    complexityIndicators: {
      level: signals.length >= 4 ? 'Substantial' : signals.length >= 2 ? 'Moderate' : 'Introductory',
      signals,
      notes: !hasTestsDirectory ? ['No automated tests detected in sampled repository tree.'] : [],
    },
    disclaimer:
      'Commit count and repository metadata alone do not measure coding ability or engineering depth; indicators summarize structure, documentation, testing signals, and recent activity.',
    analyzedAt: new Date().toISOString(),
  };
}
