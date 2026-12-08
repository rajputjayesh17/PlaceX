import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  Building2,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Link2,
  Plus,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useChartTheme } from '../hooks/useChartTheme';
import {
  AchievementItem,
  CompanyItem,
  SkillCategory,
  StudySession,
  TargetRole,
} from '../types';
import { computeCompanyFit } from '../utils/readiness';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  Tabs,
  Textarea,
} from '../components/ui';

type HoursRange = '7d' | '14d' | 'all';
type SkillsChartMode = 'radar' | 'bar';
type AchievementFilter = 'All' | AchievementItem['category'];

const SKILL_CATEGORIES: SkillCategory[] = [
  'DSA & Algorithms',
  'Backend & Systems',
  'Frontend',
  'Databases & Cloud',
  'CS Fundamentals',
];

export const DashboardPage: React.FC = () => {
  const {
    profile,
    updateProfile,
    readiness,
    skills,
    sessions,
    addStudySession,
    assessments,
    achievements,
    nextActions,
    toggleNextAction,
    companies,
    toggleCompanyTarget,
    applications,
    preferences,
    platformConnections,
    evidenceWallet,
  } = useApp();

  const chart = useChartTheme();
  const navigate = useNavigate();

  const [hoursRange, setHoursRange] = useState<HoursRange>('7d');
  const [skillsMode, setSkillsMode] = useState<SkillsChartMode>('radar');
  const [achievementFilter, setAchievementFilter] = useState<AchievementFilter>('All');
  const [selectedAchievement, setSelectedAchievement] = useState<AchievementItem | null>(null);
  const [selectedCompany, setSelectedCompany] = useState<CompanyItem | null>(null);
  const [logModalOpen, setLogModalOpen] = useState(false);

  // Quick study log modal form state
  const [topic, setTopic] = useState('');
  const [category, setCategory] = useState<SkillCategory>('DSA & Algorithms');
  const [minutes, setMinutes] = useState('60');
  const [resourceType, setResourceType] = useState<StudySession['resourceType']>('Problem Solving');
  const [notes, setNotes] = useState('');

  const totalHoursWeek = useMemo(() => {
    const mins = sessions.slice(0, 7).reduce((acc, s) => acc + s.minutes, 0);
    return Number((mins / 60).toFixed(1));
  }, [sessions]);

  const completedAssessments = useMemo(
    () => assessments.filter((a) => a.status === 'completed' && typeof a.score === 'number'),
    [assessments]
  );

  const skillCategoryData = useMemo(() => {
    return SKILL_CATEGORIES.map((cat) => {
      const items = skills.filter((s) => s.category === cat);
      const avgCurrent = items.length ? Math.round(items.reduce((a, b) => a + b.currentLevel, 0) / items.length) : 0;
      const avgTarget = items.length ? Math.round(items.reduce((a, b) => a + b.targetLevel, 0) / items.length) : 0;
      return {
        category: cat.replace(' & ', '/').replace('Algorithms', 'Algos').replace('Fundamentals', 'Core'),
        fullCategory: cat,
        current: avgCurrent,
        target: avgTarget,
      };
    });
  }, [skills]);

  const learningChartData = useMemo(() => {
    const subset = hoursRange === '7d' ? sessions.slice(0, 7) : hoursRange === '14d' ? sessions.slice(0, 10) : sessions;
    const grouped = new Map<string, number>();
    for (const s of [...subset].reverse()) {
      grouped.set(s.date, (grouped.get(s.date) ?? 0) + s.minutes);
    }
    return Array.from(grouped.entries()).map(([date, mins]) => ({
      date: date.slice(5),
      hours: Number((mins / 60).toFixed(2)),
    }));
  }, [sessions, hoursRange]);

  const assessmentTrendData = useMemo(() => {
    return [...completedAssessments]
      .sort((a, b) => (a.completedDate ?? '').localeCompare(b.completedDate ?? ''))
      .map((a) => ({
        name: a.title.split(' ').slice(0, 2).join(' '),
        score: a.score ?? 0,
        percentile: a.percentile ?? 70,
        fullTitle: a.title,
      }));
  }, [completedAssessments]);

  const weakTopics = useMemo(() => {
    return [...skills]
      .map((s) => ({ ...s, gap: s.targetLevel - s.currentLevel }))
      .filter((s) => s.gap > 0)
      .sort((a, b) => b.gap - a.gap)
      .slice(0, 4);
  }, [skills]);

  const targetCompanies = useMemo(() => companies.filter((c) => c.isTargeted), [companies]);

  const filteredAchievements = useMemo(
    () =>
      achievementFilter === 'All'
        ? achievements
        : achievements.filter((a) => a.category === achievementFilter),
    [achievements, achievementFilter]
  );

  const handleLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    addStudySession({
      date: '2026-12-08',
      topic: topic.trim(),
      category,
      minutes: Math.max(10, Number(minutes) || 45),
      resourceType,
      notes: notes.trim() || 'Logged from Dashboard quick action.',
      source: 'manual',
      platform: 'manual',
    });
    setTopic('');
    setNotes('');
    setLogModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title={`Welcome back, ${profile.name.split(' ')[0]}`}
        description="Track placement readiness, close skill gaps, and convert daily prep into interview offers."
        badge={<Badge tone="amber">Demo Workspace · Sample Data</Badge>}
        actions={
          <>
            <div className="w-48">
              <Select
                aria-label="Target role benchmark"
                value={profile.targetRole}
                onChange={(e) => updateProfile({ targetRole: e.target.value as TargetRole })}
              >
                <option value="Full-Stack Engineer">Full-Stack Engineer</option>
                <option value="Backend Engineer">Backend Engineer</option>
                <option value="SDE-1 (Product)">SDE-1 (Product)</option>
                <option value="Data & ML Engineer">Data & ML Engineer</option>
              </Select>
            </div>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setLogModalOpen(true)}>
              Log Study Hours
            </Button>
          </>
        }
      />

      {/* Top KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Placement Readiness"
          value={`${readiness.overallScore}/100`}
          delta={readiness.label}
          deltaTone={readiness.overallScore >= 72 ? 'positive' : 'neutral'}
          icon={<Target className="h-4 w-4" />}
          helper={`Calibrated for ${profile.targetRole}`}
        />
        <StatCard
          label="Weekly Learning Hours"
          value={`${totalHoursWeek} hrs`}
          delta={`Goal: ${preferences.weeklyStudyGoalHours} hrs`}
          deltaTone={totalHoursWeek >= preferences.weeklyStudyGoalHours * 0.7 ? 'positive' : 'neutral'}
          icon={<Clock className="h-4 w-4" />}
          helper={`${sessions.length} total study sessions logged`}
        />
        <StatCard
          label="Assessment Average"
          value={`${readiness.assessmentsScore}%`}
          delta={`${completedAssessments.length}/${assessments.length} completed`}
          deltaTone="positive"
          icon={<Award className="h-4 w-4" />}
          helper="Updates live when you finish checks"
        />
        <StatCard
          label="Active Pipeline"
          value={`${applications.filter((a) => a.stage !== 'Rejected').length} roles`}
          delta={`${targetCompanies.length} target firms`}
          deltaTone="neutral"
          icon={<Building2 className="h-4 w-4" />}
          helper="Click Target Companies below for match fit"
        />
      </div>

      {/* Overall Readiness + Recommended Next Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <CardHeader
              title="Overall Placement Readiness"
              subtitle="Weighted index across skills, assessments, roadmap, and profile proof"
              action={
                <Badge tone={readiness.overallScore >= 80 ? 'emerald' : 'blue'}>{readiness.label}</Badge>
              }
            />

            <div className="mt-5 flex items-center gap-6 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-[#0b101b]">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="9"
                    className="text-slate-200 dark:text-slate-800"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 42}`}
                    strokeDashoffset={`${2 * Math.PI * 42 * (1 - readiness.overallScore / 100)}`}
                    className="text-blue-600 transition-all duration-500 dark:text-blue-500"
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="tabular-nums text-2xl font-semibold text-slate-900 dark:text-white">
                    {readiness.overallScore}
                  </span>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">/ 100</span>
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-2.5">
                <ProgressBar label="Core & Role Skills (36%)" value={readiness.skillsScore} showValue tone="blue" size="sm" />
                <ProgressBar label="Assessments (24%)" value={readiness.assessmentsScore} showValue tone="emerald" size="sm" />
                <ProgressBar label="Roadmap Progress (18%)" value={readiness.roadmapScore} showValue tone="blue" size="sm" />
                <ProgressBar label="Study Consistency (12%)" value={readiness.consistencyScore} showValue tone="amber" size="sm" />
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Profile & Resume proof score: <strong className="text-slate-800 dark:text-slate-200">{readiness.resumeProfileScore}%</strong>
            </span>
            <Button size="sm" variant="ghost" onClick={() => navigate('/skills')} rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>
              Tune Skill Weights
            </Button>
          </div>
        </Card>

        {/* Recommended Next Actions */}
        <Card className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <CardHeader
              title="Recommended Next Actions"
              subtitle="Check off actions or jump straight into the corresponding PlacementIQ tool"
              action={
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  {nextActions.filter((a) => a.completed).length}/{nextActions.length} done
                </span>
              }
            />

            <div className="mt-4 space-y-2.5">
              {nextActions.map((action) => (
                <div
                  key={action.id}
                  className={`flex flex-col gap-3 rounded-xl border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    action.completed
                      ? 'border-slate-200/70 bg-slate-50/70 opacity-75 dark:border-slate-800/70 dark:bg-[#0b101b]'
                      : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0f1623]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleNextAction(action.id)}
                      aria-label={action.completed ? `Mark "${action.title}" incomplete` : `Mark "${action.title}" complete`}
                      className="mt-0.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                    >
                      {action.completed ? (
                        <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="h-4.5 w-4.5" />
                      )}
                    </button>
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          action.completed
                            ? 'line-through text-slate-500 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {action.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <Badge tone="neutral">{action.category}</Badge>
                        <span>{action.estimatedTime}</span>
                        <span className="font-medium text-emerald-600 dark:text-emerald-400">
                          +{action.impactPoints} readiness pts
                        </span>
                      </div>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant={action.completed ? 'ghost' : 'secondary'}
                    onClick={() => navigate(action.targetRoute)}
                    rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
                  >
                    Open
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Skills Overview + Learning Hours */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader
            title="Skills Overview"
            subtitle="Your current proficiency vs. role benchmark across core pillars"
            action={
              <Tabs
                size="sm"
                value={skillsMode}
                onChange={setSkillsMode}
                options={[
                  { value: 'radar', label: 'Radar' },
                  { value: 'bar', label: 'Bars' },
                ]}
              />
            }
          />
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {skillsMode === 'radar' ? (
                <RadarChart data={skillCategoryData} outerRadius="72%">
                  <PolarGrid stroke={chart.gridColor} />
                  <PolarAngleAxis dataKey="category" tick={{ fill: chart.textColor, fontSize: 11 }} />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: chart.textColor, fontSize: 10 }} />
                  <Radar name="Current" dataKey="current" stroke={chart.primary} fill={chart.primary} fillOpacity={0.25} />
                  <Radar name="Benchmark" dataKey="target" stroke={chart.emerald} fill={chart.emerald} fillOpacity={0.12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chart.tooltipBg,
                      borderColor: chart.tooltipBorder,
                      color: chart.tooltipText,
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </RadarChart>
              ) : (
                <BarChart data={skillCategoryData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                  <XAxis dataKey="category" tick={{ fill: chart.textColor, fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: chart.textColor, fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chart.tooltipBg,
                      borderColor: chart.tooltipBorder,
                      color: chart.tooltipText,
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="current" name="Current %" fill={chart.primary} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="target" name="Target %" fill={chart.emerald} radius={[6, 6, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">
              Extension Tracked:{' '}
              <strong className="text-slate-900 dark:text-white">
                {(
                  sessions.filter((s) => s.source === 'extension').reduce((a, s) => a + s.minutes, 0) / 60
                ).toFixed(1)}
                h
              </strong>{' '}
              · Manual:{' '}
              <strong className="text-slate-900 dark:text-white">
                {(
                  sessions.filter((s) => s.source !== 'extension').reduce((a, s) => a + s.minutes, 0) / 60
                ).toFixed(1)}
                h
              </strong>{' '}
              · Daily goal: {preferences.dailyStudyGoalMinutes ?? 90}m
            </span>
            <Button size="sm" variant="ghost" onClick={() => navigate('/learning')} rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>
              Full Reports
            </Button>
          </div>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader
            title="Learning Hours"
            subtitle="Daily focused study volume logged in PlacementIQ"
            action={
              <Tabs
                size="sm"
                value={hoursRange}
                onChange={setHoursRange}
                options={[
                  { value: '7d', label: '7D' },
                  { value: '14d', label: '14D' },
                  { value: 'all', label: 'All' },
                ]}
              />
            }
          />
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={learningChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                <XAxis dataKey="date" tick={{ fill: chart.textColor, fontSize: 11 }} />
                <YAxis tick={{ fill: chart.textColor, fontSize: 11 }} unit="h" />
                <Tooltip
                  formatter={(value: number) => [`${value} hrs`, 'Focused Study']}
                  contentStyle={{
                    backgroundColor: chart.tooltipBg,
                    borderColor: chart.tooltipBorder,
                    color: chart.tooltipText,
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="hours" name="Study Hours" fill={chart.primary} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">
              Extension Tracked:{' '}
              <strong className="text-slate-900 dark:text-white">
                {(
                  sessions.filter((s) => s.source === 'extension').reduce((a, s) => a + s.minutes, 0) / 60
                ).toFixed(1)}
                h
              </strong>{' '}
              · Manual:{' '}
              <strong className="text-slate-900 dark:text-white">
                {(
                  sessions.filter((s) => s.source !== 'extension').reduce((a, s) => a + s.minutes, 0) / 60
                ).toFixed(1)}
                h
              </strong>{' '}
              · Daily goal: {preferences.dailyStudyGoalMinutes ?? 90}m
            </span>
            <Button size="sm" variant="ghost" onClick={() => navigate('/learning')} rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>
              Full Reports
            </Button>
          </div>
        </Card>
      </div>

      {/* Assessment Performance + Weak Topics */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Assessment Performance"
            subtitle="Score progression and peer percentile across completed checks"
            action={
              <Button size="sm" variant="outline" onClick={() => navigate('/assessments')}>
                Take Assessment
              </Button>
            }
          />
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={assessmentTrendData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={chart.emerald} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={chart.emerald} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: chart.textColor, fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: chart.textColor, fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: chart.tooltipBg,
                    borderColor: chart.tooltipBorder,
                    color: chart.tooltipText,
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="score"
                  name="Score (%)"
                  stroke={chart.emerald}
                  fill="url(#scoreFill)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="percentile"
                  name="Percentile"
                  stroke={chart.primary}
                  fill="transparent"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">
              Extension Tracked:{' '}
              <strong className="text-slate-900 dark:text-white">
                {(
                  sessions.filter((s) => s.source === 'extension').reduce((a, s) => a + s.minutes, 0) / 60
                ).toFixed(1)}
                h
              </strong>{' '}
              · Manual:{' '}
              <strong className="text-slate-900 dark:text-white">
                {(
                  sessions.filter((s) => s.source !== 'extension').reduce((a, s) => a + s.minutes, 0) / 60
                ).toFixed(1)}
                h
              </strong>{' '}
              · Daily goal: {preferences.dailyStudyGoalMinutes ?? 90}m
            </span>
            <Button size="sm" variant="ghost" onClick={() => navigate('/learning')} rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>
              Full Reports
            </Button>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Weak Topics Requiring Focus"
            subtitle="Largest gaps relative to your target role benchmark"
            action={
              <Button size="sm" variant="ghost" onClick={() => navigate('/skills')}>
                Full Matrix
              </Button>
            }
          />
          <div className="mt-4 space-y-3">
            {weakTopics.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3 dark:border-slate-800"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                    <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">{item.name}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{item.category}</span>
                    <span className="tabular-nums font-medium text-amber-600 dark:text-amber-400">
                      {item.currentLevel}% / {item.targetLevel}% (-{item.gap} pts)
                    </span>
                  </div>
                  <ProgressBar value={item.currentLevel} max={item.targetLevel} tone="amber" size="sm" />
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate('/assessments')}
                >
                  Practice
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Target Companies + Recent Achievements */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader
            title="Target Companies"
            subtitle="Shortlisted employers with real-time readiness fit calculation"
            action={
              <Button size="sm" variant="outline" onClick={() => navigate('/companies')}>
                Explore All
              </Button>
            }
          />
          <div className="mt-4 space-y-2.5">
            {targetCompanies.map((cmp) => {
              const fit = computeCompanyFit(cmp, skills, profile.targetRole);
              return (
                <div
                  key={cmp.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3 transition-colors hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedCompany(cmp)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">{cmp.name}</span>
                      <Badge tone="neutral">{cmp.tier}</Badge>
                      <Badge tone={cmp.hiringStatus === 'Actively Hiring' ? 'emerald' : 'blue'}>
                        {cmp.hiringStatus}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {cmp.location} · {cmp.ctcRangeLpa}
                    </p>
                  </button>
                  <div className="text-right">
                    <p className="tabular-nums text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                      {fit}% Fit
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedCompany(cmp)}
                      className="text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                    >
                      View rounds
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader
            title="Recent Achievements"
            subtitle="Consistency streaks, assessments, and verified milestones"
            action={
              <Tabs
                size="sm"
                value={achievementFilter}
                onChange={setAchievementFilter}
                options={[
                  { value: 'All', label: 'All' },
                  { value: 'Consistency', label: 'Streaks' },
                  { value: 'Assessments', label: 'Tests' },
                  { value: 'Projects', label: 'Projects' },
                ]}
              />
            }
          />
          <div className="mt-4 space-y-2.5">
            {filteredAchievements.map((ach) => (
              <button
                key={ach.id}
                type="button"
                onClick={() => setSelectedAchievement(ach)}
                className="flex w-full items-start justify-between gap-3 rounded-xl border border-slate-200/80 p-3 text-left transition-colors hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800 dark:hover:border-slate-700 dark:hover:bg-slate-800/40 cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                    {ach.category === 'Consistency' ? <Flame className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{ach.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{ach.description}</p>
                  </div>
                </div>
                <Badge tone="emerald" className="shrink-0">
                  {ach.metricBadge}
                </Badge>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Unified Platforms & Evidence Wallet Summary */}
      <Card>
        <CardHeader
          title="Connected Platforms & Evidence Wallet"
          subtitle="Unified achievements, verified API stats, and submitted certificates across external platforms"
          action={
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Link2 className="h-3.5 w-3.5" />}
              onClick={() => navigate('/integrations')}
            >
              Manage 11 Platforms & GitHub Analyzer
            </Button>
          }
        />
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-[#0b101b]">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Evidence Classification</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone="emerald">
                <ShieldCheck className="h-3 w-3" /> {evidenceWallet.filter((w) => w.verificationStatus === 'verified').length} Verified
              </Badge>
              <Badge tone="blue">
                {evidenceWallet.filter((w) => w.verificationStatus === 'imported').length} Imported
              </Badge>
              <Badge tone="amber">
                {evidenceWallet.filter((w) => w.verificationStatus === 'manually_submitted').length} Manual
              </Badge>
              <Badge tone="neutral">
                {evidenceWallet.filter((w) => w.verificationStatus === 'unverified').length} Unverified
              </Badge>
            </div>
          </div>

          {platformConnections.slice(0, 3).map((pc) => (
            <button
              key={pc.id}
              type="button"
              onClick={() => navigate('/integrations')}
              className="rounded-xl border border-slate-200/80 p-3.5 text-left transition-colors hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase text-slate-900 dark:text-white">{pc.platform}</span>
                <Badge tone={pc.verificationStatus === 'verified' ? 'emerald' : 'blue'}>
                  {pc.verificationStatus}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">@{pc.username}</p>
              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                {pc.lastSyncedAt ? `Synced ${pc.lastSyncedAt.slice(0, 10)}` : 'Linked URL'}
              </p>
            </button>
          ))}
        </div>
      </Card>

      {/* Log Study Modal */}
      <Modal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        title="Log Focused Study Session"
        subtitle="Adds directly to your Learning Tracker and Dashboard hours"
      >
        <form onSubmit={handleLogSubmit} className="space-y-4">
          <Input
            label="Topic studied"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Dynamic Programming on Trees"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Skill Category"
              value={category}
              onChange={(e) => setCategory(e.target.value as SkillCategory)}
            >
              {SKILL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Input
              label="Duration (minutes)"
              type="number"
              min={10}
              max={480}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              required
            />
          </div>
          <Select
            label="Activity Type"
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value as StudySession['resourceType'])}
          >
            <option value="Problem Solving">Problem Solving</option>
            <option value="Project Build">Project Build</option>
            <option value="Reading / Docs">Reading / Docs</option>
            <option value="Video / Course">Video / Course</option>
            <option value="Mock Interview">Mock Interview</option>
          </Select>
          <Textarea
            label="Key takeaway / notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What clicked or needs revision?"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setLogModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Session</Button>
          </div>
        </form>
      </Modal>

      {/* Achievement Detail Modal */}
      <Modal
        open={Boolean(selectedAchievement)}
        onClose={() => setSelectedAchievement(null)}
        title={selectedAchievement?.title ?? ''}
        subtitle={selectedAchievement ? `${selectedAchievement.category} · Earned ${selectedAchievement.earnedAt}` : ''}
      >
        {selectedAchievement ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0b101b]">
              <span className="text-xs text-slate-600 dark:text-slate-300">Verified Demo Milestone</span>
              <Badge tone="emerald">{selectedAchievement.metricBadge}</Badge>
            </div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {selectedAchievement.description}
            </p>
            <div className="flex justify-end">
              <Button onClick={() => setSelectedAchievement(null)}>Close</Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Target Company Quick Modal */}
      <Modal
        open={Boolean(selectedCompany)}
        onClose={() => setSelectedCompany(null)}
        title={selectedCompany?.name ?? ''}
        subtitle={selectedCompany ? `${selectedCompany.tier} · ${selectedCompany.location} · ${selectedCompany.ctcRangeLpa}` : ''}
      >
        {selectedCompany ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">{selectedCompany.overview}</p>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Typical Interview Loop
              </p>
              <ol className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {selectedCompany.interviewRounds.map((round, i) => (
                  <li key={round} className="flex items-center gap-2 rounded-lg border border-slate-200/80 px-3 py-2 dark:border-slate-800">
                    <span className="font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                      0{i + 1}
                    </span>
                    <span>{round}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="flex flex-wrap justify-between gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  toggleCompanyTarget(selectedCompany.id);
                  setSelectedCompany(null);
                }}
              >
                Remove from Targets
              </Button>
              <Button
                onClick={() => {
                  setSelectedCompany(null);
                  navigate('/companies');
                }}
              >
                Open Company Explorer
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};
