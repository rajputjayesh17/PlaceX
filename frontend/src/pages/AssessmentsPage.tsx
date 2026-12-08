import React, { useEffect, useMemo, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  Area,
  AreaChart,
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
  Award,
  CheckCircle2,
  Clock,
  Code2,
  Play,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Terminal,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useChartTheme } from '../hooks/useChartTheme';
import {
  CodingExecutionResultDto,
  runSampleCodeOnBackend,
  submitCodeOnBackend,
} from '../services/apiClient';
import { AssessmentCategory, AssessmentItem, CodingLanguage, QuizQuestion } from '../types';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Modal,
  PageHeader,
  StatCard,
  Tabs,
} from '../components/ui';

type MainTab = 'bank' | 'analytics' | 'history';
type DifficultyFilter = 'All' | 'Beginner' | 'Intermediate' | 'Advanced';

const ALL_12_CATEGORIES: AssessmentCategory[] = [
  'Data Structures and Algorithms',
  'Python',
  'C',
  'C++',
  'JavaScript',
  'SQL and DBMS',
  'Object-Oriented Programming',
  'Operating Systems',
  'Computer Networks',
  'Aptitude',
  'Logical reasoning',
  'Debugging',
];

const MONACO_LANGUAGE_MAP: Record<CodingLanguage, string> = {
  python: 'python',
  c: 'c',
  cpp: 'cpp',
  javascript: 'javascript',
};

function runClientDemoStaticCheck(
  language: CodingLanguage,
  sourceCode: string,
  question: QuizQuestion,
  includeHidden: boolean
): CodingExecutionResultDto {
  const trimmed = sourceCode.trim();
  const hasPlaceholder = /TODO|Write your solution here|pass\s*$/im.test(trimmed);
  const nonCommentLines = trimmed
    .split('\n')
    .filter((l) => l.trim() && !l.trim().startsWith('//') && !l.trim().startsWith('#')).length;

  // Check balanced delimiters
  const stack: string[] = [];
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  let balanced = true;
  for (const ch of trimmed) {
    if (ch === '(' || ch === '[' || ch === '{') stack.push(ch);
    else if (pairs[ch] && stack.pop() !== pairs[ch]) {
      balanced = false;
      break;
    }
  }
  if (stack.length > 0) balanced = false;

  const demoPassed = balanced && !hasPlaceholder && nonCommentLines >= 3;
  const sampleCases = (question.sampleTestCases ?? []).map((tc, idx) => ({
    caseIndex: idx + 1,
    isHidden: false,
    passed: demoPassed,
    statusId: demoPassed ? 3 : 6,
    statusLabel: !balanced
      ? 'Syntax Check Failed (Unbalanced delimiters in Demo Mode)'
      : demoPassed
      ? 'Demo Check Passed (Static syntax verified)'
      : 'Demo Verification Failed (Replace TODO placeholder with logic)',
    stdin: tc.stdin,
    expectedOutput: tc.expectedOutput,
    actualOutput: demoPassed ? '[Demo Mode: Live execution requires Judge0 provider]' : '',
    compileOutput: !balanced ? 'Unbalanced parentheses, brackets, or braces detected.' : undefined,
    runtimeMs: null,
    memoryKb: null,
  }));

  const hiddenCount = includeHidden ? question.hiddenTestCasesCount ?? 2 : 0;
  const hiddenCases = Array.from({ length: hiddenCount }, (_, i) => ({
    caseIndex: sampleCases.length + i + 1,
    isHidden: true,
    passed: demoPassed,
    statusId: demoPassed ? 3 : 6,
    statusLabel: demoPassed ? 'Demo Hidden Check Passed' : 'Demo Hidden Check Failed',
    runtimeMs: null,
    memoryKb: null,
  }));

  const cases = [...sampleCases, ...hiddenCases];
  const passedCount = cases.filter((c) => c.passed).length;

  return {
    executionMode: 'demo_mode',
    language,
    passedCount,
    totalCount: cases.length,
    scorePercentage: cases.length > 0 ? Math.round((passedCount / cases.length) * 100) : 0,
    verdict: !balanced ? 'Compilation Error' : demoPassed ? 'Demo Verified' : 'Demo Incomplete',
    maxRuntimeMs: null,
    maxMemoryKb: null,
    cases,
    demoNotice:
      'Demo Mode active: Judge0 sandbox is not connected. Performed static delimiter & structure checks without executing untrusted code.',
  };
}

export const AssessmentsPage: React.FC = () => {
  const {
    assessments,
    submitAssessmentAttempt,
    assessmentSubmissions,
    recordAssessmentSubmission,
    readiness,
    resolvedTheme,
    backendToken,
    pushToast,
  } = useApp();
  const chart = useChartTheme();

  const [mainTab, setMainTab] = useState<MainTab>('bank');
  const [categoryFilter, setCategoryFilter] = useState<'All' | AssessmentCategory>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('All');
  const [search, setSearch] = useState('');

  // Active timed assessment modal state
  const [activeAssessment, setActiveAssessment] = useState<AssessmentItem | null>(null);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [secondsRemaining, setSecondsRemaining] = useState(0);

  // MCQ & Coding answers inside modal
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [mcqSubmitted, setMcqSubmitted] = useState<{ score: number; correct: number; total: number } | null>(null);

  const [codingLang, setCodingLang] = useState<CodingLanguage>('python');
  const [codeDrafts, setCodeDrafts] = useState<Record<string, string>>({});
  const [execResult, setExecResult] = useState<CodingExecutionResultDto | null>(null);
  const [executingCode, setExecutingCode] = useState(false);

  // Countdown timer when timed assessment is open
  useEffect(() => {
    if (!activeAssessment || mcqSubmitted) return;
    if (secondsRemaining <= 0) return;
    const id = window.setInterval(() => {
      setSecondsRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeAssessment, mcqSubmitted, secondsRemaining]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assessments.filter((a) => {
      const catOk = categoryFilter === 'All' || a.category === categoryFilter;
      const diffOk = difficultyFilter === 'All' || a.difficulty === difficultyFilter;
      const textOk =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.topic.toLowerCase().includes(q);
      return catOk && diffOk && textOk;
    });
  }, [assessments, categoryFilter, difficultyFilter, search]);

  const completed = assessments.filter((a) => a.status === 'completed');

  const analytics = useMemo(() => {
    const totalAttempts = assessmentSubmissions.length;
    const avgScore = totalAttempts
      ? Math.round(assessmentSubmissions.reduce((a, b) => a + b.score, 0) / totalAttempts)
      : readiness.assessmentsScore;
    const avgAccuracy = totalAttempts
      ? Math.round(assessmentSubmissions.reduce((a, b) => a + b.accuracyPct, 0) / totalAttempts)
      : readiness.assessmentsScore;

    const byCat = new Map<string, { sum: number; count: number }>();
    const byDiff = new Map<string, { sum: number; count: number }>();
    for (const sub of assessmentSubmissions) {
      const cPrev = byCat.get(sub.category) ?? { sum: 0, count: 0 };
      cPrev.sum += sub.score;
      cPrev.count += 1;
      byCat.set(sub.category, cPrev);

      const dPrev = byDiff.get(sub.difficulty) ?? { sum: 0, count: 0 };
      dPrev.sum += sub.score;
      dPrev.count += 1;
      byDiff.set(sub.difficulty, dPrev);
    }

    const topicPerf = Array.from(byCat.entries()).map(([cat, v]) => ({
      topic: cat.length > 16 ? `${cat.slice(0, 14)}…` : cat,
      fullTopic: cat,
      score: Math.round(v.sum / v.count),
    }));

    const difficultyPerf = (['Beginner', 'Intermediate', 'Advanced'] as const).map((diff) => {
      const v = byDiff.get(diff);
      return {
        difficulty: diff,
        score: v ? Math.round(v.sum / v.count) : 0,
        attempts: v?.count ?? 0,
      };
    });

    const improvementTrend = [...assessmentSubmissions]
      .reverse()
      .map((s, idx) => ({
        attempt: `#${idx + 1}`,
        score: s.score,
        accuracy: s.accuracyPct,
        title: s.assessmentTitle,
      }));

    const weakCats = new Set(topicPerf.filter((t) => t.score < 80).map((t) => t.fullTopic));
    const recommendations = assessments
      .map((a) => {
        const isWeak = weakCats.has(a.category);
        const unattempted = a.status === 'available';
        const scoreWeight = isWeak ? 3 : unattempted ? 2 : 1;
        const reason = isWeak
          ? `Boost weak category (${a.category})`
          : unattempted
          ? `Unattempted ${a.difficulty} track`
          : 'Re-attempt for higher accuracy';
        return { item: a, scoreWeight, reason };
      })
      .sort((a, b) => b.scoreWeight - a.scoreWeight)
      .slice(0, 4);

    return {
      totalAttempts,
      avgScore,
      avgAccuracy,
      topicPerf,
      difficultyPerf,
      improvementTrend,
      recommendations,
    };
  }, [assessmentSubmissions, assessments, readiness.assessmentsScore]);

  const startAssessment = (item: AssessmentItem) => {
    setActiveAssessment(item);
    setActiveQuestionIdx(0);
    setSecondsRemaining(item.durationMinutes * 60);
    setMcqAnswers({});
    setMcqSubmitted(null);
    setExecResult(null);

    const firstQ = item.questions[0];
    const langs = Object.keys(firstQ?.starterCode ?? {}) as CodingLanguage[];
    const defaultLang: CodingLanguage = langs[0] ?? 'python';
    setCodingLang(defaultLang);

    const initialDrafts: Record<string, string> = {};
    for (const q of item.questions) {
      if (q.starterCode) {
        for (const [lang, code] of Object.entries(q.starterCode)) {
          initialDrafts[`${q.id}:${lang}`] = code;
        }
      }
    }
    setCodeDrafts(initialDrafts);
  };

  const currentQuestion: QuizQuestion | undefined = activeAssessment?.questions[activeQuestionIdx];
  const isCodingQuestion =
    currentQuestion?.questionType === 'coding' || currentQuestion?.questionType === 'debugging';

  const currentDraftKey = currentQuestion ? `${currentQuestion.id}:${codingLang}` : '';
  const currentCode =
    codeDrafts[currentDraftKey] ??
    currentQuestion?.starterCode?.[codingLang] ??
    `// Write your ${codingLang} solution here\n`;

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleRunSampleTests = async () => {
    if (!activeAssessment || !currentQuestion) return;
    setExecutingCode(true);
    try {
      let res: CodingExecutionResultDto;
      if (backendToken) {
        res = await runSampleCodeOnBackend(
          backendToken,
          activeAssessment.id,
          currentQuestion.id,
          codingLang,
          currentCode
        );
      } else {
        res = runClientDemoStaticCheck(codingLang, currentCode, currentQuestion, false);
      }
      setExecResult(res);
    } catch (err) {
      pushToast({
        title: 'Execution error',
        description: err instanceof Error ? err.message : 'Unable to evaluate code',
        tone: 'warning',
      });
    } finally {
      setExecutingCode(false);
    }
  };

  const handleSubmitCoding = async () => {
    if (!activeAssessment || !currentQuestion) return;
    setExecutingCode(true);
    try {
      let res: CodingExecutionResultDto;
      if (backendToken) {
        const apiRes = await submitCodeOnBackend(
          backendToken,
          activeAssessment.id,
          currentQuestion.id,
          codingLang,
          currentCode
        );
        res = apiRes.execution;
      } else {
        res = runClientDemoStaticCheck(codingLang, currentCode, currentQuestion, true);
      }
      setExecResult(res);
      submitAssessmentAttempt(activeAssessment.id, res.scorePercentage, res.scorePercentage);
      recordAssessmentSubmission({
        assessmentId: activeAssessment.id,
        assessmentTitle: activeAssessment.title,
        category: activeAssessment.category,
        difficulty: activeAssessment.difficulty,
        mode: res.executionMode,
        language: codingLang,
        passedCases: res.passedCount,
        totalCases: res.totalCount,
        score: res.scorePercentage,
        accuracyPct: res.scorePercentage,
        runtimeMs: res.maxRuntimeMs,
        memoryKb: res.maxMemoryKb,
      });
    } catch (err) {
      pushToast({
        title: 'Code submission failed',
        description: err instanceof Error ? err.message : 'Check code submission',
        tone: 'warning',
      });
    } finally {
      setExecutingCode(false);
    }
  };

  const handleSubmitMcqs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssessment) return;
    const mcqs = activeAssessment.questions.filter((q) => (q.questionType ?? 'mcq') === 'mcq');
    if (mcqs.length === 0) return;

    let correct = 0;
    for (const q of mcqs) {
      if (mcqAnswers[q.id] === q.correctIndex) correct += 1;
    }
    const score = Math.round((correct / mcqs.length) * 100);
    setMcqSubmitted({ score, correct, total: mcqs.length });
    submitAssessmentAttempt(activeAssessment.id, score, score);
    recordAssessmentSubmission({
      assessmentId: activeAssessment.id,
      assessmentTitle: activeAssessment.title,
      category: activeAssessment.category,
      difficulty: activeAssessment.difficulty,
      mode: 'mcq',
      passedCases: correct,
      totalCases: mcqs.length,
      score,
      accuracyPct: score,
      runtimeMs: null,
      memoryKb: null,
    });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Internal Assessment Engine"
        description="Timed coding & conceptual evaluations across 12 technical categories with Monaco Editor and isolated Judge0 execution support."
        badge={
          <div className="flex flex-wrap gap-2">
            <Badge tone="emerald">Avg Score: {analytics.avgScore}%</Badge>
            <Badge tone={backendToken ? 'blue' : 'amber'}>
              {backendToken ? 'Backend Isolated Sandbox Ready' : 'Demo Mode (Static Code Checks)'}
            </Badge>
          </div>
        }
      />

      {/* Top KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Completed Modules"
          value={`${completed.length} / ${assessments.length}`}
          delta="12 categories supported"
          icon={<Award className="h-4 w-4" />}
        />
        <StatCard
          label="Overall Score"
          value={`${analytics.avgScore}%`}
          delta="Updates readiness live"
          deltaTone="positive"
        />
        <StatCard
          label="Answer & Case Accuracy"
          value={`${analytics.avgAccuracy}%`}
          delta={`${analytics.totalAttempts} total submissions`}
          deltaTone="positive"
        />
        <StatCard
          label="Recommended Next"
          value={analytics.recommendations[0]?.item.category ?? 'DSA'}
          helper={analytics.recommendations[0]?.reason}
          icon={<Sparkles className="h-4 w-4" />}
        />
      </div>

      {/* Main View Tabs */}
      <Tabs
        value={mainTab}
        onChange={setMainTab}
        options={[
          { value: 'bank', label: 'Question Bank & Tracks', count: assessments.length },
          { value: 'analytics', label: 'Performance Analytics' },
          { value: 'history', label: 'Submission History', count: assessmentSubmissions.length },
        ]}
      />

      {/* TAB 1: QUESTION BANK & RECOMMENDATIONS */}
      {mainTab === 'bank' ? (
        <div className="space-y-6">
          {/* Recommended Assessments */}
          <Card>
            <CardHeader
              title="Recommended Assessments"
              subtitle="Prioritized from weak topic gaps and unattempted categories"
            />
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {analytics.recommendations.map(({ item, reason }) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-[#0b101b]"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="blue">{item.difficulty}</Badge>
                      <span className="text-[11px] text-slate-500">{item.durationMinutes}m</span>
                    </div>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                    <p className="text-[11px] text-amber-600 dark:text-amber-400">{reason}</p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => startAssessment(item)}>
                    Start Recommended
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          {/* Filters */}
          <Card padding="sm">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter by assessment category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as 'All' | AssessmentCategory)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-100"
                >
                  <option value="All">All 12 Categories</option>
                  {ALL_12_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <Tabs
                  size="sm"
                  value={difficultyFilter}
                  onChange={setDifficultyFilter}
                  options={[
                    { value: 'All', label: 'All Levels' },
                    { value: 'Beginner', label: 'Beginner' },
                    { value: 'Intermediate', label: 'Intermediate' },
                    { value: 'Advanced', label: 'Advanced' },
                  ]}
                />
              </div>

              <div className="relative sm:w-64">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search topic, language, skill..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-100"
                />
              </div>
            </div>
          </Card>

          {/* Assessment Cards */}
          {filtered.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((item) => {
                const hasCoding = item.questions.some(
                  (q) => q.questionType === 'coding' || q.questionType === 'debugging'
                );
                return (
                  <Card key={item.id} className="flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge tone="blue">{item.category}</Badge>
                        <Badge tone={item.status === 'completed' ? 'emerald' : 'amber'}>
                          {item.status === 'completed' ? `Score: ${item.score}%` : item.difficulty}
                        </Badge>
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Topic: <span className="font-medium text-slate-700 dark:text-slate-300">{item.topic}</span>
                        </p>
                      </div>

                      {item.isPracticeSimulation ? (
                        <p className="rounded-md border border-amber-200/70 bg-amber-50/70 px-2 py-1 text-[10px] text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-300">
                          {item.simulationLabel}
                        </p>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> {item.durationMinutes} min
                        </span>
                        <span>{item.questions.length} question(s)</span>
                        {hasCoding ? (
                          <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                            <Code2 className="h-3.5 w-3.5" /> Monaco + Tests
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                      <Button
                        className="w-full"
                        variant={item.status === 'completed' ? 'outline' : 'primary'}
                        leftIcon={
                          item.status === 'completed' ? (
                            <RotateCcw className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )
                        }
                        onClick={() => startAssessment(item)}
                      >
                        {item.status === 'completed' ? 'Retake Assessment' : 'Launch Timed Test'}
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<Award className="h-5 w-5" />}
              title="No assessments match these filters"
              description="Reset category or difficulty filters to inspect all 12 assessment tracks."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setCategoryFilter('All');
                    setDifficultyFilter('All');
                    setSearch('');
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          )}
        </div>
      ) : null}

      {/* TAB 2: PERFORMANCE ANALYTICS */}
      {mainTab === 'analytics' ? (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader
                title="Score & Accuracy Improvement Trajectory"
                subtitle="Chronological score progression across attempts"
              />
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.improvementTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="impFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={chart.primary} stopOpacity={0.25} />
                        <stop offset="95%" stopColor={chart.primary} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                    <XAxis dataKey="attempt" tick={{ fill: chart.textColor, fontSize: 11 }} />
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
                      stroke={chart.primary}
                      fill="url(#impFill)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="accuracy"
                      name="Accuracy (%)"
                      stroke={chart.emerald}
                      fill="transparent"
                      strokeDasharray="4 4"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader
                title="Difficulty-Wise Performance"
                subtitle="Average scores across Beginner, Intermediate, and Advanced tiers"
              />
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.difficultyPerf} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                    <XAxis dataKey="difficulty" tick={{ fill: chart.textColor, fontSize: 11 }} />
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
                    <Bar dataKey="score" name="Avg Score (%)" fill={chart.emerald} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader title="Topic-Wise Performance" subtitle="Average scores across attempted assessment categories" />
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.topicPerf} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                  <XAxis dataKey="topic" tick={{ fill: chart.textColor, fontSize: 11 }} />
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
                  <Bar dataKey="score" name="Topic Average (%)" fill={chart.primary} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      ) : null}

      {/* TAB 3: SUBMISSION HISTORY */}
      {mainTab === 'history' ? (
        <Card padding="none" className="overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Submission History</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              All evaluated MCQ and Coding attempts with execution mode and test-case pass ratios
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 dark:bg-[#0b101b] dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Assessment</th>
                  <th className="px-4 py-3 font-medium">Category & Level</th>
                  <th className="px-4 py-3 font-medium">Mode / Language</th>
                  <th className="px-4 py-3 font-medium">Cases / Qs</th>
                  <th className="px-4 py-3 font-medium">Score</th>
                  <th className="px-5 py-3 font-medium text-right">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {assessmentSubmissions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">{sub.assessmentTitle}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {sub.category} · <span className="text-slate-400">{sub.difficulty}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={sub.mode === 'judge0_isolated' ? 'emerald' : sub.mode === 'demo_mode' ? 'amber' : 'blue'}>
                        {sub.mode === 'mcq'
                          ? 'MCQ'
                          : `${sub.mode === 'judge0_isolated' ? 'Judge0' : 'Demo Check'} (${sub.language})`}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-700 dark:text-slate-300">
                      {sub.passedCases}/{sub.totalCases}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                      {sub.score}%
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-slate-500 dark:text-slate-400">
                      {sub.submittedAt.slice(0, 16).replace('T', ' ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {/* TIMED ASSESSMENT + MONACO CODING WORKSPACE MODAL */}
      <Modal
        open={Boolean(activeAssessment)}
        onClose={() => setActiveAssessment(null)}
        title={activeAssessment?.title ?? ''}
        subtitle={
          activeAssessment
            ? `${activeAssessment.category} · ${activeAssessment.difficulty} · Time Remaining: ${formatTimer(secondsRemaining)}`
            : ''
        }
        size="xl"
      >
        {activeAssessment && currentQuestion ? (
          <div className="space-y-4">
            {activeAssessment.isPracticeSimulation ? (
              <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{activeAssessment.simulationLabel}</span>
              </div>
            ) : null}

            {/* Question Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex flex-wrap gap-1.5">
                {activeAssessment.questions.map((q, idx) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setActiveQuestionIdx(idx);
                      setExecResult(null);
                      const langs = Object.keys(q.starterCode ?? {}) as CodingLanguage[];
                      if (langs.length > 0 && !langs.includes(codingLang)) {
                        setCodingLang(langs[0]);
                      }
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      idx === activeQuestionIdx
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                    }`}
                  >
                    Q{idx + 1} · {q.questionType === 'coding' ? 'Code' : q.questionType === 'debugging' ? 'Debug' : 'MCQ'}
                  </button>
                ))}
              </div>

              <Badge tone={secondsRemaining < 120 ? 'rose' : 'neutral'}>
                <Clock className="h-3 w-3" /> {formatTimer(secondsRemaining)}
              </Badge>
            </div>

            {isCodingQuestion ? (
              <div className="grid gap-4 lg:grid-cols-12">
                {/* Problem Statement Pane */}
                <div className="space-y-3 text-xs lg:col-span-5">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="blue">{currentQuestion.topic ?? activeAssessment.topic}</Badge>
                    <Badge tone="neutral">{currentQuestion.difficulty ?? activeAssessment.difficulty}</Badge>
                    <Badge tone="neutral">
                      Limits: {currentQuestion.timeLimitSeconds ?? 2}s / {Math.round((currentQuestion.memoryLimitKb ?? 128000) / 1000)}MB
                    </Badge>
                  </div>

                  <p className="text-sm font-medium leading-relaxed text-slate-900 dark:text-white">
                    {currentQuestion.prompt}
                  </p>

                  {currentQuestion.inputFormat ? (
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">Input Format</p>
                      <p className="text-slate-600 dark:text-slate-400">{currentQuestion.inputFormat}</p>
                    </div>
                  ) : null}

                  {currentQuestion.outputFormat ? (
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">Output Format</p>
                      <p className="text-slate-600 dark:text-slate-400">{currentQuestion.outputFormat}</p>
                    </div>
                  ) : null}

                  {currentQuestion.constraintsText ? (
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">Constraints</p>
                      <code className="block rounded bg-slate-100 p-2 font-mono text-[11px] dark:bg-slate-900">
                        {currentQuestion.constraintsText}
                      </code>
                    </div>
                  ) : null}

                  {currentQuestion.examples?.map((ex, i) => (
                    <div key={i} className="rounded-lg border border-slate-200/80 p-2.5 dark:border-slate-800">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">Example {i + 1}</p>
                      <pre className="mt-1 overflow-x-auto rounded bg-slate-100 p-1.5 font-mono text-[11px] dark:bg-slate-900">
                        In: {ex.input}
                        {'\n'}Out: {ex.output}
                      </pre>
                      {ex.explanation ? <p className="mt-1 text-slate-500">{ex.explanation}</p> : null}
                    </div>
                  ))}
                </div>

                {/* Monaco Editor & Isolated Test Execution Pane */}
                <div className="space-y-3 lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <select
                      aria-label="Select coding language"
                      value={codingLang}
                      onChange={(e) => setCodingLang(e.target.value as CodingLanguage)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-[#0b101b]"
                    >
                      {(['python', 'javascript', 'cpp', 'c'] as CodingLanguage[]).map((lang) => (
                        <option key={lang} value={lang}>
                          {lang === 'cpp' ? 'C++' : lang.toUpperCase()}
                        </option>
                      ))}
                    </select>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          const starter = currentQuestion.starterCode?.[codingLang] ?? '';
                          setCodeDrafts((prev) => ({ ...prev, [currentDraftKey]: starter }));
                        }}
                      >
                        Reset Starter
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={executingCode}
                        leftIcon={<Terminal className="h-3.5 w-3.5" />}
                        onClick={() => void handleRunSampleTests()}
                      >
                        Run Samples
                      </Button>
                      <Button
                        size="sm"
                        disabled={executingCode}
                        leftIcon={<Send className="h-3.5 w-3.5" />}
                        onClick={() => void handleSubmitCoding()}
                      >
                        Submit Code
                      </Button>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                    <Editor
                      height="280px"
                      language={MONACO_LANGUAGE_MAP[codingLang]}
                      theme={resolvedTheme === 'dark' ? 'vs-dark' : 'light'}
                      value={currentCode}
                      onChange={(val) =>
                        setCodeDrafts((prev) => ({ ...prev, [currentDraftKey]: val ?? '' }))
                      }
                      options={{
                        minimap: { enabled: false },
                        fontSize: 13,
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                      }}
                    />
                  </div>

                  {/* Execution Output Panel */}
                  {execResult ? (
                    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-[#0b101b]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Badge
                            tone={
                              execResult.verdict === 'Accepted' || execResult.verdict === 'Demo Verified'
                                ? 'emerald'
                                : 'amber'
                            }
                          >
                            {execResult.verdict}
                          </Badge>
                          <span className="tabular-nums font-semibold">
                            {execResult.passedCount}/{execResult.totalCount} cases passed ({execResult.scorePercentage}%)
                          </span>
                        </div>
                        <Badge tone={execResult.executionMode === 'judge0_isolated' ? 'blue' : 'neutral'}>
                          {execResult.executionMode === 'judge0_isolated' ? 'Judge0 Sandbox' : 'Demo Mode'}
                        </Badge>
                      </div>

                      {execResult.demoNotice ? (
                        <p className="text-[11px] text-amber-700 dark:text-amber-300">{execResult.demoNotice}</p>
                      ) : null}

                      <div className="space-y-1.5">
                        {execResult.cases.map((tc) => (
                          <div
                            key={tc.caseIndex}
                            className="flex items-center justify-between rounded border border-slate-200/80 bg-white px-2.5 py-1.5 dark:border-slate-800 dark:bg-[#0f1623]"
                          >
                            <span className="flex items-center gap-1.5">
                              {tc.passed ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5 text-rose-600" />
                              )}
                              <span>
                                {tc.isHidden ? `Hidden Case #${tc.caseIndex}` : `Sample Case #${tc.caseIndex}`} ·{' '}
                                {tc.statusLabel}
                              </span>
                            </span>
                            {tc.runtimeMs !== null ? (
                              <span className="tabular-nums text-[11px] text-slate-400">{tc.runtimeMs} ms</span>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              /* MCQ Question Runner */
              <form onSubmit={handleSubmitMcqs} className="space-y-4">
                {mcqSubmitted ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/30">
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">MCQ Section Graded</p>
                    <p className="tabular-nums text-xl font-semibold text-emerald-900 dark:text-emerald-100">
                      {mcqSubmitted.score}% ({mcqSubmitted.correct}/{mcqSubmitted.total} correct)
                    </p>
                  </div>
                ) : null}

                {activeAssessment.questions
                  .filter((q) => (q.questionType ?? 'mcq') === 'mcq')
                  .map((q, idx) => {
                    const chosen = mcqAnswers[q.id];
                    return (
                      <div key={q.id} className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
                        <p className="text-sm font-medium text-slate-900 dark:text-white">
                          MCQ {idx + 1}. {q.prompt}
                        </p>
                        <div className="mt-3 space-y-2">
                          {q.options.map((opt, oIdx) => {
                            const isSelected = chosen === oIdx;
                            const isCorrect = oIdx === q.correctIndex;
                            let borderStyle = 'border-slate-200 dark:border-slate-700';
                            if (mcqSubmitted) {
                              if (isCorrect) borderStyle = 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30';
                              else if (isSelected) borderStyle = 'border-rose-500 bg-rose-50/60 dark:bg-rose-950/30';
                            } else if (isSelected) {
                              borderStyle = 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30';
                            }
                            return (
                              <label
                                key={opt}
                                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs cursor-pointer ${borderStyle}`}
                              >
                                <span className="flex items-center gap-2">
                                  <input
                                    type="radio"
                                    name={q.id}
                                    checked={isSelected}
                                    disabled={Boolean(mcqSubmitted)}
                                    onChange={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                                    className="accent-blue-600"
                                  />
                                  {opt}
                                </span>
                                {mcqSubmitted && isCorrect ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : null}
                              </label>
                            );
                          })}
                        </div>
                        {mcqSubmitted ? (
                          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                            <strong>Explanation:</strong> {q.explanation}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}

                <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setActiveAssessment(null)}>
                    Close
                  </Button>
                  {!mcqSubmitted ? <Button type="submit">Grade MCQ Answers</Button> : null}
                </div>
              </form>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
};
