export type ThemeMode = 'light' | 'dark' | 'system';

export type TargetRole =
  | 'Full-Stack Engineer'
  | 'Backend Engineer'
  | 'SDE-1 (Product)'
  | 'Data & ML Engineer';

export interface StudentProject {
  id: string;
  title: string;
  stack: string[];
  summary: string;
  impactMetric: string;
  repoUrl: string;
}

export interface StudentProfile {
  name: string;
  email: string;
  college: string;
  degree: string;
  branch: string;
  graduationYear: number;
  cgpa: number;
  targetRole: TargetRole;
  targetCompanies: string[];
  technicalSkills: string[];
  preferredLocations: string[];
  headline: string;
  bio: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  projects: StudentProject[];
}

export type SkillCategory =
  | 'DSA & Algorithms'
  | 'Backend & Systems'
  | 'Frontend'
  | 'Databases & Cloud'
  | 'CS Fundamentals';

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategory;
  currentLevel: number; // 0-100
  targetLevel: number; // 0-100
  lastPracticed: string;
  priority: 'high' | 'medium' | 'low';
}

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD
  topic: string;
  category: SkillCategory;
  minutes: number;
  resourceType: 'Problem Solving' | 'Video / Course' | 'Reading / Docs' | 'Project Build' | 'Mock Interview' | 'Active Learning (Extension)' | 'Manual Study Entry';
  notes: string;
  source?: 'manual' | 'extension';
  platform?: string;
}

export type AssessmentCategory =
  | 'Data Structures and Algorithms'
  | 'Python'
  | 'C'
  | 'C++'
  | 'JavaScript'
  | 'SQL and DBMS'
  | 'Object-Oriented Programming'
  | 'Operating Systems'
  | 'Computer Networks'
  | 'Aptitude'
  | 'Logical reasoning'
  | 'Debugging';

export type CodingLanguage = 'python' | 'c' | 'cpp' | 'javascript';

export interface CodingExample {
  input: string;
  output: string;
  explanation: string;
}

export interface CodingTestCasePreview {
  stdin: string;
  expectedOutput: string;
}

export interface QuizQuestion {
  id: string;
  questionType?: 'mcq' | 'coding' | 'debugging';
  topic?: string;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  inputFormat?: string;
  outputFormat?: string;
  constraintsText?: string;
  examples?: CodingExample[];
  starterCode?: Partial<Record<CodingLanguage, string>>;
  sampleTestCases?: CodingTestCasePreview[];
  hiddenTestCasesCount?: number;
  timeLimitSeconds?: number;
  memoryLimitKb?: number;
  points?: number;
}

export interface AssessmentItem {
  id: string;
  title: string;
  category: AssessmentCategory;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  questionCount: number;
  assessmentType?: 'mcq' | 'coding' | 'mixed' | 'debugging';
  isPracticeSimulation?: boolean;
  simulationLabel?: string;
  status: 'available' | 'completed';
  score?: number;
  accuracyPct?: number;
  maxScore: number;
  completedDate?: string;
  percentile?: number;
  questions: QuizQuestion[];
}

export interface AssessmentSubmissionRecord {
  id: string;
  assessmentId: string;
  assessmentTitle: string;
  category: AssessmentCategory;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  mode: 'mcq' | 'judge0_isolated' | 'demo_mode';
  language?: CodingLanguage;
  passedCases: number;
  totalCases: number;
  score: number;
  accuracyPct: number;
  runtimeMs: number | null;
  memoryKb: number | null;
  submittedAt: string;
}

export interface AchievementItem {
  id: string;
  title: string;
  category: 'Assessments' | 'Consistency' | 'Projects' | 'Profile';
  earnedAt: string;
  description: string;
  metricBadge: string;
}

export interface NextActionItem {
  id: string;
  title: string;
  impactPoints: number;
  estimatedTime: string;
  category: string;
  targetRoute: string;
  completed: boolean;
}

export type CompanyTier =
  | 'Big Tech'
  | 'High-Growth Product'
  | 'Fintech'
  | 'Enterprise SaaS'
  | 'Mid-Sized Tech'
  | 'IT Services'
  | 'Consulting'
  | 'Startup';

export type CompanyCategory =
  | 'Premium Product Companies'
  | 'Product-Based Companies'
  | 'Mid-Sized Technology Companies'
  | 'IT Services Companies'
  | 'Consulting Companies'
  | 'Startups';

export interface FresherEligibilitySpec {
  eligibleDegrees: string[];
  minCgpa: number;
  activeBacklogsAllowed: boolean;
  graduationBatches: number[];
  notes: string;
}

export interface CompanyItem {
  id: string;
  name: string;
  category: CompanyCategory;
  tier: CompanyTier;
  industry: string;
  location: string;
  locations: string[];
  roles: string[];
  ctcRangeLpa: string;
  fixedPaySharePct: number;
  hiringStatus: 'Actively Hiring' | 'Upcoming Drive' | 'Off-Campus Open';
  difficulty: 'High' | 'Very High' | 'Moderate';
  fresherEligibility: FresherEligibilitySpec;
  requiredSkills: string[];
  assessmentTopics: string[];
  interviewRounds: string[];
  hiringNotes: string;
  applicationUrl: string;
  isTargeted: boolean;
  overview: string;
}

export interface SalaryBenchmark {
  id: string;
  companyName?: string | null;
  companyCategory?: CompanyCategory;
  role: string;
  city: 'Bengaluru' | 'Hyderabad' | 'Pune' | 'Delhi NCR' | 'Mumbai' | 'Chennai' | 'Remote';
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
  verificationStatus: 'verified' | 'student_reported' | 'sample_reference';
  sampleSize: number;
}

export interface RoadmapTask {
  id: string;
  title: string;
  estimatedHours: number;
  completed: boolean;
  resourceLabel: string;
}

export interface RoadmapPhase {
  id: string;
  phaseNumber: number;
  title: string;
  category: SkillCategory;
  summary: string;
  targetWeek: string;
  tasks: RoadmapTask[];
}

export interface ResumeVersion {
  id: string;
  label: string;
  targetRole: TargetRole;
  updatedAt: string;
  fileName: string;
  rawText: string;
  appliedSuggestions: string[];
}

export type ApplicationStage =
  | 'Saved'
  | 'Applied'
  | 'Online Assessment'
  | 'Interview'
  | 'Offer'
  | 'Rejected';

export interface JobApplication {
  id: string;
  company: string;
  role: string;
  location: string;
  stage: ApplicationStage;
  ctcLabel: string;
  appliedDate: string;
  nextMilestoneDate?: string;
  resumeVersionId: string;
  matchScore: number;
  source: 'Campus Drive' | 'Company Career Site' | 'Referral' | 'Chrome Extension';
  notes: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  route: string;
}

export interface UserPreferences {
  weeklyStudyGoalHours: number;
  dailyStudyGoalMinutes: number;
  compactMode: boolean;
  reducedMotion: boolean;
  emailDigest: boolean;
  assessmentReminders: boolean;
  driveAlerts: boolean;
}

export type SupportedPlatformId =
  | 'leetcode'
  | 'geeksforgeeks'
  | 'codeforces'
  | 'github'
  | 'gitlab'
  | 'coursera'
  | 'udemy'
  | 'nptel'
  | 'exusskills'
  | 'linkedin'
  | 'internshala';

export type CapabilityMode =
  | 'official_public_api'
  | 'oauth_or_token_api'
  | 'url_upload_import_only';

export type EvidenceClassification =
  | 'verified'
  | 'unverified'
  | 'manually_submitted'
  | 'imported';

export interface PlatformDescriptor {
  id: SupportedPlatformId;
  displayName: string;
  category: 'coding' | 'vcs' | 'courses' | 'career';
  capabilityMode: CapabilityMode;
  supportsLiveSync: boolean;
  supportedImportFormats: string[];
  urlHostHints: string[];
  limitations: string;
}

export interface PlatformConnectionRecord {
  id: string;
  platform: SupportedPlatformId;
  username: string;
  profileUrl: string;
  connectionStatus: 'connected' | 'manual_only' | 'sync_error' | 'disconnected';
  capabilityMode: CapabilityMode;
  verificationStatus: EvidenceClassification;
  verifiedAt: string | null;
  lastSyncedAt: string | null;
  metricsJson: Record<string, unknown>;
  limitationsNote: string;
}

export interface CertificateRecord {
  id: string;
  title: string;
  issuer: string;
  credentialId?: string;
  credentialUrl?: string;
  issuedOn?: string;
  fileName?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  sourcePlatform: string;
  verificationStatus: EvidenceClassification;
  verifiedAt: string | null;
  createdAt: string;
}

export interface EvidenceWalletItem {
  id: string;
  entityType: 'certificates' | 'projects' | 'internships' | 'skill_evidence' | 'platform_connections';
  title: string;
  subtitle: string;
  sourcePlatform: string;
  verificationStatus: EvidenceClassification;
  verificationDate: string | null;
  createdAt: string;
  referenceUrl: string | null;
  hasUploadedFile: boolean;
}

export interface GitHubRepoAnalysis {
  owner: string;
  repo: string;
  fullName: string;
  url: string;
  description: string | null;
  defaultBranch: string;
  topics: string[];
  license: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  archived: boolean;
  pushedAt: string;
  languages: { name: string; bytes: number; percentage: number }[];
  structure: {
    totalFilesSampled: number;
    truncatedTree: boolean;
    topLevelDirectories: string[];
    hasSrcDirectory: boolean;
    hasTestsDirectory: boolean;
    hasDocsDirectory: boolean;
    hasCiWorkflow: boolean;
    hasDockerConfig: boolean;
    hasDependencyManifest: boolean;
  };
  commitHistory: {
    sampledCount: number;
    uniqueAuthors: number;
    latestCommitDate: string | null;
    oldestSampledDate: string | null;
    descriptiveMessageRatioPct: number;
    recentMessages: string[];
  };
  documentation: {
    hasReadme: boolean;
    readmeLengthChars: number;
    headings: string[];
    hasSetupSection: boolean;
    hasUsageOrApiSection: boolean;
  };
  complexityIndicators: {
    level: 'Introductory' | 'Moderate' | 'Substantial';
    signals: string[];
    notes: string[];
  };
  disclaimer: string;
  analyzedAt: string;
}

export interface InternshipRecord {
  id: string;
  companyName: string;
  roleTitle: string;
  location?: string;
  startDate: string;
  endDate?: string | null;
  isCurrent?: boolean;
  highlights: string;
  sourcePlatform: string;
  verificationStatus: EvidenceClassification;
  verifiedByOfficer: boolean;
}
