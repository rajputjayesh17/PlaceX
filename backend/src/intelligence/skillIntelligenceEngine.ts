export type RoleName =
  | 'Full-Stack Engineer'
  | 'Backend Engineer'
  | 'SDE-1 (Product)'
  | 'Data & ML Engineer';

export type ConfidenceLevel = 'High' | 'Moderate' | 'Low' | 'Insufficient';
export type SkillClassification = 'verified' | 'estimated' | 'insufficient_evidence';
export type SkillTrend = 'improving' | 'declining' | 'stable' | 'stagnant' | 'baseline_only' | 'insufficient_data';

export type EvidenceSourceType =
  | 'internal_assessment'
  | 'coding_submission'
  | 'github_project'
  | 'internship'
  | 'external_platform'
  | 'certificate'
  | 'skill_evidence'
  | 'self_reported';

export interface IntelligenceAssessmentInput {
  id: string;
  assessmentId?: string;
  title: string;
  category: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  percentage: number;
  correctCount: number;
  totalQuestions: number;
  gradedAt: string;
  questionBreakdown?: Array<{
    topic?: string;
    correct: boolean;
    scorePct?: number;
  }>;
}

export interface IntelligenceCodingSubmissionInput {
  id: string;
  title: string;
  category: string;
  topic?: string;
  language?: string;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
  passedCases: number;
  totalCases: number;
  accuracyPct: number;
  mode: 'judge0_isolated' | 'demo_mode' | 'mcq';
  submittedAt: string;
}

export interface IntelligenceProjectInput {
  id: string;
  title: string;
  summary?: string;
  techStack: string[];
  repoUrl?: string;
  verificationStatus?: string;
  updatedAt?: string;
  analysis?: {
    languages?: Array<{ name: string; percentage: number }>;
    hasTestsDirectory?: boolean;
    hasCiWorkflow?: boolean;
    hasDockerConfig?: boolean;
    commitCount?: number;
    complexityLevel?: 'Introductory' | 'Moderate' | 'Substantial';
    analyzedAt?: string;
  } | null;
}

export interface IntelligenceCertificateInput {
  id: string;
  title: string;
  issuer: string;
  sourcePlatform?: string;
  verificationStatus: 'verified' | 'unverified' | 'manually_submitted' | 'imported';
  issuedOn?: string;
  verifiedAt?: string | null;
  createdAt?: string;
}

export interface IntelligenceInternshipInput {
  id: string;
  companyName: string;
  roleTitle: string;
  highlights?: string;
  startDate: string;
  endDate?: string | null;
  isCurrent?: boolean;
  verifiedByOfficer?: boolean;
  verificationStatus?: string;
}

export interface IntelligencePlatformInput {
  platform: string;
  username: string;
  connectionStatus: string;
  verificationStatus: 'verified' | 'unverified' | 'manually_submitted' | 'imported';
  lastSyncedAt?: string | null;
  metrics: Record<string, unknown>;
}

export interface IntelligenceStudySessionInput {
  id: string;
  date: string; // YYYY-MM-DD
  topic: string;
  category: string;
  minutes: number;
  source?: 'extension' | 'manual';
  platform?: string;
}

export interface IntelligenceExplicitEvidenceInput {
  skillName: string;
  proficiencyLevel: number;
  targetLevel?: number;
  evidenceType: string;
  title: string;
  verified: boolean;
  verificationStatus?: string;
  lastPracticedAt?: string;
}

export interface SkillIntelligenceInput {
  targetRole: string;
  targetCompanies?: string[];
  roleRequiredSkills?: Array<{ roleTitle: string; skills: string[] }>;
  technicalSkillsClaimed?: string[];
  assessments: IntelligenceAssessmentInput[];
  codingSubmissions: IntelligenceCodingSubmissionInput[];
  projects: IntelligenceProjectInput[];
  certificates: IntelligenceCertificateInput[];
  internships: IntelligenceInternshipInput[];
  platforms: IntelligencePlatformInput[];
  studySessions: IntelligenceStudySessionInput[];
  explicitEvidence?: IntelligenceExplicitEvidenceInput[];
  referenceDate?: string; // ISO date YYYY-MM-DD for deterministic evaluation
}

export interface SupportingEvidenceTrace {
  id: string;
  sourceType: EvidenceSourceType;
  label: string;
  detail: string;
  rawScore: number | null;
  weightApplied: number;
  verified: boolean;
  timestamp: string;
}

export interface SkillAnalysisRecord {
  skillId: string;
  skillName: string;
  domain: 'DSA & Problem Solving' | 'Languages & Query' | 'Backend & Systems' | 'Frontend & UI' | 'CS Core & Reasoning';
  estimatedProficiency: number | null; // null explicitly indicates insufficient evidence
  targetProficiency: number;
  gap: number | null;
  requiredForRole: boolean;
  classification: SkillClassification;
  confidence: ConfidenceLevel;
  confidenceReason: string;
  lastUpdatedAt: string | null;
  daysSinceLastUpdate: number | null;
  trend: SkillTrend;
  trendDeltaPts: number | null;
  studyMinutesLogged: number;
  studyHoursLogged: number;
  assessmentAttemptsCount: number;
  supportingEvidence: SupportingEvidenceTrace[];
  formulaBreakdown: string;
  isStagnant: boolean;
  stagnationReason: string | null;
}

export interface TopicAccuracyRecord {
  topic: string;
  skillId: string;
  skillName: string;
  attempts: number;
  correctCount: number;
  incorrectCount: number;
  totalItems: number;
  accuracyPct: number;
  avgScorePct: number;
  lastAttemptAt: string;
  isLowAccuracy: boolean;
  isRepeatedlyIncorrect: boolean;
}

export interface EffortVsImprovementPoint {
  skillId: string;
  skillName: string;
  studyHours: number;
  extensionHours: number;
  manualHours: number;
  estimatedProficiency: number | null;
  targetProficiency: number;
  trendDeltaPts: number | null;
  attemptsCount: number;
  efficiencyStatus: 'High ROI' | 'High Effort / Low Gain' | 'Passive Study Only (Unverified)' | 'Developing' | 'Low Activity';
  insight: string;
}

export interface WeaknessFinding {
  id: string;
  kind:
    | 'low_accuracy_topic'
    | 'repeated_incorrect_topic'
    | 'high_effort_low_improvement'
    | 'stagnant_skill'
    | 'missing_role_skill';
  severity: 'critical' | 'high' | 'moderate';
  title: string;
  subject: string;
  metricSummary: string;
  explanation: string;
  recommendedAction: string;
  recommendedCategory?: string;
}

export interface RecommendedAssessmentItem {
  category: string;
  priorityScore: number;
  urgency: 'Critical' | 'High' | 'Recommended';
  targetSkillName: string;
  reason: string;
}

export interface ConsistencySummary {
  windowDays: number;
  activeDays14d: number;
  activeDays30d: number;
  currentStreakDays: number;
  longestStreakDays: number;
  totalStudyHours: number;
  extensionStudyHours: number;
  manualStudyHours: number;
  consistencyScore: number;
  rating: 'Consistent' | 'Steady' | 'Irregular' | 'Inactive';
  weeklySeries: Array<{
    weekLabel: string;
    extensionHours: number;
    manualHours: number;
    totalHours: number;
    assessmentCount: number;
  }>;
  disclaimer: string;
}

export interface ImprovementPoint {
  date: string;
  label: string;
  category: string;
  scorePct: number;
  rollingAvgPct: number;
  source: 'assessment' | 'coding';
}

export interface SkillIntelligenceReport {
  generatedAt: string;
  referenceDate: string;
  targetRole: string;
  dataMode: 'evaluated_from_student_records' | 'insufficient_student_records';
  summary: {
    overallDemonstratedIndex: number | null;
    verifiedSkillsCount: number;
    estimatedSkillsCount: number;
    insufficientEvidenceCount: number;
    totalEvaluatedSkills: number;
    strongestSkills: SkillAnalysisRecord[];
    weakestSkills: SkillAnalysisRecord[];
    missingRoleSkillsCount: number;
    weaknessAlertsCount: number;
    verifiedSharePct: number;
  };
  skills: SkillAnalysisRecord[];
  topicAccuracy: TopicAccuracyRecord[];
  improvementTimeline: ImprovementPoint[];
  consistency: ConsistencySummary;
  effortVsImprovement: EffortVsImprovementPoint[];
  stagnationAlerts: SkillAnalysisRecord[];
  missingSkills: Array<{
    skillId: string;
    skillName: string;
    domain: SkillAnalysisRecord['domain'];
    targetProficiency: number;
    currentProficiency: number | null;
    gap: number | null;
    status: 'missing' | 'insufficient_evidence' | 'below_target';
    reason: string;
    recommendedCategory: string;
  }>;
  weaknesses: WeaknessFinding[];
  recommendedAssessments: RecommendedAssessmentItem[];
  methodology: {
    version: string;
    corePrinciples: string[];
    sourceWeights: Array<{
      source: string;
      baseWeight: number;
      verificationRule: string;
    }>;
    confidenceCriteria: Record<ConfidenceLevel, string>;
  };
}

interface CanonicalSkillDef {
  id: string;
  name: string;
  domain: SkillAnalysisRecord['domain'];
  assessmentCategory: string;
  keywords: string[];
  roleTargets: Partial<Record<RoleName, number>>;
}

const CANONICAL_SKILLS: CanonicalSkillDef[] = [
  {
    id: 'dsa-arrays-hashing',
    name: 'Arrays, Strings & Hashing',
    domain: 'DSA & Problem Solving',
    assessmentCategory: 'Data Structures and Algorithms',
    keywords: ['array', 'string', 'hash', 'prefix', 'sliding window', 'two pointer', 'anagram', 'subarray'],
    roleTargets: { 'Full-Stack Engineer': 85, 'Backend Engineer': 85, 'SDE-1 (Product)': 90, 'Data & ML Engineer': 80 },
  },
  {
    id: 'dsa-trees-graphs',
    name: 'Trees, Graphs & Traversals',
    domain: 'DSA & Problem Solving',
    assessmentCategory: 'Data Structures and Algorithms',
    keywords: ['tree', 'graph', 'bfs', 'dfs', 'dijkstra', 'topological', 'bst', 'trie', 'binary search'],
    roleTargets: { 'Full-Stack Engineer': 80, 'Backend Engineer': 82, 'SDE-1 (Product)': 88, 'Data & ML Engineer': 75 },
  },
  {
    id: 'dsa-dp',
    name: 'Dynamic Programming',
    domain: 'DSA & Problem Solving',
    assessmentCategory: 'Data Structures and Algorithms',
    keywords: ['dynamic programming', 'dp', 'knapsack', 'memoization', 'subsequence', 'recurrence'],
    roleTargets: { 'Full-Stack Engineer': 75, 'Backend Engineer': 78, 'SDE-1 (Product)': 85, 'Data & ML Engineer': 75 },
  },
  {
    id: 'lang-python',
    name: 'Python Programming',
    domain: 'Languages & Query',
    assessmentCategory: 'Python',
    keywords: ['python', 'pandas', 'numpy', 'fastapi', 'django', 'flask', 'jupyter'],
    roleTargets: { 'Backend Engineer': 75, 'Data & ML Engineer': 90, 'SDE-1 (Product)': 75 },
  },
  {
    id: 'lang-c-cpp',
    name: 'C / C++ Systems Coding',
    domain: 'Languages & Query',
    assessmentCategory: 'C++',
    keywords: ['c++', 'cpp', 'pointers', 'memory allocation', 'stl', 'clang', 'c language'],
    roleTargets: { 'SDE-1 (Product)': 75 },
  },
  {
    id: 'lang-javascript-ts',
    name: 'JavaScript & TypeScript',
    domain: 'Languages & Query',
    assessmentCategory: 'JavaScript',
    keywords: ['javascript', 'typescript', 'es6', 'event loop', 'closure', 'promise', 'async'],
    roleTargets: { 'Full-Stack Engineer': 88, 'Backend Engineer': 80, 'SDE-1 (Product)': 80 },
  },
  {
    id: 'sql-dbms',
    name: 'SQL, PostgreSQL & DBMS',
    domain: 'Languages & Query',
    assessmentCategory: 'SQL and DBMS',
    keywords: ['sql', 'dbms', 'postgres', 'postgresql', 'mysql', 'index', 'normalization', 'acid', 'cte', 'join'],
    roleTargets: { 'Full-Stack Engineer': 82, 'Backend Engineer': 88, 'SDE-1 (Product)': 80, 'Data & ML Engineer': 88 },
  },
  {
    id: 'oop-design',
    name: 'Object-Oriented Design & SOLID',
    domain: 'Backend & Systems',
    assessmentCategory: 'Object-Oriented Programming',
    keywords: ['oop', 'object-oriented', 'solid', 'design pattern', 'inheritance', 'polymorphism', 'lld'],
    roleTargets: { 'Full-Stack Engineer': 80, 'Backend Engineer': 85, 'SDE-1 (Product)': 85 },
  },
  {
    id: 'backend-apis',
    name: 'REST APIs & Backend Services',
    domain: 'Backend & Systems',
    assessmentCategory: 'JavaScript',
    keywords: ['rest', 'express', 'node.js', 'nodejs', 'backend', 'api', 'jwt', 'auth', 'middleware', 'microservice'],
    roleTargets: { 'Full-Stack Engineer': 85, 'Backend Engineer': 88, 'SDE-1 (Product)': 78 },
  },
  {
    id: 'distributed-caching',
    name: 'Distributed Caching, Queues & DevOps',
    domain: 'Backend & Systems',
    assessmentCategory: 'Operating Systems',
    keywords: ['redis', 'cache', 'caching', 'queue', 'kafka', 'docker', 'ci/cd', 'kubernetes', 'rate limit', 'hashing'],
    roleTargets: { 'Full-Stack Engineer': 78, 'Backend Engineer': 84 },
  },
  {
    id: 'frontend-react',
    name: 'React & Frontend Architecture',
    domain: 'Frontend & UI',
    assessmentCategory: 'JavaScript',
    keywords: ['react', 'frontend', 'tailwind', 'css', 'html', 'accessibility', 'dom', 'vite', 'memoization'],
    roleTargets: { 'Full-Stack Engineer': 85 },
  },
  {
    id: 'os-concurrency',
    name: 'Operating Systems & Concurrency',
    domain: 'CS Core & Reasoning',
    assessmentCategory: 'Operating Systems',
    keywords: ['operating system', 'os', 'concurrency', 'deadlock', 'mutex', 'semaphore', 'thread', 'process', 'scheduling'],
    roleTargets: { 'Backend Engineer': 80, 'SDE-1 (Product)': 80, 'Full-Stack Engineer': 75 },
  },
  {
    id: 'computer-networks',
    name: 'Computer Networks & HTTP',
    domain: 'CS Core & Reasoning',
    assessmentCategory: 'Computer Networks',
    keywords: ['network', 'http', 'tcp', 'udp', 'dns', 'tls', 'cors', 'socket', 'osi'],
    roleTargets: { 'Full-Stack Engineer': 78, 'Backend Engineer': 80 },
  },
  {
    id: 'debugging-testing',
    name: 'Debugging & Edge-Case Verification',
    domain: 'CS Core & Reasoning',
    assessmentCategory: 'Debugging',
    keywords: ['debug', 'debugging', 'testing', 'vitest', 'jest', 'pytest', 'unit test', 'off-by-one'],
    roleTargets: { 'Full-Stack Engineer': 80, 'Backend Engineer': 80, 'SDE-1 (Product)': 82, 'Data & ML Engineer': 76 },
  },
  {
    id: 'aptitude-reasoning',
    name: 'Quantitative Aptitude & Logic',
    domain: 'CS Core & Reasoning',
    assessmentCategory: 'Aptitude',
    keywords: ['aptitude', 'logical reasoning', 'probability', 'permutation', 'quantitative', 'syllogism'],
    roleTargets: { 'Full-Stack Engineer': 75, 'Backend Engineer': 75, 'SDE-1 (Product)': 78, 'Data & ML Engineer': 78 },
  },
];

const METHODOLOGY_SPEC: SkillIntelligenceReport['methodology'] = {
  version: '2.0.0-evidence-weighted',
  corePrinciples: [
    'Learning time (study hours and extension logs) NEVER increases estimated proficiency—it measures consistency and highlights low-ROI effort.',
    'Skills with zero measurable evidence return null proficiency and "Insufficient Evidence" instead of arbitrary placeholder percentages.',
    'Verified skills require objective evidence (graded assessments, Judge0 execution, GitHub repo analysis, verified official APIs, or officer-verified records).',
    'Unverified manual uploads, imported stats, unanalyzed stack tags, and Demo Mode runs are capped as "Estimated" with lower reliability weights.',
  ],
  sourceWeights: [
    { source: 'Internal Assessments (Difficulty-weighted)', baseWeight: 0.40, verificationRule: 'Verified (server-graded results)' },
    { source: 'Coding & Debugging Runs', baseWeight: 0.28, verificationRule: '0.28 Verified when Judge0 isolated; 0.15 Estimated in static Demo Mode' },
    { source: 'GitHub Projects & Repo Structure', baseWeight: 0.20, verificationRule: '0.20 Verified with live repo analysis (languages/tests/CI); 0.10 Estimated if manual stack only' },
    { source: 'Internships & Work History', baseWeight: 0.16, verificationRule: '0.16 Verified if placement-officer verified; 0.09 Estimated if self-submitted' },
    { source: 'External Platforms (GitHub/Codeforces/LeetCode)', baseWeight: 0.14, verificationRule: '0.14 Verified for live official APIs; 0.07 Estimated for manual/JSON imports' },
    { source: 'Certificates & Verified Skill Logs', baseWeight: 0.12, verificationRule: '0.12 Verified credential; 0.06 Estimated if manually submitted/imported' },
    { source: 'Self-Reported Profile Skills & Study Hours', baseWeight: 0.00, verificationRule: '0.00 proficiency weight (triggers Missing/Unverified diagnostics only)' },
  ],
  confidenceCriteria: {
    High: 'Verified weight >= 0.35 and at least 2 independent evidence types with total effective weight >= 0.65.',
    Moderate: 'At least one objective/verified signal (weight >= 0.25) or multiple corroborating practical signals.',
    Low: 'Backed only by unverified manual uploads, imported counts, static Demo Mode runs, or single minor artifacts.',
    Insufficient: 'Zero objective/external/project/certificate records found (study hours and self-declared profile tags alone remain Insufficient).',
  },
};

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function normalizeText(text: string): string {
  return text.trim().toLowerCase();
}

function keywordMatchesText(haystack: string, keyword: string): boolean {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (keyword === 'c++') {
    return /(?:^|[^a-z0-9])c\+\+(?:$|[^a-z0-9])/i.test(haystack);
  }
  if (keyword.length <= 3) {
    return new RegExp(`\\b${escaped}\\b`, 'i').test(haystack);
  }
  return new RegExp(`\\b${escaped}`, 'i').test(haystack);
}

function matchSkillsByText(text: string, categoryHint?: string): CanonicalSkillDef[] {
  const haystack = `${text} ${categoryHint ?? ''}`.toLowerCase();
  const matched = new Set<CanonicalSkillDef>();

  // Exact/direct category routing first
  const catLower = normalizeText(categoryHint ?? '');
  if (catLower === 'python') matched.add(CANONICAL_SKILLS.find((s) => s.id === 'lang-python')!);
  if (catLower === 'c' || catLower === 'c++') matched.add(CANONICAL_SKILLS.find((s) => s.id === 'lang-c-cpp')!);
  if (catLower === 'javascript') matched.add(CANONICAL_SKILLS.find((s) => s.id === 'lang-javascript-ts')!);
  if (catLower === 'sql and dbms' || catLower === 'databases & cloud') matched.add(CANONICAL_SKILLS.find((s) => s.id === 'sql-dbms')!);
  if (catLower === 'object-oriented programming') matched.add(CANONICAL_SKILLS.find((s) => s.id === 'oop-design')!);
  if (catLower === 'operating systems') matched.add(CANONICAL_SKILLS.find((s) => s.id === 'os-concurrency')!);
  if (catLower === 'computer networks') matched.add(CANONICAL_SKILLS.find((s) => s.id === 'computer-networks')!);
  if (catLower === 'aptitude' || catLower === 'logical reasoning') matched.add(CANONICAL_SKILLS.find((s) => s.id === 'aptitude-reasoning')!);
  if (catLower === 'debugging') matched.add(CANONICAL_SKILLS.find((s) => s.id === 'debugging-testing')!);
  if (catLower === 'frontend') matched.add(CANONICAL_SKILLS.find((s) => s.id === 'frontend-react')!);

  for (const skill of CANONICAL_SKILLS) {
    if (skill.keywords.some((kw) => keywordMatchesText(haystack, kw))) {
      matched.add(skill);
    }
  }

  // Fallback for DSA category if specific DSA subtopic didn't match a keyword
  if (matched.size === 0 && (catLower.includes('data structures') || catLower.includes('dsa'))) {
    matched.add(CANONICAL_SKILLS.find((s) => s.id === 'dsa-arrays-hashing')!);
  }

  // Also check explicit token `c` carefully (avoid false positives in words like `react`)
  if (/\bc\b/.test(haystack) && (haystack.includes('pointer') || haystack.includes('struct') || haystack.includes('c programming') || catLower === 'c')) {
    matched.add(CANONICAL_SKILLS.find((s) => s.id === 'lang-c-cpp')!);
  }

  return Array.from(matched);
}

function difficultyMultiplier(difficulty?: string): number {
  if (difficulty === 'Advanced') return 1.12;
  if (difficulty === 'Beginner') return 0.88;
  return 1.0;
}

function daysBetween(earlierIso: string, laterIso: string): number {
  const t1 = Date.parse(earlierIso.slice(0, 10));
  const t2 = Date.parse(laterIso.slice(0, 10));
  if (Number.isNaN(t1) || Number.isNaN(t2)) return 0;
  return Math.max(0, Math.round((t2 - t1) / (1000 * 60 * 60 * 24)));
}

function addDaysIso(dateIso: string, deltaDays: number): string {
  const dt = new Date(`${dateIso.slice(0, 10)}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function getLatestDateFromInputs(input: SkillIntelligenceInput): string {
  const dates: string[] = [];
  for (const a of input.assessments) if (a.gradedAt) dates.push(a.gradedAt.slice(0, 10));
  for (const c of input.codingSubmissions) if (c.submittedAt) dates.push(c.submittedAt.slice(0, 10));
  for (const s of input.studySessions) if (s.date) dates.push(s.date.slice(0, 10));
  for (const p of input.platforms) if (p.lastSyncedAt) dates.push(p.lastSyncedAt.slice(0, 10));
  if (dates.length === 0) return new Date().toISOString().slice(0, 10);
  return dates.sort().at(-1)!;
}

export function computeSkillIntelligence(input: SkillIntelligenceInput): SkillIntelligenceReport {
  const referenceDate = (input.referenceDate || getLatestDateFromInputs(input)).slice(0, 10);
  const roleKey = (input.targetRole || 'Full-Stack Engineer') as RoleName;

  // Map extra job-role required skill names from DB/company explorer into canonical targets
  const extraRequiredSkillIds = new Set<string>();
  for (const roleItem of input.roleRequiredSkills ?? []) {
    if (
      !input.targetRole ||
      roleItem.roleTitle.toLowerCase().includes(input.targetRole.toLowerCase()) ||
      input.targetRole.toLowerCase().includes(roleItem.roleTitle.toLowerCase())
    ) {
      for (const reqSkill of roleItem.skills) {
        for (const matched of matchSkillsByText(reqSkill, reqSkill)) {
          extraRequiredSkillIds.add(matched.id);
        }
      }
    }
  }

  // Per-skill accumulators
  const evidenceBySkill = new Map<string, SupportingEvidenceTrace[]>();
  const timedScoresBySkill = new Map<string, Array<{ date: string; score: number }>>();
  const studyBySkill = new Map<string, { total: number; extension: number; manual: number }>();
  const attemptsBySkill = new Map<string, number>();

  for (const s of CANONICAL_SKILLS) {
    evidenceBySkill.set(s.id, []);
    timedScoresBySkill.set(s.id, []);
    studyBySkill.set(s.id, { total: 0, extension: 0, manual: 0 });
    attemptsBySkill.set(s.id, 0);
  }

  // 1. Internal Assessments
  const topicMap = new Map<
    string,
    {
      topic: string;
      skillId: string;
      skillName: string;
      attempts: number;
      correctCount: number;
      incorrectCount: number;
      totalItems: number;
      scoreSum: number;
      lastAttemptAt: string;
    }
  >();

  const rawTimeline: Array<{ date: string; label: string; category: string; scorePct: number; source: 'assessment' | 'coding' }> = [];

  for (const a of input.assessments) {
    const matchedSkills = matchSkillsByText(`${a.title} ${a.topic}`, a.category);
    const adjScore = clampScore(a.percentage * difficultyMultiplier(a.difficulty));
    const dateStr = a.gradedAt.slice(0, 10);

    rawTimeline.push({
      date: dateStr,
      label: a.title,
      category: a.category,
      scorePct: clampScore(a.percentage),
      source: 'assessment',
    });

    for (const sk of matchedSkills) {
      evidenceBySkill.get(sk.id)!.push({
        id: `asmt-${a.id}-${sk.id}`,
        sourceType: 'internal_assessment',
        label: a.title,
        detail: `${a.difficulty} ${a.category} assessment (${a.correctCount}/${a.totalQuestions} correct, ${a.percentage}% raw -> ${adjScore}% difficulty-adjusted)`,
        rawScore: adjScore,
        weightApplied: 0.40,
        verified: true,
        timestamp: a.gradedAt,
      });
      timedScoresBySkill.get(sk.id)!.push({ date: a.gradedAt, score: a.percentage });
      attemptsBySkill.set(sk.id, (attemptsBySkill.get(sk.id) ?? 0) + 1);
    }

    // Topic-level breakdown
    const breakdownItems =
      a.questionBreakdown && a.questionBreakdown.length > 0
        ? a.questionBreakdown.map((qb) => ({
            topic: qb.topic || a.topic || a.category,
            correctCount: qb.correct ? 1 : 0,
            incorrectCount: qb.correct ? 0 : 1,
            total: 1,
            scorePct: qb.scorePct ?? (qb.correct ? 100 : 0),
          }))
        : [
            {
              topic: a.topic || a.category,
              correctCount: a.correctCount,
              incorrectCount: Math.max(0, a.totalQuestions - a.correctCount),
              total: Math.max(1, a.totalQuestions),
              scorePct: a.percentage,
            },
          ];

    for (const item of breakdownItems) {
      const primarySkill = matchSkillsByText(item.topic, a.category)[0] ?? matchedSkills[0] ?? CANONICAL_SKILLS[0];
      const existing = topicMap.get(item.topic) ?? {
        topic: item.topic,
        skillId: primarySkill.id,
        skillName: primarySkill.name,
        attempts: 0,
        correctCount: 0,
        incorrectCount: 0,
        totalItems: 0,
        scoreSum: 0,
        lastAttemptAt: dateStr,
      };
      existing.attempts += 1;
      existing.correctCount += item.correctCount;
      existing.incorrectCount += item.incorrectCount;
      existing.totalItems += item.total;
      existing.scoreSum += item.scorePct;
      if (dateStr > existing.lastAttemptAt) existing.lastAttemptAt = dateStr;
      topicMap.set(item.topic, existing);
    }
  }

  // 2. Coding & Debugging Performance
  for (const sub of input.codingSubmissions) {
    const matchedSkills = matchSkillsByText(
      `${sub.title} ${sub.topic ?? ''} ${sub.language ?? ''}`,
      sub.category
    );
    const isVerifiedSandbox = sub.mode === 'judge0_isolated' || sub.mode === 'mcq';
    const weight = isVerifiedSandbox ? 0.28 : 0.15;
    const adjScore = clampScore(sub.accuracyPct * difficultyMultiplier(sub.difficulty));
    const dateStr = sub.submittedAt.slice(0, 10);

    rawTimeline.push({
      date: dateStr,
      label: sub.title,
      category: sub.category,
      scorePct: clampScore(sub.accuracyPct),
      source: 'coding',
    });

    for (const sk of matchedSkills) {
      evidenceBySkill.get(sk.id)!.push({
        id: `code-${sub.id}-${sk.id}`,
        sourceType: 'coding_submission',
        label: `${sub.title}${sub.language ? ` (${sub.language})` : ''}`,
        detail: `${sub.passedCases}/${sub.totalCases} cases passed (${sub.accuracyPct}%) · ${isVerifiedSandbox ? 'Verified execution' : 'Demo Mode static check (reduced weight)'}`,
        rawScore: adjScore,
        weightApplied: weight,
        verified: isVerifiedSandbox,
        timestamp: sub.submittedAt,
      });
      timedScoresBySkill.get(sk.id)!.push({ date: sub.submittedAt, score: sub.accuracyPct });
      attemptsBySkill.set(sk.id, (attemptsBySkill.get(sk.id) ?? 0) + 1);
    }

    const topicName = sub.topic || sub.category;
    const primarySkill = matchedSkills[0] ?? CANONICAL_SKILLS[0];
    const existing = topicMap.get(topicName) ?? {
      topic: topicName,
      skillId: primarySkill.id,
      skillName: primarySkill.name,
      attempts: 0,
      correctCount: 0,
      incorrectCount: 0,
      totalItems: 0,
      scoreSum: 0,
      lastAttemptAt: dateStr,
    };
    existing.attempts += 1;
    existing.correctCount += sub.passedCases;
    existing.incorrectCount += Math.max(0, sub.totalCases - sub.passedCases);
    existing.totalItems += Math.max(1, sub.totalCases);
    existing.scoreSum += sub.accuracyPct;
    if (dateStr > existing.lastAttemptAt) existing.lastAttemptAt = dateStr;
    topicMap.set(topicName, existing);
  }

  // 3. GitHub Projects & Repository Analysis
  for (const proj of input.projects) {
    const langNames = proj.analysis?.languages?.map((l) => l.name) ?? [];
    const textBlob = `${proj.title} ${proj.summary ?? ''} ${proj.techStack.join(' ')} ${langNames.join(' ')}`;
    const matchedSkills = matchSkillsByText(textBlob, proj.techStack.join(' '));
    const hasRepoAnalysis = Boolean(proj.analysis && (proj.analysis.languages?.length || proj.analysis.complexityLevel));
    const isVerified = hasRepoAnalysis || proj.verificationStatus === 'verified';
    const ts = proj.analysis?.analyzedAt || proj.updatedAt || referenceDate;

    // Derive deterministic score strictly from observed engineering signals
    let projectQualityScore = 58;
    if (proj.analysis) {
      if (proj.analysis.complexityLevel === 'Substantial') projectQualityScore += 18;
      else if (proj.analysis.complexityLevel === 'Moderate') projectQualityScore += 10;
      if (proj.analysis.hasTestsDirectory) projectQualityScore += 9;
      if (proj.analysis.hasCiWorkflow) projectQualityScore += 8;
      if (proj.analysis.hasDockerConfig) projectQualityScore += 7;
    } else {
      projectQualityScore = 62;
    }

    for (const sk of matchedSkills) {
      // Bonus alignment if primary repo language strongly matches skill
      const langBoost = proj.analysis?.languages?.some(
        (l) => sk.keywords.includes(l.name.toLowerCase()) && l.percentage >= 25
      )
        ? 6
        : 0;
      const finalProjScore = clampScore(projectQualityScore + langBoost);

      evidenceBySkill.get(sk.id)!.push({
        id: `proj-${proj.id}-${sk.id}`,
        sourceType: 'github_project',
        label: proj.title,
        detail: isVerified
          ? `GitHub-verified repository (${proj.analysis?.complexityLevel ?? 'Analyzed'}; tests=${proj.analysis?.hasTestsDirectory ? 'yes' : 'no'}, CI=${proj.analysis?.hasCiWorkflow ? 'yes' : 'no'})`
          : `Unverified portfolio project stack (${proj.techStack.join(', ') || 'listed'})`,
        rawScore: finalProjScore,
        weightApplied: isVerified ? 0.20 : 0.10,
        verified: isVerified,
        timestamp: ts,
      });
    }
  }

  // 4. Certificates
  for (const cert of input.certificates) {
    const matchedSkills = matchSkillsByText(cert.title, cert.issuer);
    const isVerified = cert.verificationStatus === 'verified';
    const ts = cert.verifiedAt || cert.issuedOn || cert.createdAt || referenceDate;
    const score = isVerified ? 82 : 68;

    for (const sk of matchedSkills) {
      evidenceBySkill.get(sk.id)!.push({
        id: `cert-${cert.id}-${sk.id}`,
        sourceType: 'certificate',
        label: `${cert.title} (${cert.issuer})`,
        detail: `${isVerified ? 'Verified credential' : `${cert.verificationStatus.replace('_', ' ')} certificate`} · weight ${isVerified ? '0.12' : '0.06'}`,
        rawScore: score,
        weightApplied: isVerified ? 0.12 : 0.06,
        verified: isVerified,
        timestamp: ts,
      });
    }
  }

  // 5. Internships
  for (const intern of input.internships) {
    const matchedSkills = matchSkillsByText(`${intern.roleTitle} ${intern.highlights ?? ''}`, intern.roleTitle);
    const isVerified = Boolean(intern.verifiedByOfficer || intern.verificationStatus === 'verified');
    const ts = intern.endDate || intern.startDate || referenceDate;
    const score = isVerified ? 86 : 74;

    for (const sk of matchedSkills) {
      evidenceBySkill.get(sk.id)!.push({
        id: `intern-${intern.id}-${sk.id}`,
        sourceType: 'internship',
        label: `${intern.roleTitle} @ ${intern.companyName}`,
        detail: isVerified ? 'Placement-officer verified internship experience' : 'Self-submitted internship experience (pending verification)',
        rawScore: score,
        weightApplied: isVerified ? 0.16 : 0.09,
        verified: isVerified,
        timestamp: ts,
      });
    }
  }

  // 6. External Platform Achievements
  for (const p of input.platforms) {
    const isVerified = p.verificationStatus === 'verified';
    const ts = p.lastSyncedAt || referenceDate;

    if (p.platform === 'codeforces' && typeof p.metrics.rating === 'number') {
      const rating = Number(p.metrics.rating);
      // Map rating (800..2200) -> 45..96 linearly & transparently
      const cfScore = clampScore(45 + ((Math.min(2200, Math.max(800, rating)) - 800) / 1400) * 51);
      for (const skillId of ['dsa-arrays-hashing', 'dsa-trees-graphs', 'dsa-dp']) {
        evidenceBySkill.get(skillId)!.push({
          id: `plat-cf-${skillId}`,
          sourceType: 'external_platform',
          label: `Codeforces (${p.metrics.rank ?? 'rated'} · ${rating})`,
          detail: `Synced Codeforces rating ${rating} -> mapped ${cfScore}/100`,
          rawScore: cfScore,
          weightApplied: isVerified ? 0.14 : 0.07,
          verified: isVerified,
          timestamp: ts,
        });
      }
    }

    if (p.platform === 'leetcode' && typeof p.metrics.totalSolved === 'number') {
      const totalSolved = Number(p.metrics.totalSolved);
      const med = Number(p.metrics.mediumSolved ?? 0);
      const hard = Number(p.metrics.hardSolved ?? 0);
      const lcScore = clampScore(Math.min(92, 42 + totalSolved * 0.08 + med * 0.1 + hard * 0.25));
      for (const skillId of ['dsa-arrays-hashing', 'dsa-trees-graphs']) {
        evidenceBySkill.get(skillId)!.push({
          id: `plat-lc-${skillId}`,
          sourceType: 'external_platform',
          label: `LeetCode (${totalSolved} solved · ${p.verificationStatus})`,
          detail: `Imported/manual solve metrics (Medium ${med}, Hard ${hard}) -> ${lcScore}/100`,
          rawScore: lcScore,
          weightApplied: isVerified ? 0.14 : 0.07,
          verified: isVerified,
          timestamp: ts,
        });
      }
    }

    if (p.platform === 'github' && Array.isArray(p.metrics.topLanguages)) {
      const langs = p.metrics.topLanguages as Array<{ language?: string; repoCount?: number }>;
      for (const langObj of langs) {
        const langName = String(langObj.language ?? '');
        const repoCount = Number(langObj.repoCount ?? 0);
        if (!langName || repoCount <= 0) continue;
        const langScore = clampScore(Math.min(90, 55 + repoCount * 5));
        for (const sk of matchSkillsByText(langName, langName)) {
          evidenceBySkill.get(sk.id)!.push({
            id: `plat-gh-${sk.id}-${langName}`,
            sourceType: 'external_platform',
            label: `GitHub Language Signal: ${langName} (${repoCount} repos)`,
            detail: `Observed ${repoCount} public repos primarily using ${langName}`,
            rawScore: langScore,
            weightApplied: isVerified ? 0.14 : 0.07,
            verified: isVerified,
            timestamp: ts,
          });
        }
      }
    }
  }

  // 7. Explicit verified DB `skill_evidence` rows (if any)
  for (const ev of input.explicitEvidence ?? []) {
    if (ev.evidenceType === 'self_assessment') continue; // NEVER count self-assessment as objective proficiency
    const matched = matchSkillsByText(ev.skillName, ev.skillName);
    for (const sk of matched) {
      evidenceBySkill.get(sk.id)!.push({
        id: `ev-${sk.id}-${ev.title}`,
        sourceType: 'skill_evidence',
        label: ev.title,
        detail: `${ev.evidenceType} (${ev.verified ? 'verified' : 'unverified'}) · ${ev.proficiencyLevel}/100`,
        rawScore: clampScore(ev.proficiencyLevel),
        weightApplied: ev.verified ? 0.14 : 0.06,
        verified: ev.verified,
        timestamp: ev.lastPracticedAt || referenceDate,
      });
    }
  }

  // 8. Study Activity Aggregation (for Consistency & Effort vs Improvement — NEVER added to proficiency!)
  for (const sess of input.studySessions) {
    const matched = matchSkillsByText(sess.topic, sess.category);
    const targets = matched.length > 0 ? matched : [CANONICAL_SKILLS[0]];
    const splitMins = Math.round(sess.minutes / targets.length);
    for (const sk of targets) {
      const cur = studyBySkill.get(sk.id)!;
      cur.total += splitMins;
      if (sess.source === 'extension') cur.extension += splitMins;
      else cur.manual += splitMins;
    }
  }

  // Track claimed skills for self-reported transparency
  const claimedBlob = (input.technicalSkillsClaimed ?? []).map((s) => s.toLowerCase());

  // Compute per-skill intelligence
  const skillRecords: SkillAnalysisRecord[] = CANONICAL_SKILLS.map((sk) => {
    const evidences = evidenceBySkill.get(sk.id)!;
    const scoringSignals = evidences.filter((e) => e.weightApplied > 0 && e.rawScore !== null);

    const isClaimedOnProfile = claimedBlob.some(
      (c) => sk.name.toLowerCase().includes(c) || sk.keywords.some((kw) => kw === c || c.includes(kw))
    );
    if (isClaimedOnProfile && scoringSignals.length === 0) {
      evidences.push({
        id: `self-${sk.id}`,
        sourceType: 'self_reported',
        label: 'Listed on Student Profile',
        detail: 'Self-declared skill tag (0.00 proficiency weight — requires assessment or verified project proof)',
        rawScore: null,
        weightApplied: 0,
        verified: false,
        timestamp: referenceDate,
      });
    }

    const totalWeight = scoringSignals.reduce((acc, e) => acc + e.weightApplied, 0);
    const verifiedWeight = scoringSignals.filter((e) => e.verified).reduce((acc, e) => acc + e.weightApplied, 0);
    const distinctSources = new Set(scoringSignals.map((e) => e.sourceType)).size;

    const estimatedProficiency =
      totalWeight > 0
        ? clampScore(scoringSignals.reduce((acc, e) => acc + (e.rawScore ?? 0) * e.weightApplied, 0) / totalWeight)
        : null;

    const roleTarget = sk.roleTargets[roleKey];
    const requiredForRole = roleTarget !== undefined || extraRequiredSkillIds.has(sk.id);
    const targetProficiency = roleTarget ?? 75;
    const gap = estimatedProficiency !== null ? Math.max(0, targetProficiency - estimatedProficiency) : null;

    let classification: SkillClassification = 'insufficient_evidence';
    let confidence: ConfidenceLevel = 'Insufficient';
    let confidenceReason = 'No graded assessments, code submissions, verified projects, or certificates recorded yet.';

    if (totalWeight > 0) {
      if (verifiedWeight >= 0.25) {
        classification = 'verified';
        if (totalWeight >= 0.65 && (distinctSources >= 2 || verifiedWeight >= 0.5)) {
          confidence = 'High';
          confidenceReason = `Validated across ${distinctSources} independent sources with strong verified weight (${verifiedWeight.toFixed(2)}).`;
        } else {
          confidence = 'Moderate';
          confidenceReason = `Verified assessment/project/platform proof (${verifiedWeight.toFixed(2)} weight); add another source for High confidence.`;
        }
      } else {
        classification = 'estimated';
        if (totalWeight >= 0.24 && distinctSources >= 2) {
          confidence = 'Moderate';
          confidenceReason = 'Estimated from multiple unverified/imported/demo signals; verify via an internal assessment or GitHub analysis.';
        } else {
          confidence = 'Low';
          confidenceReason = 'Based solely on unverified, manual, or Demo Mode signals—cannot be marked Verified yet.';
        }
      }
    } else if (isClaimedOnProfile) {
      confidenceReason = 'Claimed on student profile only; study hours or self-tags do not prove skill mastery.';
    }

    const studyStats = studyBySkill.get(sk.id)!;
    if (totalWeight === 0 && studyStats.total > 0) {
      confidenceReason = `${(studyStats.total / 60).toFixed(1)}h study time logged, but 0 assessments/projects exist—learning time alone is insufficient evidence.`;
    }

    // Trend over chronological assessments/coding attempts
    const timed = [...timedScoresBySkill.get(sk.id)!].sort((a, b) => a.date.localeCompare(b.date));
    let trend: SkillTrend = 'insufficient_data';
    let trendDeltaPts: number | null = null;
    if (timed.length >= 2) {
      trendDeltaPts = Math.round(timed[timed.length - 1].score - timed[0].score);
      if (trendDeltaPts >= 4) trend = 'improving';
      else if (trendDeltaPts <= -4) trend = 'declining';
      else if (estimatedProficiency !== null && estimatedProficiency < targetProficiency) trend = 'stagnant';
      else trend = 'stable';
    } else if (timed.length === 1) {
      trend = 'baseline_only';
    }

    const latestTs =
      evidences
        .map((e) => e.timestamp.slice(0, 10))
        .filter(Boolean)
        .sort()
        .at(-1) ?? null;

    const daysSinceLastUpdate = latestTs ? daysBetween(latestTs, referenceDate) : null;

    // Stagnation check
    const staleBelowTarget =
      daysSinceLastUpdate !== null &&
      daysSinceLastUpdate >= 14 &&
      (estimatedProficiency === null || estimatedProficiency < targetProficiency);
    const highEffortFlat =
      studyStats.total >= 90 &&
      (trend === 'stagnant' || trend === 'declining' || (timed.length === 0 && (estimatedProficiency ?? 0) < targetProficiency));

    const isStagnant = classification !== 'insufficient_evidence' ? (staleBelowTarget || highEffortFlat) : false;
    let stagnationReason: string | null = null;
    if (highEffortFlat) {
      stagnationReason = `${(studyStats.total / 60).toFixed(1)}h study logged without measurable score improvement (${trend === 'declining' ? `${trendDeltaPts} pts` : 'flat / untested'}).`;
    } else if (staleBelowTarget) {
      stagnationReason = `No new evidence for ${daysSinceLastUpdate} days while still below the ${targetProficiency}% target.`;
    }

    const formulaBreakdown =
      scoringSignals.length === 0
        ? 'Insufficient Evidence -> Proficiency = null (study hours and profile tags carry weight 0.00)'
        : `${scoringSignals.map((s) => `${s.rawScore}x${s.weightApplied.toFixed(2)}`).join(' + ')} / ${totalWeight.toFixed(2)} = ${estimatedProficiency}%`;

    return {
      skillId: sk.id,
      skillName: sk.name,
      domain: sk.domain,
      estimatedProficiency,
      targetProficiency,
      gap,
      requiredForRole,
      classification,
      confidence,
      confidenceReason,
      lastUpdatedAt: latestTs,
      daysSinceLastUpdate,
      trend,
      trendDeltaPts,
      studyMinutesLogged: studyStats.total,
      studyHoursLogged: Number((studyStats.total / 60).toFixed(1)),
      assessmentAttemptsCount: attemptsBySkill.get(sk.id) ?? 0,
      supportingEvidence: evidences.sort((a, b) => b.weightApplied - a.weightApplied),
      formulaBreakdown,
      isStagnant,
      stagnationReason,
    };
  });

  // Topic-wise Accuracy
  const topicAccuracy: TopicAccuracyRecord[] = Array.from(topicMap.values())
    .map((t) => {
      const accuracyPct = t.totalItems > 0 ? Math.round((t.correctCount / t.totalItems) * 100) : 0;
      const avgScorePct = t.attempts > 0 ? Math.round(t.scoreSum / t.attempts) : 0;
      return {
        topic: t.topic,
        skillId: t.skillId,
        skillName: t.skillName,
        attempts: t.attempts,
        correctCount: t.correctCount,
        incorrectCount: t.incorrectCount,
        totalItems: t.totalItems,
        accuracyPct,
        avgScorePct,
        lastAttemptAt: t.lastAttemptAt,
        isLowAccuracy: accuracyPct < 70,
        isRepeatedlyIncorrect: t.incorrectCount >= 2 || (t.attempts >= 2 && accuracyPct < 65),
      };
    })
    .sort((a, b) => a.accuracyPct - b.accuracyPct);

  // Improvement Over Time
  rawTimeline.sort((a, b) => a.date.localeCompare(b.date));
  let cumulativeScore = 0;
  const improvementTimeline: ImprovementPoint[] = rawTimeline.map((item, idx) => {
    cumulativeScore += item.scorePct;
    return {
      date: item.date,
      label: item.label,
      category: item.category,
      scorePct: item.scorePct,
      rollingAvgPct: Math.round(cumulativeScore / (idx + 1)),
      source: item.source,
    };
  });

  // Consistency Analysis (Study + Assessment cadence, strictly isolated from proficiency scores)
  const studyDaySet = new Set(input.studySessions.map((s) => s.date.slice(0, 10)));
  const evalDaySet = new Set(rawTimeline.map((r) => r.date));
  const activeAllDays = Array.from(new Set([...studyDaySet, ...evalDaySet])).sort();

  const cut14 = addDaysIso(referenceDate, -13);
  const cut30 = addDaysIso(referenceDate, -29);
  const activeDays14d = activeAllDays.filter((d) => d >= cut14 && d <= referenceDate).length;
  const activeDays30d = activeAllDays.filter((d) => d >= cut30 && d <= referenceDate).length;

  let longestStreak = 0;
  let run = 0;
  let prevDay: string | null = null;
  for (const d of activeAllDays) {
    if (prevDay && daysBetween(prevDay, d) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevDay = d;
  }

  let currentStreak = 0;
  let cursor = referenceDate;
  const activeSet = new Set(activeAllDays);
  if (!activeSet.has(cursor)) cursor = addDaysIso(referenceDate, -1);
  while (activeSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysIso(cursor, -1);
  }

  const extensionMinutes = input.studySessions.filter((s) => s.source === 'extension').reduce((a, s) => a + s.minutes, 0);
  const manualMinutes = input.studySessions.filter((s) => s.source !== 'extension').reduce((a, s) => a + s.minutes, 0);
  const totalMinutes = extensionMinutes + manualMinutes;

  const weeklySeries: ConsistencySummary['weeklySeries'] = [];
  for (let w = 3; w >= 0; w--) {
    const endD = addDaysIso(referenceDate, -w * 7);
    const startD = addDaysIso(endD, -6);
    const weekSess = input.studySessions.filter((s) => s.date.slice(0, 10) >= startD && s.date.slice(0, 10) <= endD);
    const extH = Number((weekSess.filter((s) => s.source === 'extension').reduce((a, s) => a + s.minutes, 0) / 60).toFixed(1));
    const manH = Number((weekSess.filter((s) => s.source !== 'extension').reduce((a, s) => a + s.minutes, 0) / 60).toFixed(1));
    const asmtCnt = rawTimeline.filter((r) => r.date >= startD && r.date <= endD).length;
    weeklySeries.push({
      weekLabel: `${startD.slice(5)}..${endD.slice(5)}`,
      extensionHours: extH,
      manualHours: manH,
      totalHours: Number((extH + manH).toFixed(1)),
      assessmentCount: asmtCnt,
    });
  }

  const consistencyScore = Math.min(100, Math.round((activeDays14d / 14) * 100));
  const consistencyRating: ConsistencySummary['rating'] =
    activeDays14d >= 10 ? 'Consistent' : activeDays14d >= 6 ? 'Steady' : activeDays14d >= 2 ? 'Irregular' : 'Inactive';

  const consistency: ConsistencySummary = {
    windowDays: 30,
    activeDays14d,
    activeDays30d,
    currentStreakDays: currentStreak,
    longestStreakDays: longestStreak,
    totalStudyHours: Number((totalMinutes / 60).toFixed(1)),
    extensionStudyHours: Number((extensionMinutes / 60).toFixed(1)),
    manualStudyHours: Number((manualMinutes / 60).toFixed(1)),
    consistencyScore,
    rating: consistencyRating,
    weeklySeries,
    disclaimer: 'Consistency metrics quantify study & evaluation cadence only and never inflate verified skill proficiency scores.',
  };

  // Learning Effort vs. Improvement
  const effortVsImprovement: EffortVsImprovementPoint[] = skillRecords
    .filter((sr) => sr.studyMinutesLogged > 0 || sr.estimatedProficiency !== null)
    .map((sr) => {
      const st = studyBySkill.get(sr.skillId)!;
      const extH = Number((st.extension / 60).toFixed(1));
      const manH = Number((st.manual / 60).toFixed(1));

      let efficiencyStatus: EffortVsImprovementPoint['efficiencyStatus'] = 'Developing';
      let insight = 'Balanced practice and verification progress.';

      if (sr.estimatedProficiency === null && sr.studyHoursLogged > 0) {
        efficiencyStatus = 'Passive Study Only (Unverified)';
        insight = `${sr.studyHoursLogged}h studied with 0 assessments/projects; test this skill before relying on it.`;
      } else if (
        sr.studyHoursLogged >= 1.5 &&
        ((sr.trendDeltaPts !== null && sr.trendDeltaPts <= 2 && (sr.estimatedProficiency ?? 0) < sr.targetProficiency) ||
          (sr.estimatedProficiency !== null && sr.estimatedProficiency < 68 && sr.assessmentAttemptsCount >= 1))
      ) {
        efficiencyStatus = 'High Effort / Low Gain';
        insight = `High study time (${sr.studyHoursLogged}h) has yielded ${sr.trendDeltaPts !== null ? `${sr.trendDeltaPts} pts delta` : `${sr.estimatedProficiency}% proficiency`}; switch to targeted debugging/timed problems.`;
      } else if (sr.estimatedProficiency !== null && sr.estimatedProficiency >= sr.targetProficiency && (sr.trendDeltaPts === null || sr.trendDeltaPts >= 0)) {
        efficiencyStatus = 'High ROI';
        insight = `Validated proficiency (${sr.estimatedProficiency}%) meets or exceeds the ${sr.targetProficiency}% target.`;
      } else if (sr.studyHoursLogged === 0 && sr.estimatedProficiency !== null) {
        efficiencyStatus = 'Low Activity';
        insight = 'Demonstrated prior evidence with zero recent study sessions.';
      }

      return {
        skillId: sr.skillId,
        skillName: sr.skillName,
        studyHours: sr.studyHoursLogged,
        extensionHours: extH,
        manualHours: manH,
        estimatedProficiency: sr.estimatedProficiency,
        targetProficiency: sr.targetProficiency,
        trendDeltaPts: sr.trendDeltaPts,
        attemptsCount: sr.assessmentAttemptsCount,
        efficiencyStatus,
        insight,
      };
    })
    .sort((a, b) => b.studyHours - a.studyHours);

  // Missing Role Skills
  const missingSkills: SkillIntelligenceReport['missingSkills'] = [];
  for (const sk of skillRecords) {
    if (!sk.requiredForRole) continue;
    const def = CANONICAL_SKILLS.find((c) => c.id === sk.skillId)!;
    if (sk.estimatedProficiency === null) {
      const hasPassiveSignals = sk.supportingEvidence.some((e) => e.sourceType === 'self_reported') || sk.studyMinutesLogged > 0;
      missingSkills.push({
        skillId: sk.skillId,
        skillName: sk.skillName,
        domain: sk.domain,
        targetProficiency: sk.targetProficiency,
        currentProficiency: null,
        gap: sk.targetProficiency,
        status: hasPassiveSignals ? 'insufficient_evidence' : 'missing',
        reason: hasPassiveSignals
          ? `Required for ${input.targetRole}, but currently only passive study or self-declaration exists.`
          : `Required for ${input.targetRole} (${sk.targetProficiency}% benchmark) with zero recorded evidence.`,
        recommendedCategory: def.assessmentCategory,
      });
    } else if (sk.estimatedProficiency < sk.targetProficiency) {
      missingSkills.push({
        skillId: sk.skillId,
        skillName: sk.skillName,
        domain: sk.domain,
        targetProficiency: sk.targetProficiency,
        currentProficiency: sk.estimatedProficiency,
        gap: sk.gap,
        status: 'below_target',
        reason: `Estimated at ${sk.estimatedProficiency}% (${sk.classification}), ${sk.gap} pts below ${input.targetRole} benchmark.`,
        recommendedCategory: def.assessmentCategory,
      });
    }
  }

  // Weakness Detection Engine (all 5 explicit signals)
  const weaknesses: WeaknessFinding[] = [];

  for (const t of topicAccuracy) {
    if (t.isRepeatedlyIncorrect) {
      weaknesses.push({
        id: `wk-rep-${t.topic}`,
        kind: 'repeated_incorrect_topic',
        severity: 'critical',
        title: `Repeated Mistakes in ${t.topic}`,
        subject: t.topic,
        metricSummary: `${t.incorrectCount} incorrect out of ${t.totalItems} items (${t.accuracyPct}% accuracy across ${t.attempts} attempts)`,
        explanation: `Student missed multiple questions or test cases in ${t.topic} over repeated attempts.`,
        recommendedAction: `Review solutions and retake targeted drills in ${t.skillName}.`,
        recommendedCategory: CANONICAL_SKILLS.find((c) => c.id === t.skillId)?.assessmentCategory,
      });
    } else if (t.isLowAccuracy) {
      weaknesses.push({
        id: `wk-low-${t.topic}`,
        kind: 'low_accuracy_topic',
        severity: 'high',
        title: `Low Accuracy Topic: ${t.topic}`,
        subject: t.topic,
        metricSummary: `${t.accuracyPct}% accuracy (${t.correctCount}/${t.totalItems})`,
        explanation: `Accuracy in ${t.topic} falls below the 70% readiness threshold.`,
        recommendedAction: `Run focused practice assessment for ${t.skillName}.`,
        recommendedCategory: CANONICAL_SKILLS.find((c) => c.id === t.skillId)?.assessmentCategory,
      });
    }
  }

  for (const eff of effortVsImprovement) {
    if (eff.efficiencyStatus === 'High Effort / Low Gain' || eff.efficiencyStatus === 'Passive Study Only (Unverified)') {
      weaknesses.push({
        id: `wk-eff-${eff.skillId}`,
        kind: 'high_effort_low_improvement',
        severity: eff.efficiencyStatus === 'High Effort / Low Gain' ? 'high' : 'moderate',
        title:
          eff.efficiencyStatus === 'High Effort / Low Gain'
            ? `High Study Effort / Low Improvement: ${eff.skillName}`
            : `Unverified Study Time Without Evaluation: ${eff.skillName}`,
        subject: eff.skillName,
        metricSummary: `${eff.studyHours}h study · ${eff.estimatedProficiency !== null ? `${eff.estimatedProficiency}% proficiency` : 'Unverified'}`,
        explanation: eff.insight,
        recommendedAction: `Attempt a timed ${CANONICAL_SKILLS.find((c) => c.id === eff.skillId)?.assessmentCategory ?? 'skill'} assessment to convert study time into verified mastery.`,
        recommendedCategory: CANONICAL_SKILLS.find((c) => c.id === eff.skillId)?.assessmentCategory,
      });
    }
  }

  const stagnationAlerts = skillRecords.filter((s) => s.isStagnant);
  for (const st of stagnationAlerts) {
    weaknesses.push({
      id: `wk-stag-${st.skillId}`,
      kind: 'stagnant_skill',
      severity: 'moderate',
      title: `Skill Stagnation: ${st.skillName}`,
      subject: st.skillName,
      metricSummary: `Last updated ${st.daysSinceLastUpdate ?? 0}d ago · ${st.estimatedProficiency ?? 0}% / ${st.targetProficiency}%`,
      explanation: st.stagnationReason ?? 'No measurable progression recently.',
      recommendedAction: `Re-benchmark ${st.skillName} or ship a tested project module.`,
      recommendedCategory: CANONICAL_SKILLS.find((c) => c.id === st.skillId)?.assessmentCategory,
    });
  }

  for (const ms of missingSkills.filter((m) => m.status !== 'below_target' || (m.gap ?? 0) >= 15)) {
    weaknesses.push({
      id: `wk-miss-${ms.skillId}`,
      kind: 'missing_role_skill',
      severity: ms.status === 'missing' ? 'critical' : 'high',
      title: `${ms.status === 'missing' ? 'Missing Role Skill' : 'Role Skill Gap'}: ${ms.skillName}`,
      subject: ms.skillName,
      metricSummary: ms.currentProficiency !== null ? `${ms.currentProficiency}% vs ${ms.targetProficiency}% target` : `0 verified proof vs ${ms.targetProficiency}% target`,
      explanation: ms.reason,
      recommendedAction: `Complete an assessment or GitHub-verified project covering ${ms.skillName}.`,
      recommendedCategory: ms.recommendedCategory,
    });
  }

  // Sort weaknesses severity descending
  const sevRank = { critical: 3, high: 2, moderate: 1 };
  weaknesses.sort((a, b) => sevRank[b.severity] - sevRank[a.severity]);

  // Strongest & Weakest Evaluated Skills
  const evaluatedSkills = skillRecords.filter((s) => s.estimatedProficiency !== null);
  const strongestSkills = [...evaluatedSkills]
    .sort((a, b) => {
      const aVerified = a.classification === 'verified' ? 1 : 0;
      const bVerified = b.classification === 'verified' ? 1 : 0;
      if (aVerified !== bVerified) return bVerified - aVerified;
      return (b.estimatedProficiency ?? 0) - (a.estimatedProficiency ?? 0);
    })
    .slice(0, 4);

  const weakestSkills = [...evaluatedSkills]
    .sort((a, b) => (b.gap ?? 0) - (a.gap ?? 0) || (a.estimatedProficiency ?? 0) - (b.estimatedProficiency ?? 0))
    .slice(0, 4);

  // Recommended Next Assessments (deduplicated by assessmentCategory)
  const recMap = new Map<string, RecommendedAssessmentItem>();
  for (const w of weaknesses) {
    const cat = w.recommendedCategory || 'Data Structures and Algorithms';
    const basePriority = sevRank[w.severity] * 30 + (w.kind === 'repeated_incorrect_topic' ? 15 : 0);
    const existing = recMap.get(cat);
    if (!existing || basePriority > existing.priorityScore) {
      recMap.set(cat, {
        category: cat,
        priorityScore: basePriority,
        urgency: w.severity === 'critical' ? 'Critical' : w.severity === 'high' ? 'High' : 'Recommended',
        targetSkillName: w.subject,
        reason: w.explanation,
      });
    }
  }
  const recommendedAssessments = Array.from(recMap.values())
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 5);

  const verifiedSkillsCount = skillRecords.filter((s) => s.classification === 'verified').length;
  const estimatedSkillsCount = skillRecords.filter((s) => s.classification === 'estimated').length;
  const insufficientEvidenceCount = skillRecords.filter((s) => s.classification === 'insufficient_evidence').length;

  const demonstratedValues = evaluatedSkills.map((s) => s.estimatedProficiency!).filter((v) => v !== null);
  const overallDemonstratedIndex =
    demonstratedValues.length > 0
      ? Math.round(demonstratedValues.reduce((a, b) => a + b, 0) / demonstratedValues.length)
      : null;

  return {
    generatedAt: new Date().toISOString(),
    referenceDate,
    targetRole: input.targetRole || 'Full-Stack Engineer',
    dataMode: evaluatedSkills.length > 0 ? 'evaluated_from_student_records' : 'insufficient_student_records',
    summary: {
      overallDemonstratedIndex,
      verifiedSkillsCount,
      estimatedSkillsCount,
      insufficientEvidenceCount,
      totalEvaluatedSkills: skillRecords.length,
      strongestSkills,
      weakestSkills,
      missingRoleSkillsCount: missingSkills.filter((m) => m.status !== 'below_target').length,
      weaknessAlertsCount: weaknesses.length,
      verifiedSharePct: skillRecords.length > 0 ? Math.round((verifiedSkillsCount / skillRecords.length) * 100) : 0,
    },
    skills: skillRecords,
    topicAccuracy,
    improvementTimeline,
    consistency,
    effortVsImprovement,
    stagnationAlerts,
    missingSkills,
    weaknesses,
    recommendedAssessments,
    methodology: METHODOLOGY_SPEC,
  };
}

// ---------------------------------------------------------------------------
// Deterministic Sample Datasets (used strictly for offline tests & verification)
// ---------------------------------------------------------------------------
export const SAMPLE_DATASET_FULL_STUDENT: SkillIntelligenceInput = {
  targetRole: 'Full-Stack Engineer',
  referenceDate: '2026-12-08',
  technicalSkillsClaimed: ['Docker', 'Kubernetes', 'TypeScript', 'Dynamic Programming'],
  assessments: [
    {
      id: 'res-1',
      title: 'JavaScript Event Loop & Async Patterns',
      category: 'JavaScript',
      topic: 'Event Loop & Closures',
      difficulty: 'Intermediate',
      percentage: 86,
      correctCount: 6,
      totalQuestions: 7,
      gradedAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 'res-2',
      title: 'SQL Indexing, ACID & Window Functions',
      category: 'SQL and DBMS',
      topic: 'Query Indexing & CTEs',
      difficulty: 'Intermediate',
      percentage: 78,
      correctCount: 7,
      totalQuestions: 9,
      gradedAt: '2026-12-02T14:00:00Z',
    },
    {
      id: 'res-3',
      title: 'Dynamic Programming Fundamentals Check 1',
      category: 'Data Structures and Algorithms',
      topic: 'Dynamic Programming State Transitions',
      difficulty: 'Intermediate',
      percentage: 52,
      correctCount: 2,
      totalQuestions: 4,
      gradedAt: '2026-11-18T11:00:00Z',
    },
    {
      id: 'res-4',
      title: 'Dynamic Programming Fundamentals Check 2',
      category: 'Data Structures and Algorithms',
      topic: 'Dynamic Programming State Transitions',
      difficulty: 'Intermediate',
      percentage: 54,
      correctCount: 2,
      totalQuestions: 4,
      gradedAt: '2026-12-05T16:00:00Z',
    },
    {
      id: 'res-5',
      title: 'Object-Oriented Design & SOLID Check',
      category: 'Object-Oriented Programming',
      topic: 'SOLID & Interface Segregation',
      difficulty: 'Beginner',
      percentage: 90,
      correctCount: 9,
      totalQuestions: 10,
      gradedAt: '2026-12-04T12:00:00Z',
    },
  ],
  codingSubmissions: [
    {
      id: 'sub-1',
      title: 'Subarray Sum Equals K',
      category: 'Data Structures and Algorithms',
      topic: 'Prefix Sums & Hashing',
      language: 'python',
      difficulty: 'Intermediate',
      passedCases: 5,
      totalCases: 5,
      accuracyPct: 100,
      mode: 'judge0_isolated',
      submittedAt: '2026-12-06T12:00:00Z',
    },
    {
      id: 'sub-2',
      title: 'Fix Lower-Bound Binary Search',
      category: 'Debugging',
      topic: 'Binary Search Edge Cases',
      language: 'cpp',
      difficulty: 'Advanced',
      passedCases: 3,
      totalCases: 4,
      accuracyPct: 75,
      mode: 'judge0_isolated',
      submittedAt: '2026-12-07T09:00:00Z',
    },
  ],
  projects: [
    {
      id: 'proj-gh-1',
      title: 'EdgeCache KV',
      summary: 'Distributed TypeScript & Redis caching proxy with automated tests and CI pipeline',
      techStack: ['TypeScript', 'Node.js', 'Redis', 'Docker'],
      repoUrl: 'https://github.com/demo/edgecache-kv',
      verificationStatus: 'verified',
      analysis: {
        languages: [
          { name: 'TypeScript', percentage: 82 },
          { name: 'Dockerfile', percentage: 18 },
        ],
        hasTestsDirectory: true,
        hasCiWorkflow: true,
        hasDockerConfig: true,
        complexityLevel: 'Substantial',
        analyzedAt: '2026-12-07T10:00:00Z',
      },
    },
  ],
  certificates: [
    {
      id: 'cert-1',
      title: 'Operating Systems & Concurrency Lab',
      issuer: 'NPTEL',
      sourcePlatform: 'nptel',
      verificationStatus: 'manually_submitted',
      issuedOn: '2026-10-15',
      createdAt: '2026-10-16T00:00:00Z',
    },
  ],
  internships: [
    {
      id: 'int-1',
      companyName: 'FinStack Labs',
      roleTitle: 'Backend API Intern',
      highlights: 'Built Node.js REST endpoints and PostgreSQL indexing migrations',
      startDate: '2026-05-01',
      endDate: '2026-07-15',
      verifiedByOfficer: true,
    },
  ],
  platforms: [
    {
      platform: 'codeforces',
      username: 'demo_cf',
      connectionStatus: 'connected',
      verificationStatus: 'verified',
      lastSyncedAt: '2026-12-06T12:00:00Z',
      metrics: { rating: 1480, rank: 'specialist' },
    },
    {
      platform: 'github',
      username: 'demo_gh',
      connectionStatus: 'connected',
      verificationStatus: 'verified',
      lastSyncedAt: '2026-12-07T12:00:00Z',
      metrics: { topLanguages: [{ language: 'TypeScript', repoCount: 7 }] },
    },
  ],
  studySessions: [
    { id: 'st-1', date: '2026-12-08', topic: 'Dynamic Programming Transitions', category: 'DSA & Algorithms', minutes: 120, source: 'extension', platform: 'leetcode' },
    { id: 'st-2', date: '2026-12-07', topic: 'Knapsack Dynamic Programming', category: 'DSA & Algorithms', minutes: 90, source: 'manual', platform: 'manual' },
    { id: 'st-3', date: '2026-12-06', topic: 'PostgreSQL Query Indexing', category: 'Databases & Cloud', minutes: 60, source: 'extension', platform: 'github' },
    { id: 'st-4', date: '2026-12-05', topic: 'HTTP & Computer Networks', category: 'CS Fundamentals', minutes: 75, source: 'extension', platform: 'nptel' },
  ],
};

export const SAMPLE_DATASET_PASSIVE_ONLY: SkillIntelligenceInput = {
  targetRole: 'Backend Engineer',
  referenceDate: '2026-12-08',
  technicalSkillsClaimed: ['Python', 'PostgreSQL', 'Redis', 'Docker', 'Operating Systems'],
  assessments: [],
  codingSubmissions: [],
  projects: [],
  certificates: [],
  internships: [],
  platforms: [],
  studySessions: [
    { id: 'passive-1', date: '2026-12-08', topic: 'Python Concurrency & FastAPI', category: 'Backend & Systems', minutes: 240, source: 'extension', platform: 'udemy' },
    { id: 'passive-2', date: '2026-12-07', topic: 'PostgreSQL Query Tuning', category: 'Databases & Cloud', minutes: 180, source: 'manual', platform: 'manual' },
  ],
};
