import { MatchedPlatformInfo } from './platforms.js';
import {
  IdleState,
  LearningTimeReport,
  SubjectCategory,
  TrackedSession,
  TrackerBadgeStatus,
  TrackerRuntimeState,
} from './types.js';

export const MIN_COMMIT_SECONDS = 10;
export const MAX_SEGMENT_SECONDS = 15 * 60; // Cap single continuous checkpoint to avoid sleep inflation

export const DEFAULT_RUNTIME_STATE: TrackerRuntimeState = {
  consentGiven: false,
  trackingEnabled: false,
  paused: false,
  windowFocused: true,
  idleState: 'active',
  activeTabId: null,
  activePlatformId: null,
  activePlatformName: null,
  activeTopic: null,
  activeCategory: null,
  segmentStartedAtMs: null,
  dailyGoalMinutes: 90,
  customDomains: [],
  apiBaseUrl: 'http://localhost:4000/api/v1',
  lastSyncedAt: null,
};

export function isActivelyTracking(state: TrackerRuntimeState): boolean {
  return (
    state.consentGiven &&
    state.trackingEnabled &&
    !state.paused &&
    state.windowFocused &&
    state.idleState === 'active' &&
    state.activePlatformId !== null
  );
}

export function getBadgeStatus(state: TrackerRuntimeState): TrackerBadgeStatus {
  if (!state.consentGiven || !state.trackingEnabled) return 'OFF';
  if (state.idleState !== 'active') return 'IDLE';
  if (state.paused || !state.windowFocused || !state.activePlatformId) return 'PAUSED';
  return 'TRACKING';
}

export type TrackerEvent =
  | { type: 'OPT_IN_AND_ENABLE' }
  | { type: 'SET_ENABLED'; enabled: boolean }
  | { type: 'SET_PAUSED'; paused: boolean }
  | { type: 'TAB_UPDATED'; tabId: number | null; matched: MatchedPlatformInfo | null }
  | { type: 'TAB_CLOSED'; tabId: number }
  | { type: 'WINDOW_FOCUS'; focused: boolean }
  | { type: 'IDLE_CHANGED'; idleState: IdleState }
  | { type: 'HEARTBEAT' }
  | { type: 'OVERRIDE_CATEGORY'; category: SubjectCategory };

export function flushCurrentSegment(
  state: TrackerRuntimeState,
  nowMs: number
): { nextState: TrackerRuntimeState; committedSession: TrackedSession | null } {
  if (!state.segmentStartedAtMs || !state.activePlatformId || !state.activePlatformName) {
    return {
      nextState: { ...state, segmentStartedAtMs: null },
      committedSession: null,
    };
  }

  const rawSeconds = Math.floor((nowMs - state.segmentStartedAtMs) / 1000);
  const clampedSeconds = Math.max(0, Math.min(MAX_SEGMENT_SECONDS, rawSeconds));

  if (clampedSeconds < MIN_COMMIT_SECONDS) {
    return {
      nextState: { ...state, segmentStartedAtMs: null },
      committedSession: null,
    };
  }

  const endDate = new Date(nowMs);
  const startDate = new Date(nowMs - clampedSeconds * 1000);
  const sessionDate = endDate.toISOString().slice(0, 10);

  const committedSession: TrackedSession = {
    id: `ext-${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
    sessionDate,
    platform: state.activePlatformId,
    platformDisplayName: state.activePlatformName,
    topic: state.activeTopic || `${state.activePlatformName} Study`,
    category: state.activeCategory || 'Coursework (General)',
    durationSeconds: clampedSeconds,
    source: 'extension',
    startedAt: startDate.toISOString(),
    endedAt: endDate.toISOString(),
    synced: false,
  };

  return {
    nextState: { ...state, segmentStartedAtMs: null },
    committedSession,
  };
}

export function transitionTrackerState(
  state: TrackerRuntimeState,
  event: TrackerEvent,
  nowMs: number = Date.now()
): { nextState: TrackerRuntimeState; committedSession: TrackedSession | null } {
  const wasTracking = isActivelyTracking(state);
  let committedSession: TrackedSession | null = null;
  let working = { ...state };

  if (wasTracking && working.segmentStartedAtMs !== null) {
    // Flush previous segment whenever context changes or heartbeat fires
    const flushed = flushCurrentSegment(working, nowMs);
    working = flushed.nextState;
    committedSession = flushed.committedSession;
  }

  switch (event.type) {
    case 'OPT_IN_AND_ENABLE':
      working.consentGiven = true;
      working.trackingEnabled = true;
      working.paused = false;
      break;
    case 'SET_ENABLED':
      working.trackingEnabled = event.enabled;
      if (!event.enabled) working.paused = false;
      break;
    case 'SET_PAUSED':
      working.paused = event.paused;
      break;
    case 'TAB_UPDATED':
      working.activeTabId = event.tabId;
      working.activePlatformId = event.matched?.platformId ?? null;
      working.activePlatformName = event.matched?.displayName ?? null;
      working.activeTopic = event.matched?.topic ?? null;
      working.activeCategory = event.matched?.subject ?? null;
      break;
    case 'TAB_CLOSED':
      if (working.activeTabId === event.tabId) {
        working.activeTabId = null;
        working.activePlatformId = null;
        working.activePlatformName = null;
        working.activeTopic = null;
        working.activeCategory = null;
      }
      break;
    case 'WINDOW_FOCUS':
      working.windowFocused = event.focused;
      break;
    case 'IDLE_CHANGED':
      working.idleState = event.idleState;
      break;
    case 'HEARTBEAT':
      break;
    case 'OVERRIDE_CATEGORY':
      if (working.activePlatformId) {
        working.activeCategory = event.category;
      }
      break;
  }

  if (isActivelyTracking(working)) {
    working.segmentStartedAtMs = nowMs;
  } else {
    working.segmentStartedAtMs = null;
  }

  return { nextState: working, committedSession };
}

export function mergeOrAppendSession(sessions: TrackedSession[], incoming: TrackedSession): TrackedSession[] {
  const top = sessions[0];
  if (
    top &&
    top.source === 'extension' &&
    incoming.source === 'extension' &&
    !top.synced &&
    top.sessionDate === incoming.sessionDate &&
    top.platform === incoming.platform &&
    top.category === incoming.category &&
    top.topic === incoming.topic &&
    Date.parse(incoming.startedAt) - Date.parse(top.endedAt) <= 120_000
  ) {
    const merged: TrackedSession = {
      ...top,
      durationSeconds: top.durationSeconds + incoming.durationSeconds,
      endedAt: incoming.endedAt,
    };
    return [merged, ...sessions.slice(1)];
  }
  return [incoming, ...sessions];
}

export function computeLearningReport(
  sessions: TrackedSession[],
  dailyGoalMinutes: number,
  nowDate: Date = new Date()
): LearningTimeReport {
  const todayStr = nowDate.toISOString().slice(0, 10);
  const weekCutoff = new Date(nowDate.getTime() - 6 * 86400000).toISOString().slice(0, 10);
  const monthCutoff = new Date(nowDate.getTime() - 29 * 86400000).toISOString().slice(0, 10);

  let dailySec = 0;
  let weeklySec = 0;
  let monthlySec = 0;
  let totalSec = 0;
  let extSec = 0;
  let manSec = 0;

  const platformSec = new Map<string, { displayName: string; seconds: number }>();
  const categorySec = new Map<SubjectCategory, number>();
  const dayBuckets = new Map<string, { extSec: number; manSec: number }>();

  for (const s of sessions) {
    totalSec += s.durationSeconds;
    if (s.sessionDate === todayStr) dailySec += s.durationSeconds;
    if (s.sessionDate >= weekCutoff) weeklySec += s.durationSeconds;
    if (s.sessionDate >= monthCutoff) monthlySec += s.durationSeconds;

    if (s.source === 'extension') extSec += s.durationSeconds;
    else manSec += s.durationSeconds;

    const prevP = platformSec.get(s.platform) ?? { displayName: s.platformDisplayName, seconds: 0 };
    prevP.seconds += s.durationSeconds;
    platformSec.set(s.platform, prevP);

    categorySec.set(s.category, (categorySec.get(s.category) ?? 0) + s.durationSeconds);

    const prevD = dayBuckets.get(s.sessionDate) ?? { extSec: 0, manSec: 0 };
    if (s.source === 'extension') prevD.extSec += s.durationSeconds;
    else prevD.manSec += s.durationSeconds;
    dayBuckets.set(s.sessionDate, prevD);
  }

  let streakDays = 0;
  const cursor = new Date(nowDate);
  for (let i = 0; i < 365; i++) {
    const key = cursor.toISOString().slice(0, 10);
    const b = dayBuckets.get(key);
    const daySec = b ? b.extSec + b.manSec : 0;
    if (daySec >= 60) {
      streakDays += 1;
    } else if (i > 0) {
      break;
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  const dailyMinutes = Math.round(dailySec / 60);

  return {
    dailyMinutes,
    weeklyMinutes: Math.round(weeklySec / 60),
    monthlyMinutes: Math.round(monthlySec / 60),
    totalMinutes: Math.round(totalSec / 60),
    extensionMinutes: Math.round(extSec / 60),
    manualMinutes: Math.round(manSec / 60),
    dailyGoalMinutes,
    dailyGoalPct: Math.min(100, Math.round((dailyMinutes / Math.max(1, dailyGoalMinutes)) * 100)),
    streakDays,
    byPlatform: Array.from(platformSec.entries())
      .map(([platform, v]) => ({ platform, displayName: v.displayName, minutes: Math.round(v.seconds / 60) }))
      .sort((a, b) => b.minutes - a.minutes),
    byCategory: Array.from(categorySec.entries())
      .map(([category, sec]) => ({ category, minutes: Math.round(sec / 60) }))
      .sort((a, b) => b.minutes - a.minutes),
    last30Days: Array.from(dayBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-30)
      .map(([date, v]) => ({
        date,
        extensionMinutes: Math.round(v.extSec / 60),
        manualMinutes: Math.round(v.manSec / 60),
        totalMinutes: Math.round((v.extSec + v.manSec) / 60),
      })),
  };
}
