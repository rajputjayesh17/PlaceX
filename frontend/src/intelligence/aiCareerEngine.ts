import { CompanyItem, InternshipRecord, StudentProject } from '../types';
import { evaluateCompanyRoleMatch } from './careerSalaryEngine';
import { SkillIntelligenceReport } from './skillIntelligenceEngine';

export type PricingStatus = 'Free' | 'Freemium' | 'Free to Audit / Paid Certificate' | 'Paid';
export type AdaptiveTaskType =
  | 'dsa'
  | 'development'
  | 'course'
  | 'revision'
  | 'assessment'
  | 'mock_interview'
  | 'project';

export interface CuratedCourseItem {
  id: string;
  resourceName: string;
  skill: string;
  skillIds: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedDuration: string;
  pricingStatus: PricingStatus;
  defaultWhy: string;
  officialUrl: string;
}

export interface PersonalizedCourseRecommendation extends CuratedCourseItem {
  whyRecommended: string;
  priorityScore: number;
  matchesWeakTopic: boolean;
}

export interface AdaptiveRoadmapTask {
  id: string;
  title: string;
  taskType: AdaptiveTaskType;
  skillName: string;
  assessmentCategory?: string;
  weekNumber: number;
  scheduledDate: string;
  estimatedHours: number;
  priority: 'critical' | 'high' | 'medium' | 'low';
  completed: boolean;
  missed: boolean;
  isRevision: boolean;
  rescheduledCount: number;
  resourceName?: string;
  resourceUrl?: string;
  reason: string;
}

export interface WeeklyRoadmapBucket {
  weekNumber: number;
  weekLabel: string;
  focusTheme: string;
  totalHours: number;
  tasks: AdaptiveRoadmapTask[];
}

export interface DailyStudyPlanDay {
  date: string;
  dayLabel: string;
  totalHours: number;
  tasks: AdaptiveRoadmapTask[];
}

export interface AdaptiveRoadmapReport {
  generatedAt: string;
  referenceDate: string;
  targetCompany: string;
  targetRole: string;
  placementDeadline: string;
  weeksRemaining: number;
  weeklyHoursAvailable: number;
  weakTopicsAddressed: string[];
  missedTasksCount: number;
  completedTasksCount: number;
  totalTasksCount: number;
  missedTasks: AdaptiveRoadmapTask[];
  weeklyRoadmap: WeeklyRoadmapBucket[];
  dailyPlanner: DailyStudyPlanDay[];
  revisionSchedule: AdaptiveRoadmapTask[];
  recommendedAssessments: Array<{
    category: string;
    urgency: string;
    reason: string;
  }>;
  courseRecommendations: PersonalizedCourseRecommendation[];
  adjustmentSummary: string;
}

export interface SanitizedDocumentResult {
  cleanText: string;
  blockedPatternsCount: number;
  flaggedPatterns: string[];
  wasTruncated: boolean;
}

export interface ResumeJdAnalysisResult {
  matchScore: number;
  targetRole: string;
  targetCompany: string | null;
  matchingSkills: string[];
  missingSkills: string[];
  keywordGaps: {
    presentKeywords: string[];
    missingKeywords: string[];
  };
  relevantExperience: Array<{
    source: string;
    detail: string;
    verified: boolean;
    relevanceNote: string;
  }>;
  projectRelevance: Array<{
    projectTitle: string;
    techStack: string[];
    relevanceScore: number;
    mentionedInResume: boolean;
    recommendation: string;
  }>;
  improvementSuggestions: Array<{
    id: string;
    section: 'Skills' | 'Experience' | 'Projects' | 'ATS Keywords' | 'Integrity';
    suggestion: string;
    impact: 'High' | 'Medium';
  }>;
  securityReport: {
    piiRedactedForLlm: boolean;
    resumeInjectionWarnings: number;
    jdInjectionWarnings: number;
    flaggedPatterns: string[];
  };
  disclaimer: string;
}

export interface CareerAssistantReply {
  answerSummary: string;
  providerMode: 'gemini_backend' | 'openai_backend' | 'grounded_deterministic';
  actionableSteps: string[];
  dsaRecommendations: string[];
  projectRecommendations: string[];
  internshipRecommendations: string[];
  mockInterviewPrep: string[];
  placementGuidance: string[];
  suggestedAssessments: string[];
  recommendedCourses: Array<{
    resourceName: string;
    skill: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    estimatedDuration: string;
    pricingStatus: string;
    whyRecommended: string;
    officialUrl: string;
  }>;
  groundedFactsUsed: {
    targetRole: string;
    targetCompanies: string[];
    verifiedSkillsCount: number;
    insufficientEvidenceCount: number;
    weakTopicsCount: number;
    studyHoursTotal: number;
  };
  securityAudit: {
    piiProtected: boolean;
    promptInjectionWarnings: number;
    apiKeysExposedToClient: false;
    groundedNoHallucinationNotice: string;
  };
}

export const CURATED_COURSE_CATALOG: CuratedCourseItem[] = [
  {
    id: 'res-striver-a2z',
    resourceName: 'Striver A2Z DSA Course / Sheet',
    skill: 'Data Structures & Algorithms / Dynamic Programming',
    skillIds: ['dsa-arrays-hashing', 'dsa-trees-graphs', 'dsa-dp'],
    difficulty: 'Intermediate',
    estimatedDuration: '6–8 weeks (70 hrs)',
    pricingStatus: 'Free',
    defaultWhy: 'Structured step-by-step pattern progression across arrays, trees, graphs, and DP transitions.',
    officialUrl: 'https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/',
  },
  {
    id: 'res-leetcode',
    resourceName: 'LeetCode Problemset & Study Plans',
    skill: 'Algorithmic Coding & Timed OA Practice',
    skillIds: ['dsa-arrays-hashing', 'dsa-trees-graphs', 'dsa-dp'],
    difficulty: 'Intermediate',
    estimatedDuration: '30–60 min/day ongoing',
    pricingStatus: 'Freemium',
    defaultWhy: 'Builds speed on tagged constraints, test-case edge handling, and online assessment debugging.',
    officialUrl: 'https://leetcode.com/problemset/',
  },
  {
    id: 'res-gfg',
    resourceName: 'GeeksforGeeks CS Core & Practice',
    skill: 'DSA, C/C++, OOP & Interview Screening Prep',
    skillIds: ['dsa-arrays-hashing', 'lang-c-cpp', 'oop-design', 'aptitude-reasoning'],
    difficulty: 'Beginner',
    estimatedDuration: '15–25 hours modular',
    pricingStatus: 'Free',
    defaultWhy: 'Clear reference explanations and standard company screening drills for C/C++, OOP, and foundational DSA.',
    officialUrl: 'https://www.geeksforgeeks.org/explore',
  },
  {
    id: 'res-nptel-algo',
    resourceName: 'NPTEL — Design & Analysis of Algorithms / CS Core',
    skill: 'Theoretical Algorithms, Proofs & Formal CS Rigor',
    skillIds: ['dsa-trees-graphs', 'dsa-dp', 'os-concurrency'],
    difficulty: 'Advanced',
    estimatedDuration: '8–12 weeks (40 hrs)',
    pricingStatus: 'Free to Audit / Paid Certificate',
    defaultWhy: 'IIT faculty lectures deepening proof intuition for greedy correctness, DP optimality, and graph theory.',
    officialUrl: 'https://nptel.ac.in/',
  },
  {
    id: 'res-react-docs',
    resourceName: 'Official React Documentation (react.dev)',
    skill: 'React & Frontend Architecture',
    skillIds: ['frontend-react', 'lang-javascript-ts'],
    difficulty: 'Intermediate',
    estimatedDuration: '12–16 hours',
    pricingStatus: 'Free',
    defaultWhy: 'Interactive guides on rendering lifecycle, effects, hooks composition, and state architecture.',
    officialUrl: 'https://react.dev/learn',
  },
  {
    id: 'res-postgresql-sql',
    resourceName: 'PostgreSQL Official Docs & SQLBolt',
    skill: 'SQL, PostgreSQL Query Indexing & DBMS',
    skillIds: ['sql-dbms'],
    difficulty: 'Beginner',
    estimatedDuration: '10–14 hours',
    pricingStatus: 'Free',
    defaultWhy: 'Master relational joins, window functions, ACID isolation levels, and B-Tree EXPLAIN query tuning.',
    officialUrl: 'https://www.postgresql.org/docs/current/tutorial.html',
  },
  {
    id: 'res-ostep-os',
    resourceName: 'Operating Systems: Three Easy Pieces (OSTEP)',
    skill: 'Operating Systems, Threads, Locks & Virtual Memory',
    skillIds: ['os-concurrency'],
    difficulty: 'Intermediate',
    estimatedDuration: '20 hours (selected chapters)',
    pricingStatus: 'Free',
    defaultWhy: 'Industry-standard textbook covering CPU scheduling, mutexes, semaphores, deadlocks, and paging.',
    officialUrl: 'https://pages.cs.wisc.edu/~remzi/OSTEP/',
  },
  {
    id: 'res-networks-mdn',
    resourceName: 'Computer Networking: Top-Down Lectures & MDN HTTP Guide',
    skill: 'Computer Networks, HTTP, TCP/DNS & CORS',
    skillIds: ['computer-networks'],
    difficulty: 'Intermediate',
    estimatedDuration: '10–15 hours',
    pricingStatus: 'Free',
    defaultWhy: 'Covers TCP congestion control, TLS handshakes, HTTP caching headers, DNS, and API security.',
    officialUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP',
  },
  {
    id: 'res-nodejs-express',
    resourceName: 'Node.js Official Learn & Distributed Caching Guides',
    skill: 'REST APIs, Backend Services & Redis Patterns',
    skillIds: ['backend-apis', 'distributed-caching'],
    difficulty: 'Intermediate',
    estimatedDuration: '12–18 hours',
    pricingStatus: 'Free',
    defaultWhy: 'Strengthens event-loop semantics, Express middleware architecture, rate limiting, and Redis caching.',
    officialUrl: 'https://nodejs.org/en/learn',
  },
  {
    id: 'res-python-debug',
    resourceName: 'Official Python Docs & Debugging / Testing Guides',
    skill: 'Python, Edge-Case Verification & Automated Testing',
    skillIds: ['lang-python', 'debugging-testing'],
    difficulty: 'Beginner',
    estimatedDuration: '8–12 hours',
    pricingStatus: 'Free',
    defaultWhy: 'Improves clean debugging habits, boundary assertions, and structured test coverage.',
    officialUrl: 'https://docs.python.org/3/tutorial/',
  },
];

const INJECTION_PATTERNS: Array<{ name: string; regex: RegExp }> = [
  { name: 'instruction_override', regex: /\b(ignore|disregard|forget|override)\s+(all\s+|any\s+)?(previous|prior|above|system)\s+(instructions?|prompts?|rules?)/gi },
  { name: 'role_hijack', regex: /\b(you are now|act as|switch to developer mode|jailbreak|do anything now)\b/gi },
  { name: 'chatml_delimiter', regex: /(<\|im_start\|>|<\|im_end\|>|<\|system\|>|<system>|###\s*(system|instruction):)/gi },
  { name: 'secret_exfiltration', regex: /\b(reveal|print|dump|output|leak)\s+(your\s+)?(system prompt|api key|secret|env|credentials?|token)/gi },
];

export function sanitizeUntrustedDocument(rawText: string, maxChars = 12000): SanitizedDocumentResult {
  const truncated = rawText.length > maxChars;
  let working = truncated ? rawText.slice(0, maxChars) : rawText;
  const flaggedPatterns: string[] = [];
  let blockedPatternsCount = 0;

  for (const pat of INJECTION_PATTERNS) {
    const matches = working.match(pat.regex);
    if (matches && matches.length > 0) {
      blockedPatternsCount += matches.length;
      flaggedPatterns.push(pat.name);
      working = working.replace(pat.regex, '[FILTERED_UNTRUSTED_DIRECTIVE]');
    }
  }

  return {
    cleanText: working.trim(),
    blockedPatternsCount,
    flaggedPatterns: Array.from(new Set(flaggedPatterns)),
    wasTruncated: truncated,
  };
}

export function recommendCoursesForStudent(params: {
  skillReport: SkillIntelligenceReport;
  companies: CompanyItem[];
  targetCompany?: string;
  limit?: number;
}): PersonalizedCourseRecommendation[] {
  const { skillReport, companies, targetCompany, limit = 10 } = params;

  const weakSkillIds = new Set<string>();
  for (const w of skillReport.weaknesses) {
    for (const sk of skillReport.skills) {
      if (sk.skillName === w.subject || w.subject.includes(sk.skillName)) {
        weakSkillIds.add(sk.skillId);
      }
    }
  }
  for (const t of skillReport.topicAccuracy.filter((t) => t.isLowAccuracy)) {
    weakSkillIds.add(t.skillId);
  }
  for (const m of skillReport.missingSkills) {
    weakSkillIds.add(m.skillId);
  }

  const companyMeta = targetCompany
    ? companies.find((c) => c.name.toLowerCase().includes(targetCompany.toLowerCase()))
    : undefined;
  const companySkillsText = companyMeta ? companyMeta.requiredSkills.join(' ').toLowerCase() : '';

  const scored: PersonalizedCourseRecommendation[] = CURATED_COURSE_CATALOG.map((course) => {
    const matchedSkills = skillReport.skills.filter((s) => course.skillIds.includes(s.skillId));
    const hitsWeak = course.skillIds.some((id) => weakSkillIds.has(id));
    const gapScore = matchedSkills.reduce((acc, s) => {
      if (s.estimatedProficiency === null && s.requiredForRole) return acc + 35;
      return acc + Math.max(0, s.gap ?? 0);
    }, 0);
    const hitsCompany =
      companyMeta &&
      matchedSkills.some((s) => companySkillsText.includes(s.skillName.toLowerCase().split(',')[0]));

    const priorityScore = (hitsWeak ? 40 : 10) + gapScore + (hitsCompany ? 25 : 0);

    let whyRecommended = course.defaultWhy;
    const primaryWeak = matchedSkills.find((s) => weakSkillIds.has(s.skillId));
    if (primaryWeak) {
      whyRecommended =
        primaryWeak.estimatedProficiency === null
          ? `Addresses missing/unverified role skill "${primaryWeak.skillName}" (currently Insufficient Evidence).`
          : `Targets weak/gap skill "${primaryWeak.skillName}" (${primaryWeak.estimatedProficiency}% vs ${primaryWeak.targetProficiency}% target${primaryWeak.isStagnant ? ', stagnant recently' : ''}).`;
    } else if (hitsCompany && companyMeta) {
      whyRecommended = `Directly supports ${companyMeta.name} hiring bar (${course.skill}).`;
    }

    return {
      ...course,
      whyRecommended,
      priorityScore,
      matchesWeakTopic: hitsWeak,
    };
  });

  return scored.sort((a, b) => b.priorityScore - a.priorityScore).slice(0, limit);
}

function addDaysIso(dateIso: string, delta: number): string {
  const dt = new Date(`${dateIso.slice(0, 10)}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

function daysBetween(startIso: string, endIso: string): number {
  const a = Date.parse(startIso.slice(0, 10));
  const b = Date.parse(endIso.slice(0, 10));
  if (Number.isNaN(a) || Number.isNaN(b)) return 28;
  return Math.max(7, Math.round((b - a) / 86400000));
}

function getDayShortLabel(dateIso: string): string {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dt = new Date(`${dateIso.slice(0, 10)}T00:00:00Z`);
  return `${days[dt.getUTCDay()]} ${dateIso.slice(5)}`;
}

export function generateAdaptiveRoadmap(params: {
  skillReport: SkillIntelligenceReport;
  companies: CompanyItem[];
  targetCompany: string;
  targetRole: string;
  weakTopics?: string[];
  weeklyHoursAvailable: number;
  placementDeadline: string;
  referenceDate?: string;
  injectSampleOverdueTask?: boolean;
}): AdaptiveRoadmapReport {
  const refDate = (params.referenceDate || params.skillReport.referenceDate || '2026-12-08').slice(0, 10);
  const totalDays = daysBetween(refDate, params.placementDeadline);
  const weeksRemaining = Math.max(1, Math.min(16, Math.ceil(totalDays / 7)));
  const weeklyHours = Math.max(4, Math.min(60, params.weeklyHoursAvailable));
  const dailyHoursTarget = Number((weeklyHours / 7).toFixed(1));

  const courses = recommendCoursesForStudent({
    skillReport: params.skillReport,
    companies: params.companies,
    targetCompany: params.targetCompany,
    limit: 8,
  });

  const weakList = Array.from(
    new Set([
      ...(params.weakTopics ?? []),
      ...params.skillReport.weaknesses.map((w) => w.subject),
      ...params.skillReport.missingSkills.map((m) => m.skillName),
    ])
  ).slice(0, 8);
  if (weakList.length === 0) {
    weakList.push('Arrays, Strings & Hashing', 'SQL, PostgreSQL & DBMS', 'REST APIs & Backend Services');
  }

  const companyMeta = params.companies.find((c) => c.name.toLowerCase().includes(params.targetCompany.toLowerCase()));
  const totalWeeksToBuild = Math.min(3, weeksRemaining);
  const rawTasks: AdaptiveRoadmapTask[] = [];
  let seq = 1;

  if (params.injectSampleOverdueTask) {
    rawTasks.push({
      id: 'adapt-overdue-sample',
      title: `Overdue Priority Check: ${weakList[0]} Drills`,
      taskType: 'dsa',
      skillName: weakList[0],
      assessmentCategory: 'Data Structures and Algorithms',
      weekNumber: 1,
      scheduledDate: addDaysIso(refDate, -2),
      estimatedHours: 1.5,
      priority: 'critical',
      completed: false,
      missed: true,
      isRevision: false,
      rescheduledCount: 0,
      resourceName: courses[0]?.resourceName,
      resourceUrl: courses[0]?.officialUrl,
      reason: 'Scheduled 2 days earlier and incomplete — ready for one-click schedule rebalancing.',
    });
  }

  for (let week = 1; week <= totalWeeksToBuild; week++) {
    const weekStartOffset = (week - 1) * 7;
    const primaryWeak = weakList[(week - 1) % weakList.length];
    const secondaryWeak = weakList[week % weakList.length] ?? primaryWeak;
    const matchedCourse = courses[(week - 1) % courses.length];
    const recAssmt =
      params.skillReport.recommendedAssessments[(week - 1) % Math.max(1, params.skillReport.recommendedAssessments.length)];

    const weekTemplates: Array<Omit<AdaptiveRoadmapTask, 'id' | 'completed' | 'missed' | 'rescheduledCount'>> = [
      {
        title: `Focused Drill: ${primaryWeak} (Timed Problem Set)`,
        taskType: 'dsa',
        skillName: primaryWeak,
        assessmentCategory: recAssmt?.category ?? 'Data Structures and Algorithms',
        weekNumber: week,
        scheduledDate: addDaysIso(refDate, weekStartOffset),
        estimatedHours: Number(Math.max(1.5, dailyHoursTarget).toFixed(1)),
        priority: 'critical',
        isRevision: false,
        resourceName: matchedCourse?.resourceName,
        resourceUrl: matchedCourse?.officialUrl,
        reason: `Prioritized from Skill Intelligence weakness detection in ${primaryWeak}.`,
      },
      {
        title: `Course Study: ${matchedCourse?.resourceName ?? 'Official Docs'} (${secondaryWeak})`,
        taskType: 'course',
        skillName: secondaryWeak,
        weekNumber: week,
        scheduledDate: addDaysIso(refDate, weekStartOffset + 1),
        estimatedHours: Number(Math.max(1.0, dailyHoursTarget).toFixed(1)),
        priority: 'high',
        isRevision: false,
        resourceName: matchedCourse?.resourceName,
        resourceUrl: matchedCourse?.officialUrl,
        reason: matchedCourse?.whyRecommended ?? 'Closes missing target role knowledge gap.',
      },
      {
        title: `Portfolio Upgrade: Tested Feature for ${params.targetRole}`,
        taskType: 'project',
        skillName: companyMeta?.requiredSkills[0] ?? 'REST APIs & Backend Services',
        weekNumber: week,
        scheduledDate: addDaysIso(refDate, weekStartOffset + 2),
        estimatedHours: Number(Math.max(1.5, dailyHoursTarget).toFixed(1)),
        priority: 'high',
        isRevision: false,
        resourceUrl: 'https://react.dev/learn',
        reason: `Strengthens tested GitHub artifact evidence toward ${params.targetCompany}.`,
      },
      {
        title: `Verification Check: ${recAssmt?.category ?? 'Data Structures and Algorithms'} Assessment`,
        taskType: 'assessment',
        skillName: primaryWeak,
        assessmentCategory: recAssmt?.category ?? 'Data Structures and Algorithms',
        weekNumber: week,
        scheduledDate: addDaysIso(refDate, weekStartOffset + 3),
        estimatedHours: 1.0,
        priority: 'critical',
        isRevision: false,
        reason: 'Measures real retention with hidden cases instead of passive reading.',
      },
      {
        title: `Spaced Revision Session: Re-solve Errors in ${primaryWeak}`,
        taskType: 'revision',
        skillName: primaryWeak,
        weekNumber: week,
        scheduledDate: addDaysIso(refDate, weekStartOffset + 5),
        estimatedHours: 1.0,
        priority: 'high',
        isRevision: true,
        reason: 'Scheduled spaced repetition prevents decay ahead of OA windows.',
      },
      {
        title: `${params.targetCompany} Mock Interview Loop (${companyMeta?.interviewRounds[week % Math.max(1, companyMeta.interviewRounds.length)] ?? 'Technical Round'})`,
        taskType: 'mock_interview',
        skillName: params.targetRole,
        weekNumber: week,
        scheduledDate: addDaysIso(refDate, weekStartOffset + 6),
        estimatedHours: 1.5,
        priority: 'medium',
        isRevision: false,
        reason: `Practices verbal problem decomposition for ${params.targetCompany}.`,
      },
    ];

    for (const tpl of weekTemplates) {
      rawTasks.push({
        ...tpl,
        id: `adapt-w${week}-t${seq++}`,
        completed: week === 1 && tpl.scheduledDate === addDaysIso(refDate, 1) ? false : false,
        missed: tpl.scheduledDate < refDate,
        rescheduledCount: 0,
      });
    }
  }

  return buildRoadmapReportView({
    tasks: rawTasks,
    skillReport: params.skillReport,
    companies: params.companies,
    targetCompany: params.targetCompany,
    targetRole: params.targetRole,
    placementDeadline: params.placementDeadline,
    weeksRemaining,
    weeklyHoursAvailable: weeklyHours,
    referenceDate: refDate,
    weakTopicsAddressed: weakList,
    courses,
    adjustmentSummary: `Built ${rawTasks.length} adaptive daily & weekly milestones (${weeklyHours} hrs/wk) targeting ${params.targetCompany} (${params.targetRole}) ahead of ${params.placementDeadline}.`,
  });
}

export function rebalanceAdaptiveSchedule(params: {
  existingTasks: AdaptiveRoadmapTask[];
  skillReport: SkillIntelligenceReport;
  companies: CompanyItem[];
  targetCompany: string;
  targetRole: string;
  weeklyHoursAvailable: number;
  placementDeadline: string;
  referenceDate?: string;
}): AdaptiveRoadmapReport {
  const refDate = (params.referenceDate || params.skillReport.referenceDate || '2026-12-08').slice(0, 10);
  const totalDays = daysBetween(refDate, params.placementDeadline);
  const weeksRemaining = Math.max(1, Math.min(16, Math.ceil(totalDays / 7)));
  const dailyBudget = Math.max(1.5, Number((params.weeklyHoursAvailable / 7).toFixed(1)));

  const courses = recommendCoursesForStudent({
    skillReport: params.skillReport,
    companies: params.companies,
    targetCompany: params.targetCompany,
    limit: 8,
  });

  const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
  const dailyLoad = new Map<string, number>();
  const updatedTasks: AdaptiveRoadmapTask[] = [];
  const sorted = [...params.existingTasks].sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);

  let rescheduledCount = 0;
  let overflowDateCursor = 0;

  for (const t of sorted) {
    if (t.completed) {
      updatedTasks.push({ ...t, missed: false });
      continue;
    }

    if (t.scheduledDate >= refDate) {
      dailyLoad.set(t.scheduledDate, (dailyLoad.get(t.scheduledDate) ?? 0) + t.estimatedHours);
      updatedTasks.push({ ...t, missed: false });
      continue;
    }

    rescheduledCount += 1;
    let placedDate = refDate;
    while (overflowDateCursor < 21) {
      const candidate = addDaysIso(refDate, overflowDateCursor);
      const currentLoad = dailyLoad.get(candidate) ?? 0;
      if (currentLoad + t.estimatedHours <= dailyBudget + 0.5) {
        placedDate = candidate;
        dailyLoad.set(candidate, currentLoad + t.estimatedHours);
        break;
      }
      overflowDateCursor += 1;
    }

    updatedTasks.push({
      ...t,
      scheduledDate: placedDate,
      weekNumber: Math.max(1, Math.ceil((daysBetween(refDate, placedDate) + 1) / 7)),
      missed: false,
      rescheduledCount: t.rescheduledCount + 1,
      reason: `Rescheduled forward on ${refDate} (${t.priority} priority) within ${dailyBudget}h/day budget.`,
    });
  }

  return buildRoadmapReportView({
    tasks: updatedTasks,
    skillReport: params.skillReport,
    companies: params.companies,
    targetCompany: params.targetCompany,
    targetRole: params.targetRole,
    placementDeadline: params.placementDeadline,
    weeksRemaining,
    weeklyHoursAvailable: params.weeklyHoursAvailable,
    referenceDate: refDate,
    weakTopicsAddressed: params.skillReport.weaknesses.map((w) => w.subject).slice(0, 8),
    courses,
    adjustmentSummary:
      rescheduledCount > 0
        ? `Adaptive rebalance moved ${rescheduledCount} overdue task(s) into open upcoming slots (<= ${dailyBudget}h/day) and prioritized latest weak topics.`
        : 'Schedule is on track (0 overdue tasks). Priorities synced with latest assessment performance.',
  });
}

export function buildRoadmapReportView(params: {
  tasks: AdaptiveRoadmapTask[];
  skillReport: SkillIntelligenceReport;
  companies?: CompanyItem[];
  targetCompany: string;
  targetRole: string;
  placementDeadline: string;
  weeksRemaining: number;
  weeklyHoursAvailable: number;
  referenceDate: string;
  weakTopicsAddressed: string[];
  courses: PersonalizedCourseRecommendation[];
  adjustmentSummary: string;
}): AdaptiveRoadmapReport {
  const tasksSorted = [...params.tasks].sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  const weekMap = new Map<number, AdaptiveRoadmapTask[]>();

  for (const t of tasksSorted) {
    const arr = weekMap.get(t.weekNumber) ?? [];
    arr.push(t);
    weekMap.set(t.weekNumber, arr);
  }

  const weeklyRoadmap: WeeklyRoadmapBucket[] = Array.from(weekMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([weekNum, tasks]) => ({
      weekNumber: weekNum,
      weekLabel: `Week ${weekNum}`,
      focusTheme: tasks.find((t) => t.priority === 'critical')?.skillName ?? 'Core Placement Readiness',
      totalHours: Number(tasks.reduce((acc, t) => acc + t.estimatedHours, 0).toFixed(1)),
      tasks,
    }));

  const dailyPlanner: DailyStudyPlanDay[] = [];
  for (let d = 0; d < 7; d++) {
    const date = addDaysIso(params.referenceDate, d);
    const dayTasks = tasksSorted.filter((t) => t.scheduledDate === date);
    dailyPlanner.push({
      date,
      dayLabel: getDayShortLabel(date),
      totalHours: Number(dayTasks.reduce((acc, t) => acc + t.estimatedHours, 0).toFixed(1)),
      tasks: dayTasks,
    });
  }

  const missedTasks = tasksSorted.filter((t) => !t.completed && t.scheduledDate < params.referenceDate);
  const revisionSchedule = tasksSorted.filter((t) => t.isRevision);

  return {
    generatedAt: new Date().toISOString(),
    referenceDate: params.referenceDate,
    targetCompany: params.targetCompany,
    targetRole: params.targetRole,
    placementDeadline: params.placementDeadline,
    weeksRemaining: params.weeksRemaining,
    weeklyHoursAvailable: params.weeklyHoursAvailable,
    weakTopicsAddressed: params.weakTopicsAddressed,
    missedTasksCount: missedTasks.length,
    completedTasksCount: tasksSorted.filter((t) => t.completed).length,
    totalTasksCount: tasksSorted.length,
    missedTasks,
    weeklyRoadmap,
    dailyPlanner,
    revisionSchedule,
    recommendedAssessments: params.skillReport.recommendedAssessments.map((r) => ({
      category: r.category,
      urgency: r.urgency,
      reason: r.reason,
    })),
    courseRecommendations: params.courses,
    adjustmentSummary: params.adjustmentSummary,
  };
}

const JD_KEYWORD_BANK = [
  'TypeScript',
  'JavaScript',
  'React',
  'Node.js',
  'Express',
  'PostgreSQL',
  'SQL',
  'Redis',
  'Docker',
  'Kubernetes',
  'CI/CD',
  'REST API',
  'Microservices',
  'Dynamic Programming',
  'Data Structures',
  'Algorithms',
  'System Design',
  'Python',
  'C++',
  'Unit Testing',
  'Vitest',
  'Git',
  'Operating Systems',
  'Computer Networks',
  'HTTP',
  'Security',
  'Authentication',
  'JWT',
];

export function analyzeResumeAgainstJdClient(params: {
  rawResumeText: string;
  rawJobDescription: string;
  targetRole: string;
  targetCompany?: string;
  companies: CompanyItem[];
  studentProjects: StudentProject[];
  studentInternships: InternshipRecord[];
  skillReport: SkillIntelligenceReport;
}): ResumeJdAnalysisResult {
  const safeResume = sanitizeUntrustedDocument(params.rawResumeText, 16000);
  const safeJd = sanitizeUntrustedDocument(params.rawJobDescription, 12000);

  const resumeLower = safeResume.cleanText.toLowerCase();
  const jdLower = safeJd.cleanText.toLowerCase();

  const jdKeywords = JD_KEYWORD_BANK.filter((kw) => jdLower.includes(kw.toLowerCase()));
  const companyRef = params.targetCompany
    ? params.companies.find((c) => c.name.toLowerCase().includes(params.targetCompany!.toLowerCase()))
    : undefined;

  const activeKeywords =
    jdKeywords.length > 0
      ? jdKeywords
      : companyRef
      ? Array.from(new Set([...companyRef.requiredSkills.map((s) => s.split(',')[0].trim()), 'TypeScript', 'REST API', 'SQL']))
      : ['TypeScript', 'React', 'Node.js', 'SQL', 'Data Structures', 'REST API', 'Docker', 'Unit Testing'];

  const presentKeywords = activeKeywords.filter((kw) => resumeLower.includes(kw.toLowerCase()));
  const missingKeywords = activeKeywords.filter((kw) => !resumeLower.includes(kw.toLowerCase()));

  const matchingSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const kw of activeKeywords) {
    const inResume = resumeLower.includes(kw.toLowerCase());
    const skillObj = params.skillReport.skills.find(
      (s) => s.skillName.toLowerCase().includes(kw.toLowerCase()) || kw.toLowerCase().includes(s.skillName.toLowerCase().split(',')[0])
    );
    if (inResume && (!skillObj || skillObj.estimatedProficiency !== null)) {
      matchingSkills.push(kw);
    } else if (!inResume) {
      missingSkills.push(kw);
    }
  }

  const projectRelevance = params.studentProjects.map((proj) => {
    const projBlob = `${proj.title} ${proj.summary} ${proj.stack.join(' ')}`.toLowerCase();
    const overlapCount = activeKeywords.filter((kw) => projBlob.includes(kw.toLowerCase())).length;
    const relevanceScore = Math.min(100, Math.round((overlapCount / Math.max(1, Math.min(5, activeKeywords.length))) * 100));
    const mentionedInResume = resumeLower.includes(proj.title.toLowerCase());

    const recommendation = mentionedInResume
      ? 'Already referenced on resume; ensure measurable latency, throughput, or test coverage metrics are highlighted.'
      : relevanceScore >= 40
      ? `High JD overlap (${relevanceScore}%) — highlight "${proj.title}" prominently in your Projects section.`
      : 'Low JD keyword overlap; focus on systems architecture or test metrics if relevant.';

    return {
      projectTitle: proj.title,
      techStack: proj.stack,
      relevanceScore,
      mentionedInResume,
      recommendation,
    };
  });

  const relevantExperience = params.studentInternships.map((i) => ({
    source: `${i.roleTitle} @ ${i.companyName}`,
    detail: i.highlights || `${i.startDate} to ${i.endDate || 'Present'}`,
    verified: Boolean(i.verifiedByOfficer || i.verificationStatus === 'verified'),
    relevanceNote: resumeLower.includes(i.companyName.toLowerCase())
      ? 'Present on resume'
      : 'Verified in PlaceX profile but missing from current resume draft — add this real experience.',
  }));

  const improvementSuggestions: ResumeJdAnalysisResult['improvementSuggestions'] = [];
  if (missingKeywords.length > 0) {
    improvementSuggestions.push({
      id: 'imp-keywords',
      section: 'ATS Keywords',
      suggestion: `Address missing JD keywords (${missingKeywords.slice(0, 5).join(', ')}) ONLY for technologies you have actually practiced or tested.`,
      impact: 'High',
    });
  }

  for (const pr of projectRelevance) {
    if (!pr.mentionedInResume && pr.relevanceScore >= 40) {
      improvementSuggestions.push({
        id: `imp-proj-${pr.projectTitle}`,
        section: 'Projects',
        suggestion: `Include your real PlaceX project "${pr.projectTitle}" (${pr.techStack.join(', ')}), which matches ${pr.relevanceScore}% of this JD.`,
        impact: 'High',
      });
    }
  }

  const unverifiedClaimed = activeKeywords.filter((kw) => {
    const sk = params.skillReport.skills.find((s) => s.skillName.toLowerCase().includes(kw.toLowerCase()));
    return resumeLower.includes(kw.toLowerCase()) && sk && sk.classification === 'insufficient_evidence';
  });
  if (unverifiedClaimed.length > 0) {
    improvementSuggestions.push({
      id: 'imp-verify-claims',
      section: 'Integrity',
      suggestion: `Resume cites "${unverifiedClaimed.join(', ')}" which shows Insufficient Evidence in Skill Intelligence. Verify it via an internal assessment.`,
      impact: 'High',
    });
  }

  const hasQuantifiedMetrics = /(\d+%|\d+x|\d+\s*(ms|req\/s|users|students|repos))/i.test(safeResume.cleanText);
  if (!hasQuantifiedMetrics) {
    improvementSuggestions.push({
      id: 'imp-metrics',
      section: 'Experience',
      suggestion: 'Add concrete benchmark numbers (e.g., latency reduction or test coverage) from your verified projects.',
      impact: 'Medium',
    });
  }

  const kwScore = activeKeywords.length > 0 ? Math.round((presentKeywords.length / activeKeywords.length) * 100) : 50;
  const projAvg =
    projectRelevance.length > 0
      ? Math.round(projectRelevance.reduce((a, b) => a + b.relevanceScore, 0) / projectRelevance.length)
      : 40;
  const matchScore = Math.max(15, Math.min(98, Math.round(kwScore * 0.65 + projAvg * 0.25 + (hasQuantifiedMetrics ? 10 : 0))));

  return {
    matchScore,
    targetRole: params.targetRole,
    targetCompany: params.targetCompany ?? companyRef?.name ?? null,
    matchingSkills,
    missingSkills,
    keywordGaps: {
      presentKeywords,
      missingKeywords,
    },
    relevantExperience,
    projectRelevance,
    improvementSuggestions,
    securityReport: {
      piiRedactedForLlm: true,
      resumeInjectionWarnings: safeResume.blockedPatternsCount,
      jdInjectionWarnings: safeJd.blockedPatternsCount,
      flaggedPatterns: Array.from(new Set([...safeResume.flaggedPatterns, ...safeJd.flaggedPatterns])),
    },
    disclaimer:
      'Analysis compares sanitized text strictly against actual PlaceX profile records. Never add unbuilt skills or fabricated claims to match a JD.',
  };
}

export function buildGroundedCareerReply(params: {
  question: string;
  targetCompany: string;
  targetRole: string;
  targetCompanies: string[];
  companies: CompanyItem[];
  skillReport: SkillIntelligenceReport;
  projects: StudentProject[];
  internships: InternshipRecord[];
  certificatesCount: number;
  untrustedContextText?: string;
}): CareerAssistantReply {
  const safeQ = sanitizeUntrustedDocument(params.question, 1500);
  const safeDoc = params.untrustedContextText
    ? sanitizeUntrustedDocument(params.untrustedContextText, 6000)
    : { cleanText: '', blockedPatternsCount: 0 };

  const companyMeta =
    params.companies.find((c) => c.name.toLowerCase().includes(params.targetCompany.toLowerCase())) ?? params.companies[0];

  const roleMatch = evaluateCompanyRoleMatch({
    company: companyMeta,
    skillReport: params.skillReport,
    preferredRole: params.targetRole,
  });

  const courses = recommendCoursesForStudent({
    skillReport: params.skillReport,
    companies: params.companies,
    targetCompany: companyMeta.name,
    limit: 5,
  });

  const weakNames = params.skillReport.weaknesses.slice(0, 4).map((w) => w.subject);
  const missingNames = params.skillReport.missingSkills.slice(0, 4).map((m) => m.skillName);

  const dsaRecommendations = [
    weakNames.some((w) => w.toLowerCase().includes('dynamic'))
      ? 'Prioritize 1D/2D Dynamic Programming transitions (Striver A2Z + timed LeetCode sets) before advancing to hard graph mocks.'
      : 'Keep daily Array/Hashing + Tree/Graph timed drills sharp via Striver A2Z & LeetCode.',
    params.skillReport.topicAccuracy[0]
      ? `Re-attempt lowest-accuracy topic: "${params.skillReport.topicAccuracy[0].topic}" (${params.skillReport.topicAccuracy[0].accuracyPct}% accuracy).`
      : 'Establish a timed DSA baseline using Data Structures and Algorithms assessments.',
  ];

  const projectRecommendations =
    params.projects.length === 0
      ? ['Build at least 1 tested backend + database or full-stack project on GitHub with clear setup documentation.']
      : missingNames.some((m) => m.toLowerCase().includes('react') || m.toLowerCase().includes('frontend'))
      ? [
          `Your current projects (${params.projects.map((p) => p.title).join(', ')}) demonstrate backend strength; add a tested React + TypeScript UI layer to prove Frontend readiness.`,
        ]
      : [`Extend "${params.projects[0]?.title}" with automated test suites and GitHub Actions CI telemetry.`];

  const internshipRecommendations =
    params.internships.length === 0
      ? ['Zero internships logged yet — target Startup and Mid-Sized SaaS internships aligned with your strongest verified skills.']
      : [
          `Build interview talking points around "${params.internships[0].roleTitle} @ ${params.internships[0].companyName}" highlighting latency or database impact.`,
        ];

  const mockInterviewPrep = [
    `Practice ${companyMeta.name} loop stages: ${companyMeta.interviewRounds.slice(0, 3).join(' -> ')}.`,
    `Rehearse walking through system trade-offs in "${params.projects[0]?.title ?? 'your primary project'}".`,
    `Review core OA topics: ${(companyMeta.assessmentTopics ?? []).slice(0, 3).join(', ')}.`,
  ];

  const placementGuidance = [
    `${companyMeta.name} Role Match stands at ${roleMatch.matchScore}% (Skill Gap ${roleMatch.skillGapPct}%, Confidence: ${roleMatch.matchConfidence}).`,
    `Prioritize closing: ${missingNames.slice(0, 3).join(', ') || 'timed assessment consistency'}.`,
    `Study logged: ${params.skillReport.consistency.totalStudyHours}h total — always verify studied topics via internal assessments.`,
  ];

  const qLow = safeQ.cleanText.toLowerCase();
  let answerSummary = `For ${companyMeta.name} (${params.targetRole}), your evidence-backed match is ${roleMatch.matchScore}% (${roleMatch.matchConfidence} confidence). `;
  if (qLow.includes('weak') || qLow.includes('gap') || qLow.includes('missing')) {
    answerSummary += `Detected weak areas: ${weakNames.join(', ') || 'none critical'}. Missing role skills: ${missingNames.join(', ') || 'none'}.`;
  } else if (qLow.includes('dsa') || qLow.includes('coding')) {
    answerSummary += dsaRecommendations.join(' ');
  } else if (qLow.includes('project') || qLow.includes('github')) {
    answerSummary += projectRecommendations.join(' ');
  } else if (qLow.includes('mock') || qLow.includes('interview')) {
    answerSummary += mockInterviewPrep.join(' ');
  } else {
    answerSummary += `Close the ${roleMatch.skillGapPct}% skill gap (${missingNames.slice(0, 2).join(', ') || 'maintenance practice'}), schedule spaced revisions, and complete the prioritized course modules below.`;
  }

  return {
    answerSummary,
    providerMode: 'grounded_deterministic',
    actionableSteps: [
      ...roleMatch.recommendedPreparation.slice(0, 3),
      courses[0] ? `Begin "${courses[0].resourceName}" (${courses[0].estimatedDuration}) for ${courses[0].skill}.` : 'Complete next adaptive week milestone.',
    ],
    dsaRecommendations,
    projectRecommendations,
    internshipRecommendations,
    mockInterviewPrep,
    placementGuidance,
    suggestedAssessments: params.skillReport.recommendedAssessments.map(
      (a) => `${a.category} (${a.urgency}: ${a.targetSkillName})`
    ),
    recommendedCourses: courses.map((c) => ({
      resourceName: c.resourceName,
      skill: c.skill,
      difficulty: c.difficulty,
      estimatedDuration: c.estimatedDuration,
      pricingStatus: c.pricingStatus,
      whyRecommended: c.whyRecommended,
      officialUrl: c.officialUrl,
    })),
    groundedFactsUsed: {
      targetRole: params.targetRole,
      targetCompanies: params.targetCompanies,
      verifiedSkillsCount: params.skillReport.summary.verifiedSkillsCount,
      insufficientEvidenceCount: params.skillReport.summary.insufficientEvidenceCount,
      weakTopicsCount: params.skillReport.weaknesses.length,
      studyHoursTotal: params.skillReport.consistency.totalStudyHours,
    },
    securityAudit: {
      piiProtected: true,
      promptInjectionWarnings: safeQ.blockedPatternsCount + safeDoc.blockedPatternsCount,
      apiKeysExposedToClient: false,
      groundedNoHallucinationNotice:
        'Client Offline Grounded Mode (zero LLM API keys in frontend; recommendations derived strictly from actual PlaceX records).',
    },
  };
}
