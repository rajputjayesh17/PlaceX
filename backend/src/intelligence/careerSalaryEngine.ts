import { ConfidenceLevel, SkillAnalysisRecord, SkillIntelligenceReport } from './skillIntelligenceEngine.js';

export type CompanyCategory =
  | 'Premium Product Companies'
  | 'Product-Based Companies'
  | 'Mid-Sized Technology Companies'
  | 'IT Services Companies'
  | 'Consulting Companies'
  | 'Startups';

export type SalaryVerificationStatus = 'verified' | 'student_reported' | 'sample_reference';

export interface FresherEligibilitySpec {
  eligibleDegrees: string[];
  minCgpa: number;
  activeBacklogsAllowed: boolean;
  graduationBatches: number[];
  notes: string;
}

export interface CompanyCatalogItem {
  id: string;
  name: string;
  slug: string;
  category: CompanyCategory;
  tier: string;
  industry: string;
  roles: string[];
  locations: string[];
  primaryLocation: string;
  fresherEligibility: FresherEligibilitySpec;
  requiredSkills: string[];
  assessmentTopics: string[];
  interviewRounds: string[];
  hiringStatus: 'Actively Hiring' | 'Upcoming Drive' | 'Off-Campus Open';
  difficulty: 'Moderate' | 'High' | 'Very High';
  ctcRangeLabel: string;
  fixedPaySharePct: number;
  hiringNotes: string;
  overview: string;
  applicationUrl: string;
}

export interface SalaryRecordSpec {
  id: string;
  companyName: string | null;
  companyCategory?: CompanyCategory;
  role: string;
  location: string;
  experienceBand: 'Campus Fresher' | '0-1 Years' | '1-3 Years';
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
  compensationType: 'CTC (Fixed + Variable + Equity)' | 'Fixed + Performance Bonus' | 'Fixed Cash Offer';
  verificationStatus: SalaryVerificationStatus;
  sampleSize: number;
}

export interface CompanyRoleMatchResult {
  company: CompanyCatalogItem;
  targetRoleMatched: string;
  matchScore: number;
  skillGapPct: number;
  assessmentReadinessPct: number;
  cgpaEligible: boolean | null;
  matchConfidence: ConfidenceLevel;
  confidenceReason: string;
  matchingSkills: Array<{
    skillName: string;
    proficiency: number | null;
    target: number;
    classification: SkillAnalysisRecord['classification'];
  }>;
  missingSkills: Array<{
    skillName: string;
    current: number | null;
    target: number;
    reason: string;
  }>;
  recommendedPreparation: string[];
}

export interface CompensationFactorSnapshot {
  dsaScore: number | null;
  devScore: number | null;
  verifiedProjectsCount: number;
  totalProjectsCount: number;
  verifiedInternshipsCount: number;
  totalInternshipsCount: number;
  verifiedCertificatesCount: number;
  totalCertificatesCount: number;
  assessmentScore: number | null;
  assessmentAttemptsCount: number;
  interviewReadinessPct: number;
  consistencyScore: number;
}

export interface SalaryRangeEstimate {
  ctcMinLpa: number;
  ctcMaxLpa: number;
  fixedBaseMinLpa: number;
  fixedBaseMaxLpa: number;
  variableBonusAvgLpa: number;
  estimatedMonthlyFixedGrossInr: number;
}

export interface SalaryEstimatorReport {
  targetRole: string;
  targetCity: string;
  experienceBand: 'Campus Fresher' | '0-1 Years' | '1-3 Years';
  currentRealistic: SalaryRangeEstimate;
  stretchTarget: SalaryRangeEstimate;
  longTermTarget: SalaryRangeEstimate;
  confidenceLevel: ConfidenceLevel;
  confidenceReason: string;
  matchedRecordsCount: number;
  verifiedRecordsCount: number;
  supportingEvidence: Array<{
    factor: string;
    valueLabel: string;
    verificationNote: string;
  }>;
  missingSkills: string[];
  assumptions: string[];
  disclaimer: string;
  eligibleCategories: CompanyCategory[];
}

export const COMPANY_CATEGORIES: CompanyCategory[] = [
  'Premium Product Companies',
  'Product-Based Companies',
  'Mid-Sized Technology Companies',
  'IT Services Companies',
  'Consulting Companies',
  'Startups',
];

export const COMPANY_CATALOG: CompanyCatalogItem[] = [
  {
    id: 'cmp-google',
    name: 'Google India',
    slug: 'google-india',
    category: 'Premium Product Companies',
    tier: 'Big Tech',
    industry: 'Search, Cloud & AI Infrastructure',
    roles: ['SDE-1 (Product)', 'Full-Stack Engineer', 'Backend Engineer'],
    locations: ['Bengaluru', 'Hyderabad', 'Pune'],
    primaryLocation: 'Bengaluru',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.', 'M.Tech', 'Dual Degree'],
      minCgpa: 7.5,
      activeBacklogsAllowed: false,
      graduationBatches: [2026, 2027],
      notes: 'Requires zero active backlogs and strong algorithmic problem-solving fundamentals.',
    },
    requiredSkills: ['Arrays, Strings & Hashing', 'Trees, Graphs & Traversals', 'Dynamic Programming', 'Operating Systems & Concurrency', 'Debugging & Edge-Case Verification'],
    assessmentTopics: ['Data Structures and Algorithms', 'C++', 'Python', 'Debugging'],
    interviewRounds: ['Online Coding Challenge (2 Hard DSA)', 'Technical Phone Screen', '3× DSA & Coding Loops', 'Googleyness & System Design Fundamentals'],
    hiringStatus: 'Upcoming Drive',
    difficulty: 'Very High',
    ctcRangeLabel: '28 – 45 LPA (incl. RSU)',
    fixedPaySharePct: 58,
    hiringNotes: 'High weight on optimal asymptotic complexity and edge-case testing during live coding.',
    overview: 'Global hyperscale engineering hubs hiring Software Engineering University Graduates for Search, Workspace, and Cloud teams.',
    applicationUrl: 'https://www.google.com/about/careers/applications/',
  },
  {
    id: 'cmp-microsoft',
    name: 'Microsoft India',
    slug: 'microsoft-india',
    category: 'Premium Product Companies',
    tier: 'Big Tech',
    industry: 'Cloud & Enterprise Software',
    roles: ['SDE-1 (Product)', 'Full-Stack Engineer', 'Data & ML Engineer'],
    locations: ['Hyderabad', 'Bengaluru', 'Noida'],
    primaryLocation: 'Hyderabad',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.', 'M.Tech', 'MCA'],
      minCgpa: 7.0,
      activeBacklogsAllowed: false,
      graduationBatches: [2026, 2027],
      notes: 'Focuses on clean modular code, OOP design, and CS core fundamentals alongside DSA.',
    },
    requiredSkills: ['Trees, Graphs & Traversals', 'Dynamic Programming', 'Object-Oriented Design & SOLID', 'Operating Systems & Concurrency', 'SQL, PostgreSQL & DBMS'],
    assessmentTopics: ['Data Structures and Algorithms', 'Object-Oriented Programming', 'Operating Systems', 'C++'],
    interviewRounds: ['Codility Online Assessment', 'Technical Round 1 (DSA)', 'Technical Round 2 (LLD + CS Core)', 'AA (As Appropriate) Loop'],
    hiringStatus: 'Upcoming Drive',
    difficulty: 'Very High',
    ctcRangeLabel: '26 – 42 LPA (incl. Equity)',
    fixedPaySharePct: 62,
    hiringNotes: 'Values clean OOP abstractions, memory-safe code, and structured problem decomposition.',
    overview: 'Engineering centers in Hyderabad and Bengaluru building Azure infrastructure, Copilot developer tools, and M365 services.',
    applicationUrl: 'https://careers.microsoft.com/',
  },
  {
    id: 'cmp-atlassian',
    name: 'Atlassian',
    slug: 'atlassian',
    category: 'Premium Product Companies',
    tier: 'Enterprise SaaS',
    industry: 'Collaboration & Developer Productivity SaaS',
    roles: ['Full-Stack Engineer', 'Backend Engineer', 'SDE-1 (Product)'],
    locations: ['Bengaluru', 'Remote'],
    primaryLocation: 'Bengaluru',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.', 'M.Tech'],
      minCgpa: 7.0,
      activeBacklogsAllowed: false,
      graduationBatches: [2026, 2027],
      notes: 'Known for practical data-structure code design rather than trick competitive puzzles.',
    },
    requiredSkills: ['JavaScript & TypeScript', 'React & Frontend Architecture', 'REST APIs & Backend Services', 'Trees, Graphs & Traversals', 'Debugging & Edge-Case Verification'],
    assessmentTopics: ['Data Structures and Algorithms', 'JavaScript', 'Object-Oriented Programming', 'Debugging'],
    interviewRounds: ['HackerRank OA (DSA + Implementation)', 'Code Design (Rate Limiter / Middleware)', 'System & Data Structures Round', 'Atlassian Values & Management'],
    hiringStatus: 'Upcoming Drive',
    difficulty: 'Very High',
    ctcRangeLabel: '24 – 36 LPA (incl. RSU)',
    fixedPaySharePct: 64,
    hiringNotes: 'Evaluates testability, separation of concerns, and clean production API contracts.',
    overview: 'Global SaaS leader behind Jira and Confluence with a large Bengaluru engineering hub emphasizing code design.',
    applicationUrl: 'https://www.atlassian.com/company/careers',
  },
  {
    id: 'cmp-razorpay',
    name: 'Razorpay',
    slug: 'razorpay',
    category: 'Product-Based Companies',
    tier: 'Fintech',
    industry: 'Payments Infrastructure & Fintech',
    roles: ['Backend Engineer', 'Full-Stack Engineer', 'SDE-1 (Product)'],
    locations: ['Bengaluru'],
    primaryLocation: 'Bengaluru',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.', 'M.Tech'],
      minCgpa: 7.0,
      activeBacklogsAllowed: false,
      graduationBatches: [2026, 2027],
      notes: 'Prioritizes SQL correctness, idempotent API design, and transaction safety.',
    },
    requiredSkills: ['REST APIs & Backend Services', 'SQL, PostgreSQL & DBMS', 'Distributed Caching, Queues & DevOps', 'Arrays, Strings & Hashing'],
    assessmentTopics: ['Data Structures and Algorithms', 'SQL and DBMS', 'JavaScript', 'Computer Networks'],
    interviewRounds: ['OA (DSA + SQL)', 'Machine Coding / API Implementation', 'Backend Systems & DB Internals', 'Hiring Manager'],
    hiringStatus: 'Actively Hiring',
    difficulty: 'High',
    ctcRangeLabel: '16 – 24 LPA',
    fixedPaySharePct: 76,
    hiringNotes: 'Strong alignment with internships or distributed caching / payment-style projects.',
    overview: 'India’s flagship payments infrastructure company evaluating real-world transactional reliability and machine coding.',
    applicationUrl: 'https://razorpay.com/jobs/',
  },
  {
    id: 'cmp-postman',
    name: 'Postman',
    slug: 'postman',
    category: 'Product-Based Companies',
    tier: 'High-Growth Product',
    industry: 'API Platform & Developer Tools',
    roles: ['Full-Stack Engineer', 'Backend Engineer'],
    locations: ['Bengaluru', 'Remote'],
    primaryLocation: 'Bengaluru',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.', 'MCA', 'B.Sc (CS)'],
      minCgpa: 6.5,
      activeBacklogsAllowed: false,
      graduationBatches: [2026, 2027],
      notes: 'Strong open-source / GitHub portfolio carries noticeable weight alongside HTTP/JS fluency.',
    },
    requiredSkills: ['JavaScript & TypeScript', 'React & Frontend Architecture', 'REST APIs & Backend Services', 'Computer Networks & HTTP', 'Debugging & Edge-Case Verification'],
    assessmentTopics: ['JavaScript', 'Computer Networks', 'Debugging', 'Data Structures and Algorithms'],
    interviewRounds: ['Take-Home / Live Debug Task', 'HTTP & JavaScript Architecture', 'Problem Solving', 'Hiring Manager & Product Fit'],
    hiringStatus: 'Actively Hiring',
    difficulty: 'High',
    ctcRangeLabel: '18 – 28 LPA',
    fixedPaySharePct: 74,
    hiringNotes: 'Deep knowledge of HTTP internals, CORS, caching headers, and TypeScript differentiates candidates.',
    overview: 'API collaboration platform founded in Bengaluru hiring early-career engineers passionate about developer workflows.',
    applicationUrl: 'https://www.postman.com/company/careers/',
  },
  {
    id: 'cmp-zoho',
    name: 'Zoho Corp',
    slug: 'zoho',
    category: 'Product-Based Companies',
    tier: 'Enterprise SaaS',
    industry: 'B2B Cloud Productivity Suite',
    roles: ['SDE-1 (Product)', 'Backend Engineer', 'Full-Stack Engineer'],
    locations: ['Chennai', 'Bengaluru'],
    primaryLocation: 'Chennai',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.', 'M.Tech', 'MCA'],
      minCgpa: 6.0,
      activeBacklogsAllowed: true,
      graduationBatches: [2026, 2027],
      notes: 'Evaluates strong C/C++/Java fundamentals, low-level programming, and console app design without library shortcuts.',
    },
    requiredSkills: ['C / C++ Systems Coding', 'Arrays, Strings & Hashing', 'Object-Oriented Design & SOLID', 'SQL, PostgreSQL & DBMS'],
    assessmentTopics: ['C', 'C++', 'Aptitude', 'Object-Oriented Programming', 'Data Structures and Algorithms'],
    interviewRounds: ['Aptitude + C/Syntax Tracing', 'Basic Coding (5 Problems)', 'Advanced Low-Level Design App Round', 'Technical + HR Interview'],
    hiringStatus: 'Actively Hiring',
    difficulty: 'Moderate',
    ctcRangeLabel: '7.5 – 12 LPA',
    fixedPaySharePct: 90,
    hiringNotes: 'High fixed-cash ratio with minimal deferred equity; tests strong core C/OOP coding.',
    overview: 'Bootstrapped Indian SaaS major hiring across engineering roles with thorough multi-round coding evaluations.',
    applicationUrl: 'https://www.zoho.com/careers/',
  },
  {
    id: 'cmp-freshworks',
    name: 'Freshworks',
    slug: 'freshworks',
    category: 'Mid-Sized Technology Companies',
    tier: 'Mid-Sized Tech',
    industry: 'Customer Engagement & ITSM SaaS',
    roles: ['Full-Stack Engineer', 'Backend Engineer', 'SDE-1 (Product)'],
    locations: ['Chennai', 'Bengaluru', 'Hyderabad'],
    primaryLocation: 'Chennai',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.', 'M.Tech'],
      minCgpa: 6.5,
      activeBacklogsAllowed: false,
      graduationBatches: [2026, 2027],
      notes: 'Looks for clean REST APIs, database schema modeling, and steady coding accuracy.',
    },
    requiredSkills: ['JavaScript & TypeScript', 'REST APIs & Backend Services', 'SQL, PostgreSQL & DBMS', 'Arrays, Strings & Hashing'],
    assessmentTopics: ['Data Structures and Algorithms', 'SQL and DBMS', 'JavaScript', 'Object-Oriented Programming'],
    interviewRounds: ['Online MCQ + 2 Medium Coding', 'Technical Interview 1 (DSA + SQL)', 'Technical Interview 2 (Design + Projects)', 'Hiring Manager'],
    hiringStatus: 'Actively Hiring',
    difficulty: 'Moderate',
    ctcRangeLabel: '10 – 15 LPA',
    fixedPaySharePct: 82,
    hiringNotes: 'Clean deployed full-stack projects help demonstrate practical production readiness.',
    overview: 'Global SaaS product firm building CRM and ITSM products with strong early-career mentorship in Chennai and Bengaluru.',
    applicationUrl: 'https://www.freshworks.com/company/careers/',
  },
  {
    id: 'cmp-browserstack',
    name: 'BrowserStack',
    slug: 'browserstack',
    category: 'Mid-Sized Technology Companies',
    tier: 'Mid-Sized Tech',
    industry: 'Cloud Testing & QA Infrastructure',
    roles: ['Backend Engineer', 'Full-Stack Engineer', 'Data & ML Engineer'],
    locations: ['Mumbai', 'Remote', 'Bengaluru'],
    primaryLocation: 'Mumbai',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.', 'M.Tech'],
      minCgpa: 6.8,
      activeBacklogsAllowed: false,
      graduationBatches: [2026, 2027],
      notes: 'Focuses on concurrency, networking protocols, debugging distributed workflows, and Linux/OS comfort.',
    },
    requiredSkills: ['Operating Systems & Concurrency', 'Computer Networks & HTTP', 'Debugging & Edge-Case Verification', 'Distributed Caching, Queues & DevOps'],
    assessmentTopics: ['Operating Systems', 'Computer Networks', 'Debugging', 'Python'],
    interviewRounds: ['Practical Debugging + Systems OA', 'Core Coding & OS Concurrency', 'Architecture Discussion', 'Engineering Manager'],
    hiringStatus: 'Off-Campus Open',
    difficulty: 'High',
    ctcRangeLabel: '14 – 20 LPA',
    fixedPaySharePct: 80,
    hiringNotes: 'Strong alignment for candidates with Docker/CI project telemetry and networking fundamentals.',
    overview: 'Cloud software testing platform orchestrating thousands of real devices and browsers globally.',
    applicationUrl: 'https://www.browserstack.com/careers',
  },
  {
    id: 'cmp-hasura',
    name: 'Hasura (Data Tech)',
    slug: 'hasura',
    category: 'Mid-Sized Technology Companies',
    tier: 'Mid-Sized Tech',
    industry: 'GraphQL & Data Access Infrastructure',
    roles: ['Backend Engineer', 'Data & ML Engineer'],
    locations: ['Bengaluru', 'Remote'],
    primaryLocation: 'Bengaluru',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.', 'M.Tech'],
      minCgpa: 6.5,
      activeBacklogsAllowed: false,
      graduationBatches: [2026, 2027],
      notes: 'Values database internals expertise, query planning knowledge, and strong GitHub engineering history.',
    },
    requiredSkills: ['SQL, PostgreSQL & DBMS', 'REST APIs & Backend Services', 'Distributed Caching, Queues & DevOps', 'Computer Networks & HTTP'],
    assessmentTopics: ['SQL and DBMS', 'Computer Networks', 'Operating Systems', 'Debugging'],
    interviewRounds: ['Take-Home API/SQL Assignment', 'Query & System Review', 'Architecture Loop', 'Founder/Leadership Chat'],
    hiringStatus: 'Off-Campus Open',
    difficulty: 'High',
    ctcRangeLabel: '13 – 19 LPA',
    fixedPaySharePct: 78,
    hiringNotes: 'Deep PostgreSQL indexing and GitHub backend code samples stand out.',
    overview: 'Developer data-access company building instant GraphQL/REST API engines over PostgreSQL and federated databases.',
    applicationUrl: 'https://hasura.io/careers/',
  },
  {
    id: 'cmp-tcs',
    name: 'TCS (Prime / Digital / Ninja)',
    slug: 'tcs',
    category: 'IT Services Companies',
    tier: 'IT Services',
    industry: 'Enterprise IT Services & Transformation',
    roles: ['Software Engineer (Services)', 'Full-Stack Engineer', 'Backend Engineer'],
    locations: ['Bengaluru', 'Hyderabad', 'Pune', 'Mumbai', 'Chennai', 'Delhi NCR'],
    primaryLocation: 'Pune',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.', 'M.Tech', 'MCA'],
      minCgpa: 6.0,
      activeBacklogsAllowed: false,
      graduationBatches: [2026, 2027],
      notes: 'Strict 60%+ / 6.0 CGPA throughout 10th, 12th, and degree with max 1-year academic gap.',
    },
    requiredSkills: ['Quantitative Aptitude & Logic', 'Arrays, Strings & Hashing', 'SQL, PostgreSQL & DBMS', 'Object-Oriented Design & SOLID'],
    assessmentTopics: ['Aptitude', 'Logical reasoning', 'C', 'Python', 'SQL and DBMS', 'Data Structures and Algorithms'],
    interviewRounds: ['TCS NQT (Aptitude + Logic + 2 Coding)', 'Technical Interview (Track Tier: Ninja / Digital / Prime)', 'MR + HR Interview'],
    hiringStatus: 'Actively Hiring',
    difficulty: 'Moderate',
    ctcRangeLabel: '3.6 – 9.0 LPA (by NQT Track)',
    fixedPaySharePct: 88,
    hiringNotes: 'High NQT coding & aptitude score unlocks Digital (~7 LPA) and Prime (~9 LPA) tracks instead of base Ninja.',
    overview: 'Large-scale national campus recruiter offering structured tiered tracks (Ninja, Digital, Prime) based on assessment performance.',
    applicationUrl: 'https://www.tcs.com/careers',
  },
  {
    id: 'cmp-infosys',
    name: 'Infosys (SP / DSE / SE)',
    slug: 'infosys',
    category: 'IT Services Companies',
    tier: 'IT Services',
    industry: 'Global IT Consulting & Enterprise Delivery',
    roles: ['Software Engineer (Services)', 'SDE-1 (Product)', 'Backend Engineer'],
    locations: ['Bengaluru', 'Pune', 'Hyderabad', 'Mysuru', 'Chennai'],
    primaryLocation: 'Bengaluru',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.', 'M.Tech', 'MCA'],
      minCgpa: 6.0,
      activeBacklogsAllowed: false,
      graduationBatches: [2026, 2027],
      notes: 'Specialist Programmer (SP) and Digital Specialist Engineer (DSE) tracks award higher packages via HackWithInfy / InfyTQ coding.',
    },
    requiredSkills: ['Quantitative Aptitude & Logic', 'Arrays, Strings & Hashing', 'Trees, Graphs & Traversals', 'SQL, PostgreSQL & DBMS'],
    assessmentTopics: ['Aptitude', 'Logical reasoning', 'Data Structures and Algorithms', 'SQL and DBMS'],
    interviewRounds: ['InfyTQ / HackWithInfy Coding Test', 'Specialist Technical Evaluation', 'HR & Domain Fit'],
    hiringStatus: 'Actively Hiring',
    difficulty: 'Moderate',
    ctcRangeLabel: '3.6 – 9.5 LPA (SE / DSE / SP)',
    fixedPaySharePct: 86,
    hiringNotes: 'Clearing DSE/SP medium-hard coding rounds differentiates compensation significantly from base SE hires.',
    overview: 'Premier IT services enterprise offering Mysore foundational training and elevated Specialist Programmer engineering tracks.',
    applicationUrl: 'https://www.infosys.com/careers/',
  },
  {
    id: 'cmp-deloitte',
    name: 'Deloitte USI',
    slug: 'deloitte-usi',
    category: 'Consulting Companies',
    tier: 'Consulting',
    industry: 'Technology Consulting & Cloud Advisory',
    roles: ['Technology Analyst / Consultant', 'Full-Stack Engineer', 'Data & ML Engineer'],
    locations: ['Hyderabad', 'Bengaluru', 'Mumbai', 'Delhi NCR', 'Pune'],
    primaryLocation: 'Hyderabad',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.', 'MCA'],
      minCgpa: 6.5,
      activeBacklogsAllowed: false,
      graduationBatches: [2026, 2027],
      notes: 'Balances technical SQL/Python/Web fundamentals with structured aptitude, articulation, and business case reasoning.',
    },
    requiredSkills: ['SQL, PostgreSQL & DBMS', 'Python Programming', 'Quantitative Aptitude & Logic', 'REST APIs & Backend Services'],
    assessmentTopics: ['Aptitude', 'Logical reasoning', 'SQL and DBMS', 'Python'],
    interviewRounds: ['AMCAT/Versant Aptitude + Coding', 'Case Study & Technical Round', 'Senior Manager / Behavioral'],
    hiringStatus: 'Actively Hiring',
    difficulty: 'Moderate',
    ctcRangeLabel: '7.6 – 10.5 LPA',
    fixedPaySharePct: 84,
    hiringNotes: 'Strong database + analytics storytelling in projects improves advisory track selection.',
    overview: 'Global consulting firm hiring campus Analysts into Cloud Engineering, Cyber, and Data Analytics consulting practices.',
    applicationUrl: 'https://www2.deloitte.com/ui/en/careers/students.html',
  },
  {
    id: 'cmp-accenture',
    name: 'Accenture India (ASE / AASE)',
    slug: 'accenture',
    category: 'Consulting Companies',
    tier: 'Consulting',
    industry: 'Digital Consulting & Managed Engineering',
    roles: ['Technology Analyst / Consultant', 'Software Engineer (Services)', 'Full-Stack Engineer'],
    locations: ['Bengaluru', 'Hyderabad', 'Mumbai', 'Pune', 'Delhi NCR'],
    primaryLocation: 'Bengaluru',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.', 'MCA', 'M.Sc (CS/IT)'],
      minCgpa: 6.0,
      activeBacklogsAllowed: false,
      graduationBatches: [2026, 2027],
      notes: 'Cognitive & Technical assessment followed by coding + communication rounds determines ASE vs AASE role offer.',
    },
    requiredSkills: ['Quantitative Aptitude & Logic', 'Object-Oriented Design & SOLID', 'Debugging & Edge-Case Verification', 'SQL, PostgreSQL & DBMS'],
    assessmentTopics: ['Aptitude', 'Logical reasoning', 'Debugging', 'SQL and DBMS'],
    interviewRounds: ['Cognitive + Technical MCQ & Pseudocode', '2-Question Coding Evaluation', 'Communication Assessment', 'Technical + HR Interview'],
    hiringStatus: 'Actively Hiring',
    difficulty: 'Moderate',
    ctcRangeLabel: '4.5 – 6.5 LPA (ASE / AASE)',
    fixedPaySharePct: 85,
    hiringNotes: 'Pseudocode debugging & logical reasoning speed strongly determine advancement to the coding stage.',
    overview: 'Large technology consulting recruiter placing fresh graduates across cloud transformation, SAP, and application engineering.',
    applicationUrl: 'https://www.accenture.com/in-en/careers',
  },
  {
    id: 'cmp-zepto',
    name: 'Zepto',
    slug: 'zepto',
    category: 'Startups',
    tier: 'Startup',
    industry: 'Quick Commerce & Real-Time Logistics',
    roles: ['Backend Engineer', 'Full-Stack Engineer', 'SDE-1 (Product)'],
    locations: ['Bengaluru', 'Mumbai'],
    primaryLocation: 'Bengaluru',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.'],
      minCgpa: 6.5,
      activeBacklogsAllowed: false,
      graduationBatches: [2026, 2027],
      notes: 'Prioritizes fast execution, internship impact, and hands-on backend scalability over GPA filters.',
    },
    requiredSkills: ['REST APIs & Backend Services', 'Distributed Caching, Queues & DevOps', 'Arrays, Strings & Hashing', 'SQL, PostgreSQL & DBMS'],
    assessmentTopics: ['Data Structures and Algorithms', 'SQL and DBMS', 'Operating Systems'],
    interviewRounds: ['Fast DSA Screening', 'Live Low-Level Design / Caching Round', 'Startup Culture & CTO/VP Bar'],
    hiringStatus: 'Off-Campus Open',
    difficulty: 'High',
    ctcRangeLabel: '16 – 24 LPA (incl. ESOP)',
    fixedPaySharePct: 75,
    hiringNotes: 'Hands-on internships and deployed high-throughput projects meaningfully boost conversion.',
    overview: 'High-velocity quick commerce startup building real-time dark-store dispatch and inventory systems.',
    applicationUrl: 'https://www.zeptonow.com/careers',
  },
  {
    id: 'cmp-cred',
    name: 'CRED',
    slug: 'cred',
    category: 'Startups',
    tier: 'Startup',
    industry: 'Consumer Fintech & Rewards Platform',
    roles: ['Backend Engineer', 'Full-Stack Engineer'],
    locations: ['Bengaluru'],
    primaryLocation: 'Bengaluru',
    fresherEligibility: {
      eligibleDegrees: ['B.Tech', 'B.E.', 'M.Tech'],
      minCgpa: 6.5,
      activeBacklogsAllowed: false,
      graduationBatches: [2026, 2027],
      notes: 'Craftsmanship-focused startup valuing clean design, machine coding, and production internship experience.',
    },
    requiredSkills: ['Distributed Caching, Queues & DevOps', 'REST APIs & Backend Services', 'React & Frontend Architecture', 'SQL, PostgreSQL & DBMS'],
    assessmentTopics: ['JavaScript', 'SQL and DBMS', 'Data Structures and Algorithms', 'Debugging'],
    interviewRounds: ['Take-Home System / UI Build', 'Deep-Dive Code Pairing', 'System Scalability & Caching', 'Leadership & Design Taste'],
    hiringStatus: 'Off-Campus Open',
    difficulty: 'High',
    ctcRangeLabel: '18 – 27 LPA',
    fixedPaySharePct: 78,
    hiringNotes: 'Crafted UI/API portfolio work and measurable performance benchmarks strongly help.',
    overview: 'Bengaluru consumer fintech startup known for selective engineering bar across backend resilience and frontend polish.',
    applicationUrl: 'https://careers.cred.club/',
  },
];

// Explicit provenance-tagged salary dataset (Historical & Reference Illustration Only — never presented as live scraped salaries)
export const REFERENCE_SALARY_RECORDS: SalaryRecordSpec[] = [
  {
    id: 'sal-ref-1',
    companyName: 'Google India',
    companyCategory: 'Premium Product Companies',
    role: 'SDE-1 (Product)',
    location: 'Bengaluru',
    experienceBand: 'Campus Fresher',
    year: 2026,
    p25Lpa: 28.0,
    p50Lpa: 33.5,
    p75Lpa: 39.0,
    p90Lpa: 45.0,
    baseSharePct: 58,
    bonusSharePct: 12,
    equitySharePct: 30,
    fixedBaseMedianLpa: 19.4,
    variableMedianLpa: 4.0,
    equityAnnualMedianLpa: 10.1,
    source: 'PlaceX Reference Dataset (Campus Placement Illustration)',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 95,
  },
  {
    id: 'sal-ref-2',
    companyName: 'Microsoft India',
    companyCategory: 'Premium Product Companies',
    role: 'SDE-1 (Product)',
    location: 'Hyderabad',
    experienceBand: 'Campus Fresher',
    year: 2026,
    p25Lpa: 26.0,
    p50Lpa: 31.0,
    p75Lpa: 37.5,
    p90Lpa: 42.0,
    baseSharePct: 62,
    bonusSharePct: 12,
    equitySharePct: 26,
    fixedBaseMedianLpa: 19.2,
    variableMedianLpa: 3.7,
    equityAnnualMedianLpa: 8.1,
    source: 'PlaceX Reference Dataset (Campus Placement Illustration)',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 130,
  },
  {
    id: 'sal-ref-3',
    companyName: 'Razorpay',
    companyCategory: 'Product-Based Companies',
    role: 'Backend Engineer',
    location: 'Bengaluru',
    experienceBand: 'Campus Fresher',
    year: 2026,
    p25Lpa: 16.0,
    p50Lpa: 19.5,
    p75Lpa: 22.5,
    p90Lpa: 25.0,
    baseSharePct: 76,
    bonusSharePct: 10,
    equitySharePct: 14,
    fixedBaseMedianLpa: 14.8,
    variableMedianLpa: 2.0,
    equityAnnualMedianLpa: 2.7,
    source: 'PlaceX Reference Dataset (Fintech Cohort Illustration)',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 80,
  },
  {
    id: 'sal-ref-4',
    companyName: 'Postman',
    companyCategory: 'Product-Based Companies',
    role: 'Full-Stack Engineer',
    location: 'Bengaluru',
    experienceBand: 'Campus Fresher',
    year: 2026,
    p25Lpa: 18.0,
    p50Lpa: 22.0,
    p75Lpa: 26.0,
    p90Lpa: 29.0,
    baseSharePct: 74,
    bonusSharePct: 10,
    equitySharePct: 16,
    fixedBaseMedianLpa: 16.3,
    variableMedianLpa: 2.2,
    equityAnnualMedianLpa: 3.5,
    source: 'PlaceX Reference Dataset (SaaS Cohort Illustration)',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 64,
  },
  {
    id: 'sal-ref-5',
    companyName: 'Freshworks',
    companyCategory: 'Mid-Sized Technology Companies',
    role: 'Full-Stack Engineer',
    location: 'Chennai',
    experienceBand: 'Campus Fresher',
    year: 2026,
    p25Lpa: 10.0,
    p50Lpa: 12.2,
    p75Lpa: 14.0,
    p90Lpa: 15.5,
    baseSharePct: 82,
    bonusSharePct: 10,
    equitySharePct: 8,
    fixedBaseMedianLpa: 10.0,
    variableMedianLpa: 1.2,
    equityAnnualMedianLpa: 1.0,
    source: 'PlaceX Reference Dataset (Mid-Sized Tech Illustration)',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 110,
  },
  {
    id: 'sal-ref-6',
    companyName: 'TCS (Prime / Digital / Ninja)',
    companyCategory: 'IT Services Companies',
    role: 'Software Engineer (Services)',
    location: 'Pune',
    experienceBand: 'Campus Fresher',
    year: 2026,
    p25Lpa: 3.6,
    p50Lpa: 7.0,
    p75Lpa: 9.0,
    p90Lpa: 9.6,
    baseSharePct: 88,
    bonusSharePct: 12,
    equitySharePct: 0,
    fixedBaseMedianLpa: 6.2,
    variableMedianLpa: 0.8,
    equityAnnualMedianLpa: 0,
    source: 'PlaceX Reference Dataset (IT Services Multi-Track Illustration)',
    compensationType: 'Fixed + Performance Bonus',
    verificationStatus: 'sample_reference',
    sampleSize: 820,
  },
  {
    id: 'sal-ref-7',
    companyName: 'Deloitte USI',
    companyCategory: 'Consulting Companies',
    role: 'Technology Analyst / Consultant',
    location: 'Hyderabad',
    experienceBand: 'Campus Fresher',
    year: 2026,
    p25Lpa: 7.6,
    p50Lpa: 8.6,
    p75Lpa: 9.5,
    p90Lpa: 10.5,
    baseSharePct: 84,
    bonusSharePct: 16,
    equitySharePct: 0,
    fixedBaseMedianLpa: 7.2,
    variableMedianLpa: 1.4,
    equityAnnualMedianLpa: 0,
    source: 'PlaceX Reference Dataset (Consulting Cohort Illustration)',
    compensationType: 'Fixed + Performance Bonus',
    verificationStatus: 'sample_reference',
    sampleSize: 310,
  },
  {
    id: 'sal-ref-8',
    companyName: 'Zepto',
    companyCategory: 'Startups',
    role: 'Backend Engineer',
    location: 'Bengaluru',
    experienceBand: 'Campus Fresher',
    year: 2026,
    p25Lpa: 16.0,
    p50Lpa: 19.0,
    p75Lpa: 22.0,
    p90Lpa: 24.5,
    baseSharePct: 75,
    bonusSharePct: 8,
    equitySharePct: 17,
    fixedBaseMedianLpa: 14.3,
    variableMedianLpa: 1.5,
    equityAnnualMedianLpa: 3.2,
    source: 'PlaceX Reference Dataset (Startup Cohort Illustration)',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 45,
  },
  // Market role-location cohorts & historical trends (2023–2026)
  {
    id: 'sal-ref-9',
    companyName: null,
    role: 'Full-Stack Engineer',
    location: 'Bengaluru',
    experienceBand: 'Campus Fresher',
    year: 2026,
    p25Lpa: 9.5,
    p50Lpa: 15.0,
    p75Lpa: 21.5,
    p90Lpa: 29.0,
    baseSharePct: 76,
    bonusSharePct: 11,
    equitySharePct: 13,
    fixedBaseMedianLpa: 11.4,
    variableMedianLpa: 1.6,
    equityAnnualMedianLpa: 2.0,
    source: 'PlaceX Market Benchmark Illustration',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 420,
  },
  {
    id: 'sal-ref-10',
    companyName: null,
    role: 'Full-Stack Engineer',
    location: 'Hyderabad',
    experienceBand: 'Campus Fresher',
    year: 2026,
    p25Lpa: 8.5,
    p50Lpa: 13.5,
    p75Lpa: 19.5,
    p90Lpa: 26.5,
    baseSharePct: 78,
    bonusSharePct: 11,
    equitySharePct: 11,
    fixedBaseMedianLpa: 10.5,
    variableMedianLpa: 1.5,
    equityAnnualMedianLpa: 1.5,
    source: 'PlaceX Market Benchmark Illustration',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 290,
  },
  {
    id: 'sal-ref-11',
    companyName: null,
    role: 'Full-Stack Engineer',
    location: 'Pune',
    experienceBand: 'Campus Fresher',
    year: 2026,
    p25Lpa: 7.0,
    p50Lpa: 11.5,
    p75Lpa: 16.5,
    p90Lpa: 22.5,
    baseSharePct: 81,
    bonusSharePct: 11,
    equitySharePct: 8,
    fixedBaseMedianLpa: 9.3,
    variableMedianLpa: 1.3,
    equityAnnualMedianLpa: 0.9,
    source: 'PlaceX Market Benchmark Illustration',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 220,
  },
  {
    id: 'sal-ref-12',
    companyName: null,
    role: 'Backend Engineer',
    location: 'Bengaluru',
    experienceBand: 'Campus Fresher',
    year: 2026,
    p25Lpa: 10.0,
    p50Lpa: 16.5,
    p75Lpa: 23.0,
    p90Lpa: 31.0,
    baseSharePct: 75,
    bonusSharePct: 11,
    equitySharePct: 14,
    fixedBaseMedianLpa: 12.4,
    variableMedianLpa: 1.8,
    equityAnnualMedianLpa: 2.3,
    source: 'PlaceX Market Benchmark Illustration',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 380,
  },
  {
    id: 'sal-ref-13',
    companyName: null,
    role: 'Data & ML Engineer',
    location: 'Bengaluru',
    experienceBand: 'Campus Fresher',
    year: 2026,
    p25Lpa: 10.0,
    p50Lpa: 15.8,
    p75Lpa: 22.5,
    p90Lpa: 30.0,
    baseSharePct: 76,
    bonusSharePct: 12,
    equitySharePct: 12,
    fixedBaseMedianLpa: 12.0,
    variableMedianLpa: 1.9,
    equityAnnualMedianLpa: 1.9,
    source: 'PlaceX Market Benchmark Illustration',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 210,
  },
  {
    id: 'sal-ref-14',
    companyName: null,
    role: 'Full-Stack Engineer',
    location: 'Bengaluru',
    experienceBand: '1-3 Years',
    year: 2026,
    p25Lpa: 16.0,
    p50Lpa: 24.0,
    p75Lpa: 33.0,
    p90Lpa: 44.0,
    baseSharePct: 72,
    bonusSharePct: 10,
    equitySharePct: 18,
    fixedBaseMedianLpa: 17.3,
    variableMedianLpa: 2.4,
    equityAnnualMedianLpa: 4.3,
    source: 'PlaceX Career Progression Reference',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 410,
  },
  // Historical Series (2023-2025) for trend visualization
  {
    id: 'sal-hist-2023',
    companyName: null,
    role: 'Full-Stack Engineer',
    location: 'Bengaluru',
    experienceBand: 'Campus Fresher',
    year: 2023,
    p25Lpa: 8.5,
    p50Lpa: 13.0,
    p75Lpa: 18.5,
    p90Lpa: 25.0,
    baseSharePct: 78,
    bonusSharePct: 11,
    equitySharePct: 11,
    fixedBaseMedianLpa: 10.1,
    variableMedianLpa: 1.4,
    equityAnnualMedianLpa: 1.5,
    source: 'Historical Reference Archive (2023 Sample Cohort)',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 390,
  },
  {
    id: 'sal-hist-2024',
    companyName: null,
    role: 'Full-Stack Engineer',
    location: 'Bengaluru',
    experienceBand: 'Campus Fresher',
    year: 2024,
    p25Lpa: 8.8,
    p50Lpa: 13.6,
    p75Lpa: 19.4,
    p90Lpa: 26.5,
    baseSharePct: 77,
    bonusSharePct: 11,
    equitySharePct: 12,
    fixedBaseMedianLpa: 10.5,
    variableMedianLpa: 1.5,
    equityAnnualMedianLpa: 1.6,
    source: 'Historical Reference Archive (2024 Sample Cohort)',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 405,
  },
  {
    id: 'sal-hist-2025',
    companyName: null,
    role: 'Full-Stack Engineer',
    location: 'Bengaluru',
    experienceBand: 'Campus Fresher',
    year: 2025,
    p25Lpa: 9.2,
    p50Lpa: 14.3,
    p75Lpa: 20.5,
    p90Lpa: 27.8,
    baseSharePct: 76,
    bonusSharePct: 11,
    equitySharePct: 13,
    fixedBaseMedianLpa: 10.9,
    variableMedianLpa: 1.6,
    equityAnnualMedianLpa: 1.8,
    source: 'Historical Reference Archive (2025 Sample Cohort)',
    compensationType: 'CTC (Fixed + Variable + Equity)',
    verificationStatus: 'sample_reference',
    sampleSize: 412,
  },
];

function findSkillMatch(skillReport: SkillIntelligenceReport, requiredName: string): SkillAnalysisRecord | undefined {
  const reqLow = requiredName.toLowerCase();
  return skillReport.skills.find((s) => {
    const skLow = s.skillName.toLowerCase();
    return (
      skLow === reqLow ||
      skLow.includes(reqLow) ||
      reqLow.includes(skLow) ||
      reqLow.split(/[&,/]+/).some((part) => part.trim().length >= 3 && skLow.includes(part.trim()))
    );
  });
}

export function evaluateCompanyRoleMatch(params: {
  company: CompanyCatalogItem;
  skillReport: SkillIntelligenceReport;
  studentCgpa?: number | null;
  completedAssessmentCategories?: Set<string>;
  preferredRole?: string;
}): CompanyRoleMatchResult {
  const { company, skillReport, studentCgpa, completedAssessmentCategories, preferredRole } = params;
  const reqSkills = company.requiredSkills;

  const matchingSkills: CompanyRoleMatchResult['matchingSkills'] = [];
  const missingSkills: CompanyRoleMatchResult['missingSkills'] = [];

  let totalScoreSum = 0;
  let totalTargetSum = 0;
  let verifiedCount = 0;
  let estimatedCount = 0;

  for (const reqName of reqSkills) {
    const matched = findSkillMatch(skillReport, reqName);
    const target = matched?.targetProficiency ?? 75;
    totalTargetSum += target;

    if (!matched || matched.estimatedProficiency === null) {
      missingSkills.push({
        skillName: matched?.skillName ?? reqName,
        current: null,
        target,
        reason: matched?.confidenceReason || 'No objective assessment or project evidence found.',
      });
    } else {
      const prof = matched.estimatedProficiency;
      if (matched.classification === 'verified') verifiedCount += 1;
      else if (matched.classification === 'estimated') estimatedCount += 1;

      const effectiveRatio = Math.min(1, prof / Math.max(1, target));
      totalScoreSum += effectiveRatio * target;

      if (prof >= target - 8) {
        matchingSkills.push({
          skillName: matched.skillName,
          proficiency: prof,
          target,
          classification: matched.classification,
        });
      } else {
        missingSkills.push({
          skillName: matched.skillName,
          current: prof,
          target,
          reason: `${prof}% vs ${target}% bar (${target - prof} pts gap${matched.classification === 'estimated' ? ', estimated only' : ''}).`,
        });
      }
    }
  }

  const rawSkillFit = totalTargetSum > 0 ? Math.round((totalScoreSum / totalTargetSum) * 100) : 0;
  const skillGapPct = Math.max(0, 100 - rawSkillFit);

  // Check assessment coverage of company OA topics
  const oaTopics = company.assessmentTopics;
  let coveredOa = 0;
  if (completedAssessmentCategories) {
    for (const topic of oaTopics) {
      if (completedAssessmentCategories.has(topic)) {
        coveredOa += 1;
      } else {
        const topicSkill = findSkillMatch(skillReport, topic);
        if (topicSkill && topicSkill.assessmentAttemptsCount > 0) coveredOa += 1;
      }
    }
  }
  const assessmentReadinessPct =
    oaTopics.length > 0 ? Math.round(((coveredOa / oaTopics.length) * 0.5 + (rawSkillFit / 100) * 0.5) * 100) : rawSkillFit;

  // Match Confidence
  const verifiedRatio = reqSkills.length > 0 ? verifiedCount / reqSkills.length : 0;
  const evidencedRatio = reqSkills.length > 0 ? (verifiedCount + estimatedCount) / reqSkills.length : 0;

  let matchConfidence: ConfidenceLevel = 'Insufficient';
  let confidenceReason = 'No evaluated skills match this company yet.';
  if (evidencedRatio === 0) {
    matchConfidence = 'Insufficient';
    confidenceReason = 'Zero required company skills have verified or estimated evidence.';
  } else if (verifiedRatio >= 0.5) {
    matchConfidence = 'High';
    confidenceReason = `${verifiedCount}/${reqSkills.length} core skills backed by verified assessments or analyzed code/projects.`;
  } else if (verifiedCount >= 1 || evidencedRatio >= 0.5) {
    matchConfidence = 'Moderate';
    confidenceReason = `${verifiedCount} verified and ${estimatedCount} estimated matches; verify remaining missing skills.`;
  } else {
    matchConfidence = 'Low';
    confidenceReason = 'Matches rely primarily on unverified estimates without internal assessment proof.';
  }

  const cgpaEligible =
    typeof studentCgpa === 'number' && studentCgpa > 0
      ? studentCgpa >= company.fresherEligibility.minCgpa
      : null;

  const targetRoleMatched =
    (preferredRole && company.roles.includes(preferredRole) ? preferredRole : company.roles[0]) ?? 'Software Engineer';

  const recommendedPreparation: string[] = [];
  for (const ms of missingSkills.slice(0, 3)) {
    recommendedPreparation.push(
      ms.current === null
        ? `Validate "${ms.skillName}" via an internal assessment or analyzed repository.`
        : `Close the ${ms.target - ms.current}-point gap in "${ms.skillName}".`
    );
  }
  if (oaTopics.length > 0) {
    recommendedPreparation.push(`Practice timed tests in: ${oaTopics.slice(0, 3).join(', ')}.`);
  }

  return {
    company,
    targetRoleMatched,
    matchScore: rawSkillFit,
    skillGapPct,
    assessmentReadinessPct,
    cgpaEligible,
    matchConfidence,
    confidenceReason,
    matchingSkills,
    missingSkills,
    recommendedPreparation,
  };
}

export function extractCompensationFactors(params: {
  skillReport: SkillIntelligenceReport;
  projectsCount: number;
  verifiedProjectsCount: number;
  internshipsCount: number;
  verifiedInternshipsCount: number;
  certificatesCount: number;
  verifiedCertificatesCount: number;
  overallReadinessScore: number;
}): CompensationFactorSnapshot {
  const { skillReport } = params;

  const dsaIds = ['dsa-arrays-hashing', 'dsa-trees-graphs', 'dsa-dp'];
  const devIds = ['frontend-react', 'backend-apis', 'lang-javascript-ts', 'lang-python', 'sql-dbms', 'distributed-caching'];

  const dsaScores = skillReport.skills
    .filter((s) => dsaIds.includes(s.skillId) && s.estimatedProficiency !== null)
    .map((s) => s.estimatedProficiency!);
  const devScores = skillReport.skills
    .filter((s) => devIds.includes(s.skillId) && s.estimatedProficiency !== null)
    .map((s) => s.estimatedProficiency!);

  const dsaScore = dsaScores.length ? Math.round(dsaScores.reduce((a, b) => a + b, 0) / dsaScores.length) : null;
  const devScore = devScores.length ? Math.round(devScores.reduce((a, b) => a + b, 0) / devScores.length) : null;

  const attempts = skillReport.topicAccuracy;
  const totalAttempts = attempts.reduce((a, t) => a + t.attempts, 0);
  const assessmentScore =
    attempts.length > 0 ? Math.round(attempts.reduce((a, t) => a + t.avgScorePct, 0) / attempts.length) : null;

  return {
    dsaScore,
    devScore,
    verifiedProjectsCount: params.verifiedProjectsCount,
    totalProjectsCount: params.projectsCount,
    verifiedInternshipsCount: params.verifiedInternshipsCount,
    totalInternshipsCount: params.internshipsCount,
    verifiedCertificatesCount: params.verifiedCertificatesCount,
    totalCertificatesCount: params.certificatesCount,
    assessmentScore,
    assessmentAttemptsCount: totalAttempts,
    interviewReadinessPct: params.overallReadinessScore,
    consistencyScore: skillReport.consistency.consistencyScore,
  };
}

export function estimateCompensationBands(params: {
  factors: CompensationFactorSnapshot;
  missingSkills: string[];
  targetRole: string;
  targetCity?: string;
  experienceBand?: 'Campus Fresher' | '0-1 Years' | '1-3 Years';
  availableSalaryRecords: SalaryRecordSpec[];
  simulationOverrides?: {
    dsaScore?: number;
    devScore?: number;
    assessmentReadinessPct?: number;
    verifiedProjectsCount?: number;
    internshipsCount?: number;
    targetCity?: string;
    targetRole?: string;
  };
}): SalaryEstimatorReport {
  const role = params.simulationOverrides?.targetRole || params.targetRole || 'Full-Stack Engineer';
  const city = params.simulationOverrides?.targetCity || params.targetCity || 'Bengaluru';
  const experienceBand = params.experienceBand || 'Campus Fresher';

  const dsa = params.simulationOverrides?.dsaScore ?? params.factors.dsaScore ?? 35;
  const dev = params.simulationOverrides?.devScore ?? params.factors.devScore ?? 35;
  const readiness = params.simulationOverrides?.assessmentReadinessPct ?? params.factors.interviewReadinessPct;
  const projCount = params.simulationOverrides?.verifiedProjectsCount ?? params.factors.verifiedProjectsCount;
  const internCount = params.simulationOverrides?.internshipsCount ?? params.factors.totalInternshipsCount;
  const assess = params.factors.assessmentScore ?? readiness;
  const certBoost = Math.min(5, params.factors.verifiedCertificatesCount * 2 + params.factors.totalCertificatesCount);

  // Filter relevant market records (exact role or nearest fallback)
  let cohort = params.availableSalaryRecords.filter(
    (r) =>
      r.year >= 2025 &&
      r.experienceBand === experienceBand &&
      (r.role.toLowerCase() === role.toLowerCase() || role.toLowerCase().includes(r.role.toLowerCase().split(' ')[0]))
  );
  if (cohort.length === 0) {
    cohort = params.availableSalaryRecords.filter((r) => r.year >= 2025 && r.experienceBand === 'Campus Fresher');
  }

  const verifiedRecordsCount = cohort.filter((r) => r.verificationStatus === 'verified').length;
  const cityFiltered = cohort.filter((r) => r.location.toLowerCase() === city.toLowerCase());
  const benchmarkSource = cityFiltered.length > 0 ? cityFiltered : cohort;

  const marketP25 = Number((benchmarkSource.reduce((a, b) => a + b.p25Lpa, 0) / Math.max(1, benchmarkSource.length)).toFixed(1));
  const marketP50 = Number((benchmarkSource.reduce((a, b) => a + b.p50Lpa, 0) / Math.max(1, benchmarkSource.length)).toFixed(1));
  const marketP75 = Number((benchmarkSource.reduce((a, b) => a + b.p75Lpa, 0) / Math.max(1, benchmarkSource.length)).toFixed(1));
  const marketP90 = Number((benchmarkSource.reduce((a, b) => a + b.p90Lpa, 0) / Math.max(1, benchmarkSource.length)).toFixed(1));
  const avgBaseShare =
    benchmarkSource.reduce((a, b) => a + b.baseSharePct, 0) / Math.max(1, benchmarkSource.length) / 100;
  const avgBonusShare =
    benchmarkSource.reduce((a, b) => a + b.bonusSharePct, 0) / Math.max(1, benchmarkSource.length) / 100;

  // Transparent composite index (0..100) from the 9 factors
  const projectScore = Math.min(100, 40 + projCount * 22);
  const internScore = Math.min(100, 35 + internCount * 35);
  const compositeReadiness = Math.max(
    15,
    Math.min(
      98,
      Math.round(
        dsa * 0.25 +
          dev * 0.25 +
          assess * 0.18 +
          readiness * 0.14 +
          projectScore * 0.10 +
          internScore * 0.08 +
          certBoost * 0.4
      )
    )
  );

  // Position within P25..P90 market curve (0..1)
  const curvePosition = Math.max(0.05, Math.min(0.95, (compositeReadiness - 35) / 58));
  const currentMid = marketP25 + (marketP90 - marketP25) * (curvePosition * 0.78);
  const stretchMid = Math.min(marketP90 * 1.05, currentMid + (marketP75 - marketP25) * 0.35 + 2.5);

  const buildBand = (centerLpa: number, spread: number, baseShare: number): SalaryRangeEstimate => {
    const ctcMinLpa = Number(Math.max(3.5, centerLpa - spread).toFixed(1));
    const ctcMaxLpa = Number(Math.max(ctcMinLpa + 1.2, centerLpa + spread).toFixed(1));
    const fixedBaseMinLpa = Number((ctcMinLpa * baseShare).toFixed(1));
    const fixedBaseMaxLpa = Number((ctcMaxLpa * baseShare).toFixed(1));
    const variableBonusAvgLpa = Number((((ctcMinLpa + ctcMaxLpa) / 2) * avgBonusShare).toFixed(1));
    const estimatedMonthlyFixedGrossInr = Math.round(((fixedBaseMinLpa + fixedBaseMaxLpa) / 2) * 100000 / 12);
    return {
      ctcMinLpa,
      ctcMaxLpa,
      fixedBaseMinLpa,
      fixedBaseMaxLpa,
      variableBonusAvgLpa,
      estimatedMonthlyFixedGrossInr,
    };
  };

  const currentRealistic = buildBand(currentMid, 2.0, avgBaseShare);
  const stretchTarget = buildBand(stretchMid, 2.8, Math.max(0.62, avgBaseShare - 0.04));

  // Long term (1-3 yr) trajectory aligned with candidate curve position & cohort ceiling
  const longTermRef = params.availableSalaryRecords.filter(
    (r) => r.experienceBand === '1-3 Years' && (r.role === role || r.role === 'Full-Stack Engineer')
  );
  const ltCurveMid =
    longTermRef.length > 0
      ? (() => {
          const ltP25 = longTermRef.reduce((a, b) => a + b.p25Lpa, 0) / longTermRef.length;
          const ltP90 = longTermRef.reduce((a, b) => a + b.p90Lpa, 0) / longTermRef.length;
          return ltP25 + (ltP90 - ltP25) * Math.min(0.92, curvePosition * 0.85 + 0.1);
        })()
      : marketP50 * 1.55;
  const ltMid = Math.max(stretchMid + 4.5, ltCurveMid);
  const longTermTarget = buildBand(ltMid, 3.8, 0.72);

  // Confidence evaluation (strict honesty if missing objective skills or unverified salary sample)
  const hasObjectiveScores = params.factors.dsaScore !== null || params.factors.devScore !== null || params.factors.assessmentAttemptsCount > 0;
  let confidenceLevel: ConfidenceLevel = 'Insufficient';
  let confidenceReason = 'No verified assessments or objective skill evidence found; band defaults to wide baseline.';
  if (params.simulationOverrides) {
    confidenceLevel = 'Low';
    confidenceReason = 'Hypothetical Simulator scenario — reflects "what-if" parameter adjustments rather than verified proof.';
  } else if (hasObjectiveScores && verifiedRecordsCount >= 2 && params.factors.assessmentAttemptsCount >= 3) {
    confidenceLevel = 'High';
    confidenceReason = `Supported by verified student evidence (${params.factors.assessmentAttemptsCount} graded runs) and ${verifiedRecordsCount} verified salary records.`;
  } else if (hasObjectiveScores) {
    confidenceLevel = 'Moderate';
    confidenceReason = `Grounded in actual student evidence (${params.factors.assessmentAttemptsCount} assessments/code runs), using sample/illustrative market bands (${verifiedRecordsCount} verified DB records).`;
  }

  const eligibleCategories: CompanyCategory[] = ['IT Services Companies', 'Consulting Companies'];
  if (compositeReadiness >= 55) eligibleCategories.push('Mid-Sized Technology Companies');
  if (compositeReadiness >= 68) eligibleCategories.push('Product-Based Companies', 'Startups');
  if (compositeReadiness >= 82) eligibleCategories.push('Premium Product Companies');

  return {
    targetRole: role,
    targetCity: city,
    experienceBand,
    currentRealistic,
    stretchTarget,
    longTermTarget,
    confidenceLevel,
    confidenceReason,
    matchedRecordsCount: benchmarkSource.length,
    verifiedRecordsCount,
    supportingEvidence: [
      {
        factor: 'DSA Performance',
        valueLabel: params.simulationOverrides?.dsaScore !== undefined ? `${dsa}% (Simulated)` : params.factors.dsaScore !== null ? `${params.factors.dsaScore}%` : 'Insufficient Evidence',
        verificationNote: params.factors.dsaScore !== null ? 'Derived from verified/estimated DSA signals' : 'Default conservative floor used',
      },
      {
        factor: 'Development & Databases',
        valueLabel: params.simulationOverrides?.devScore !== undefined ? `${dev}% (Simulated)` : params.factors.devScore !== null ? `${params.factors.devScore}%` : 'Insufficient Evidence',
        verificationNote: 'React, Backend APIs, SQL, JS/TS, Python & Caching evidence',
      },
      {
        factor: 'GitHub & Portfolio Projects',
        valueLabel: `${projCount} verified / ${params.factors.totalProjectsCount} total`,
        verificationNote: 'Repo structure, tests, CI & tech alignment',
      },
      {
        factor: 'Internships',
        valueLabel: `${internCount} logged (${params.factors.verifiedInternshipsCount} officer-verified)`,
        verificationNote: 'Applied engineering & production experience',
      },
      {
        factor: 'Certificates',
        valueLabel: `${params.factors.totalCertificatesCount} logged (${params.factors.verifiedCertificatesCount} verified)`,
        verificationNote: 'Minor supporting signal only',
      },
      {
        factor: 'Internal Assessments & Readiness',
        valueLabel: `${assess}% avg score · ${readiness}/100 readiness`,
        verificationNote: `${params.factors.assessmentAttemptsCount} graded attempts recorded`,
      },
    ],
    missingSkills: params.missingSkills.slice(0, 6),
    assumptions: [
      `City market reference calibrated to ${city} (${cityFiltered.length > 0 ? `${cityFiltered.length} local cohorts` : 'broader Indian tech hub fallback'}).`,
      `Fixed base pay estimated at ~${Math.round(avgBaseShare * 100)}% of Total CTC; annual CTC is NEVER treated as monthly take-home pay.`,
      verifiedRecordsCount === 0
        ? 'Compensation curves currently rely on PlaceX Sample Reference Illustrations because zero officer-verified live salary records exist in the database.'
        : `Blends ${verifiedRecordsCount} verified database records with reference cohort curves.`,
      'Actual offers depend on interview performance, macro hiring budgets, equity vesting schedules, and negotiation.',
    ],
    disclaimer:
      'Estimates and what-if simulations are informational benchmarks derived from current readiness and reference cohorts. They do not guarantee compensation offers or salary increases.',
    eligibleCategories,
  };
}
