import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  FlaskConical,
  GitBranch,
  HelpCircle,
  Info,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useChartTheme } from '../hooks/useChartTheme';
import {
  buildIntelligenceInputFromAppState,
  computeSkillIntelligence,
  ConfidenceLevel,
  SAMPLE_SPARSE_STUDENT_INPUT,
  SkillAnalysisRecord,
  SkillClassification,
  SkillIntelligenceReport,
  WeaknessFinding,
} from '../intelligence/skillIntelligenceEngine';
import { createInternshipOnBackend, deleteInternshipOnBackend, fetchSkillIntelligenceFromBackend } from '../services/apiClient';
import { TargetRole } from '../types';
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

type MainViewTab = 'overview' | 'weaknesses' | 'effort-trends' | 'evidence';
type ClassificationFilter = 'all' | SkillClassification;
type DomainFilter = 'All' | SkillAnalysisRecord['domain'];
type SortOption = 'gap' | 'proficiency' | 'effort' | 'recent' | 'name';

const ROLE_OPTIONS: TargetRole[] = [
  'Full-Stack Engineer',
  'Backend Engineer',
  'SDE-1 (Product)',
  'Data & ML Engineer',
];

const CLASSIFICATION_META: Record<
  SkillClassification,
  { label: string; tone: 'emerald' | 'amber' | 'neutral' }
> = {
  verified: { label: 'Verified Skill', tone: 'emerald' },
  estimated: { label: 'Estimated Only', tone: 'amber' },
  insufficient_evidence: { label: 'Insufficient Evidence', tone: 'neutral' },
};

const CONFIDENCE_TONE: Record<ConfidenceLevel, 'emerald' | 'blue' | 'amber' | 'neutral'> = {
  High: 'emerald',
  Moderate: 'blue',
  Low: 'amber',
  Insufficient: 'neutral',
};

const SOURCE_ICON: Record<string, React.ReactNode> = {
  internal_assessment: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
  coding_submission: <Code2 className="h-3.5 w-3.5 text-blue-500" />,
  github_project: <GitBranch className="h-3.5 w-3.5 text-indigo-500" />,
  internship: <Briefcase className="h-3.5 w-3.5 text-amber-500" />,
  certificate: <Award className="h-3.5 w-3.5 text-cyan-500" />,
  external_platform: <Activity className="h-3.5 w-3.5 text-violet-500" />,
  self_reported: <Info className="h-3.5 w-3.5 text-slate-400" />,
};

export const SkillAnalysisPage: React.FC = () => {
  const {
    profile,
    assessments,
    assessmentSubmissions,
    certificates,
    internships,
    addInternship,
    removeInternship,
    platformConnections,
    sessions,
    companies,
    githubAnalyses,
    backendToken,
    pushToast,
  } = useApp();

  const chart = useChartTheme();
  const tooltipStyle = {
    backgroundColor: chart.tooltipBg,
    borderColor: chart.tooltipBorder,
    color: chart.tooltipText,
    borderRadius: '8px',
    fontSize: '12px',
  };
  const navigate = useNavigate();

  const [mainTab, setMainTab] = useState<MainViewTab>('overview');
  const [selectedRole, setSelectedRole] = useState<TargetRole>(profile.targetRole);
  const [classificationFilter, setClassificationFilter] = useState<ClassificationFilter>('all');
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('All');
  const [sortBy, setSortBy] = useState<SortOption>('gap');
  const [search, setSearch] = useState('');
  const [expandedSkillId, setExpandedSkillId] = useState<string | null>(null);
  const [methodologyOpen, setMethodologyOpen] = useState(false);

  // Offline scenario tester (available only when not synced with live backend session)
  const [demoScenario, setDemoScenario] = useState<'workspace' | 'sparse_passive'>('workspace');
  const [remoteReport, setRemoteReport] = useState<SkillIntelligenceReport | null>(null);
  const [syncingBackend, setSyncingBackend] = useState(false);

  // Internship add modal state
  const [internModalOpen, setInternModalOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [location, setLocation] = useState('Bengaluru');
  const [startDate, setStartDate] = useState('2026-05-01');
  const [endDate, setEndDate] = useState('2026-07-31');
  const [highlights, setHighlights] = useState('');

  useEffect(() => {
    setSelectedRole(profile.targetRole);
  }, [profile.targetRole]);

  useEffect(() => {
    if (!backendToken) {
      setRemoteReport(null);
      return;
    }
    let cancelled = false;
    setSyncingBackend(true);
    fetchSkillIntelligenceFromBackend(backendToken, selectedRole)
      .then((res) => {
        if (!cancelled) setRemoteReport(res);
      })
      .catch(() => {
        if (!cancelled) setRemoteReport(null);
      })
      .finally(() => {
        if (!cancelled) setSyncingBackend(false);
      });
    return () => {
      cancelled = true;
    };
  }, [backendToken, selectedRole]);

  const localReport = useMemo<SkillIntelligenceReport>(() => {
    if (!backendToken && demoScenario === 'sparse_passive') {
      return computeSkillIntelligence({
        ...SAMPLE_SPARSE_STUDENT_INPUT,
        targetRole: selectedRole,
      });
    }
    return computeSkillIntelligence(
      buildIntelligenceInputFromAppState({
        profile,
        roleOverride: selectedRole,
        assessments,
        submissions: assessmentSubmissions,
        certificates,
        internships,
        platforms: platformConnections,
        studySessions: sessions,
        companies,
        githubAnalyses,
      })
    );
  }, [
    backendToken,
    demoScenario,
    profile,
    selectedRole,
    assessments,
    assessmentSubmissions,
    certificates,
    internships,
    platformConnections,
    sessions,
    companies,
    githubAnalyses,
  ]);

  const report = backendToken && remoteReport ? remoteReport : localReport;
  const usingBackend = Boolean(backendToken && remoteReport);

  const handleManualSync = async () => {
    if (!backendToken) return;
    setSyncingBackend(true);
    try {
      const fresh = await fetchSkillIntelligenceFromBackend(backendToken, selectedRole);
      setRemoteReport(fresh);
      pushToast({ title: 'Synced live Skill Intelligence from PostgreSQL', tone: 'success' });
    } catch (err) {
      pushToast({
        title: 'Backend intelligence sync unavailable',
        description: err instanceof Error ? err.message : 'Using local computed report',
        tone: 'warning',
      });
    } finally {
      setSyncingBackend(false);
    }
  };

  const handleSaveInternship = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !roleTitle.trim()) return;
    if (backendToken) {
      try {
        await createInternshipOnBackend(backendToken, {
          companyName: companyName.trim(),
          roleTitle: roleTitle.trim(),
          location: location.trim(),
          startDate,
          endDate: endDate || undefined,
          highlights: highlights.trim(),
        });
      } catch {
        // Offline / validation handled locally too
      }
    }
    addInternship({
      companyName: companyName.trim(),
      roleTitle: roleTitle.trim(),
      location: location.trim(),
      startDate,
      endDate: endDate || null,
      isCurrent: !endDate,
      highlights: highlights.trim(),
    });
    setCompanyName('');
    setRoleTitle('');
    setHighlights('');
    setInternModalOpen(false);
  };

  const handleDeleteInternship = async (id: string) => {
    if (backendToken) {
      await deleteInternshipOnBackend(backendToken, id).catch(() => null);
    }
    removeInternship(id);
  };

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = report.skills.filter((s) => {
      const clsMatch = classificationFilter === 'all' || s.classification === classificationFilter;
      const domMatch = domainFilter === 'All' || s.domain === domainFilter;
      const qMatch = !q || s.skillName.toLowerCase().includes(q) || s.domain.toLowerCase().includes(q);
      return clsMatch && domMatch && qMatch;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'gap') {
        const gapA = a.estimatedProficiency === null ? (a.requiredForRole ? 100 : -1) : (a.gap ?? 0);
        const gapB = b.estimatedProficiency === null ? (b.requiredForRole ? 100 : -1) : (b.gap ?? 0);
        return gapB - gapA;
      }
      if (sortBy === 'proficiency') return (b.estimatedProficiency ?? -1) - (a.estimatedProficiency ?? -1);
      if (sortBy === 'effort') return b.studyMinutesLogged - a.studyMinutesLogged;
      if (sortBy === 'recent') return (b.lastUpdatedAt ?? '').localeCompare(a.lastUpdatedAt ?? '');
      return a.skillName.localeCompare(b.skillName);
    });
  }, [report.skills, classificationFilter, domainFilter, search, sortBy]);

  const proficiencyChartData = useMemo(
    () =>
      filteredSkills.map((s) => ({
        name: s.skillName.length > 20 ? `${s.skillName.slice(0, 18)}…` : s.skillName,
        fullName: s.skillName,
        proficiency: s.estimatedProficiency ?? 0,
        target: s.targetProficiency,
        classification: s.classification,
        hasData: s.estimatedProficiency !== null,
      })),
    [filteredSkills]
  );

  const weaknessGroups = useMemo(() => {
    const map: Record<WeaknessFinding['kind'], WeaknessFinding[]> = {
      repeated_incorrect_topic: [],
      low_accuracy_topic: [],
      high_effort_low_improvement: [],
      stagnant_skill: [],
      missing_role_skill: [],
    };
    for (const w of report.weaknesses) map[w.kind].push(w);
    return map;
  }, [report.weaknesses]);

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Skill Intelligence Engine"
        description="Determine what you can genuinely demonstrate from assessments, code execution, GitHub repos, internships, and certificates—never from raw study hours."
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="blue">{selectedRole}</Badge>
            <Badge tone={usingBackend ? 'emerald' : demoScenario === 'sparse_passive' ? 'amber' : 'neutral'}>
              {usingBackend
                ? 'Live Backend Records'
                : demoScenario === 'sparse_passive'
                ? 'Sparse Sample Test'
                : 'Workspace Evidence'}
            </Badge>
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {backendToken ? (
              <Button variant="outline" size="sm" onClick={handleManualSync} disabled={syncingBackend}>
                <RefreshCw className={`h-3.5 w-3.5 ${syncingBackend ? 'animate-spin' : ''}`} />
                Sync Backend
              </Button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setDemoScenario((prev) => (prev === 'workspace' ? 'sparse_passive' : 'workspace'))
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <FlaskConical className="h-3.5 w-3.5 text-amber-500" />
                {demoScenario === 'workspace' ? 'Test Sparse Student' : 'Restore Full Evidence'}
              </button>
            )}
            <Button variant="outline" size="sm" onClick={() => setMethodologyOpen(true)}>
              <HelpCircle className="h-3.5 w-3.5" />
              Methodology
            </Button>
            <Button size="sm" onClick={() => navigate('/assessments')}>
              Take Assessment
            </Button>
          </div>
        }
      />

      {/* Explicit Transparency Notice */}
      <Card padding="sm" className="border-blue-200/80 bg-blue-50/50 dark:border-blue-900/50 dark:bg-blue-950/20">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs">
          <div className="flex items-start gap-2.5 text-slate-700 dark:text-slate-200">
            <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
            <div>
              <span className="font-semibold">Evidence Integrity Rule:</span> Verified proficiency requires objective proof
              (graded assessments, Judge0 coding runs, GitHub repo inspection, synced platform ratings, or officer-verified
              records). Study time, manual PDFs, Demo Mode runs, and self-listed tags never inflate Verified Mastery.
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Select
              aria-label="Target Role Benchmark"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as TargetRole)}
              className="min-w-[185px] text-xs"
            >
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  Role: {role}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {/* Top KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Demonstrated Skill Index"
          value={
            report.summary.overallDemonstratedIndex !== null
              ? `${report.summary.overallDemonstratedIndex}%`
              : 'Insufficient'
          }
          helper={
            report.summary.overallDemonstratedIndex !== null
              ? `Mean across ${report.summary.verifiedSkillsCount + report.summary.estimatedSkillsCount} evidenced skills`
              : 'No measurable skill proof yet'
          }
          icon={<Target className="h-4 w-4" />}
        />
        <StatCard
          label="Verified Skills"
          value={`${report.summary.verifiedSkillsCount} / ${report.summary.totalEvaluatedSkills}`}
          delta={`${report.summary.verifiedSharePct}% verified`}
          deltaTone={report.summary.verifiedSkillsCount > 0 ? 'positive' : 'neutral'}
          helper={`${report.summary.estimatedSkillsCount} estimated-only skills`}
          icon={<ShieldCheck className="h-4 w-4 text-emerald-500" />}
        />
        <StatCard
          label="Insufficient Evidence"
          value={report.summary.insufficientEvidenceCount}
          delta={report.summary.missingRoleSkillsCount > 0 ? `${report.summary.missingRoleSkillsCount} missing for role` : 'Role covered'}
          deltaTone={report.summary.missingRoleSkillsCount > 0 ? 'negative' : 'positive'}
          helper="Returns N/A instead of arbitrary scores"
          icon={<ShieldAlert className="h-4 w-4 text-amber-500" />}
        />
        <StatCard
          label="Weakness & Stagnation"
          value={report.summary.weaknessAlertsCount}
          delta={report.stagnationAlerts.length > 0 ? `${report.stagnationAlerts.length} stagnant` : 'No stagnation'}
          deltaTone={report.summary.weaknessAlertsCount > 0 ? 'negative' : 'positive'}
          helper="Low accuracy, repeats & low-ROI study"
          icon={<AlertTriangle className="h-4 w-4 text-rose-500" />}
        />
        <StatCard
          label="Study Consistency (Cadence)"
          value={`${report.consistency.consistencyScore}%`}
          delta={report.consistency.rating}
          deltaTone={report.consistency.activeDays14d >= 6 ? 'positive' : 'neutral'}
          helper={`${report.consistency.activeDays14d}/14d active · ${report.consistency.totalStudyHours}h (not scored)`}
          icon={<Clock className="h-4 w-4 text-blue-500" />}
        />
      </div>

      {/* Main View Tabs */}
      <Tabs
        value={mainTab}
        onChange={setMainTab}
        options={[
          { value: 'overview', label: 'Skill Matrix & Proficiency', count: report.skills.length },
          { value: 'weaknesses', label: 'Weakness & Stagnation Lab', count: report.weaknesses.length },
          { value: 'effort-trends', label: 'Effort vs Improvement & Trends' },
          { value: 'evidence', label: 'Internships & Raw Sources', count: internships.length },
        ]}
      />

      {mainTab === 'overview' && (
        <div className="space-y-6">
          {/* Strongest, Weakest & Missing Role Skills Strip */}
          <div className="grid gap-4 lg:grid-cols-3">
            <Card>
              <CardHeader
                title="Strongest Demonstrated Skills"
                subtitle="Verified sources prioritized over unverified estimates"
              />
              <div className="mt-3 space-y-2.5">
                {report.summary.strongestSkills.length > 0 ? (
                  report.summary.strongestSkills.map((sk) => (
                    <div
                      key={sk.skillId}
                      className="flex items-center justify-between rounded-lg border border-slate-200/80 px-3 py-2 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">{sk.skillName}</p>
                        <p className="text-[11px] text-slate-500">
                          {sk.classification === 'verified' ? 'Verified' : 'Estimated'} · Confidence {sk.confidence}
                        </p>
                      </div>
                      <Badge tone={sk.classification === 'verified' ? 'emerald' : 'amber'}>
                        {sk.estimatedProficiency}%
                      </Badge>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 py-4">
                    No demonstrated skills yet. Complete an assessment or analyze a repository to establish verified baselines.
                  </p>
                )}
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Weakest & Below-Target Skills"
                subtitle="Largest gap against selected target role"
              />
              <div className="mt-3 space-y-2.5">
                {report.summary.weakestSkills.length > 0 ? (
                  report.summary.weakestSkills.map((sk) => (
                    <div
                      key={sk.skillId}
                      className="flex items-center justify-between rounded-lg border border-slate-200/80 px-3 py-2 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">{sk.skillName}</p>
                        <p className="text-[11px] text-slate-500">
                          Target {sk.targetProficiency}% {sk.isStagnant ? '· Stagnant' : ''}
                        </p>
                      </div>
                      <Badge tone={(sk.gap ?? 0) >= 15 ? 'rose' : 'amber'}>
                        {sk.estimatedProficiency}% {sk.gap ? `(-${sk.gap})` : ''}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 py-4">No evaluated skill deficits recorded yet.</p>
                )}
              </div>
            </Card>

            <Card>
              <CardHeader
                title={`Missing Skills for ${selectedRole}`}
                subtitle="Role benchmarks lacking sufficient or verified evidence"
              />
              <div className="mt-3 space-y-2.5">
                {report.missingSkills.length > 0 ? (
                  report.missingSkills.slice(0, 4).map((ms) => (
                    <div
                      key={ms.skillId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 px-3 py-2 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">{ms.skillName}</p>
                        <p className="truncate text-[11px] text-slate-500">{ms.recommendedCategory}</p>
                      </div>
                      <Badge tone={ms.status === 'missing' ? 'rose' : ms.status === 'insufficient_evidence' ? 'amber' : 'neutral'}>
                        {ms.status === 'missing'
                          ? 'Missing'
                          : ms.status === 'insufficient_evidence'
                          ? 'Unverified'
                          : `Gap -${ms.gap}`}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 py-4">
                    All core benchmarks for {selectedRole} meet or exceed targets.
                  </p>
                )}
              </div>
            </Card>
          </div>

          {/* Filter Toolbar */}
          <Card padding="sm">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <Tabs
                size="sm"
                value={classificationFilter}
                onChange={setClassificationFilter}
                options={[
                  { value: 'all', label: 'All Skills', count: report.skills.length },
                  { value: 'verified', label: 'Verified', count: report.summary.verifiedSkillsCount },
                  { value: 'estimated', label: 'Estimated', count: report.summary.estimatedSkillsCount },
                  { value: 'insufficient_evidence', label: 'Insufficient Evidence', count: report.summary.insufficientEvidenceCount },
                ]}
              />
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:w-48 sm:flex-none">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter skill..."
                    className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-100"
                  />
                </div>
                <select
                  aria-label="Filter by domain"
                  value={domainFilter}
                  onChange={(e) => setDomainFilter(e.target.value as DomainFilter)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-200"
                >
                  <option value="All">All Domains</option>
                  <option value="DSA & Problem Solving">DSA & Problem Solving</option>
                  <option value="Languages & Query">Languages & Query</option>
                  <option value="Backend & Systems">Backend & Systems</option>
                  <option value="Frontend & UI">Frontend & UI</option>
                  <option value="CS Core & Reasoning">CS Core & Reasoning</option>
                </select>
                <select
                  aria-label="Sort skills"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-200"
                >
                  <option value="gap">Sort: Priority Gap</option>
                  <option value="proficiency">Sort: Highest Proficiency</option>
                  <option value="effort">Sort: Study Effort</option>
                  <option value="recent">Sort: Last Updated</option>
                  <option value="name">Sort: Alphabetical</option>
                </select>
              </div>
            </div>
          </Card>

          {/* Proficiency vs Target Chart */}
          <Card>
            <CardHeader
              title="Evidence-Derived Proficiency vs. Role Target Benchmark"
              subtitle="Emerald = Verified proof · Amber = Estimated only · Zero bar = Insufficient evidence (N/A)"
            />
            <div className="mt-4 h-72 w-full">
              {proficiencyChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={proficiencyChartData} margin={{ top: 10, right: 12, left: -16, bottom: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: chart.textColor, fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                      angle={-14}
                      textAnchor="end"
                    />
                    <YAxis domain={[0, 100]} tick={{ fill: chart.textColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val: unknown, name: string, item: { payload?: { hasData?: boolean; classification?: string } }) => {
                        if (name === 'Evidence Score') {
                          if (!item.payload?.hasData) return ['Insufficient Evidence (N/A)', name];
                          return [`${val}% (${item.payload.classification})`, name];
                        }
                        return [`${val}%`, name];
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="proficiency" name="Evidence Score" radius={[5, 5, 0, 0]} maxBarSize={24}>
                      {proficiencyChartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={
                            entry.classification === 'verified'
                              ? '#10b981'
                              : entry.classification === 'estimated'
                              ? '#f59e0b'
                              : '#64748b'
                          }
                        />
                      ))}
                    </Bar>
                    <Bar dataKey="target" name="Role Target" fill="#3b82f6" fillOpacity={0.35} radius={[5, 5, 0, 0]} maxBarSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState
                  icon={<Target className="h-5 w-5" />}
                  title="No matching skills"
                  description="Clear search or classification filters to inspect all evaluated skills."
                />
              )}
            </div>
          </Card>

          {/* Evidence-Backed Skill Matrix Cards */}
          <div className="space-y-3">
            {filteredSkills.map((sk) => {
              const isOpen = expandedSkillId === sk.skillId;
              const clsMeta = CLASSIFICATION_META[sk.classification];
              return (
                <Card key={sk.skillId} className="overflow-hidden">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{sk.skillName}</h3>
                        <Badge tone={clsMeta.tone}>{clsMeta.label}</Badge>
                        <Badge tone={CONFIDENCE_TONE[sk.confidence]}>Confidence: {sk.confidence}</Badge>
                        {sk.requiredForRole && <Badge tone="blue">Required ({sk.targetProficiency}%)</Badge>}
                        {sk.isStagnant && <Badge tone="rose">Stagnant</Badge>}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {sk.domain} · Last updated:{' '}
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {sk.lastUpdatedAt ?? 'No evidence yet'}
                        </span>
                        {sk.studyHoursLogged > 0 ? ` · Study logged: ${sk.studyHoursLogged}h (unweighted)` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {/* Trend pill */}
                      <div className="flex items-center gap-1 text-xs font-medium">
                        {sk.trend === 'improving' && (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <TrendingUp className="h-3.5 w-3.5" /> +{sk.trendDeltaPts} pts
                          </span>
                        )}
                        {sk.trend === 'declining' && (
                          <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                            <TrendingDown className="h-3.5 w-3.5" /> {sk.trendDeltaPts} pts
                          </span>
                        )}
                        {(sk.trend === 'stagnant' || sk.trend === 'stable') && (
                          <span className="text-amber-600 dark:text-amber-400">
                            {sk.trend === 'stagnant' ? 'Flat / Stagnant' : 'Stable'}
                          </span>
                        )}
                        {(sk.trend === 'baseline_only' || sk.trend === 'insufficient_data') && (
                          <span className="text-slate-400">
                            {sk.trend === 'baseline_only' ? '1 Baseline' : 'No Trend Yet'}
                          </span>
                        )}
                      </div>

                      <div className="text-right min-w-[90px]">
                        <span className="tabular-nums text-lg font-bold text-slate-900 dark:text-white">
                          {sk.estimatedProficiency !== null ? `${sk.estimatedProficiency}%` : 'Insufficient'}
                        </span>
                        <p className="text-[11px] text-slate-500">Target {sk.targetProficiency}%</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedSkillId(isOpen ? null : sk.skillId)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {isOpen ? 'Hide Proof' : `Inspect Proof (${sk.supportingEvidence.length})`}
                        {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>

                  {sk.estimatedProficiency !== null ? (
                    <div className="mt-3">
                      <ProgressBar
                        value={sk.estimatedProficiency}
                        size="sm"
                        tone={
                          sk.classification === 'verified'
                            ? sk.estimatedProficiency >= sk.targetProficiency
                              ? 'emerald'
                              : 'blue'
                            : 'amber'
                        }
                      />
                    </div>
                  ) : (
                    <div className="mt-3 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
                      {sk.confidenceReason}
                    </div>
                  )}

                  {isOpen && (
                    <div className="mt-4 space-y-3 border-t border-slate-200 pt-3 dark:border-slate-800">
                      <div className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-[#0b101b]">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">Calculation Trace & Confidence Justification</p>
                        <p className="mt-1 font-mono text-[11px] text-blue-700 dark:text-blue-300">{sk.formulaBreakdown}</p>
                        <p className="mt-1.5 text-slate-600 dark:text-slate-400">{sk.confidenceReason}</p>
                        {sk.stagnationReason && (
                          <p className="mt-1.5 font-medium text-rose-600 dark:text-rose-400">Stagnation Alert: {sk.stagnationReason}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          Supporting Evidence Items ({sk.supportingEvidence.length})
                        </p>
                        {sk.supportingEvidence.length > 0 ? (
                          <div className="grid gap-2 sm:grid-cols-2">
                            {sk.supportingEvidence.map((ev) => (
                              <div
                                key={ev.id}
                                className="flex items-start justify-between gap-2 rounded-lg border border-slate-200/80 p-2.5 text-xs dark:border-slate-800"
                              >
                                <div className="flex items-start gap-2 min-w-0">
                                  <span className="mt-0.5 shrink-0">{SOURCE_ICON[ev.sourceType] ?? <Info className="h-3.5 w-3.5" />}</span>
                                  <div className="min-w-0">
                                    <p className="font-medium text-slate-900 dark:text-white truncate">{ev.label}</p>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{ev.detail}</p>
                                    <p className="text-[10px] text-slate-400 mt-0.5">{ev.timestamp.slice(0, 10)}</p>
                                  </div>
                                </div>
                                <div className="shrink-0 text-right">
                                  <Badge tone={ev.weightApplied === 0 ? 'neutral' : ev.verified ? 'emerald' : 'amber'}>
                                    {ev.rawScore !== null ? `${ev.rawScore}%` : 'Weight 0'}
                                  </Badge>
                                  <p className="text-[10px] text-slate-400 mt-0.5">w={ev.weightApplied.toFixed(2)}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500">Zero qualifying artifacts logged yet for this skill.</p>
                        )}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {mainTab === 'weaknesses' && (
        <div className="space-y-6">
          {/* Topic Accuracy & Repeated Mistakes */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Topic-Wise Accuracy Breakdown"
                subtitle="Evaluated directly from assessment & test-case outcomes"
              />
              <div className="mt-4 h-72 w-full">
                {report.topicAccuracy.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={report.topicAccuracy.map((t) => ({
                        name: t.topic.length > 22 ? `${t.topic.slice(0, 20)}…` : t.topic,
                        accuracyPct: t.accuracyPct,
                        attempts: t.attempts,
                      }))}
                      layout="vertical"
                      margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} horizontal={false} />
                      <XAxis type="number" domain={[0, 100]} tick={{ fill: chart.textColor, fontSize: 11 }} />
                      <YAxis type="category" dataKey="name" width={140} tick={{ fill: chart.textColor, fontSize: 11 }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="accuracyPct" name="Accuracy %" radius={[0, 5, 5, 0]} maxBarSize={20}>
                        {report.topicAccuracy.map((entry, idx) => (
                          <Cell key={`t-${idx}`} fill={entry.accuracyPct < 70 ? '#f43f5e' : '#10b981'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState
                    icon={<Activity className="h-5 w-5" />}
                    title="Insufficient topic assessment data"
                    description="Complete quizzes or coding tasks to measure per-topic accuracy."
                  />
                )}
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Recommended Next Assessments"
                subtitle="Prioritized from repeated errors, weak topics, stagnation, and missing role benchmarks"
              />
              <div className="mt-4 space-y-3">
                {report.recommendedAssessments.length > 0 ? (
                  report.recommendedAssessments.map((rec) => (
                    <div
                      key={rec.category}
                      className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={rec.urgency === 'Critical' ? 'rose' : rec.urgency === 'High' ? 'amber' : 'blue'}>
                            {rec.urgency}
                          </Badge>
                          <span className="text-xs font-semibold text-slate-900 dark:text-white">{rec.category}</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Focus: <span className="font-medium">{rec.targetSkillName}</span> — {rec.reason}
                        </p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => navigate('/assessments')}>
                        Start
                      </Button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 py-6">No remediation assessments queued right now.</p>
                )}
              </div>
            </Card>
          </div>

          {/* 5 Weakness Detection Buckets */}
          <div className="grid gap-4 md:grid-cols-2">
            {[
              {
                key: 'repeated_incorrect_topic' as const,
                title: '1. Repeatedly Answered Incorrectly',
                desc: 'Topics with multiple incorrect questions/test cases across attempts',
                icon: <AlertOctagon className="h-4 w-4 text-rose-500" />,
              },
              {
                key: 'low_accuracy_topic' as const,
                title: '2. Low Accuracy Topics (<70%)',
                desc: 'Topics currently scoring below readiness bar',
                icon: <AlertTriangle className="h-4 w-4 text-amber-500" />,
              },
              {
                key: 'high_effort_low_improvement' as const,
                title: '3. High Study Effort / Low Improvement',
                desc: 'Skills consuming study time without score growth or assessment verification',
                icon: <BookOpen className="h-4 w-4 text-blue-500" />,
              },
              {
                key: 'stagnant_skill' as const,
                title: '4. Skill Stagnation Detected',
                desc: 'Skills unchanged for >= 14 days below benchmark or flat after study effort',
                icon: <Clock className="h-4 w-4 text-amber-500" />,
              },
            ].map((bucket) => (
              <Card key={bucket.key}>
                <div className="flex items-center gap-2">
                  {bucket.icon}
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{bucket.title}</h3>
                    <p className="text-[11px] text-slate-500">{bucket.desc}</p>
                  </div>
                </div>
                <div className="mt-3 space-y-2">
                  {weaknessGroups[bucket.key].length > 0 ? (
                    weaknessGroups[bucket.key].map((item) => (
                      <div key={item.id} className="rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-[#0b101b]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">{item.subject}</span>
                          <Badge tone={item.severity === 'critical' ? 'rose' : item.severity === 'high' ? 'amber' : 'neutral'}>
                            {item.metricSummary}
                          </Badge>
                        </div>
                        <p className="mt-1 text-slate-600 dark:text-slate-400">{item.explanation}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500 py-2">None flagged under this detector.</p>
                  )}
                </div>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader
              title={`5. Missing or Below-Target Role Skills (${selectedRole})`}
              subtitle="Important skills required by target role lacking sufficient verified evidence"
            />
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {report.missingSkills.length > 0 ? (
                report.missingSkills.map((ms) => (
                  <div key={ms.skillId} className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white">{ms.skillName}</span>
                      <Badge tone={ms.status === 'missing' ? 'rose' : ms.status === 'insufficient_evidence' ? 'amber' : 'neutral'}>
                        {ms.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-400">{ms.reason}</p>
                    <button
                      type="button"
                      onClick={() => navigate('/assessments')}
                      className="mt-2 text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                    >
                      Take {ms.recommendedCategory} assessment →
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">No missing role skills detected.</p>
              )}
            </div>
          </Card>
        </div>
      )}

      {mainTab === 'effort-trends' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Improvement Over Time */}
            <Card>
              <CardHeader
                title="Improvement Over Time"
                subtitle="Chronological assessment & coding accuracy trajectory vs rolling mean"
              />
              <div className="mt-4 h-72 w-full">
                {report.improvementTimeline.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={report.improvementTimeline} margin={{ top: 10, right: 12, left: -16, bottom: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                      <XAxis dataKey="date" tick={{ fill: chart.textColor, fontSize: 10 }} axisLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fill: chart.textColor, fontSize: 11 }} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Area
                        type="monotone"
                        dataKey="scorePct"
                        name="Attempt Score %"
                        stroke="#3b82f6"
                        fill="#3b82f6"
                        fillOpacity={0.18}
                        strokeWidth={2}
                      />
                      <Line
                        type="monotone"
                        dataKey="rollingAvgPct"
                        name="Rolling Average %"
                        stroke="#10b981"
                        strokeWidth={2}
                        dot={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState
                    icon={<TrendingUp className="h-5 w-5" />}
                    title="No timed improvement trend yet"
                    description="Complete multiple assessments to plot accuracy growth over time."
                  />
                )}
              </div>
            </Card>

            {/* Consistency Analysis */}
            <Card>
              <CardHeader
                title="Consistency Analysis (Activity Cadence Only)"
                subtitle={`${report.consistency.activeDays14d}/14 active days · Current streak ${report.consistency.currentStreakDays}d · Best ${report.consistency.longestStreakDays}d`}
              />
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.consistency.weeklySeries} margin={{ top: 10, right: 12, left: -16, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                    <XAxis dataKey="weekLabel" tick={{ fill: chart.textColor, fontSize: 10 }} axisLine={false} />
                    <YAxis tick={{ fill: chart.textColor, fontSize: 11 }} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="extensionHours" name="Extension Active (h)" stackId="a" fill="#10b981" maxBarSize={28} />
                    <Bar dataKey="manualHours" name="Manual Logged (h)" stackId="a" fill="#f59e0b" maxBarSize={28} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Learning Effort vs Improvement */}
          <Card>
            <CardHeader
              title="Learning Effort (Hours) vs. Demonstrated Improvement"
              subtitle="Highlights high study effort without score gains or verification — learning time never adds proficiency"
            />
            <div className="mt-4 h-72 w-full">
              {report.effortVsImprovement.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={report.effortVsImprovement} margin={{ top: 10, right: 16, left: -12, bottom: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                    <XAxis
                      dataKey="skillName"
                      tick={{ fill: chart.textColor, fontSize: 10 }}
                      angle={-12}
                      textAnchor="end"
                      interval={0}
                      tickFormatter={(v: string) => (v.length > 18 ? `${v.slice(0, 16)}…` : v)}
                    />
                    <YAxis yAxisId="left" orientation="left" tick={{ fill: chart.textColor, fontSize: 11 }} />
                    <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fill: chart.textColor, fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar yAxisId="left" dataKey="studyHours" name="Study Effort (Hours)" fill="#6366f1" maxBarSize={22} radius={[4, 4, 0, 0]} />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey={(d: { estimatedProficiency: number | null }) => d.estimatedProficiency ?? 0}
                      name="Demonstrated Score %"
                      stroke="#10b981"
                      strokeWidth={2}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState
                  icon={<BookOpen className="h-5 w-5" />}
                  title="No effort vs improvement data"
                  description="Log learning activity or complete assessments."
                />
              )}
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {report.effortVsImprovement.map((eff) => (
                <div key={eff.skillId} className="rounded-lg border border-slate-200/80 p-3 text-xs dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">{eff.skillName}</span>
                    <Badge
                      tone={
                        eff.efficiencyStatus === 'High ROI'
                          ? 'emerald'
                          : eff.efficiencyStatus === 'High Effort / Low Gain'
                          ? 'rose'
                          : eff.efficiencyStatus === 'Passive Study Only (Unverified)'
                          ? 'amber'
                          : 'neutral'
                      }
                    >
                      {eff.efficiencyStatus}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Study: {eff.studyHours}h (Ext {eff.extensionHours}h / Manual {eff.manualHours}h) · Score:{' '}
                    {eff.estimatedProficiency !== null ? `${eff.estimatedProficiency}%` : 'Insufficient'}
                  </p>
                  <p className="mt-1 text-slate-600 dark:text-slate-400">{eff.insight}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {mainTab === 'evidence' && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <p className="text-xs font-medium text-slate-500">Evaluated Sources Active</p>
              <div className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                <p>Assessments & Coding Runs: <strong className="text-slate-900 dark:text-white">{assessmentSubmissions.length}</strong></p>
                <p>Portfolio Projects: <strong className="text-slate-900 dark:text-white">{profile.projects.length}</strong> ({Object.keys(githubAnalyses).length} GitHub analyzed)</p>
                <p>Certificates: <strong className="text-slate-900 dark:text-white">{certificates.length}</strong></p>
                <p>Internships: <strong className="text-slate-900 dark:text-white">{internships.length}</strong></p>
                <p>Connected Platforms: <strong className="text-slate-900 dark:text-white">{platformConnections.length}</strong></p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => navigate('/integrations')}>
                  Manage Platforms & GitHub
                </Button>
              </div>
            </Card>

            <Card className="md:col-span-2">
              <div className="flex items-center justify-between">
                <CardHeader
                  title="Internships Contributing Skill Evidence"
                  subtitle="Officer-verified internships receive weight 0.16; self-submitted entries receive 0.09 (Estimated)"
                />
                <Button size="sm" onClick={() => setInternModalOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Add Internship
                </Button>
              </div>
              <div className="mt-3 space-y-2.5">
                {internships.length > 0 ? (
                  internships.map((intern) => (
                    <div
                      key={intern.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {intern.roleTitle} @ {intern.companyName}
                          </span>
                          <Badge tone={intern.verifiedByOfficer || intern.verificationStatus === 'verified' ? 'emerald' : 'amber'}>
                            {intern.verifiedByOfficer || intern.verificationStatus === 'verified' ? 'Verified' : 'Manually Submitted'}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {intern.startDate} → {intern.endDate || 'Present'} {intern.location ? `· ${intern.location}` : ''}
                        </p>
                        {intern.highlights && <p className="text-slate-600 dark:text-slate-400">{intern.highlights}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteInternship(intern.id)}
                        aria-label={`Remove ${intern.companyName}`}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                ) : (
                  <EmptyState
                    icon={<Briefcase className="h-5 w-5" />}
                    title="No internships added"
                    description="Add verified or past internship experience to map applied engineering skills."
                  />
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Scoring Methodology Modal */}
      <Modal
        open={methodologyOpen}
        onClose={() => setMethodologyOpen(false)}
        title={`Scoring Methodology (${report.methodology.version})`}
        size="lg"
      >
        <div className="space-y-4 text-xs text-slate-700 dark:text-slate-300">
          <div className="space-y-1.5">
            <h4 className="font-semibold text-slate-900 dark:text-white">Core Engineering Principles</h4>
            <ul className="list-disc space-y-1 pl-4">
              {report.methodology.corePrinciples.map((p, idx) => (
                <li key={idx}>{p}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-semibold text-slate-900 dark:text-white">Signal Source Weights</h4>
            <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {report.methodology.sourceWeights.map((sw) => (
                <div key={sw.source} className="flex flex-col gap-1 p-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{sw.source}</p>
                    <p className="text-[11px] text-slate-500">{sw.verificationRule}</p>
                  </div>
                  <Badge tone={sw.baseWeight === 0 ? 'neutral' : 'blue'}>weight {sw.baseWeight.toFixed(2)}</Badge>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-semibold text-slate-900 dark:text-white">Confidence & Verification Criteria</h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {(['High', 'Moderate', 'Low', 'Insufficient'] as ConfidenceLevel[]).map((lvl) => (
                <div key={lvl} className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
                  <Badge tone={CONFIDENCE_TONE[lvl]}>{lvl}</Badge>
                  <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                    {report.methodology.confidenceCriteria[lvl]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Add Internship Modal */}
      <Modal
        open={internModalOpen}
        onClose={() => setInternModalOpen(false)}
        title="Add Internship Experience"
        size="md"
      >
        <form onSubmit={handleSaveInternship} className="space-y-3">
          <Input
            label="Company Name"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="e.g., Razorpay"
            required
          />
          <Input
            label="Role Title"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            placeholder="e.g., Backend Engineering Intern"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            <Input label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <Input label="Location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Bengaluru / Remote" />
          <Textarea
            label="Technical Highlights (stack & outcomes)"
            rows={3}
            value={highlights}
            onChange={(e) => setHighlights(e.target.value)}
            placeholder="e.g., Built Node.js REST APIs, PostgreSQL indexes, and Redis queue workers"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setInternModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Internship</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
