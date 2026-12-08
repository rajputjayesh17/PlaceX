import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  Info,
  Plus,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useChartTheme } from '../hooks/useChartTheme';
import {
  estimateCompensationBands,
  extractCompensationFactors,
  SalaryEstimatorReport,
} from '../intelligence/careerSalaryEngine';
import { ConfidenceLevel } from '../intelligence/skillIntelligenceEngine';
import {
  createSalaryRecordOnBackend,
  fetchSalaryIntelligenceFromBackend,
} from '../services/apiClient';
import { SalaryBenchmark, TargetRole } from '../types';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Tabs,
} from '../components/ui';

type ViewTab = 'estimator' | 'benchmarks' | 'trends' | 'ledger';

const VERIFICATION_META: Record<
  SalaryBenchmark['verificationStatus'],
  { label: string; tone: 'emerald' | 'amber' | 'neutral' }
> = {
  verified: { label: 'Officer Verified', tone: 'emerald' },
  student_reported: { label: 'Student Reported (Unverified)', tone: 'amber' },
  sample_reference: { label: 'Sample Reference', tone: 'neutral' },
};

const CONFIDENCE_TONE: Record<ConfidenceLevel, 'emerald' | 'blue' | 'amber' | 'neutral'> = {
  High: 'emerald',
  Moderate: 'blue',
  Low: 'amber',
  Insufficient: 'neutral',
};

export const SalaryIntelligencePage: React.FC = () => {
  const {
    salaryBenchmarks,
    addSalaryBenchmark,
    profile,
    readiness,
    skillIntelligence,
    internships,
    certificates,
    githubAnalyses,
    backendToken,
  } = useApp();

  const chart = useChartTheme();
  const tooltipStyle = {
    backgroundColor: chart.tooltipBg,
    borderColor: chart.tooltipBorder,
    color: chart.tooltipText,
    borderRadius: '0.75rem',
    fontSize: '12px',
  };

  const [viewTab, setViewTab] = useState<ViewTab>('estimator');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [cityFilter, setCityFilter] = useState<string>('All');
  const [expFilter, setExpFilter] = useState<'All' | SalaryBenchmark['experienceBand']>('Campus Fresher');
  const [verificationFilter, setVerificationFilter] = useState<'all' | SalaryBenchmark['verificationStatus']>('all');

  // Estimator & Simulator Controls
  const [simRole, setSimRole] = useState<TargetRole>(profile.targetRole);
  const [simCity, setSimCity] = useState<SalaryBenchmark['city']>('Bengaluru');
  const [simEnabled, setSimEnabled] = useState(false);

  const baselineFactors = useMemo(() => {
    const verifiedProjectsCount = profile.projects.filter(
      (p) => Boolean(githubAnalyses[p.repoUrl] || githubAnalyses[p.title])
    ).length;
    const verifiedInternshipsCount = internships.filter(
      (i) => i.verifiedByOfficer || i.verificationStatus === 'verified'
    ).length;
    const verifiedCertificatesCount = certificates.filter(
      (c) => c.verificationStatus === 'verified'
    ).length;

    return extractCompensationFactors({
      skillReport: skillIntelligence,
      projectsCount: profile.projects.length,
      verifiedProjectsCount,
      internshipsCount: internships.length,
      verifiedInternshipsCount,
      certificatesCount: certificates.length,
      verifiedCertificatesCount,
      overallReadinessScore: readiness.overallScore,
    });
  }, [skillIntelligence, profile.projects, githubAnalyses, internships, certificates, readiness.overallScore]);

  const [simDsa, setSimDsa] = useState<number>(baselineFactors.dsaScore ?? 55);
  const [simDev, setSimDev] = useState<number>(baselineFactors.devScore ?? 65);
  const [simReadiness, setSimReadiness] = useState<number>(readiness.overallScore);
  const [simProjects, setSimProjects] = useState<number>(baselineFactors.verifiedProjectsCount);
  const [simInternships, setSimInternships] = useState<number>(baselineFactors.totalInternshipsCount);

  const [remoteRecords, setRemoteRecords] = useState<SalaryBenchmark[] | null>(null);
  const [remoteEstimate, setRemoteEstimate] = useState<SalaryEstimatorReport | null>(null);

  // Add salary record modal
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [formCompany, setFormCompany] = useState('');
  const [formRole, setFormRole] = useState('Full-Stack Engineer');
  const [formCity, setFormCity] = useState<SalaryBenchmark['city']>('Bengaluru');
  const [formYear, setFormYear] = useState('2026');
  const [formSource, setFormSource] = useState('Campus Alumni Survey');
  const [formCompType, setFormCompType] = useState<SalaryBenchmark['compensationType']>('CTC (Fixed + Variable + Equity)');
  const [formP50, setFormP50] = useState('14');
  const [formBasePct, setFormBasePct] = useState('78');

  useEffect(() => {
    setSimRole(profile.targetRole);
  }, [profile.targetRole]);

  useEffect(() => {
    if (!backendToken) {
      setRemoteRecords(null);
      setRemoteEstimate(null);
      return;
    }
    let cancelled = false;
    fetchSalaryIntelligenceFromBackend(backendToken)
      .then((res) => {
        if (!cancelled) {
          setRemoteRecords(
            res.records.map((r) => ({
              ...r,
              city: (r.location as SalaryBenchmark['city']) || 'Bengaluru',
            }))
          );
          setRemoteEstimate(res.estimate);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRemoteRecords(null);
          setRemoteEstimate(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [backendToken]);

  const activeRecords = remoteRecords && remoteRecords.length > 0 ? remoteRecords : salaryBenchmarks;

  const missingSkillNames = useMemo(
    () => skillIntelligence.missingSkills.map((m) => m.skillName),
    [skillIntelligence.missingSkills]
  );

  const baselineEstimate = useMemo<SalaryEstimatorReport>(() => {
    if (backendToken && remoteEstimate && !simEnabled && simRole === profile.targetRole) {
      return remoteEstimate;
    }
    return estimateCompensationBands({
      factors: baselineFactors,
      missingSkills: missingSkillNames,
      targetRole: simRole,
      targetCity: simCity,
      experienceBand: 'Campus Fresher',
      availableSalaryRecords: activeRecords,
    });
  }, [backendToken, remoteEstimate, simEnabled, simRole, profile.targetRole, baselineFactors, missingSkillNames, simCity, activeRecords]);

  const simulatedEstimate = useMemo<SalaryEstimatorReport>(() => {
    return estimateCompensationBands({
      factors: baselineFactors,
      missingSkills: missingSkillNames,
      targetRole: simRole,
      targetCity: simCity,
      experienceBand: 'Campus Fresher',
      availableSalaryRecords: activeRecords,
      simulationOverrides: {
        dsaScore: simDsa,
        devScore: simDev,
        assessmentReadinessPct: simReadiness,
        verifiedProjectsCount: simProjects,
        internshipsCount: simInternships,
        targetCity: simCity,
        targetRole: simRole,
      },
    });
  }, [baselineFactors, missingSkillNames, simRole, simCity, activeRecords, simDsa, simDev, simReadiness, simProjects, simInternships]);

  const displayedEstimate = simEnabled ? simulatedEstimate : baselineEstimate;

  const filteredBenchmarks = useMemo(() => {
    return activeRecords.filter((b) => {
      const rOk = roleFilter === 'All' || b.role === roleFilter;
      const cOk = cityFilter === 'All' || b.city === cityFilter;
      const eOk = expFilter === 'All' || b.experienceBand === expFilter;
      const vOk = verificationFilter === 'all' || b.verificationStatus === verificationFilter;
      return rOk && cOk && eOk && vOk;
    });
  }, [activeRecords, roleFilter, cityFilter, expFilter, verificationFilter]);

  const companyStackData = useMemo(
    () =>
      filteredBenchmarks
        .filter((b) => b.year >= 2025)
        .slice(0, 10)
        .map((b) => ({
          label: b.companyName ? b.companyName.split(' ')[0] : `${b.role.split(' ')[0]} (${b.city.slice(0, 3)})`,
          FixedBase: b.fixedBaseMedianLpa,
          Variable: b.variableMedianLpa,
          Equity: b.equityAnnualMedianLpa,
          P50: b.p50Lpa,
        })),
    [filteredBenchmarks]
  );

  const percentileChartData = useMemo(
    () =>
      filteredBenchmarks
        .filter((b) => b.year >= 2025)
        .slice(0, 8)
        .map((b) => ({
          label: b.companyName ? b.companyName.split(' ')[0] : `${b.role.split(' ')[0]} (${b.city.slice(0, 3)})`,
          P25: b.p25Lpa,
          Median: b.p50Lpa,
          P75: b.p75Lpa,
          P90: b.p90Lpa,
        })),
    [filteredBenchmarks]
  );

  const historicalTrendData = useMemo(() => {
    const byYear = new Map<number, SalaryBenchmark[]>();
    for (const r of activeRecords) {
      if (r.experienceBand !== 'Campus Fresher') continue;
      if (r.role !== 'Full-Stack Engineer' && r.companyName) continue;
      const list = byYear.get(r.year) ?? [];
      list.push(r);
      byYear.set(r.year, list);
    }
    return Array.from(byYear.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([year, list]) => ({
        year: String(year),
        FixedMedian: Number((list.reduce((a, b) => a + b.fixedBaseMedianLpa, 0) / list.length).toFixed(1)),
        CtcMedian: Number((list.reduce((a, b) => a + b.p50Lpa, 0) / list.length).toFixed(1)),
        P90Ceiling: Number((list.reduce((a, b) => a + b.p90Lpa, 0) / list.length).toFixed(1)),
      }));
  }, [activeRecords]);

  const locationComparisonData = useMemo(() => {
    const byCity = new Map<string, SalaryBenchmark[]>();
    for (const r of activeRecords) {
      if (r.year < 2025 || r.experienceBand !== 'Campus Fresher') continue;
      const list = byCity.get(r.city) ?? [];
      list.push(r);
      byCity.set(r.city, list);
    }
    return Array.from(byCity.entries()).map(([city, list]) => ({
      city,
      FixedMedian: Number((list.reduce((a, b) => a + b.fixedBaseMedianLpa, 0) / list.length).toFixed(1)),
      CtcMedian: Number((list.reduce((a, b) => a + b.p50Lpa, 0) / list.length).toFixed(1)),
      SampleCount: list.reduce((a, b) => a + b.sampleSize, 0),
    }));
  }, [activeRecords]);

  const simulatorCompareData = useMemo(
    () => [
      {
        stage: 'Current Realistic',
        BaselineFixed: baselineEstimate.currentRealistic.fixedBaseMaxLpa,
        BaselineCTC: baselineEstimate.currentRealistic.ctcMaxLpa,
        SimulatedFixed: simulatedEstimate.currentRealistic.fixedBaseMaxLpa,
        SimulatedCTC: simulatedEstimate.currentRealistic.ctcMaxLpa,
      },
      {
        stage: 'Stretch Target',
        BaselineFixed: baselineEstimate.stretchTarget.fixedBaseMaxLpa,
        BaselineCTC: baselineEstimate.stretchTarget.ctcMaxLpa,
        SimulatedFixed: simulatedEstimate.stretchTarget.fixedBaseMaxLpa,
        SimulatedCTC: simulatedEstimate.stretchTarget.ctcMaxLpa,
      },
      {
        stage: 'Long-Term (1–3 Yr)',
        BaselineFixed: baselineEstimate.longTermTarget.fixedBaseMaxLpa,
        BaselineCTC: baselineEstimate.longTermTarget.ctcMaxLpa,
        SimulatedFixed: simulatedEstimate.longTermTarget.fixedBaseMaxLpa,
        SimulatedCTC: simulatedEstimate.longTermTarget.ctcMaxLpa,
      },
    ],
    [baselineEstimate, simulatedEstimate]
  );

  const activeSample = filteredBenchmarks[0] ?? activeRecords[0];
  const compMixData = useMemo(
    () =>
      activeSample
        ? [
            { name: 'Fixed Base Pay', value: activeSample.baseSharePct, color: chart.primary },
            { name: 'Variable / Bonus', value: activeSample.bonusSharePct, color: chart.amber },
            { name: 'Equity / ESOPs', value: activeSample.equitySharePct, color: chart.emerald },
          ]
        : [],
    [activeSample, chart]
  );

  const handleSubmitSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    const p50 = Math.max(2, Number(formP50) || 12);
    const basePct = Math.min(100, Math.max(40, Number(formBasePct) || 75));
    const rem = 100 - basePct;
    const bonusPct = Math.round(rem * 0.45);
    const equityPct = Math.max(0, rem - bonusPct);
    const p25 = Number((p50 * 0.82).toFixed(1));
    const p75 = Number((p50 * 1.18).toFixed(1));
    const p90 = Number((p50 * 1.35).toFixed(1));

    if (backendToken) {
      await createSalaryRecordOnBackend(backendToken, {
        companyName: formCompany.trim() || undefined,
        roleTitle: formRole,
        city: formCity,
        experienceBand: 'Campus Fresher',
        p25Lpa: p25,
        p50Lpa: p50,
        p75Lpa: p75,
        p90Lpa: p90,
        baseSharePct: basePct,
        bonusSharePct: bonusPct,
        equitySharePct: equityPct,
        recordedYear: Number(formYear) || 2026,
        source: formSource.trim() || 'Student Reported',
        compensationType: formCompType,
      }).catch(() => null);
    }

    addSalaryBenchmark({
      companyName: formCompany.trim() || null,
      role: formRole,
      city: formCity,
      experienceBand: 'Campus Fresher',
      year: Number(formYear) || 2026,
      p25Lpa: p25,
      p50Lpa: p50,
      p75Lpa: p75,
      p90Lpa: p90,
      baseSharePct: basePct,
      bonusSharePct: bonusPct,
      equitySharePct: equityPct,
      fixedBaseMedianLpa: Number(((p50 * basePct) / 100).toFixed(1)),
      variableMedianLpa: Number(((p50 * bonusPct) / 100).toFixed(1)),
      equityAnnualMedianLpa: Number(((p50 * equityPct) / 100).toFixed(1)),
      source: formSource.trim() || 'Student Reported',
      compensationType: formCompType,
      sampleSize: 1,
    });
    setSubmitModalOpen(false);
    setFormCompany('');
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Salary Intelligence & Career Estimator"
        description="Explore company & role compensation structures, separate Fixed Base Pay from Total CTC, and model hypothetical preparation scenarios responsibly."
        badge={<Badge tone="amber">Provenance-Tagged Data + Estimator</Badge>}
        actions={
          <Button size="sm" variant="outline" onClick={() => setSubmitModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Submit Compensation Record
          </Button>
        }
      />

      {/* Compensation Transparency Banner */}
      <Card padding="sm" className="border-amber-200/80 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20">
        <div className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <div className="space-y-1">
            <p>
              <strong>CTC vs. Fixed In-Hand Distinction:</strong> Total Cost to Company (CTC) includes deferred ESOPs/RSUs,
              signing/performance bonuses, and employer contributions. Monthly gross fixed estimates show{' '}
              <code>Fixed Base / 12</code> before statutory deductions (tax, PF) and NEVER represent guaranteed take-home salary.
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Built-in market figures carry the <strong>Sample Reference</strong> badge (illustrative historical/reference benchmarks)
              rather than live scraped salaries; verified institutional data requires Officer Verification.
            </p>
          </div>
        </div>
      </Card>

      <Tabs
        value={viewTab}
        onChange={setViewTab}
        options={[
          { value: 'estimator', label: 'Personal Estimator & Growth Simulator' },
          { value: 'benchmarks', label: 'Company & Role Benchmarks', count: filteredBenchmarks.length },
          { value: 'trends', label: 'Location & Historical Trends' },
          { value: 'ledger', label: 'All Sourced Records', count: activeRecords.length },
        ]}
      />

      {viewTab === 'estimator' && (
        <div className="space-y-6">
          {/* Role & Location Context */}
          <Card padding="sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <Select label="Target Role" value={simRole} onChange={(e) => setSimRole(e.target.value as TargetRole)}>
                  <option value="Full-Stack Engineer">Full-Stack Engineer</option>
                  <option value="Backend Engineer">Backend Engineer</option>
                  <option value="SDE-1 (Product)">SDE-1 (Product)</option>
                  <option value="Data & ML Engineer">Data & ML Engineer</option>
                </Select>
                <Select label="Target City" value={simCity} onChange={(e) => setSimCity(e.target.value as SalaryBenchmark['city'])}>
                  <option value="Bengaluru">Bengaluru</option>
                  <option value="Hyderabad">Hyderabad</option>
                  <option value="Pune">Pune</option>
                  <option value="Chennai">Chennai</option>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={CONFIDENCE_TONE[displayedEstimate.confidenceLevel]}>
                  Confidence: {displayedEstimate.confidenceLevel}
                </Badge>
                <Button
                  size="sm"
                  variant={simEnabled ? 'primary' : 'outline'}
                  onClick={() => setSimEnabled((v) => !v)}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  {simEnabled ? 'Viewing Simulated Scenario' : 'Enable What-If Simulator'}
                </Button>
              </div>
            </div>
          </Card>

          {/* 3 Estimator Range Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard
              label="Current Realistic Target"
              value={`${displayedEstimate.currentRealistic.ctcMinLpa} – ${displayedEstimate.currentRealistic.ctcMaxLpa} LPA CTC`}
              delta={`Fixed Base: ${displayedEstimate.currentRealistic.fixedBaseMinLpa}–${displayedEstimate.currentRealistic.fixedBaseMaxLpa} LPA`}
              deltaTone="positive"
              helper={`Est. monthly fixed gross: INR ${displayedEstimate.currentRealistic.estimatedMonthlyFixedGrossInr.toLocaleString()} (pre-tax) · Avg Bonus ${displayedEstimate.currentRealistic.variableBonusAvgLpa} LPA`}
              icon={<DollarSign className="h-4 w-4 text-blue-500" />}
            />
            <StatCard
              label="Stretch Target Range"
              value={`${displayedEstimate.stretchTarget.ctcMinLpa} – ${displayedEstimate.stretchTarget.ctcMaxLpa} LPA CTC`}
              delta={`Fixed Base: ${displayedEstimate.stretchTarget.fixedBaseMinLpa}–${displayedEstimate.stretchTarget.fixedBaseMaxLpa} LPA`}
              helper="Requires verifying missing role skills & raising OA readiness"
              icon={<TrendingUp className="h-4 w-4 text-emerald-500" />}
            />
            <StatCard
              label="Long-Term Target (1–3 Years)"
              value={`${displayedEstimate.longTermTarget.ctcMinLpa} – ${displayedEstimate.longTermTarget.ctcMaxLpa} LPA CTC`}
              delta={`Fixed Base: ${displayedEstimate.longTermTarget.fixedBaseMinLpa}–${displayedEstimate.longTermTarget.fixedBaseMaxLpa} LPA`}
              helper="Directional 1–3 year market reference band (not guaranteed)"
              icon={<CheckCircle2 className="h-4 w-4 text-indigo-500" />}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Supporting Evidence, Missing Skills, Assumptions */}
            <Card className="lg:col-span-5 space-y-4">
              <CardHeader
                title="Estimator Inputs, Confidence & Caveats"
                subtitle={displayedEstimate.confidenceReason}
              />

              <div className="space-y-2">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  9-Factor Supporting Evidence
                </h4>
                {displayedEstimate.supportingEvidence.map((item) => (
                  <div
                    key={item.factor}
                    className="flex items-start justify-between gap-2 rounded-lg border border-slate-200/80 px-3 py-2 text-xs dark:border-slate-800"
                  >
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{item.factor}</p>
                      <p className="text-[11px] text-slate-500">{item.verificationNote}</p>
                    </div>
                    <Badge tone={item.valueLabel.includes('Insufficient') ? 'neutral' : 'blue'}>
                      {item.valueLabel}
                    </Badge>
                  </div>
                ))}
              </div>

              {displayedEstimate.missingSkills.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-rose-500">
                    Missing / Below-Bar Skills Limiting Higher Tiers
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {displayedEstimate.missingSkills.map((sk) => (
                      <Badge key={sk} tone="rose">{sk}</Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5 rounded-lg bg-slate-50 p-3 text-xs dark:bg-[#0b101b]">
                <h4 className="font-semibold text-slate-800 dark:text-slate-200">Explicit Assumptions & Scope</h4>
                <ul className="list-disc space-y-1 pl-4 text-[11px] text-slate-600 dark:text-slate-400">
                  {displayedEstimate.assumptions.map((a, idx) => (
                    <li key={idx}>{a}</li>
                  ))}
                </ul>
                <p className="pt-1 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  {displayedEstimate.disclaimer}
                </p>
              </div>
            </Card>

            {/* Salary Growth Simulator */}
            <Card className="lg:col-span-7 space-y-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <CardHeader
                  title="Interactive Salary Growth Simulator"
                  subtitle="Explore hypothetical what-if improvements — results indicate market alignment bands only, not guaranteed increases"
                />
                {simEnabled && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSimDsa(baselineFactors.dsaScore ?? 55);
                      setSimDev(baselineFactors.devScore ?? 65);
                      setSimReadiness(readiness.overallScore);
                      setSimProjects(baselineFactors.verifiedProjectsCount);
                      setSimInternships(baselineFactors.totalInternshipsCount);
                      setSimEnabled(false);
                    }}
                  >
                    Reset to Actuals
                  </Button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { label: 'Hypothetical DSA Performance', val: simDsa, set: setSimDsa, min: 20, max: 98, suffix: '%' },
                  { label: 'Hypothetical Dev & SQL Skills', val: simDev, set: setSimDev, min: 20, max: 98, suffix: '%' },
                  { label: 'Hypothetical Overall Readiness', val: simReadiness, set: setSimReadiness, min: 30, max: 98, suffix: '/100' },
                  { label: 'Verified GitHub Projects', val: simProjects, set: setSimProjects, min: 0, max: 4, suffix: ' repos' },
                  { label: 'Completed Internships', val: simInternships, set: setSimInternships, min: 0, max: 2, suffix: ' terms' },
                ].map((ctrl) => (
                  <div key={ctrl.label} className="rounded-lg border border-slate-200/80 p-3 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-700 dark:text-slate-300">{ctrl.label}</span>
                      <span className="tabular-nums font-bold text-blue-600 dark:text-blue-400">
                        {ctrl.val}{ctrl.suffix}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      value={ctrl.val}
                      onChange={(e) => {
                        setSimEnabled(true);
                        ctrl.set(Number(e.target.value));
                      }}
                      className="h-1.5 w-full cursor-pointer accent-blue-600"
                    />
                  </div>
                ))}

                <div className="rounded-lg border border-slate-200/80 p-3 dark:border-slate-800 flex flex-col justify-center">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Potentially Accessible Categories</span>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {simulatedEstimate.eligibleCategories.map((cat) => (
                      <Badge key={cat} tone="emerald">{cat.replace(' Companies', '')}</Badge>
                    ))}
                  </div>
                </div>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={simulatorCompareData} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                    <XAxis dataKey="stage" tick={{ fill: chart.textColor, fontSize: 11 }} />
                    <YAxis tick={{ fill: chart.textColor, fontSize: 11 }} unit="L" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="BaselineFixed" name="Baseline Fixed Max" fill={chart.slate} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="BaselineCTC" name="Baseline CTC Max" fill={chart.primary} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="SimulatedFixed" name="Simulated Fixed Max" fill={chart.amber} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="SimulatedCTC" name="Simulated CTC Max" fill={chart.emerald} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      )}

      {viewTab === 'benchmarks' && (
        <div className="space-y-6">
          <Card padding="sm">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Select label="Role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                <option value="All">All Engineering Roles</option>
                <option value="Full-Stack Engineer">Full-Stack Engineer</option>
                <option value="Backend Engineer">Backend Engineer</option>
                <option value="SDE-1 (Product)">SDE-1 (Product)</option>
                <option value="Data & ML Engineer">Data & ML Engineer</option>
                <option value="Software Engineer (Services)">Software Engineer (Services)</option>
                <option value="Technology Analyst / Consultant">Technology Analyst / Consultant</option>
              </Select>
              <Select label="City / Region" value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
                <option value="All">All Locations</option>
                <option value="Bengaluru">Bengaluru</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Pune">Pune</option>
                <option value="Chennai">Chennai</option>
              </Select>
              <Select
                label="Experience Tier"
                value={expFilter}
                onChange={(e) => setExpFilter(e.target.value as typeof expFilter)}
              >
                <option value="All">All Experience Tiers</option>
                <option value="Campus Fresher">Campus Fresher</option>
                <option value="0-1 Years">0–1 Years</option>
                <option value="1-3 Years">1–3 Years</option>
              </Select>
              <Select
                label="Provenance Filter"
                value={verificationFilter}
                onChange={(e) => setVerificationFilter(e.target.value as typeof verificationFilter)}
              >
                <option value="all">All Records</option>
                <option value="verified">Officer Verified Only</option>
                <option value="student_reported">Student Reported</option>
                <option value="sample_reference">Sample Reference</option>
              </Select>
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader
                title="Fixed Base vs. Variable Bonus vs. Equity Breakdown (Median LPA)"
                subtitle="Compares cash fixed base salary directly against variable bonus and deferred equity"
              />
              <div className="mt-4 h-72 w-full">
                {companyStackData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={companyStackData} margin={{ top: 8, right: 12, left: -12, bottom: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: chart.textColor, fontSize: 10 }} interval={0} />
                      <YAxis tick={{ fill: chart.textColor, fontSize: 11 }} unit="L" />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="FixedBase" name="Fixed Base (LPA)" stackId="comp" fill={chart.primary} />
                      <Bar dataKey="Variable" name="Variable Bonus (LPA)" stackId="comp" fill={chart.amber} />
                      <Bar dataKey="Equity" name="Equity / ESOP (LPA/yr)" stackId="comp" fill={chart.emerald} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState
                    icon={<DollarSign className="h-5 w-5" />}
                    title="No matching records"
                    description="Adjust role, location, or verification status filters."
                  />
                )}
              </div>
            </Card>

            <Card className="lg:col-span-4">
              <CardHeader
                title="Representative Package Split"
                subtitle={activeSample ? `${activeSample.companyName || activeSample.role} · ${activeSample.city}` : ''}
              />
              <div className="mt-2 h-56 w-full">
                {compMixData.length > 0 && (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={compMixData} dataKey="value" nameKey="name" innerRadius={46} outerRadius={72} paddingAngle={3}>
                        {compMixData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} formatter={(val: number) => [`${val}%`, 'Share']} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
              {activeSample && (
                <div className="mt-2 rounded-lg bg-slate-50 p-3 text-xs dark:bg-[#0b101b]">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Fixed Base Median:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{activeSample.fixedBaseMedianLpa} LPA</span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="font-medium">Total CTC Median:</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">{activeSample.p50Lpa} LPA</span>
                  </div>
                </div>
              )}
            </Card>
          </div>

          <Card>
            <CardHeader
              title="P25 / Median / P75 / P90 CTC Distribution"
              subtitle="Across filtered employer & market cohorts"
            />
            <div className="mt-4 h-72 w-full">
              {percentileChartData.length > 0 && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={percentileChartData} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: chart.textColor, fontSize: 10 }} interval={0} />
                    <YAxis tick={{ fill: chart.textColor, fontSize: 11 }} unit="L" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="P25" fill={chart.slate} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Median" fill={chart.primary} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="P75" fill={chart.emerald} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="P90" fill={chart.amber} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>
        </div>
      )}

      {viewTab === 'trends' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Historical Campus Compensation Trajectory (2023–2026)"
              subtitle="Sample Reference Archive illustrating Median CTC vs Fixed Base evolution"
            />
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={historicalTrendData} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                  <XAxis dataKey="year" tick={{ fill: chart.textColor, fontSize: 11 }} />
                  <YAxis tick={{ fill: chart.textColor, fontSize: 11 }} unit="L" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="CtcMedian"
                    name="Median CTC (LPA)"
                    stroke={chart.primary}
                    fill={chart.primary}
                    fillOpacity={0.18}
                  />
                  <Line type="monotone" dataKey="FixedMedian" name="Fixed Base Median (LPA)" stroke={chart.emerald} strokeWidth={2} />
                  <Line type="monotone" dataKey="P90Ceiling" name="P90 Band (LPA)" stroke={chart.amber} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Location Differences (Campus Fresher Cohorts)"
              subtitle="Median Total CTC vs. Fixed Base Pay across major tech hubs"
            />
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={locationComparisonData} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                  <XAxis dataKey="city" tick={{ fill: chart.textColor, fontSize: 11 }} />
                  <YAxis tick={{ fill: chart.textColor, fontSize: 11 }} unit="L" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="FixedMedian" name="Median Fixed Base (LPA)" fill={chart.emerald} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="CtcMedian" name="Median Total CTC (LPA)" fill={chart.primary} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {viewTab === 'ledger' && (
        <Card padding="none" className="overflow-hidden">
          <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Provenance Audit Ledger ({activeRecords.length} Records)
              </h2>
              <p className="text-xs text-slate-500">
                Every record explicitly shows Source, Year, Role, Location, Compensation Type & Verification Status.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>Student submissions remain Unverified unless approved by Placement Office</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 dark:bg-[#0b101b] dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Company / Cohort</th>
                  <th className="px-3 py-3 font-medium">Role & Location</th>
                  <th className="px-3 py-3 font-medium">Year</th>
                  <th className="px-3 py-3 font-medium">Compensation Type</th>
                  <th className="px-3 py-3 font-medium text-right">Fixed / Var / Eq</th>
                  <th className="px-3 py-3 font-medium text-right">CTC (P25–P90)</th>
                  <th className="px-4 py-3 font-medium">Source & Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {activeRecords.map((row) => {
                  const meta = VERIFICATION_META[row.verificationStatus];
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                        {row.companyName || 'Market Cohort'}
                        <p className="text-[10px] font-normal text-slate-500">{row.experienceBand}</p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium text-slate-800 dark:text-slate-200">{row.role}</p>
                        <p className="text-[11px] text-slate-500">{row.city}</p>
                      </td>
                      <td className="px-3 py-3 tabular-nums text-slate-600 dark:text-slate-300">{row.year}</td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{row.compensationType}</td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">{row.fixedBaseMedianLpa}L</span>
                        {' / '}
                        <span>{row.variableMedianLpa}L</span>
                        {' / '}
                        <span>{row.equityAnnualMedianLpa}L</span>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        <span className="font-semibold text-slate-900 dark:text-white">{row.p50Lpa}L</span>{' '}
                        <span className="text-[11px] text-slate-500">({row.p25Lpa}–{row.p90Lpa}L)</span>
                      </td>
                      <td className="px-4 py-3 space-y-1">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        <p className="text-[10px] text-slate-500 max-w-[200px] truncate" title={row.source}>
                          <Info className="mr-1 inline h-2.5 w-2.5" />
                          {row.source}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Submit Student Salary Record Modal */}
      <Modal
        open={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        title="Submit Compensation Record (Tagged Unverified)"
        size="md"
      >
        <form onSubmit={handleSubmitSalary} className="space-y-3 text-xs">
          <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-2.5 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Student submissions are permanently marked as <strong>Student Reported (Unverified)</strong> until verified by a Placement Officer.
            </span>
          </div>

          <Input label="Company Name (optional)" value={formCompany} onChange={(e) => setFormCompany(e.target.value)} placeholder="e.g., Postman" />
          <Select label="Role" value={formRole} onChange={(e) => setFormRole(e.target.value)}>
            <option value="Full-Stack Engineer">Full-Stack Engineer</option>
            <option value="Backend Engineer">Backend Engineer</option>
            <option value="SDE-1 (Product)">SDE-1 (Product)</option>
            <option value="Data & ML Engineer">Data & ML Engineer</option>
            <option value="Software Engineer (Services)">Software Engineer (Services)</option>
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Select label="Location" value={formCity} onChange={(e) => setFormCity(e.target.value as SalaryBenchmark['city'])}>
              <option value="Bengaluru">Bengaluru</option>
              <option value="Hyderabad">Hyderabad</option>
              <option value="Pune">Pune</option>
              <option value="Chennai">Chennai</option>
              <option value="Mumbai">Mumbai</option>
              <option value="Remote">Remote</option>
            </Select>
            <Input label="Year" type="number" min={2020} max={2035} value={formYear} onChange={(e) => setFormYear(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Median CTC (LPA)" type="number" step="0.5" value={formP50} onChange={(e) => setFormP50(e.target.value)} required />
            <Input label="Fixed Base Share (%)" type="number" min={35} max={100} value={formBasePct} onChange={(e) => setFormBasePct(e.target.value)} required />
          </div>
          <Select
            label="Compensation Type"
            value={formCompType}
            onChange={(e) => setFormCompType(e.target.value as SalaryBenchmark['compensationType'])}
          >
            <option value="CTC (Fixed + Variable + Equity)">CTC (Fixed + Variable + Equity)</option>
            <option value="Fixed + Performance Bonus">Fixed + Performance Bonus</option>
            <option value="Fixed Cash Offer">Fixed Cash Offer</option>
          </Select>
          <Input label="Source Description" value={formSource} onChange={(e) => setFormSource(e.target.value)} required />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setSubmitModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Record</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
