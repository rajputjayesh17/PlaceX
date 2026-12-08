import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Code2,
  ExternalLink,
  FileUp,
  FolderGit2,
  GitBranch,
  Link2,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUPPORTED_PLATFORMS_FALLBACK } from '../data/mockData';
import {
  analyzeGitHubRepoOnBackend,
  analyzePublicGitHubDirect,
  BackendHealthStatus,
  checkBackendHealth,
  connectPlatformOnBackend,
  fetchEvidenceWalletOnBackend,
  fetchSupportedPlatforms,
  getCertificateDownloadUrlOnBackend,
  getGitHubOAuthUrlFromBackend,
  importPlatformOnBackend,
  isBackendConfigured,
  loginToBackend,
  syncPlatformOnBackend,
  uploadCertificateOnBackend,
} from '../services/apiClient';
import {
  CertificateRecord,
  EvidenceClassification,
  EvidenceWalletItem,
  GitHubRepoAnalysis,
  PlatformConnectionRecord,
  PlatformDescriptor,
  SupportedPlatformId,
} from '../types';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  Tabs,
  Textarea,
} from '../components/ui';

type MainTab = 'platforms' | 'github-analyzer' | 'certificates' | 'wallet';
type WalletFilter = 'all' | EvidenceClassification;
type CategoryFilter = 'all' | PlatformDescriptor['category'];

const CLASSIFICATION_META: Record<
  EvidenceClassification,
  { label: string; tone: 'emerald' | 'blue' | 'amber' | 'neutral' }
> = {
  verified: { label: 'Verified', tone: 'emerald' },
  imported: { label: 'Imported', tone: 'blue' },
  manually_submitted: { label: 'Manually Submitted', tone: 'amber' },
  unverified: { label: 'Unverified', tone: 'neutral' },
};

export const IntegrationsPage: React.FC = () => {
  const {
    backendToken,
    setBackendToken,
    hydrateFromBackend,
    platformConnections,
    upsertPlatformConnection,
    certificates,
    addCertificate,
    removeCertificate,
    evidenceWallet: localWallet,
    addProject,
    recordGitHubAnalysis,
    pushToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<MainTab>('platforms');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [walletFilter, setWalletFilter] = useState<WalletFilter>('all');
  const [platformsCatalog, setPlatformsCatalog] = useState<PlatformDescriptor[]>(SUPPORTED_PLATFORMS_FALLBACK);

  const [health, setHealth] = useState<BackendHealthStatus>({ reachable: false });
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [remoteWallet, setRemoteWallet] = useState<EvidenceWalletItem[] | null>(null);

  // Connect Platform Modal
  const [connectTarget, setConnectTarget] = useState<PlatformDescriptor | null>(null);
  const [connectUsername, setConnectUsername] = useState('');
  const [connectUrl, setConnectUrl] = useState('');

  // Import JSON / CSV Modal
  const [importTarget, setImportTarget] = useState<PlatformDescriptor | null>(null);
  const [importFormat, setImportFormat] = useState<'json' | 'csv'>('json');
  const [importJsonText, setImportJsonText] = useState(
    JSON.stringify(
      {
        metrics: { totalSolved: 145, contestRating: 1620 },
        certificates: [{ title: 'Course Completion Certificate', issuedOn: '2026-11-10' }],
      },
      null,
      2
    )
  );
  const [importCsvText, setImportCsvText] = useState(
    'Company Name,Title,Location,Start Date,End Date,Description\nAcme Corp,Backend Intern,Bengaluru,2026-05-01,2026-07-31,Built REST services'
  );

  // Backend Login Modal
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // GitHub Project Analyzer
  const [repoInput, setRepoInput] = useState('vitejs/vite');
  const [saveAnalyzed, setSaveAnalyzed] = useState(false);
  const [analyzingRepo, setAnalyzingRepo] = useState(false);
  const [repoAnalysis, setRepoAnalysis] = useState<GitHubRepoAnalysis | null>(null);
  const [repoError, setRepoError] = useState('');

  // Certificate Upload Form
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certPlatform, setCertPlatform] = useState<SupportedPlatformId | 'direct'>('coursera');
  const [certCredentialId, setCertCredentialId] = useState('');
  const [certCredentialUrl, setCertCredentialUrl] = useState('');
  const [certIssuedOn, setCertIssuedOn] = useState('2026-11-15');
  const [certFile, setCertFile] = useState<File | null>(null);
  const [uploadingCert, setUploadingCert] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const refreshBackendStatus = async () => {
    setCheckingHealth(true);
    const status = await checkBackendHealth();
    setHealth(status);
    if (status.reachable) {
      fetchSupportedPlatforms()
        .then((list) => setPlatformsCatalog(list))
        .catch(() => {});
      if (backendToken) {
        fetchEvidenceWalletOnBackend(backendToken)
          .then((res) => setRemoteWallet(res.items))
          .catch(() => setRemoteWallet(null));
      }
    }
    setCheckingHealth(false);
  };

  useEffect(() => {
    void refreshBackendStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backendToken]);

  const activeWalletItems = remoteWallet ?? localWallet;

  const filteredPlatforms = useMemo(
    () =>
      categoryFilter === 'all'
        ? platformsCatalog
        : platformsCatalog.filter((p) => p.category === categoryFilter),
    [platformsCatalog, categoryFilter]
  );

  const filteredWallet = useMemo(
    () =>
      walletFilter === 'all'
        ? activeWalletItems
        : activeWalletItems.filter((item) => item.verificationStatus === walletFilter),
    [activeWalletItems, walletFilter]
  );

  const openConnectModal = (desc: PlatformDescriptor) => {
    const existing = platformConnections.find((c) => c.platform === desc.id);
    setConnectTarget(desc);
    setConnectUsername(existing?.username ?? '');
    setConnectUrl(existing?.profileUrl ?? `https://${desc.urlHostHints[0]}/`);
  };

  const handleSaveConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connectTarget || !connectUsername.trim() || !connectUrl.trim()) return;

    if (backendToken && health.reachable && health.supabaseConfigured) {
      try {
        const saved = await connectPlatformOnBackend(backendToken, {
          platform: connectTarget.id,
          username: connectUsername.trim(),
          profileUrl: connectUrl.trim(),
        });
        upsertPlatformConnection(saved);
        pushToast({ title: `${connectTarget.displayName} saved to backend`, tone: 'success' });
        setConnectTarget(null);
        return;
      } catch (err) {
        pushToast({
          title: 'Backend validation rejected connection',
          description: err instanceof Error ? err.message : 'Check URL host',
          tone: 'warning',
        });
        return;
      }
    }

    const record: PlatformConnectionRecord = {
      id: `pc-${connectTarget.id}-${Date.now()}`,
      platform: connectTarget.id,
      username: connectUsername.trim(),
      profileUrl: connectUrl.trim(),
      connectionStatus: connectTarget.supportsLiveSync ? 'connected' : 'manual_only',
      capabilityMode: connectTarget.capabilityMode,
      verificationStatus: 'unverified',
      verifiedAt: null,
      lastSyncedAt: null,
      metricsJson: {},
      limitationsNote: connectTarget.limitations,
    };
    upsertPlatformConnection(record);
    pushToast({
      title: `${connectTarget.displayName} linked locally (Demo Mode)`,
      description: 'Connect backend + Supabase credentials for cloud persistence.',
      tone: 'info',
    });
    setConnectTarget(null);
  };

  const handleSyncPlatform = async (desc: PlatformDescriptor) => {
    const existing = platformConnections.find((c) => c.platform === desc.id);
    if (!desc.supportsLiveSync) {
      pushToast({
        title: `${desc.displayName}: live sync unavailable`,
        description: desc.limitations,
        tone: 'warning',
      });
      return;
    }
    if (!existing?.username) {
      openConnectModal(desc);
      return;
    }

    setSyncingId(desc.id);
    try {
      if (backendToken && health.reachable && health.supabaseConfigured) {
        const synced = await syncPlatformOnBackend(backendToken, desc.id, existing.username);
        upsertPlatformConnection(synced);
        pushToast({ title: `Synced ${desc.displayName} via official API`, tone: 'success' });
      } else {
        // Public unauthenticated official API probe for GitHub/Codeforces/GitLab when running standalone
        if (desc.id === 'github') {
          const resp = await fetch(`https://api.github.com/users/${encodeURIComponent(existing.username)}`);
          if (!resp.ok) throw new Error(`GitHub public API returned ${resp.status}`);
          const gh = (await resp.json()) as { public_repos: number; followers: number; html_url: string };
          upsertPlatformConnection({
            ...existing,
            connectionStatus: 'connected',
            verificationStatus: 'verified',
            verifiedAt: new Date().toISOString(),
            lastSyncedAt: new Date().toISOString(),
            profileUrl: gh.html_url,
            metricsJson: { publicRepos: gh.public_repos, followers: gh.followers },
          });
        } else if (desc.id === 'codeforces') {
          const resp = await fetch(
            `https://codeforces.com/api/user.info?handles=${encodeURIComponent(existing.username)}`
          );
          const cf = (await resp.json()) as {
            status: string;
            result?: { rating?: number; maxRating?: number; rank?: string }[];
          };
          if (cf.status !== 'OK' || !cf.result?.[0]) throw new Error('Codeforces handle not found');
          upsertPlatformConnection({
            ...existing,
            connectionStatus: 'connected',
            verificationStatus: 'verified',
            verifiedAt: new Date().toISOString(),
            lastSyncedAt: new Date().toISOString(),
            metricsJson: {
              rating: cf.result[0].rating ?? null,
              maxRating: cf.result[0].maxRating ?? null,
              rank: cf.result[0].rank ?? null,
            },
          });
        } else if (desc.id === 'gitlab') {
          const resp = await fetch(
            `https://gitlab.com/api/v4/users?username=${encodeURIComponent(existing.username)}`
          );
          const gl = (await resp.json()) as { id: number; web_url: string }[];
          if (!Array.isArray(gl) || !gl[0]) throw new Error('GitLab username not found');
          upsertPlatformConnection({
            ...existing,
            connectionStatus: 'connected',
            verificationStatus: 'verified',
            verifiedAt: new Date().toISOString(),
            lastSyncedAt: new Date().toISOString(),
            profileUrl: gl[0].web_url,
            metricsJson: { gitlabUserId: gl[0].id },
          });
        }
        pushToast({
          title: `Synced ${desc.displayName} via official public API`,
          description: 'Stored locally in browser (connect backend for DB persistence).',
          tone: 'success',
        });
      }
    } catch (err) {
      pushToast({
        title: `${desc.displayName} sync failed`,
        description: err instanceof Error ? err.message : 'Network or rate-limit error',
        tone: 'warning',
      });
    } finally {
      setSyncingId(null);
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importTarget) return;

    let payloadToSend: Record<string, unknown> = {};
    let parsedLocal: { metrics?: Record<string, unknown>; certificates?: { title: string; issuedOn?: string }[] } = {};

    if (importFormat === 'csv') {
      if (!importCsvText.trim()) {
        pushToast({ title: 'CSV content is empty', tone: 'warning' });
        return;
      }
      payloadToSend = { csvText: importCsvText.trim() };
      const lines = importCsvText.trim().split(/\r?\n/).filter(Boolean);
      parsedLocal = {
        metrics: { csvRowsImported: Math.max(0, lines.length - 1) },
        certificates: [],
      };
    } else {
      try {
        parsedLocal = JSON.parse(importJsonText);
        payloadToSend = parsedLocal;
      } catch {
        pushToast({ title: 'Invalid JSON syntax', tone: 'warning' });
        return;
      }
    }

    if (backendToken && health.reachable && health.supabaseConfigured) {
      try {
        const res = await importPlatformOnBackend(backendToken, importTarget.id, payloadToSend);
        upsertPlatformConnection(res.connection);
        pushToast({
          title: `Imported data from ${importTarget.displayName}`,
          description: `Classified as "Imported" · ${res.importedCertificatesCount} cert(s), ${res.importedInternshipsCount} internship(s).`,
          tone: 'success',
        });
        setImportTarget(null);
        return;
      } catch (err) {
        pushToast({
          title: 'Import failed',
          description: err instanceof Error ? err.message : 'Check payload schema',
          tone: 'warning',
        });
        return;
      }
    }

    const existing = platformConnections.find((c) => c.platform === importTarget.id);
    const now = new Date().toISOString();
    upsertPlatformConnection({
      id: existing?.id ?? `pc-imp-${Date.now()}`,
      platform: importTarget.id,
      username: existing?.username ?? 'imported-user',
      profileUrl: existing?.profileUrl ?? `https://${importTarget.urlHostHints[0]}`,
      connectionStatus: 'manual_only',
      capabilityMode: importTarget.capabilityMode,
      verificationStatus: 'imported',
      verifiedAt: null,
      lastSyncedAt: now,
      metricsJson: { ...(existing?.metricsJson ?? {}), ...(parsedLocal.metrics ?? {}) },
      limitationsNote: importTarget.limitations,
    });

    for (const c of parsedLocal.certificates ?? []) {
      addCertificate({
        id: `cert-imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: c.title,
        issuer: importTarget.displayName,
        issuedOn: c.issuedOn,
        sourcePlatform: importTarget.id,
        verificationStatus: 'imported',
        verifiedAt: null,
        createdAt: now,
      });
    }

    pushToast({
      title: `Imported ${importTarget.displayName} ${importFormat.toUpperCase()} export locally`,
      description: 'Marked as "Imported" in Evidence Wallet.',
      tone: 'success',
    });
    setImportTarget(null);
  };

  const handleAnalyzeRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoInput.trim()) return;
    setAnalyzingRepo(true);
    setRepoError('');
    try {
      let result: GitHubRepoAnalysis;
      if (backendToken && health.reachable && health.supabaseConfigured) {
        const res = await analyzeGitHubRepoOnBackend(backendToken, repoInput.trim(), saveAnalyzed);
        result = res.analysis;
      } else {
        result = await analyzePublicGitHubDirect(repoInput.trim());
        if (saveAnalyzed) {
          addProject({
            title: result.repo,
            stack: result.languages.slice(0, 5).map((l) => l.name),
            summary: result.description || `GitHub repository ${result.fullName}`,
            impactMetric: `${result.complexityIndicators.level} structure · ${result.stars} stars`,
            repoUrl: result.url,
          });
        }
      }
      setRepoAnalysis(result);
      recordGitHubAnalysis(result);
      pushToast({ title: `Analyzed ${result.fullName}`, tone: 'success' });
    } catch (err) {
      setRepoError(err instanceof Error ? err.message : 'Unable to analyze GitHub repository.');
    } finally {
      setAnalyzingRepo(false);
    }
  };

  const handleUploadCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certTitle.trim() || !certIssuer.trim()) return;

    if (certFile) {
      const validTypes = ['application/pdf', 'image/png', 'image/jpeg'];
      if (!validTypes.includes(certFile.type)) {
        pushToast({ title: 'Only PDF, PNG, or JPEG files are allowed.', tone: 'warning' });
        return;
      }
      if (certFile.size > 5 * 1024 * 1024) {
        pushToast({ title: 'File exceeds 5 MB limit.', tone: 'warning' });
        return;
      }
    }

    setUploadingCert(true);
    try {
      if (backendToken && health.reachable && health.supabaseConfigured && certFile) {
        const fd = new FormData();
        fd.append('file', certFile);
        fd.append('title', certTitle.trim());
        fd.append('issuer', certIssuer.trim());
        fd.append('sourcePlatform', certPlatform);
        if (certCredentialId.trim()) fd.append('credentialId', certCredentialId.trim());
        if (certCredentialUrl.trim()) fd.append('credentialUrl', certCredentialUrl.trim());
        if (certIssuedOn) fd.append('issuedOn', certIssuedOn);

        const created = await uploadCertificateOnBackend(backendToken, fd);
        addCertificate(created);
        pushToast({ title: 'Certificate uploaded to Supabase Storage', tone: 'success' });
      } else {
        const record: CertificateRecord = {
          id: `cert-${Date.now()}`,
          title: certTitle.trim(),
          issuer: certIssuer.trim(),
          credentialId: certCredentialId.trim() || undefined,
          credentialUrl: certCredentialUrl.trim() || undefined,
          issuedOn: certIssuedOn || undefined,
          fileName: certFile?.name,
          mimeType: certFile?.type,
          fileSizeBytes: certFile?.size,
          sourcePlatform: certPlatform,
          verificationStatus: 'manually_submitted',
          verifiedAt: null,
          createdAt: new Date().toISOString(),
        };
        addCertificate(record);
        pushToast({
          title: 'Certificate saved locally (Manually Submitted)',
          description: certFile
            ? 'File captured in demo metadata; attach backend + Supabase credentials for cloud Storage upload.'
            : 'Saved in local demo Evidence Wallet.',
          tone: 'info',
        });
      }
      setCertTitle('');
      setCertIssuer('');
      setCertCredentialId('');
      setCertCredentialUrl('');
      setCertFile(null);
    } catch (err) {
      pushToast({
        title: 'Certificate upload failed',
        description: err instanceof Error ? err.message : 'Check file format',
        tone: 'warning',
      });
    } finally {
      setUploadingCert(false);
    }
  };

  const handleBackendSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await loginToBackend(authEmail.trim(), authPassword);
      setBackendToken(res.session.accessToken);
      await hydrateFromBackend(res.session.accessToken).catch(() => {});
      setAuthModalOpen(false);
      pushToast({ title: `Connected & hydrated from backend as ${res.user.email}`, tone: 'success' });
    } catch (err) {
      pushToast({
        title: 'Backend authentication failed',
        description: err instanceof Error ? err.message : 'Check backend/.env and credentials',
        tone: 'warning',
      });
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Platform Integrations & Evidence Wallet"
        description="Connect external coding, learning, and career platforms transparently, analyze GitHub projects, and classify verified vs. submitted evidence."
        badge={
          <Badge tone={health.reachable && health.supabaseConfigured ? 'emerald' : 'amber'}>
            {health.reachable
              ? health.supabaseConfigured
                ? 'Backend + Supabase Connected'
                : 'Backend Running (Supabase .env Unconfigured)'
              : isBackendConfigured()
                ? 'Frontend Preview (Backend Offline)'
                : 'Frontend Preview (Backend URL Unset)'}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />}
              onClick={() => void refreshBackendStatus()}
            >
              Check Backend
            </Button>
            {backendToken ? (
              <Button size="sm" variant="secondary" onClick={() => setBackendToken(null)}>
                Disconnect Backend JWT
              </Button>
            ) : (
              <Button size="sm" leftIcon={<Server className="h-3.5 w-3.5" />} onClick={() => setAuthModalOpen(true)}>
                Backend Login
              </Button>
            )}
          </div>
        }
      />

      {/* KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Supported Platforms"
          value="11"
          delta="3 Official APIs · 8 URL/Upload/Import"
          icon={<Link2 className="h-4 w-4" />}
        />
        <StatCard
          label="Connected Accounts"
          value={platformConnections.length}
          delta={`${platformConnections.filter((p) => p.verificationStatus === 'verified').length} API-verified`}
          deltaTone="positive"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <StatCard
          label="Certificates Stored"
          value={certificates.length}
          helper="PDF, PNG, JPEG or credential URL"
          icon={<Award className="h-4 w-4" />}
        />
        <StatCard
          label="Evidence Wallet Items"
          value={activeWalletItems.length}
          delta={`${activeWalletItems.filter((w) => w.verificationStatus === 'verified').length} verified`}
          deltaTone="positive"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
      </div>

      {/* Main Navigation Tabs */}
      <Tabs
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: 'platforms', label: '11 Platforms', count: platformsCatalog.length },
          { value: 'github-analyzer', label: 'GitHub Project Analyzer' },
          { value: 'certificates', label: 'Certificates & Uploads', count: certificates.length },
          { value: 'wallet', label: 'Evidence Wallet', count: activeWalletItems.length },
        ]}
      />

      {/* TAB 1: 11 PLATFORMS */}
      {activeTab === 'platforms' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              size="sm"
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={[
                { value: 'all', label: 'All Platforms' },
                { value: 'coding', label: 'Competitive / DSA' },
                { value: 'vcs', label: 'Git & Repos' },
                { value: 'courses', label: 'Courses & Certs' },
                { value: 'career', label: 'Career & Internships' },
              ]}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredPlatforms.map((desc) => {
              const conn = platformConnections.find((c) => c.platform === desc.id);
              const metricsEntries = Object.entries(conn?.metricsJson ?? {}).filter(
                ([k, v]) => typeof v !== 'object' && k !== 'apiSource' && k !== 'importSource' && k !== 'syncedAt' && k !== 'importedAt' && k !== 'profileUrl'
              );

              return (
                <Card key={desc.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                            {desc.displayName}
                          </h3>
                          <Badge tone={desc.supportsLiveSync ? 'emerald' : 'neutral'}>
                            {desc.supportsLiveSync ? 'Official API' : 'URL / Upload / Import'}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {conn ? `Connected as @${conn.username}` : 'Not connected'}
                        </p>
                      </div>

                      {conn ? (
                        <Badge tone={CLASSIFICATION_META[conn.verificationStatus].tone}>
                          {CLASSIFICATION_META[conn.verificationStatus].label}
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Disconnected</Badge>
                      )}
                    </div>

                    {conn?.lastSyncedAt ? (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Last synchronized: <span className="tabular-nums">{conn.lastSyncedAt.slice(0, 16).replace('T', ' ')}</span>
                      </p>
                    ) : null}

                    {metricsEntries.length > 0 ? (
                      <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200/80 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-[#0b101b]">
                        {metricsEntries.slice(0, 4).map(([key, val]) => (
                          <div key={key}>
                            <span className="block text-[10px] uppercase tracking-wide text-slate-400">{key}</span>
                            <span className="tabular-nums font-semibold text-slate-900 dark:text-white">
                              {String(val)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    <div className="rounded-lg border border-amber-200/60 bg-amber-50/50 p-2.5 text-[11px] leading-relaxed text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300">
                      <strong>Limitation:</strong> {desc.limitations}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <Button size="sm" variant="outline" onClick={() => openConnectModal(desc)}>
                      {conn ? 'Edit URL' : 'Connect'}
                    </Button>
                    {desc.supportsLiveSync ? (
                      <Button
                        size="sm"
                        disabled={syncingId === desc.id}
                        leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${syncingId === desc.id ? 'animate-spin' : ''}`} />}
                        onClick={() => void handleSyncPlatform(desc)}
                      >
                        Sync API
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setImportTarget(desc)}
                      >
                        Import Export
                      </Button>
                    )}
                    {conn?.profileUrl ? (
                      <a
                        href={conn.profileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Profile <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* TAB 2: GITHUB PROJECT ANALYZER */}
      {activeTab === 'github-analyzer' ? (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="GitHub Project Analyzer"
              subtitle="Inspect repository description, language percentages, folder/test/CI structure, commit activity, and README documentation via official GitHub REST API."
            />
            <form onSubmit={handleAnalyzeRepo} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  label="Public GitHub Repository (owner/repo or URL)"
                  value={repoInput}
                  onChange={(e) => setRepoInput(e.target.value)}
                  placeholder="e.g. facebook/react or https://github.com/expressjs/express"
                  required
                />
              </div>
              <label className="flex items-center gap-2 pb-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveAnalyzed}
                  onChange={(e) => setSaveAnalyzed(e.target.checked)}
                  className="h-4 w-4 accent-blue-600"
                />
                Save to Projects / Wallet
              </label>
              <Button type="submit" disabled={analyzingRepo} leftIcon={<FolderGit2 className="h-4 w-4" />}>
                {analyzingRepo ? 'Analyzing...' : 'Analyze Repository'}
              </Button>
            </form>

            {repoError ? (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{repoError}</span>
              </div>
            ) : null}
          </Card>

          {repoAnalysis ? (
            <div className="space-y-6">
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{repoAnalysis.disclaimer}</span>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-6 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">{repoAnalysis.fullName}</h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        {repoAnalysis.description || 'No description provided on GitHub.'}
                      </p>
                    </div>
                    <Badge tone="blue">{repoAnalysis.complexityIndicators.level}</Badge>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <Badge tone="neutral">Stars: {repoAnalysis.stars}</Badge>
                    <Badge tone="neutral">Forks: {repoAnalysis.forks}</Badge>
                    <Badge tone="neutral">License: {repoAnalysis.license ?? 'Unspecified'}</Badge>
                    <Badge tone="neutral">Files sampled: {repoAnalysis.structure.totalFilesSampled}</Badge>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Programming Languages</p>
                    {repoAnalysis.languages.length > 0 ? (
                      repoAnalysis.languages.slice(0, 6).map((lang) => (
                        <ProgressBar
                          key={lang.name}
                          label={lang.name}
                          value={lang.percentage}
                          showValue
                          tone="blue"
                          size="sm"
                        />
                      ))
                    ) : (
                      <p className="text-xs text-slate-500">No language breakdown reported.</p>
                    )}
                  </div>
                </Card>

                <Card className="lg:col-span-6 space-y-4">
                  <CardHeader
                    title="Structure, Documentation & Commit Activity"
                    subtitle={`Default branch: ${repoAnalysis.defaultBranch}`}
                  />

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {[
                      { label: 'Source layout (src/app)', ok: repoAnalysis.structure.hasSrcDirectory },
                      { label: 'Automated tests folder', ok: repoAnalysis.structure.hasTestsDirectory },
                      { label: 'CI/CD workflows', ok: repoAnalysis.structure.hasCiWorkflow },
                      { label: 'README documentation', ok: repoAnalysis.documentation.hasReadme },
                      { label: 'Setup instructions', ok: repoAnalysis.documentation.hasSetupSection },
                      { label: 'Docker config', ok: repoAnalysis.structure.hasDockerConfig },
                    ].map((sig) => (
                      <div
                        key={sig.label}
                        className="flex items-center gap-2 rounded-lg border border-slate-200/80 px-3 py-2 dark:border-slate-800"
                      >
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            sig.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                        <span className="text-slate-700 dark:text-slate-300">{sig.label}</span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-[#0b101b]">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                        <GitBranch className="h-3.5 w-3.5" /> Recent Commit Sample ({repoAnalysis.commitHistory.sampledCount})
                      </span>
                      <span className="tabular-nums text-slate-500">
                        {repoAnalysis.commitHistory.uniqueAuthors} author(s) ·{' '}
                        {repoAnalysis.commitHistory.descriptiveMessageRatioPct}% descriptive
                      </span>
                    </div>
                    <ul className="mt-2 space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                      {repoAnalysis.commitHistory.recentMessages.map((msg, idx) => (
                        <li key={idx} className="truncate font-mono">
                          • {msg}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {repoAnalysis.complexityIndicators.signals.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {repoAnalysis.complexityIndicators.signals.map((s) => (
                        <Badge key={s} tone="emerald">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </Card>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* TAB 3: CERTIFICATES & UPLOADS */}
      {activeTab === 'certificates' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader
              title="Upload or Link Certificate"
              subtitle="Supports PDF, PNG, or JPEG up to 5 MB (stored in private Supabase Storage when connected)"
            />
            <form onSubmit={handleUploadCertificate} className="mt-4 space-y-3.5">
              <Input
                label="Certificate Title"
                value={certTitle}
                onChange={(e) => setCertTitle(e.target.value)}
                placeholder="e.g. NPTEL Cloud Computing"
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Issuing Organization"
                  value={certIssuer}
                  onChange={(e) => setCertIssuer(e.target.value)}
                  placeholder="e.g. IIT Kharagpur / Coursera"
                  required
                />
                <Select
                  label="Source Platform"
                  value={certPlatform}
                  onChange={(e) => setCertPlatform(e.target.value as SupportedPlatformId | 'direct')}
                >
                  <option value="coursera">Coursera</option>
                  <option value="udemy">Udemy</option>
                  <option value="nptel">NPTEL</option>
                  <option value="exusskills">ExusSkills</option>
                  <option value="internshala">Internshala</option>
                  <option value="direct">Direct / Other</option>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Credential ID"
                  value={certCredentialId}
                  onChange={(e) => setCertCredentialId(e.target.value)}
                  placeholder="Optional"
                />
                <Input
                  label="Issued Date"
                  type="date"
                  value={certIssuedOn}
                  onChange={(e) => setCertIssuedOn(e.target.value)}
                />
              </div>
              <Input
                label="Verification URL"
                type="url"
                value={certCredentialUrl}
                onChange={(e) => setCertCredentialUrl(e.target.value)}
                placeholder="https://coursera.org/verify/..."
              />

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-xs font-medium text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-300">
                <FileUp className="h-4 w-4" />
                <span>{certFile ? `${certFile.name} (${Math.round(certFile.size / 1024)} KB)` : 'Choose PDF / PNG / JPEG file (optional in demo)'}</span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className="hidden"
                  onChange={(e) => setCertFile(e.target.files?.[0] ?? null)}
                />
              </label>

              <Button type="submit" className="w-full" disabled={uploadingCert} leftIcon={<Upload className="h-4 w-4" />}>
                {uploadingCert ? 'Uploading...' : 'Save Certificate to Wallet'}
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader
              title="Stored Certificates"
              subtitle="Click Download for signed private Storage links when connected to backend"
            />
            <div className="mt-4 space-y-3">
              {certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200/80 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{cert.title}</h3>
                      <Badge tone={CLASSIFICATION_META[cert.verificationStatus].tone}>
                        {CLASSIFICATION_META[cert.verificationStatus].label}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {cert.issuer} · Source: {cert.sourcePlatform}
                      {cert.issuedOn ? ` · Issued ${cert.issuedOn}` : ''}
                    </p>
                    {cert.fileName ? (
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">File: {cert.fileName}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    {cert.credentialUrl ? (
                      <a
                        href={cert.credentialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-slate-50 dark:border-slate-700 dark:text-blue-400"
                      >
                        Verify URL <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                    {backendToken && cert.fileName ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          try {
                            const signed = await getCertificateDownloadUrlOnBackend(backendToken, cert.id);
                            window.open(signed.signedUrl, '_blank', 'noreferrer');
                          } catch (err) {
                            pushToast({
                              title: 'Download failed',
                              description: err instanceof Error ? err.message : 'Unable to generate signed URL',
                              tone: 'warning',
                            });
                          }
                        }}
                      >
                        Signed File
                      </Button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => removeCertificate(cert.id)}
                      aria-label={`Remove certificate ${cert.title}`}
                      className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      {/* TAB 4: UNIFIED EVIDENCE WALLET */}
      {activeTab === 'wallet' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              size="sm"
              value={walletFilter}
              onChange={setWalletFilter}
              options={[
                { value: 'all', label: 'All Evidence', count: activeWalletItems.length },
                {
                  value: 'verified',
                  label: 'Verified',
                  count: activeWalletItems.filter((i) => i.verificationStatus === 'verified').length,
                },
                {
                  value: 'imported',
                  label: 'Imported',
                  count: activeWalletItems.filter((i) => i.verificationStatus === 'imported').length,
                },
                {
                  value: 'manually_submitted',
                  label: 'Manually Submitted',
                  count: activeWalletItems.filter((i) => i.verificationStatus === 'manually_submitted').length,
                },
                {
                  value: 'unverified',
                  label: 'Unverified',
                  count: activeWalletItems.filter((i) => i.verificationStatus === 'unverified').length,
                },
              ]}
            />
          </div>

          {filteredWallet.length > 0 ? (
            <Card padding="none" className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 dark:bg-[#0b101b] dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3 font-medium">Achievement / Evidence</th>
                      <th className="px-4 py-3 font-medium">Source</th>
                      <th className="px-4 py-3 font-medium">Classification</th>
                      <th className="px-4 py-3 font-medium">Verification / Sync Date</th>
                      <th className="px-5 py-3 font-medium text-right">Reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                    {filteredWallet.map((item) => (
                      <tr key={`${item.entityType}-${item.id}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900 dark:text-white">{item.title}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.subtitle}</p>
                        </td>
                        <td className="px-4 py-3 uppercase font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          {item.sourcePlatform}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={CLASSIFICATION_META[item.verificationStatus].tone}>
                            {CLASSIFICATION_META[item.verificationStatus].label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 tabular-nums text-slate-500 dark:text-slate-400">
                          {item.verificationDate ? item.verificationDate.slice(0, 10) : 'Pending verification'}
                        </td>
                        <td className="px-5 py-3 text-right">
                          {item.referenceUrl ? (
                            <a
                              href={item.referenceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline dark:text-blue-400"
                            >
                              Link <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : item.hasUploadedFile ? (
                            <span className="text-slate-500">Uploaded file</span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
            <EmptyState
              icon={<Code2 className="h-5 w-5" />}
              title="No evidence in this classification"
              description="Connect platforms, analyze GitHub repos, or upload certificates to populate your wallet."
            />
          )}
        </div>
      ) : null}

      {/* Connect Platform Modal */}
      <Modal
        open={Boolean(connectTarget)}
        onClose={() => setConnectTarget(null)}
        title={`Connect ${connectTarget?.displayName ?? ''}`}
        subtitle={`Allowed host(s): ${connectTarget?.urlHostHints.join(', ')}`}
      >
        <form onSubmit={handleSaveConnection} className="space-y-4">
          <Input
            label="Username / Handle"
            value={connectUsername}
            onChange={(e) => setConnectUsername(e.target.value)}
            placeholder="e.g. aarav_sharma"
            required
          />
          <Input
            label="Profile URL"
            type="url"
            value={connectUrl}
            onChange={(e) => setConnectUrl(e.target.value)}
            required
          />
          {connectTarget ? (
            <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 dark:bg-[#0b101b] dark:text-slate-400">
              {connectTarget.limitations}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {connectTarget?.id === 'github' && backendToken ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={async () => {
                  try {
                    const { authorizeUrl } = await getGitHubOAuthUrlFromBackend(
                      backendToken,
                      window.location.href
                    );
                    window.open(authorizeUrl, '_blank', 'noreferrer');
                  } catch (err) {
                    pushToast({
                      title: 'GitHub OAuth unavailable',
                      description: err instanceof Error ? err.message : 'Configure GITHUB_CLIENT_ID',
                      tone: 'warning',
                    });
                  }
                }}
              >
                Official GitHub OAuth
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setConnectTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Connection</Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Import Authorized JSON / CSV Modal */}
      <Modal
        open={Boolean(importTarget)}
        onClose={() => setImportTarget(null)}
        title={`Authorized Export Import — ${importTarget?.displayName ?? ''}`}
        subtitle="Supports JSON or official CSV data exports; records are classified as 'Imported' in your Evidence Wallet"
        size="lg"
      >
        <form onSubmit={handleImportSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Tabs
              size="sm"
              value={importFormat}
              onChange={setImportFormat}
              options={[
                { value: 'json', label: 'JSON Export' },
                { value: 'csv', label: 'CSV Export (e.g. LinkedIn)' },
              ]}
            />
            <label className="cursor-pointer rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:text-slate-300">
              <span>Load .json / .csv file</span>
              <input
                type="file"
                accept=".json,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result !== 'string') return;
                    if (file.name.toLowerCase().endsWith('.csv')) {
                      setImportFormat('csv');
                      setImportCsvText(reader.result);
                    } else {
                      setImportFormat('json');
                      setImportJsonText(reader.result);
                    }
                  };
                  reader.readAsText(file);
                }}
              />
            </label>
          </div>

          {importFormat === 'json' ? (
            <Textarea
              label="Exported JSON Payload (metrics, certificates, or internships)"
              rows={9}
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              className="font-mono text-xs"
              required
            />
          ) : (
            <Textarea
              label="Exported CSV Text (with header row: Company Name,Title,Location,Start Date,... or Name,Authority,Issued On)"
              rows={9}
              value={importCsvText}
              onChange={(e) => setImportCsvText(e.target.value)}
              className="font-mono text-xs"
              required
            />
          )}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setImportTarget(null)}>
              Cancel
            </Button>
            <Button type="submit">Import & Classify</Button>
          </div>
        </form>
      </Modal>

      {/* Backend Login Modal */}
      <Modal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        title="Authenticate with PlaceX Backend"
        subtitle="Requires local Express backend running with valid Supabase credentials in backend/.env"
      >
        <form onSubmit={handleBackendSignIn} className="space-y-4">
          <Input
            label="Registered Email"
            type="email"
            value={authEmail}
            onChange={(e) => setAuthEmail(e.target.value)}
            required
          />
          <Input
            label="Password"
            type="password"
            value={authPassword}
            onChange={(e) => setAuthPassword(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAuthModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={authBusy}>
              {authBusy ? 'Signing in...' : 'Connect JWT'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
