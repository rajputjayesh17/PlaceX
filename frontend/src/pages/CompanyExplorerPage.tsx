import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  MapPin,
  Search,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useChartTheme } from '../hooks/useChartTheme';
import {
  ALL_COMPANY_CATEGORIES,
  CompanyRoleMatchResult,
  evaluateCompanyRoleMatch,
} from '../intelligence/careerSalaryEngine';
import { ConfidenceLevel } from '../intelligence/skillIntelligenceEngine';
import { fetchCompanyRoleMatchesFromBackend } from '../services/apiClient';
import { CompanyCategory, TargetRole } from '../types';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Modal,
  PageHeader,
  ProgressBar,
  StatCard,
  Tabs,
} from '../components/ui';

type CategoryTabFilter = 'All' | 'Targeted' | CompanyCategory;

const CONFIDENCE_TONE: Record<ConfidenceLevel, 'emerald' | 'blue' | 'amber' | 'neutral'> = {
  High: 'emerald',
  Moderate: 'blue',
  Low: 'amber',
  Insufficient: 'neutral',
};

export const CompanyExplorerPage: React.FC = () => {
  const {
    companies,
    toggleCompanyTarget,
    profile,
    skillIntelligence,
    assessmentSubmissions,
    addApplication,
    resumes,
    backendToken,
    pushToast,
  } = useApp();

  const chart = useChartTheme();
  const tooltipStyle = {
    backgroundColor: chart.tooltipBg,
    borderColor: chart.tooltipBorder,
    color: chart.tooltipText,
    borderRadius: '0.75rem',
    fontSize: '12px',
  };
  const navigate = useNavigate();

  const [categoryTab, setCategoryTab] = useState<CategoryTabFilter>('All');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [cityFilter, setCityFilter] = useState<string>('All');
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'match' | 'gap' | 'readiness' | 'name'>('match');
  const [selectedMatch, setSelectedMatch] = useState<CompanyRoleMatchResult | null>(null);
  const [remoteMatches, setRemoteMatches] = useState<CompanyRoleMatchResult[] | null>(null);

  useEffect(() => {
    if (!backendToken) {
      setRemoteMatches(null);
      return;
    }
    let cancelled = false;
    fetchCompanyRoleMatchesFromBackend(backendToken, { role: profile.targetRole })
      .then((res) => {
        if (!cancelled && Array.isArray(res.matches) && res.matches.length > 0) {
          setRemoteMatches(res.matches as unknown as CompanyRoleMatchResult[]);
        }
      })
      .catch(() => {
        if (!cancelled) setRemoteMatches(null);
      });
    return () => {
      cancelled = true;
    };
  }, [backendToken, profile.targetRole]);

  const completedTopicSet = useMemo(() => {
    const s = new Set<string>();
    for (const sub of assessmentSubmissions) {
      s.add(sub.category);
    }
    for (const t of skillIntelligence.topicAccuracy) {
      s.add(t.topic);
    }
    return s;
  }, [assessmentSubmissions, skillIntelligence.topicAccuracy]);

  const allMatches = useMemo<CompanyRoleMatchResult[]>(() => {
    if (remoteMatches && remoteMatches.length > 0) {
      return remoteMatches;
    }
    return companies.map((company) =>
      evaluateCompanyRoleMatch({
        company,
        skillReport: skillIntelligence,
        studentCgpa: profile.cgpa,
        completedAssessmentCategories: completedTopicSet,
        preferredRole: roleFilter === 'All' ? profile.targetRole : roleFilter,
      })
    );
  }, [remoteMatches, companies, skillIntelligence, profile.cgpa, completedTopicSet, roleFilter, profile.targetRole]);

  const allCities = useMemo(() => {
    const set = new Set<string>();
    for (const m of allMatches) {
      for (const loc of m.company.locations ?? [m.company.location]) set.add(loc);
    }
    return Array.from(set).sort();
  }, [allMatches]);

  const allRoles = useMemo(() => {
    const set = new Set<string>();
    for (const m of allMatches) {
      for (const r of m.company.roles) set.add(r);
    }
    return Array.from(set).sort();
  }, [allMatches]);

  const filteredMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    const targetedNames = new Set(companies.filter((c) => c.isTargeted).map((c) => c.name.toLowerCase()));

    return allMatches
      .map((m) => ({
        ...m,
        company: {
          ...m.company,
          isTargeted: targetedNames.has(m.company.name.toLowerCase()) || m.company.isTargeted,
        },
      }))
      .filter((m) => {
        const cmp = m.company;
        const catOk =
          categoryTab === 'All'
            ? true
            : categoryTab === 'Targeted'
            ? cmp.isTargeted
            : cmp.category === categoryTab;
        const roleOk = roleFilter === 'All' || cmp.roles.includes(roleFilter as TargetRole);
        const cityOk =
          cityFilter === 'All' ||
          (cmp.locations ?? [cmp.location]).some((l) => l.toLowerCase() === cityFilter.toLowerCase());
        const cgpaOk = !onlyEligible || m.cgpaEligible !== false;
        const qOk =
          !q ||
          cmp.name.toLowerCase().includes(q) ||
          (cmp.industry ?? '').toLowerCase().includes(q) ||
          cmp.requiredSkills.some((sk) => sk.toLowerCase().includes(q)) ||
          (cmp.assessmentTopics ?? []).some((t) => t.toLowerCase().includes(q));
        return catOk && roleOk && cityOk && cgpaOk && qOk;
      })
      .sort((a, b) => {
        if (sortBy === 'match') return b.matchScore - a.matchScore;
        if (sortBy === 'gap') return a.skillGapPct - b.skillGapPct;
        if (sortBy === 'readiness') return b.assessmentReadinessPct - a.assessmentReadinessPct;
        return a.company.name.localeCompare(b.company.name);
      });
  }, [allMatches, companies, categoryTab, roleFilter, cityFilter, onlyEligible, search, sortBy]);

  const chartData = useMemo(
    () =>
      filteredMatches.slice(0, 9).map((m) => ({
        name: m.company.name.length > 14 ? `${m.company.name.slice(0, 12)}…` : m.company.name,
        MatchFit: m.matchScore,
        SkillGap: m.skillGapPct,
        AssessmentReady: m.assessmentReadinessPct,
      })),
    [filteredMatches]
  );

  const highFitCount = allMatches.filter((m) => m.matchScore >= 70).length;
  const eligibleCount = allMatches.filter((m) => m.cgpaEligible !== false).length;
  const targetedCount = companies.filter((c) => c.isTargeted).length;

  const handleTrackRole = (match: CompanyRoleMatchResult) => {
    addApplication({
      company: match.company.name,
      role: match.targetRoleMatched,
      location: (match.company.locations ?? [match.company.location])[0] ?? match.company.location,
      stage: 'Saved',
      ctcLabel: match.company.ctcRangeLpa,
      appliedDate: '2026-12-08',
      resumeVersionId: resumes[0]?.id ?? 'res-1',
      matchScore: match.matchScore,
      source: 'Company Career Site',
      notes: `Skill gap ${match.skillGapPct}% · Confidence: ${match.matchConfidence}. ${match.recommendedPreparation[0] ?? ''}`,
    });
    setSelectedMatch(null);
    pushToast({ title: `Saved ${match.company.name} to Application Tracker`, tone: 'success' });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Company Explorer & Role Intelligence"
        description="Compare your verified & estimated Skill Intelligence profile against real role requirements across product giants, SaaS firms, IT services, consulting & startups."
        badge={<Badge tone="blue">{filteredMatches.length} / {allMatches.length} Employers</Badge>}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/skills')}>
              Skill Intelligence
            </Button>
            <Button size="sm" onClick={() => navigate('/applications')}>
              Application Tracker
            </Button>
          </div>
        }
      />

      {/* Top KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Employer Database"
          value={allMatches.length}
          delta="All 6 hiring categories"
          helper="Product, Mid-Sized, IT Services, Consulting & Startups"
          icon={<Building2 className="h-4 w-4" />}
        />
        <StatCard
          label="Strong Role Fits (>= 70%)"
          value={highFitCount}
          delta={`Based on ${profile.targetRole}`}
          deltaTone={highFitCount > 0 ? 'positive' : 'neutral'}
          helper="Computed strictly from Skill Intelligence evidence"
          icon={<Target className="h-4 w-4 text-emerald-500" />}
        />
        <StatCard
          label="CGPA Eligibility Cleared"
          value={`${eligibleCount} / ${allMatches.length}`}
          delta={`Your CGPA: ${profile.cgpa}`}
          deltaTone="positive"
          helper="Fresher criteria checked per employer"
          icon={<GraduationCap className="h-4 w-4 text-blue-500" />}
        />
        <StatCard
          label="Bookmarked Targets"
          value={targetedCount}
          helper="Syncs across Dashboard & Resume Analyzer"
          icon={<BookmarkCheck className="h-4 w-4 text-amber-500" />}
        />
      </div>

      {/* Category & Filter Bar */}
      <Card padding="sm" className="space-y-3">
        <div className="overflow-x-auto">
          <Tabs
            size="sm"
            value={categoryTab}
            onChange={setCategoryTab}
            options={[
              { value: 'All', label: 'All Employers', count: allMatches.length },
              { value: 'Targeted', label: 'My Targets', count: targetedCount },
              ...ALL_COMPANY_CATEGORIES.map((cat) => ({
                value: cat,
                label: cat.replace(' Companies', ''),
                count: allMatches.filter((m) => m.company.category === cat).length,
              })),
            ]}
          />
        </div>

        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Company, industry, skill, OA..."
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-100"
              />
            </div>

            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-200"
            >
              <option value="All">All Roles</option>
              {allRoles.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>

            <select
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-200"
            >
              <option value="All">All Locations</option>
              {allCities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer pl-1">
              <input
                type="checkbox"
                checked={onlyEligible}
                onChange={(e) => setOnlyEligible(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>CGPA Eligible Only</span>
            </label>
          </div>

          <select
            aria-label="Sort companies"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-200"
          >
            <option value="match">Sort: Highest Role Match</option>
            <option value="gap">Sort: Smallest Skill Gap</option>
            <option value="readiness">Sort: Assessment Readiness</option>
            <option value="name">Sort: Name A–Z</option>
          </select>
        </div>
      </Card>

      {/* Visual Match Comparison Chart */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader
            title="Company Match vs. Skill Gap Comparison"
            subtitle="Calculated from actual verified/estimated skills, assessment topic coverage & role benchmarks"
          />
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: chart.textColor, fontSize: 10 }} interval={0} />
                <YAxis domain={[0, 100]} tick={{ fill: chart.textColor, fontSize: 11 }} unit="%" />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="MatchFit" name="Role Match %" fill={chart.emerald} radius={[4, 4, 0, 0]} maxBarSize={22} />
                <Bar dataKey="AssessmentReady" name="Assessment Readiness %" fill={chart.primary} radius={[4, 4, 0, 0]} maxBarSize={22} />
                <Bar dataKey="SkillGap" name="Skill Gap %" fill={chart.rose} radius={[4, 4, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Company Cards Grid */}
      {filteredMatches.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredMatches.map((match) => {
            const cmp = match.company;
            return (
              <Card key={cmp.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white">{cmp.name}</h3>
                        <Badge tone={cmp.hiringStatus === 'Actively Hiring' ? 'emerald' : 'blue'}>
                          {cmp.hiringStatus}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium text-blue-600 dark:text-blue-400">
                        {cmp.category} · {cmp.industry}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {(cmp.locations ?? [cmp.location]).join(', ')}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleCompanyTarget(cmp.id)}
                      aria-label={cmp.isTargeted ? `Remove ${cmp.name} from targets` : `Add ${cmp.name} to targets`}
                      className={`rounded-lg border p-1.5 transition-colors cursor-pointer shrink-0 ${
                        cmp.isTargeted
                          ? 'border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400'
                          : 'border-slate-200 text-slate-400 hover:text-slate-700 dark:border-slate-700 dark:hover:text-slate-200'
                      }`}
                    >
                      {cmp.isTargeted ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                    </button>
                  </div>

                  {/* Role Matching Telemetry */}
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-[#0b101b] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        Fit ({match.targetRoleMatched})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge tone={CONFIDENCE_TONE[match.matchConfidence]}>
                          {match.matchConfidence} Conf
                        </Badge>
                        <span
                          className={`tabular-nums font-bold ${
                            match.matchScore >= 70
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : match.matchScore >= 45
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {match.matchScore}%
                        </span>
                      </div>
                    </div>
                    <ProgressBar
                      value={match.matchScore}
                      tone={match.matchScore >= 70 ? 'emerald' : match.matchScore >= 45 ? 'amber' : 'rose'}
                      size="sm"
                    />
                    <div className="grid grid-cols-3 gap-1 pt-1 text-[11px]">
                      <span className="text-slate-600 dark:text-slate-400">
                        Gap: <strong className="text-rose-600 dark:text-rose-400">{match.skillGapPct}%</strong>
                      </span>
                      <span className="text-slate-600 dark:text-slate-400">
                        OA Ready: <strong className="text-slate-900 dark:text-white">{match.assessmentReadinessPct}%</strong>
                      </span>
                      <span className="text-right text-slate-600 dark:text-slate-400">
                        CGPA ≥ {cmp.fresherEligibility?.minCgpa ?? 0}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-2">
                    {cmp.overview}
                  </p>

                  {/* Matching vs Missing Summary */}
                  <div className="space-y-1.5 text-[11px]">
                    <div className="flex flex-wrap gap-1">
                      {match.matchingSkills.slice(0, 2).map((ms) => (
                        <Badge key={ms.skillName} tone="emerald">
                          ✓ {ms.skillName.split(',')[0]}
                        </Badge>
                      ))}
                      {match.missingSkills.slice(0, 2).map((ms) => (
                        <Badge key={ms.skillName} tone={ms.current === null ? 'neutral' : 'rose'}>
                          {ms.current === null ? '?' : '✕'} {ms.skillName.split(',')[0]}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-slate-500 dark:text-slate-400">
                      CTC Reference: <span className="font-medium text-slate-700 dark:text-slate-200">{cmp.ctcRangeLpa}</span> · ~{cmp.fixedPaySharePct ?? 75}% Fixed Base
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => setSelectedMatch(match)}>
                    Role Match & Loop
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    leftIcon={<Briefcase className="h-3.5 w-3.5" />}
                    onClick={() => handleTrackRole(match)}
                  >
                    Track Role
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Building2 className="h-5 w-5" />}
          title="No companies match these filters"
          description="Clear category, city, or CGPA filters to inspect all 6 hiring tiers."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setCategoryTab('All');
                setRoleFilter('All');
                setCityFilter('All');
                setOnlyEligible(false);
                setSearch('');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      )}

      {/* Company Role Intelligence Modal */}
      <Modal
        open={Boolean(selectedMatch)}
        onClose={() => setSelectedMatch(null)}
        title={selectedMatch?.company.name ?? ''}
        subtitle={
          selectedMatch
            ? `${selectedMatch.company.category} · ${selectedMatch.company.industry} · ${selectedMatch.company.ctcRangeLpa}`
            : ''
        }
        size="lg"
      >
        {selectedMatch ? (
          <div className="space-y-5 text-xs">
            <p className="text-sm text-slate-600 dark:text-slate-300">{selectedMatch.company.overview}</p>

            {/* Key Metrics Row */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
                <span className="text-[11px] text-slate-500">Role Match</span>
                <p className="text-lg font-bold text-slate-900 dark:text-white">{selectedMatch.matchScore}%</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
                <span className="text-[11px] text-slate-500">Skill Gap</span>
                <p className="text-lg font-bold text-rose-600 dark:text-rose-400">{selectedMatch.skillGapPct}%</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
                <span className="text-[11px] text-slate-500">OA Readiness</span>
                <p className="text-lg font-bold text-blue-600 dark:text-blue-400">{selectedMatch.assessmentReadinessPct}%</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
                <span className="text-[11px] text-slate-500">Confidence</span>
                <div className="mt-1">
                  <Badge tone={CONFIDENCE_TONE[selectedMatch.matchConfidence]}>{selectedMatch.matchConfidence}</Badge>
                </div>
              </div>
            </div>

            <p className="rounded-lg bg-slate-50 p-2.5 text-slate-600 dark:bg-[#0b101b] dark:text-slate-300">
              <ShieldCheck className="mr-1.5 inline h-3.5 w-3.5 text-blue-500" />
              {selectedMatch.confidenceReason}
            </p>

            {/* Matching vs Missing Skills */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <h4 className="font-semibold uppercase tracking-wider text-slate-500">Matching Skills</h4>
                {selectedMatch.matchingSkills.length > 0 ? (
                  <div className="space-y-1.5">
                    {selectedMatch.matchingSkills.map((ms) => (
                      <div key={ms.skillName} className="flex items-center justify-between rounded border border-emerald-200/70 bg-emerald-50/40 px-2.5 py-1.5 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                        <span className="font-medium text-slate-800 dark:text-slate-200">{ms.skillName}</span>
                        <Badge tone={ms.classification === 'verified' ? 'emerald' : 'amber'}>
                          {ms.proficiency}% ({ms.classification})
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500">No required skills currently meet this company bar.</p>
                )}
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold uppercase tracking-wider text-slate-500">Missing or Below-Bar Skills</h4>
                {selectedMatch.missingSkills.length > 0 ? (
                  <div className="space-y-1.5">
                    {selectedMatch.missingSkills.map((ms) => (
                      <div key={ms.skillName} className="rounded border border-rose-200/70 bg-rose-50/40 px-2.5 py-1.5 dark:border-rose-900/40 dark:bg-rose-950/20">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-800 dark:text-slate-200">{ms.skillName}</span>
                          <Badge tone={ms.current === null ? 'neutral' : 'rose'}>
                            {ms.current === null ? 'Insufficient' : `${ms.current}% / ${ms.target}%`}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{ms.reason}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-emerald-600 dark:text-emerald-400">Zero skill gaps detected for this role.</p>
                )}
              </div>
            </div>

            {/* Fresher Eligibility & Hiring Details */}
            {selectedMatch.company.fresherEligibility && (
              <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-white">Fresher Eligibility & Hiring Criteria</span>
                  <Badge tone={selectedMatch.cgpaEligible !== false ? 'emerald' : 'rose'}>
                    {selectedMatch.cgpaEligible !== false
                      ? `CGPA Eligible (${profile.cgpa} >= ${selectedMatch.company.fresherEligibility.minCgpa})`
                      : `Below Min CGPA (${selectedMatch.company.fresherEligibility.minCgpa})`}
                  </Badge>
                </div>
                <p className="text-slate-600 dark:text-slate-400">
                  Degrees: {selectedMatch.company.fresherEligibility.eligibleDegrees.join(', ')} · Batches:{' '}
                  {selectedMatch.company.fresherEligibility.graduationBatches.join(', ')} · Backlogs Allowed:{' '}
                  {selectedMatch.company.fresherEligibility.activeBacklogsAllowed ? 'Yes' : 'No'}
                </p>
                <p className="text-slate-500">{selectedMatch.company.fresherEligibility.notes}</p>
                {selectedMatch.company.hiringNotes && (
                  <p className="text-slate-600 dark:text-slate-300">
                    <strong>Hiring Note:</strong> {selectedMatch.company.hiringNotes}
                  </p>
                )}
              </div>
            )}

            {/* Recommended Prep & Assessment Topics */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <h4 className="font-semibold uppercase tracking-wider text-slate-500">Recommended Preparation</h4>
                <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
                  {selectedMatch.recommendedPreparation.map((prep, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      {prep.includes('gap') || prep.includes('Validate') ? (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500 mt-0.5" />
                      )}
                      <span>{prep}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMatch(null);
                    navigate('/assessments');
                  }}
                  className="mt-1 inline-block text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                >
                  Open Internal Assessments for {(selectedMatch.company.assessmentTopics ?? ['DSA']).slice(0, 2).join(' & ')} →
                </button>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-semibold uppercase tracking-wider text-slate-500">Interview Loop & OA Topics</h4>
                <div className="flex flex-wrap gap-1 mb-2">
                  {(selectedMatch.company.assessmentTopics ?? []).map((t) => (
                    <Badge key={t} tone="blue">{t}</Badge>
                  ))}
                </div>
                <ol className="space-y-1.5">
                  {selectedMatch.company.interviewRounds.map((round, idx) => (
                    <li key={round} className="flex items-center gap-2 rounded border border-slate-200/80 px-2.5 py-1.5 dark:border-slate-800">
                      <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">0{idx + 1}</span>
                      <span>{round}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              {selectedMatch.company.applicationUrl ? (
                <a
                  href={selectedMatch.company.applicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  Official Careers Portal <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <span />
              )}

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => toggleCompanyTarget(selectedMatch.company.id)}>
                  {selectedMatch.company.isTargeted ? 'Remove Target' : 'Bookmark Target'}
                </Button>
                <Button size="sm" onClick={() => handleTrackRole(selectedMatch)}>
                  Save to Applications
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};
