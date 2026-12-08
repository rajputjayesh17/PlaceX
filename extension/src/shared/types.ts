export type SubjectCategory =
  | 'DSA & Algorithms'
  | 'Backend & Systems'
  | 'Frontend'
  | 'Databases & Cloud'
  | 'CS Fundamentals'
  | 'Project Build'
  | 'Coursework (General)';

export type IdleState = 'active' | 'idle' | 'locked';

export interface ApprovedPlatformRule {
  id: string;
  displayName: string;
  hostPatterns: string[];
  defaultSubject: SubjectCategory;
  isCustom?: boolean;
}

export interface TrackedSession {
  id: string;
  sessionDate: string; // YYYY-MM-DD
  platform: string;
  platformDisplayName: string;
  topic: string;
  category: SubjectCategory;
  durationSeconds: number;
  source: 'extension' | 'manual';
  startedAt: string;
  endedAt: string;
  synced: boolean;
}

export interface TrackerRuntimeState {
  consentGiven: boolean;
  trackingEnabled: boolean;
  paused: boolean;
  windowFocused: boolean;
  idleState: IdleState;
  activeTabId: number | null;
  activePlatformId: string | null;
  activePlatformName: string | null;
  activeTopic: string | null;
  activeCategory: SubjectCategory | null;
  segmentStartedAtMs: number | null;
  dailyGoalMinutes: number;
  customDomains: string[];
  apiBaseUrl: string;
  lastSyncedAt: string | null;
}

export interface LearningTimeReport {
  dailyMinutes: number;
  weeklyMinutes: number;
  monthlyMinutes: number;
  totalMinutes: number;
  extensionMinutes: number;
  manualMinutes: number;
  dailyGoalMinutes: number;
  dailyGoalPct: number;
  streakDays: number;
  byPlatform: { platform: string; displayName: string; minutes: number }[];
  byCategory: { category: SubjectCategory; minutes: number }[];
  last30Days: { date: string; extensionMinutes: number; manualMinutes: number; totalMinutes: number }[];
}

export type TrackerBadgeStatus = 'TRACKING' | 'PAUSED' | 'IDLE' | 'OFF';
