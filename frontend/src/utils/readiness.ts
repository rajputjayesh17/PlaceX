import {
  AssessmentItem,
  CompanyItem,
  NextActionItem,
  ResumeVersion,
  RoadmapPhase,
  SkillCategory,
  SkillItem,
  StudentProfile,
  StudySession,
  TargetRole,
} from '../types';

export interface ReadinessBreakdown {
  overallScore: number;
  skillsScore: number;
  assessmentsScore: number;
  roadmapScore: number;
  consistencyScore: number;
  resumeProfileScore: number;
  label: 'Interview Ready' | 'Strong Momentum' | 'Developing' | 'Early Stage';
}

const ROLE_WEIGHTS: Record<TargetRole, Record<SkillCategory, number>> = {
  'Full-Stack Engineer': {
    'DSA & Algorithms': 1.1,
    'Backend & Systems': 1.1,
    Frontend: 1.2,
    'Databases & Cloud': 1.0,
    'CS Fundamentals': 0.9,
  },
  'Backend Engineer': {
    'DSA & Algorithms': 1.15,
    'Backend & Systems': 1.3,
    Frontend: 0.65,
    'Databases & Cloud': 1.25,
    'CS Fundamentals': 1.1,
  },
  'SDE-1 (Product)': {
    'DSA & Algorithms': 1.35,
    'Backend & Systems': 1.0,
    Frontend: 0.85,
    'Databases & Cloud': 0.95,
    'CS Fundamentals': 1.15,
  },
  'Data & ML Engineer': {
    'DSA & Algorithms': 1.1,
    'Backend & Systems': 0.95,
    Frontend: 0.6,
    'Databases & Cloud': 1.3,
    'CS Fundamentals': 1.1,
  },
};

export function computeReadiness(params: {
  profile: StudentProfile;
  skills: SkillItem[];
  assessments: AssessmentItem[];
  roadmap: RoadmapPhase[];
  sessions: StudySession[];
  actions: NextActionItem[];
  resumes: ResumeVersion[];
}): ReadinessBreakdown {
  const { profile, skills, assessments, roadmap, sessions, actions, resumes } = params;
  const weights = ROLE_WEIGHTS[profile.targetRole];

  let weightedSkillSum = 0;
  let weightTotal = 0;
  for (const sk of skills) {
    const w = weights[sk.category] ?? 1;
    const ratio = Math.min(100, Math.round((sk.currentLevel / Math.max(1, sk.targetLevel)) * 100));
    weightedSkillSum += ratio * w;
    weightTotal += w;
  }
  const skillsScore = weightTotal > 0 ? Math.round(weightedSkillSum / weightTotal) : 0;

  const completedAssessments = assessments.filter((a) => a.status === 'completed' && typeof a.score === 'number');
  const assessmentsScore =
    completedAssessments.length > 0
      ? Math.round(completedAssessments.reduce((acc, a) => acc + (a.score ?? 0), 0) / completedAssessments.length)
      : 60;

  const allTasks = roadmap.flatMap((p) => p.tasks);
  const completedTasks = allTasks.filter((t) => t.completed).length;
  const roadmapScore = allTasks.length > 0 ? Math.round((completedTasks / allTasks.length) * 100) : 0;

  const recentMinutes = sessions.slice(0, 7).reduce((sum, s) => sum + s.minutes, 0);
  const consistencyScore = Math.min(100, Math.round((recentMinutes / (10 * 60)) * 100));

  const hasProjects = profile.projects.length >= 2 ? 40 : profile.projects.length * 20;
  const hasLinks = [profile.githubUrl, profile.linkedinUrl].filter(Boolean).length * 15;
  const resumeBonus = resumes.length > 0 ? 30 : 0;
  const resumeProfileScore = Math.min(100, hasProjects + hasLinks + resumeBonus);

  const actionBoost = actions.filter((a) => a.completed).length * 1;
  const rawScore = Math.round(
    skillsScore * 0.36 +
      assessmentsScore * 0.24 +
      roadmapScore * 0.18 +
      consistencyScore * 0.12 +
      resumeProfileScore * 0.1 +
      actionBoost
  );
  const overallScore = Math.max(0, Math.min(100, rawScore));

  let label: ReadinessBreakdown['label'] = 'Early Stage';
  if (overallScore >= 85) label = 'Interview Ready';
  else if (overallScore >= 72) label = 'Strong Momentum';
  else if (overallScore >= 55) label = 'Developing';

  return {
    overallScore,
    skillsScore,
    assessmentsScore,
    roadmapScore,
    consistencyScore,
    resumeProfileScore,
    label,
  };
}

export function computeCompanyFit(company: CompanyItem, skills: SkillItem[], targetRole: TargetRole): number {
  const skillMap = new Map(skills.map((s) => [s.name, s]));
  let total = 0;
  let count = 0;
  for (const req of company.requiredSkills) {
    const matched = skillMap.get(req);
    if (matched) {
      total += Math.min(100, (matched.currentLevel / Math.max(1, matched.targetLevel)) * 100);
    } else {
      total += 68;
    }
    count += 1;
  }
  const baseFit = count > 0 ? total / count : 70;
  const roleBonus = company.roles.includes(targetRole) ? 4 : -4;
  return Math.max(40, Math.min(99, Math.round(baseFit + roleBonus)));
}

export interface ResumeAnalysisResult {
  score: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  checks: {
    id: string;
    label: string;
    passed: boolean;
    detail: string;
  }[];
  suggestions: {
    id: string;
    title: string;
    before: string;
    after: string;
    impact: string;
  }[];
}

const TARGET_JD_KEYWORDS: Record<string, string[]> = {
  'Full-Stack Engineer': [
    'TypeScript',
    'React',
    'Node.js',
    'PostgreSQL',
    'REST',
    'Redis',
    'Docker',
    'Testing',
    'CI/CD',
    'Authentication',
  ],
  'Backend Engineer': [
    'Node.js',
    'PostgreSQL',
    'Redis',
    'Idempotency',
    'Indexing',
    'Docker',
    'REST',
    'Rate Limiting',
    'Monitoring',
    'Concurrency',
  ],
  'SDE-1 (Product)': [
    'Data Structures',
    'Algorithms',
    'TypeScript',
    'System Design',
    'PostgreSQL',
    'React',
    'Latency',
    'Scale',
    'Git',
    'Testing',
  ],
  'Data & ML Engineer': [
    'Python',
    'SQL',
    'PostgreSQL',
    'ETL',
    'Docker',
    'Benchmark',
    'API',
    'Feature',
    'Metrics',
    'Automation',
  ],
};

export function analyzeResumeText(rawText: string, jdRole: TargetRole): ResumeAnalysisResult {
  const lower = rawText.toLowerCase();
  const keywords = TARGET_JD_KEYWORDS[jdRole] ?? TARGET_JD_KEYWORDS['Full-Stack Engineer'];
  const matchedKeywords = keywords.filter((kw) => lower.includes(kw.toLowerCase()));
  const missingKeywords = keywords.filter((kw) => !lower.includes(kw.toLowerCase()));

  const hasMetrics = /\d+%|\d+x|\d+\+|\d+\s?(ms|req\/s|users|records)/i.test(rawText);
  const hasActionVerbs = /(built|developed|reduced|automated|designed|architected|implemented|improved)/i.test(rawText);
  const wordCount = rawText.trim().split(/\s+/).filter(Boolean).length;
  const reasonableLength = wordCount >= 60 && wordCount <= 550;
  const hasSections = /(projects|experience)/i.test(rawText) && /(skills)/i.test(rawText);

  const checks = [
    {
      id: 'chk-metrics',
      label: 'Quantified engineering impact',
      passed: hasMetrics,
      detail: hasMetrics ? 'Contains measurable latency, scale, or efficiency metrics.' : 'Add numbers (e.g., % latency reduction, throughput, user count).',
    },
    {
      id: 'chk-verbs',
      label: 'Strong technical action verbs',
      passed: hasActionVerbs,
      detail: hasActionVerbs ? 'Uses active engineering ownership verbs.' : 'Replace passive phrasing ("Worked on") with Built, Designed, or Reduced.',
    },
    {
      id: 'chk-sections',
      label: 'Clear ATS section structure',
      passed: hasSections,
      detail: hasSections ? 'Detected Skills and Projects/Experience headings.' : 'Include explicit Skills and Projects/Experience headings.',
    },
    {
      id: 'chk-length',
      label: 'Concise 1-page density',
      passed: reasonableLength,
      detail: reasonableLength ? `${wordCount} words detected — clean 1-page readability.` : `${wordCount} words detected — aim for 120–450 high-signal words.`,
    },
  ];

  const keywordScore = Math.round((matchedKeywords.length / keywords.length) * 55);
  const checkScore = checks.filter((c) => c.passed).length * 11;
  const score = Math.min(99, Math.max(25, keywordScore + checkScore));

  const suggestions = [
    {
      id: 'sug-1',
      title: 'Quantify caching throughput & tail latency',
      before: 'Worked on caching layer using Node.js and Redis with Docker compose setup.',
      after: 'Architected a Node.js + Redis write-through caching proxy in Docker, cutting p95 read latency by 42% at 1,800 req/s.',
      impact: '+6 ATS impact',
    },
    {
      id: 'sug-2',
      title: 'Highlight automated testing & CI/CD reliability',
      before: 'Created REST endpoints to shorten links and track click counts in PostgreSQL.',
      after: 'Implemented idempotent REST endpoints with PostgreSQL indexing, automated integration testing, and GitHub Actions CI/CD.',
      impact: '+5 keyword fit',
    },
    {
      id: 'sug-3',
      title: 'Add authentication & database security keywords',
      before: 'Built role-based academic attendance and lab evaluation workflows.',
      after: 'Engineered JWT authentication and PostgreSQL Row-Level Security workflows with automated rubric exports.',
      impact: '+4 role match',
    },
  ];

  return {
    score,
    matchedKeywords,
    missingKeywords,
    checks,
    suggestions,
  };
}
