import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEMO_ACHIEVEMENTS,
  DEMO_APPLICATIONS,
  DEMO_ASSESSMENTS,
  DEMO_CERTIFICATES,
  DEMO_COMPANIES,
  DEMO_GITHUB_ANALYSES,
  DEMO_INTERNSHIPS,
  DEMO_NEXT_ACTIONS,
  DEMO_NOTIFICATIONS,
  DEMO_PLATFORM_CONNECTIONS,
  DEMO_PREFERENCES,
  DEMO_PROFILE,
  DEMO_RESUMES,
  DEMO_ROADMAP,
  DEMO_SALARY_BENCHMARKS,
  DEMO_SKILLS,
  DEMO_STUDY_SESSIONS,
  DEMO_SUBMISSION_HISTORY,
} from '../data/mockData';
import {
  AchievementItem,
  ApplicationStage,
  AssessmentItem,
  AssessmentSubmissionRecord,
  CertificateRecord,
  CompanyItem,
  EvidenceWalletItem,
  GitHubRepoAnalysis,
  InternshipRecord,
  JobApplication,
  NextActionItem,
  NotificationItem,
  PlatformConnectionRecord,
  ResumeVersion,
  RoadmapPhase,
  SalaryBenchmark,
  SkillItem,
  StudentProfile,
  StudentProject,
  StudySession,
  ThemeMode,
  UserPreferences,
} from '../types';
import {
  clearExtensionSessionsOnBackend,
  createManualSessionOnBackend,
  fetchCertificatesFromBackend,
  fetchInternshipsFromBackend,
  fetchLearningSessionsFromBackend,
  fetchPlatformsFromBackend,
  fetchProfileFromBackend,
  fetchProjectsFromBackend,
} from '../services/apiClient';
import {
  buildIntelligenceInputFromAppState,
  computeSkillIntelligence,
  SkillIntelligenceReport,
} from '../intelligence/skillIntelligenceEngine';
import {
  AdaptiveRoadmapReport,
  AdaptiveRoadmapTask,
  buildRoadmapReportView,
  generateAdaptiveRoadmap,
  rebalanceAdaptiveSchedule,
  recommendCoursesForStudent,
} from '../intelligence/aiCareerEngine';
import { computeReadiness, ReadinessBreakdown } from '../utils/readiness';

const STORAGE_KEY = 'placementiq_demo_v1';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: 'info' | 'success' | 'warning';
}

interface PersistedState {
  theme: ThemeMode;
  signedOut: boolean;
  backendToken: string | null;
  profile: StudentProfile;
  skills: SkillItem[];
  sessions: StudySession[];
  assessments: AssessmentItem[];
  achievements: AchievementItem[];
  nextActions: NextActionItem[];
  companies: CompanyItem[];
  salaryBenchmarks: SalaryBenchmark[];
  roadmap: RoadmapPhase[];
  adaptivePlanConfig: {
    targetCompany: string;
    targetRole: string;
    weeklyHoursAvailable: number;
    placementDeadline: string;
  };
  adaptiveTasks: AdaptiveRoadmapTask[];
  adaptiveAdjustmentNote: string;
  resumes: ResumeVersion[];
  applications: JobApplication[];
  notifications: NotificationItem[];
  preferences: UserPreferences;
  platformConnections: PlatformConnectionRecord[];
  certificates: CertificateRecord[];
  internships: InternshipRecord[];
  githubAnalyses: Record<string, GitHubRepoAnalysis>;
  assessmentSubmissions: AssessmentSubmissionRecord[];
}

const DEFAULT_STATE: PersistedState = {
  theme: 'light',
  signedOut: false,
  backendToken: null,
  profile: DEMO_PROFILE,
  skills: DEMO_SKILLS,
  sessions: DEMO_STUDY_SESSIONS,
  assessments: DEMO_ASSESSMENTS,
  achievements: DEMO_ACHIEVEMENTS,
  nextActions: DEMO_NEXT_ACTIONS,
  companies: DEMO_COMPANIES,
  salaryBenchmarks: DEMO_SALARY_BENCHMARKS,
  roadmap: DEMO_ROADMAP,
  adaptivePlanConfig: {
    targetCompany: 'Razorpay',
    targetRole: 'Full-Stack Engineer',
    weeklyHoursAvailable: 14,
    placementDeadline: '2027-01-31',
  },
  adaptiveTasks: [],
  adaptiveAdjustmentNote: '',
  resumes: DEMO_RESUMES,
  applications: DEMO_APPLICATIONS,
  notifications: DEMO_NOTIFICATIONS,
  preferences: DEMO_PREFERENCES,
  platformConnections: DEMO_PLATFORM_CONNECTIONS,
  certificates: DEMO_CERTIFICATES,
  internships: DEMO_INTERNSHIPS,
  githubAnalyses: DEMO_GITHUB_ANALYSES,
  assessmentSubmissions: DEMO_SUBMISSION_HISTORY,
};

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const targetedNames = new Set(
      (parsed.companies ?? []).filter((c) => c.isTargeted).map((c) => c.name.toLowerCase())
    );
    const mergedCompanies =
      parsed.companies && parsed.companies.length >= DEMO_COMPANIES.length && parsed.companies[0]?.category
        ? parsed.companies
        : DEMO_COMPANIES.map((dc) => ({
            ...dc,
            isTargeted: targetedNames.size > 0 ? targetedNames.has(dc.name.toLowerCase()) : dc.isTargeted,
          }));
    const mergedSalaries =
      parsed.salaryBenchmarks && parsed.salaryBenchmarks[0]?.verificationStatus
        ? parsed.salaryBenchmarks
        : DEMO_SALARY_BENCHMARKS;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      companies: mergedCompanies,
      salaryBenchmarks: mergedSalaries,
      profile: { ...DEFAULT_STATE.profile, ...(parsed.profile ?? {}) },
      preferences: { ...DEFAULT_STATE.preferences, ...(parsed.preferences ?? {}) },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

interface AppContextValue {
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  isAuthenticated: boolean;
  signInDemo: (customProfile?: Partial<StudentProfile>) => void;
  signOutDemo: () => void;
  profile: StudentProfile;
  updateProfile: (patch: Partial<StudentProfile>) => void;
  addProject: (project: Omit<StudentProject, 'id'>) => void;
  deleteProject: (projectId: string) => void;
  skills: SkillItem[];
  updateSkillLevel: (skillId: string, level: number) => void;
  sessions: StudySession[];
  addStudySession: (session: Omit<StudySession, 'id'>) => void;
  deleteStudySession: (sessionId: string) => void;
  clearExtensionSessions: () => Promise<void>;
  importExtensionSessions: (items: StudySession[]) => void;
  assessments: AssessmentItem[];
  submitAssessmentAttempt: (assessmentId: string, score: number, accuracyPct?: number) => void;
  assessmentSubmissions: AssessmentSubmissionRecord[];
  recordAssessmentSubmission: (submission: Omit<AssessmentSubmissionRecord, 'id' | 'submittedAt'>) => void;
  achievements: AchievementItem[];
  nextActions: NextActionItem[];
  toggleNextAction: (actionId: string) => void;
  companies: CompanyItem[];
  toggleCompanyTarget: (companyId: string) => void;
  salaryBenchmarks: SalaryBenchmark[];
  addSalaryBenchmark: (record: Omit<SalaryBenchmark, 'id' | 'verificationStatus'>) => void;
  roadmap: RoadmapPhase[];
  toggleRoadmapTask: (phaseId: string, taskId: string) => void;
  adaptivePlanConfig: PersistedState['adaptivePlanConfig'];
  adaptiveRoadmap: AdaptiveRoadmapReport;
  regenerateAdaptivePlan: (config: {
    targetCompany: string;
    targetRole: string;
    weeklyHoursAvailable: number;
    placementDeadline: string;
    weakTopics?: string[];
  }) => void;
  toggleAdaptiveTask: (taskId: string) => void;
  rebalanceAdaptivePlan: () => void;
  resumes: ResumeVersion[];
  addResumeVersion: (resume: Omit<ResumeVersion, 'id' | 'updatedAt' | 'appliedSuggestions'>) => string;
  updateResumeText: (resumeId: string, rawText: string, suggestionId?: string) => void;
  applications: JobApplication[];
  addApplication: (app: Omit<JobApplication, 'id'>) => void;
  updateApplicationStage: (appId: string, stage: ApplicationStage) => void;
  updateApplicationNotes: (appId: string, notes: string, nextMilestoneDate?: string) => void;
  deleteApplication: (appId: string) => void;
  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  readiness: ReadinessBreakdown;
  backendToken: string | null;
  setBackendToken: (token: string | null) => void;
  hydrateFromBackend: (token: string) => Promise<void>;
  platformConnections: PlatformConnectionRecord[];
  upsertPlatformConnection: (conn: PlatformConnectionRecord) => void;
  certificates: CertificateRecord[];
  addCertificate: (cert: CertificateRecord) => void;
  removeCertificate: (certId: string) => void;
  internships: InternshipRecord[];
  addInternship: (intern: Omit<InternshipRecord, 'id' | 'verificationStatus' | 'verifiedByOfficer' | 'sourcePlatform'>) => void;
  removeInternship: (internId: string) => void;
  githubAnalyses: Record<string, GitHubRepoAnalysis>;
  recordGitHubAnalysis: (analysis: GitHubRepoAnalysis) => void;
  skillIntelligence: SkillIntelligenceReport;
  evidenceWallet: EvidenceWalletItem[];
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    state.theme === 'system' ? (systemDark ? 'dark' : 'light') : state.theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (state.preferences.reducedMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }
  }, [resolvedTheme, state.preferences.reducedMotion]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in demo mode
    }
  }, [state]);

  const pushToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const setTheme = (theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  };

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: resolvedTheme === 'dark' ? 'light' : 'dark',
    }));
  };

  const signInDemo = (customProfile?: Partial<StudentProfile>) => {
    setState((prev) => ({
      ...prev,
      signedOut: false,
      profile: customProfile ? { ...prev.profile, ...customProfile } : prev.profile,
    }));
  };

  const signOutDemo = () => {
    setState((prev) => ({ ...prev, signedOut: true }));
    pushToast({ title: 'Signed out of demo session', tone: 'info' });
  };

  const updateProfile = (patch: Partial<StudentProfile>) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
    pushToast({ title: 'Profile saved locally', description: 'Demo workspace updated.', tone: 'success' });
  };

  const addProject = (project: Omit<StudentProject, 'id'>) => {
    const newProject: StudentProject = { ...project, id: `proj-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, projects: [newProject, ...prev.profile.projects] },
    }));
    pushToast({ title: 'Project added', description: newProject.title, tone: 'success' });
  };

  const deleteProject = (projectId: string) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        projects: prev.profile.projects.filter((p) => p.id !== projectId),
      },
    }));
    pushToast({ title: 'Project removed', tone: 'info' });
  };

  const updateSkillLevel = (skillId: string, level: number) => {
    const clamped = Math.max(0, Math.min(100, level));
    setState((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.id === skillId
          ? {
              ...s,
              currentLevel: clamped,
              lastPracticed: '2026-12-08',
              priority: s.targetLevel - clamped >= 15 ? 'high' : s.targetLevel - clamped >= 5 ? 'medium' : 'low',
            }
          : s
      ),
    }));
  };

  const addStudySession = (session: Omit<StudySession, 'id'>) => {
    const newSession: StudySession = {
      source: 'manual',
      platform: 'manual',
      ...session,
      id: `ss-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      sessions: [newSession, ...prev.sessions],
    }));
    if (state.backendToken && newSession.source === 'manual') {
      void createManualSessionOnBackend(state.backendToken, {
        sessionDate: newSession.date,
        topic: newSession.topic,
        category: newSession.category,
        durationMinutes: newSession.minutes,
        resourceType: newSession.resourceType,
        notes: newSession.notes,
      }).catch(() => {});
    }
    pushToast({
      title: 'Study session logged',
      description: `${session.minutes}m on ${session.topic}`,
      tone: 'success',
    });
  };

  const deleteStudySession = (sessionId: string) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId),
    }));
    pushToast({ title: 'Session deleted', tone: 'info' });
  };

  const clearExtensionSessions = async () => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.source !== 'extension'),
    }));
    if (state.backendToken) {
      await clearExtensionSessionsOnBackend(state.backendToken).catch(() => {});
    }
    pushToast({ title: 'Extension tracking history cleared', tone: 'info' });
  };

  const importExtensionSessions = (items: StudySession[]) => {
    setState((prev) => {
      const existingIds = new Set(prev.sessions.map((s) => s.id));
      const fresh = items.filter((i) => !existingIds.has(i.id));
      return {
        ...prev,
        sessions: [...fresh, ...prev.sessions],
      };
    });
    pushToast({ title: `Imported ${items.length} extension session(s)`, tone: 'success' });
  };

  const submitAssessmentAttempt = (assessmentId: string, score: number, accuracyPct?: number) => {
    const percentile = Math.min(99, Math.max(25, Math.round(score * 0.96 + 4)));
    setState((prev) => {
      const target = prev.assessments.find((a) => a.id === assessmentId);
      const updatedAssessments = prev.assessments.map((a) =>
        a.id === assessmentId
          ? {
              ...a,
              status: 'completed' as const,
              score,
              accuracyPct: accuracyPct ?? score,
              percentile,
              completedDate: '2026-12-08',
            }
          : a
      );
      const updatedSkills = target
        ? prev.skills.map((s) =>
            s.name === target.topic
              ? {
                  ...s,
                  currentLevel: Math.min(100, Math.max(s.currentLevel, Math.round((s.currentLevel + score) / 2))),
                  lastPracticed: '2026-12-08',
                }
              : s
          )
        : prev.skills;

      return {
        ...prev,
        assessments: updatedAssessments,
        skills: updatedSkills,
      };
    });
    pushToast({
      title: 'Assessment completed',
      description: `Scored ${score}/100 · Readiness recalculated`,
      tone: 'success',
    });
  };

  const recordAssessmentSubmission = (sub: Omit<AssessmentSubmissionRecord, 'id' | 'submittedAt'>) => {
    const entry: AssessmentSubmissionRecord = {
      ...sub,
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      submittedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      assessmentSubmissions: [entry, ...prev.assessmentSubmissions],
    }));
  };

  const toggleNextAction = (actionId: string) => {
    setState((prev) => ({
      ...prev,
      nextActions: prev.nextActions.map((a) => (a.id === actionId ? { ...a, completed: !a.completed } : a)),
    }));
  };

  const toggleCompanyTarget = (companyId: string) => {
    setState((prev) => {
      const target = prev.companies.find((c) => c.id === companyId);
      const nextTargeted = target ? !target.isTargeted : true;
      pushToast({
        title: nextTargeted ? `Added ${target?.name ?? 'company'} to targets` : `Removed ${target?.name ?? 'company'} from targets`,
        tone: 'info',
      });
      return {
        ...prev,
        companies: prev.companies.map((c) => (c.id === companyId ? { ...c, isTargeted: !c.isTargeted } : c)),
      };
    });
  };

  const toggleRoadmapTask = (phaseId: string, taskId: string) => {
    setState((prev) => ({
      ...prev,
      roadmap: prev.roadmap.map((p) =>
        p.id === phaseId
          ? {
              ...p,
              tasks: p.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
            }
          : p
      ),
    }));
  };

  const addResumeVersion = (resume: Omit<ResumeVersion, 'id' | 'updatedAt' | 'appliedSuggestions'>): string => {
    const id = `res-${Date.now()}`;
    const newResume: ResumeVersion = {
      ...resume,
      id,
      updatedAt: '2026-12-08',
      appliedSuggestions: [],
    };
    setState((prev) => ({ ...prev, resumes: [newResume, ...prev.resumes] }));
    pushToast({ title: 'Resume draft added', description: resume.label, tone: 'success' });
    return id;
  };

  const updateResumeText = (resumeId: string, rawText: string, suggestionId?: string) => {
    setState((prev) => ({
      ...prev,
      resumes: prev.resumes.map((r) =>
        r.id === resumeId
          ? {
              ...r,
              rawText,
              updatedAt: '2026-12-08',
              appliedSuggestions:
                suggestionId && !r.appliedSuggestions.includes(suggestionId)
                  ? [...r.appliedSuggestions, suggestionId]
                  : r.appliedSuggestions,
            }
          : r
      ),
    }));
  };

  const addApplication = (app: Omit<JobApplication, 'id'>) => {
    const newApp: JobApplication = { ...app, id: `app-${Date.now()}` };
    setState((prev) => ({ ...prev, applications: [newApp, ...prev.applications] }));
    pushToast({ title: 'Application tracked', description: `${app.company} · ${app.role}`, tone: 'success' });
  };

  const updateApplicationStage = (appId: string, stage: ApplicationStage) => {
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) => (a.id === appId ? { ...a, stage } : a)),
    }));
    pushToast({ title: `Stage updated to ${stage}`, tone: 'info' });
  };

  const updateApplicationNotes = (appId: string, notes: string, nextMilestoneDate?: string) => {
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === appId ? { ...a, notes, nextMilestoneDate: nextMilestoneDate ?? a.nextMilestoneDate } : a
      ),
    }));
    pushToast({ title: 'Application updated', tone: 'success' });
  };

  const deleteApplication = (appId: string) => {
    setState((prev) => ({
      ...prev,
      applications: prev.applications.filter((a) => a.id !== appId),
    }));
    pushToast({ title: 'Application removed', tone: 'info' });
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const updatePreferences = (patch: Partial<UserPreferences>) => {
    setState((prev) => ({ ...prev, preferences: { ...prev.preferences, ...patch } }));
  };

  const addSalaryBenchmark = (record: Omit<SalaryBenchmark, 'id' | 'verificationStatus'>) => {
    const entry: SalaryBenchmark = {
      ...record,
      id: `sal-user-${Date.now()}`,
      verificationStatus: 'student_reported',
    };
    setState((prev) => ({ ...prev, salaryBenchmarks: [entry, ...prev.salaryBenchmarks] }));
    pushToast({
      title: 'Compensation record added (Unverified)',
      description: 'Marked clearly as Student Reported in Salary Intelligence.',
      tone: 'success',
    });
  };

  const resetDemoData = () => {
    setState(DEFAULT_STATE);
    localStorage.removeItem(STORAGE_KEY);
    pushToast({ title: 'Demo workspace reset', description: 'Restored initial sample dataset.', tone: 'info' });
  };

  const setBackendToken = (token: string | null) => {
    setState((prev) => ({ ...prev, backendToken: token }));
  };

  const hydrateFromBackend = async (token: string) => {
    const [remoteProfile, remotePlatforms, remoteCerts, remoteProjects, remoteInternships, remoteSessions] =
      await Promise.all([
        fetchProfileFromBackend(token),
        fetchPlatformsFromBackend(token),
        fetchCertificatesFromBackend(token),
        fetchProjectsFromBackend(token),
        fetchInternshipsFromBackend(token).catch(() => []),
        fetchLearningSessionsFromBackend(token).catch(() => []),
      ]);

    setState((prev) => ({
      ...prev,
      backendToken: token,
      profile: {
        ...prev.profile,
        name: remoteProfile.full_name || prev.profile.name,
        email: remoteProfile.email || prev.profile.email,
        college: remoteProfile.college ?? prev.profile.college,
        degree: remoteProfile.degree ?? prev.profile.degree,
        branch: remoteProfile.branch ?? prev.profile.branch,
        graduationYear: remoteProfile.graduation_year ?? prev.profile.graduationYear,
        cgpa: remoteProfile.cgpa ?? prev.profile.cgpa,
        targetRole: (remoteProfile.target_role as StudentProfile['targetRole']) ?? prev.profile.targetRole,
        targetCompanies: remoteProfile.target_companies ?? prev.profile.targetCompanies,
        technicalSkills: remoteProfile.technical_skills ?? prev.profile.technicalSkills,
        preferredLocations: remoteProfile.preferred_locations ?? prev.profile.preferredLocations,
        headline: remoteProfile.headline ?? prev.profile.headline,
        bio: remoteProfile.bio ?? prev.profile.bio,
        githubUrl: remoteProfile.github_url ?? prev.profile.githubUrl,
        linkedinUrl: remoteProfile.linkedin_url ?? prev.profile.linkedinUrl,
        portfolioUrl: remoteProfile.portfolio_url ?? prev.profile.portfolioUrl,
        projects: remoteProjects.length > 0 ? remoteProjects : prev.profile.projects,
      },
      platformConnections: remotePlatforms,
      certificates: remoteCerts,
      internships: remoteInternships,
      sessions: remoteSessions.length > 0 ? remoteSessions : prev.sessions,
    }));
  };

  const upsertPlatformConnection = (conn: PlatformConnectionRecord) => {
    setState((prev) => {
      const exists = prev.platformConnections.some((p) => p.platform === conn.platform);
      return {
        ...prev,
        platformConnections: exists
          ? prev.platformConnections.map((p) => (p.platform === conn.platform ? conn : p))
          : [conn, ...prev.platformConnections],
      };
    });
  };

  const addCertificate = (cert: CertificateRecord) => {
    setState((prev) => ({ ...prev, certificates: [cert, ...prev.certificates] }));
  };

  const removeCertificate = (certId: string) => {
    setState((prev) => ({
      ...prev,
      certificates: prev.certificates.filter((c) => c.id !== certId),
    }));
  };

  const addInternship = (
    intern: Omit<InternshipRecord, 'id' | 'verificationStatus' | 'verifiedByOfficer' | 'sourcePlatform'>
  ) => {
    const newIntern: InternshipRecord = {
      ...intern,
      id: `intern-${Date.now()}`,
      sourcePlatform: 'direct',
      verificationStatus: 'manually_submitted',
      verifiedByOfficer: false,
    };
    setState((prev) => ({ ...prev, internships: [newIntern, ...prev.internships] }));
    pushToast({ title: 'Internship added', description: `${intern.roleTitle} @ ${intern.companyName} (Pending verification)`, tone: 'success' });
  };

  const removeInternship = (internId: string) => {
    setState((prev) => ({
      ...prev,
      internships: prev.internships.filter((i) => i.id !== internId),
    }));
    pushToast({ title: 'Internship removed', tone: 'info' });
  };

  const recordGitHubAnalysis = (analysis: GitHubRepoAnalysis) => {
    setState((prev) => ({
      ...prev,
      githubAnalyses: {
        ...prev.githubAnalyses,
        [analysis.url]: analysis,
        [analysis.repo]: analysis,
      },
    }));
  };

  const evidenceWallet = useMemo<EvidenceWalletItem[]>(() => {
    const items: EvidenceWalletItem[] = [];
    for (const c of state.certificates) {
      items.push({
        id: c.id,
        entityType: 'certificates',
        title: c.title,
        subtitle: `Issued by ${c.issuer}${c.fileName ? ` · ${c.fileName}` : ''}`,
        sourcePlatform: c.sourcePlatform,
        verificationStatus: c.verificationStatus,
        verificationDate: c.verifiedAt,
        createdAt: c.createdAt,
        referenceUrl: c.credentialUrl ?? null,
        hasUploadedFile: Boolean(c.fileName),
      });
    }
    for (const p of state.profile.projects) {
      items.push({
        id: p.id,
        entityType: 'projects',
        title: p.title,
        subtitle: p.impactMetric || p.summary,
        sourcePlatform: p.repoUrl.includes('github.com') ? 'github' : 'direct',
        verificationStatus: p.repoUrl.includes('github.com') ? 'unverified' : 'manually_submitted',
        verificationDate: null,
        createdAt: '2026-11-24T00:00:00Z',
        referenceUrl: p.repoUrl || null,
        hasUploadedFile: false,
      });
    }
    for (const pl of state.platformConnections) {
      items.push({
        id: pl.id,
        entityType: 'platform_connections',
        title: `${pl.platform.toUpperCase()} (@${pl.username})`,
        subtitle: `Status: ${pl.connectionStatus}`,
        sourcePlatform: pl.platform,
        verificationStatus: pl.verificationStatus,
        verificationDate: pl.verifiedAt ?? pl.lastSyncedAt,
        createdAt: pl.lastSyncedAt ?? '2026-12-01T00:00:00Z',
        referenceUrl: pl.profileUrl,
        hasUploadedFile: false,
      });
    }
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [state.certificates, state.profile.projects, state.platformConnections]);

  const skillIntelligence = useMemo<SkillIntelligenceReport>(
    () =>
      computeSkillIntelligence(
        buildIntelligenceInputFromAppState({
          profile: state.profile,
          assessments: state.assessments,
          submissions: state.assessmentSubmissions,
          certificates: state.certificates,
          internships: state.internships,
          platforms: state.platformConnections,
          studySessions: state.sessions,
          companies: state.companies,
          githubAnalyses: state.githubAnalyses,
        })
      ),
    [
      state.profile,
      state.assessments,
      state.assessmentSubmissions,
      state.certificates,
      state.internships,
      state.platformConnections,
      state.sessions,
      state.companies,
      state.githubAnalyses,
    ]
  );

  // Seed initial adaptive roadmap tasks cleanly if empty on first visit
  const activeAdaptiveTasks = useMemo<AdaptiveRoadmapTask[]>(() => {
    if (state.adaptiveTasks && state.adaptiveTasks.length > 0) {
      return state.adaptiveTasks;
    }
    const seedReport = generateAdaptiveRoadmap({
      skillReport: skillIntelligence,
      companies: state.companies,
      targetCompany: state.adaptivePlanConfig.targetCompany,
      targetRole: state.adaptivePlanConfig.targetRole,
      weeklyHoursAvailable: state.adaptivePlanConfig.weeklyHoursAvailable,
      placementDeadline: state.adaptivePlanConfig.placementDeadline,
      referenceDate: '2026-12-08',
      injectSampleOverdueTask: true,
    });
    return [...seedReport.missedTasks, ...seedReport.weeklyRoadmap.flatMap((w) => w.tasks.filter((t) => !t.missed))];
  }, [state.adaptiveTasks, skillIntelligence, state.companies, state.adaptivePlanConfig]);

  const adaptiveRoadmap = useMemo<AdaptiveRoadmapReport>(() => {
    const refDate = '2026-12-08';
    const msDiff = Math.max(7, Math.round((Date.parse(state.adaptivePlanConfig.placementDeadline) - Date.parse(refDate)) / 86400000));
    const courses = recommendCoursesForStudent({
      skillReport: skillIntelligence,
      companies: state.companies,
      targetCompany: state.adaptivePlanConfig.targetCompany,
      limit: 8,
    });
    return buildRoadmapReportView({
      tasks: activeAdaptiveTasks,
      skillReport: skillIntelligence,
      companies: state.companies,
      targetCompany: state.adaptivePlanConfig.targetCompany,
      targetRole: state.adaptivePlanConfig.targetRole,
      placementDeadline: state.adaptivePlanConfig.placementDeadline,
      weeksRemaining: Math.max(1, Math.min(16, Math.ceil(msDiff / 7))),
      weeklyHoursAvailable: state.adaptivePlanConfig.weeklyHoursAvailable,
      referenceDate: refDate,
      weakTopicsAddressed: skillIntelligence.weaknesses.map((w) => w.subject).slice(0, 8),
      courses,
      adjustmentSummary:
        state.adaptiveAdjustmentNote ||
        `Active adaptive schedule for ${state.adaptivePlanConfig.targetCompany} (${state.adaptivePlanConfig.targetRole}) at ${state.adaptivePlanConfig.weeklyHoursAvailable} hrs/wk.`,
    });
  }, [activeAdaptiveTasks, skillIntelligence, state.companies, state.adaptivePlanConfig, state.adaptiveAdjustmentNote]);

  const regenerateAdaptivePlan = (config: {
    targetCompany: string;
    targetRole: string;
    weeklyHoursAvailable: number;
    placementDeadline: string;
    weakTopics?: string[];
  }) => {
    const generated = generateAdaptiveRoadmap({
      skillReport: skillIntelligence,
      companies: state.companies,
      targetCompany: config.targetCompany,
      targetRole: config.targetRole,
      weakTopics: config.weakTopics,
      weeklyHoursAvailable: config.weeklyHoursAvailable,
      placementDeadline: config.placementDeadline,
      referenceDate: '2026-12-08',
    });
    setState((prev) => ({
      ...prev,
      adaptivePlanConfig: {
        targetCompany: config.targetCompany,
        targetRole: config.targetRole,
        weeklyHoursAvailable: config.weeklyHoursAvailable,
        placementDeadline: config.placementDeadline,
      },
      adaptiveTasks: generated.weeklyRoadmap.flatMap((w) => w.tasks),
      adaptiveAdjustmentNote: generated.adjustmentSummary,
    }));
    pushToast({
      title: `Generated plan for ${config.targetCompany}`,
      description: `${generated.totalTasksCount} tasks scheduled ahead of ${config.placementDeadline}.`,
      tone: 'success',
    });
  };

  const toggleAdaptiveTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      adaptiveTasks: activeAdaptiveTasks.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed, missed: !t.completed ? false : t.scheduledDate < '2026-12-08' } : t
      ),
    }));
  };

  const rebalanceAdaptivePlan = () => {
    const rebalanced = rebalanceAdaptiveSchedule({
      existingTasks: activeAdaptiveTasks,
      skillReport: skillIntelligence,
      companies: state.companies,
      targetCompany: state.adaptivePlanConfig.targetCompany,
      targetRole: state.adaptivePlanConfig.targetRole,
      weeklyHoursAvailable: state.adaptivePlanConfig.weeklyHoursAvailable,
      placementDeadline: state.adaptivePlanConfig.placementDeadline,
      referenceDate: '2026-12-08',
    });
    setState((prev) => ({
      ...prev,
      adaptiveTasks: rebalanced.weeklyRoadmap.flatMap((w) => w.tasks),
      adaptiveAdjustmentNote: rebalanced.adjustmentSummary,
    }));
    pushToast({
      title: 'Adaptive Schedule Rebalanced',
      description: rebalanced.adjustmentSummary,
      tone: 'success',
    });
  };

  const readiness = useMemo(
    () =>
      computeReadiness({
        profile: state.profile,
        skills: state.skills,
        assessments: state.assessments,
        roadmap: state.roadmap,
        sessions: state.sessions,
        actions: state.nextActions,
        resumes: state.resumes,
      }),
    [state.profile, state.skills, state.assessments, state.roadmap, state.sessions, state.nextActions, state.resumes]
  );

  const value: AppContextValue = {
    theme: state.theme,
    resolvedTheme,
    setTheme,
    toggleTheme,
    isAuthenticated: !state.signedOut,
    signInDemo,
    signOutDemo,
    profile: state.profile,
    updateProfile,
    addProject,
    deleteProject,
    skills: state.skills,
    updateSkillLevel,
    sessions: state.sessions,
    addStudySession,
    deleteStudySession,
    clearExtensionSessions,
    importExtensionSessions,
    assessments: state.assessments,
    submitAssessmentAttempt,
    assessmentSubmissions: state.assessmentSubmissions,
    recordAssessmentSubmission,
    achievements: state.achievements,
    nextActions: state.nextActions,
    toggleNextAction,
    companies: state.companies,
    toggleCompanyTarget,
    salaryBenchmarks: state.salaryBenchmarks,
    addSalaryBenchmark,
    roadmap: state.roadmap,
    toggleRoadmapTask,
    adaptivePlanConfig: state.adaptivePlanConfig,
    adaptiveRoadmap,
    regenerateAdaptivePlan,
    toggleAdaptiveTask,
    rebalanceAdaptivePlan,
    resumes: state.resumes,
    addResumeVersion,
    updateResumeText,
    applications: state.applications,
    addApplication,
    updateApplicationStage,
    updateApplicationNotes,
    deleteApplication,
    notifications: state.notifications,
    markAllNotificationsRead,
    markNotificationRead,
    preferences: state.preferences,
    updatePreferences,
    readiness,
    backendToken: state.backendToken,
    setBackendToken,
    hydrateFromBackend,
    platformConnections: state.platformConnections,
    upsertPlatformConnection,
    certificates: state.certificates,
    addCertificate,
    removeCertificate,
    internships: state.internships,
    addInternship,
    removeInternship,
    githubAnalyses: state.githubAnalyses,
    recordGitHubAnalysis,
    skillIntelligence,
    evidenceWallet,
    toasts,
    pushToast,
    dismissToast,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
