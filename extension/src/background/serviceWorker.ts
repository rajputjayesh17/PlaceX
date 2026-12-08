import { matchApprovedPlatform } from '../shared/platforms.js';
import {
  clearRemoteExtensionHistory,
  loadBackendAuth,
  loadRuntimeState,
  loadSessions,
  loginExtensionToBackend,
  saveBackendAuth,
  saveRuntimeState,
  saveSessions,
  syncSessionsToBackend,
} from '../shared/storage.js';
import {
  computeLearningReport,
  getBadgeStatus,
  mergeOrAppendSession,
  TrackerEvent,
  transitionTrackerState,
} from '../shared/trackerEngine.js';
import { SubjectCategory, TrackedSession, TrackerRuntimeState } from '../shared/types.js';

const HEARTBEAT_ALARM = 'placex-active-learning-heartbeat';

// Serialize async state updates to avoid storage race conditions across Chrome events
let queue: Promise<void> = Promise.resolve();
function serialized<T>(fn: () => Promise<T>): Promise<T> {
  const next = queue.then(fn, fn);
  queue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function updateBadge(state: TrackerRuntimeState): Promise<void> {
  const badge = getBadgeStatus(state);
  const text =
    badge === 'TRACKING' ? 'ON' : badge === 'PAUSED' ? 'PAUSE' : badge === 'IDLE' ? 'IDLE' : 'OFF';
  const color =
    badge === 'TRACKING'
      ? '#059669'
      : badge === 'PAUSED'
      ? '#d97706'
      : badge === 'IDLE'
      ? '#64748b'
      : '#475569';

  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color });
}

async function applyEvent(event: TrackerEvent): Promise<TrackerRuntimeState> {
  const state = await loadRuntimeState();
  const { nextState, committedSession } = transitionTrackerState(state, event, Date.now());
  await saveRuntimeState(nextState);

  if (committedSession) {
    const existing = await loadSessions();
    const updated = mergeOrAppendSession(existing, committedSession);
    await saveSessions(updated);
  }

  await updateBadge(nextState);
  return nextState;
}

async function inspectCurrentActiveTab(): Promise<void> {
  const state = await loadRuntimeState();
  const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const matched = activeTab
    ? matchApprovedPlatform(activeTab.url, activeTab.title, state.customDomains)
    : null;
  await applyEvent({
    type: 'TAB_UPDATED',
    tabId: activeTab?.id ?? null,
    matched,
  });
}

async function ensureHeartbeatAlarm(): Promise<void> {
  const existing = await chrome.alarms.get(HEARTBEAT_ALARM);
  if (!existing) {
    chrome.alarms.create(HEARTBEAT_ALARM, { periodInMinutes: 1 });
  }
}

// ---------------------------------------------------------------------------
// Chrome MV3 Lifecycle & Activity Listeners
// ---------------------------------------------------------------------------
chrome.runtime.onInstalled.addListener(() => {
  void serialized(async () => {
    chrome.idle.setDetectionInterval(60);
    await ensureHeartbeatAlarm();
    const state = await loadRuntimeState();
    await saveRuntimeState(state);
    await updateBadge(state);
  });
});

chrome.runtime.onStartup.addListener(() => {
  void serialized(async () => {
    chrome.idle.setDetectionInterval(60);
    await ensureHeartbeatAlarm();
    await inspectCurrentActiveTab();
  });
});

chrome.tabs.onActivated.addListener(() => {
  void serialized(inspectCurrentActiveTab);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (!tab.active || (!changeInfo.url && changeInfo.status !== 'complete')) return;
  void serialized(async () => {
    const state = await loadRuntimeState();
    const matched = matchApprovedPlatform(tab.url, tab.title, state.customDomains);
    await applyEvent({ type: 'TAB_UPDATED', tabId, matched });
  });
});

chrome.tabs.onRemoved.addListener((tabId) => {
  void serialized(async () => {
    await applyEvent({ type: 'TAB_CLOSED', tabId });
  });
});

chrome.windows.onFocusChanged.addListener((windowId) => {
  void serialized(async () => {
    const focused = windowId !== chrome.windows.WINDOW_ID_NONE;
    await applyEvent({ type: 'WINDOW_FOCUS', focused });
    if (focused) {
      await inspectCurrentActiveTab();
    }
  });
});

chrome.idle.onStateChanged.addListener((idleState) => {
  void serialized(async () => {
    await applyEvent({ type: 'IDLE_CHANGED', idleState });
  });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== HEARTBEAT_ALARM) return;
  void serialized(async () => {
    await applyEvent({ type: 'HEARTBEAT' });
  });
});

// ---------------------------------------------------------------------------
// Popup Message API
// ---------------------------------------------------------------------------
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  void serialized(async () => {
    try {
      const payload = msg as { type: string; [key: string]: unknown };

      if (payload.type === 'GET_POPUP_DATA') {
        await applyEvent({ type: 'HEARTBEAT' });
        await inspectCurrentActiveTab();
        const [state, sessions, auth] = await Promise.all([
          loadRuntimeState(),
          loadSessions(),
          loadBackendAuth(),
        ]);
        const report = computeLearningReport(sessions, state.dailyGoalMinutes);
        sendResponse({ ok: true, state, sessions: sessions.slice(0, 60), report, authEmail: auth.email });
        return;
      }

      if (payload.type === 'OPT_IN_AND_ENABLE') {
        await ensureHeartbeatAlarm();
        await applyEvent({ type: 'OPT_IN_AND_ENABLE' });
        await inspectCurrentActiveTab();
        sendResponse({ ok: true });
        return;
      }

      if (payload.type === 'TOGGLE_PAUSE') {
        const state = await loadRuntimeState();
        await applyEvent({ type: 'SET_PAUSED', paused: !state.paused });
        sendResponse({ ok: true });
        return;
      }

      if (payload.type === 'DISABLE_TRACKING') {
        await applyEvent({ type: 'SET_ENABLED', enabled: false });
        sendResponse({ ok: true });
        return;
      }

      if (payload.type === 'ENABLE_TRACKING') {
        await ensureHeartbeatAlarm();
        await applyEvent({ type: 'SET_ENABLED', enabled: true });
        await inspectCurrentActiveTab();
        sendResponse({ ok: true });
        return;
      }

      if (payload.type === 'OVERRIDE_SUBJECT') {
        await applyEvent({ type: 'OVERRIDE_CATEGORY', category: payload.category as SubjectCategory });
        sendResponse({ ok: true });
        return;
      }

      if (payload.type === 'ADD_MANUAL_SESSION') {
        const mins = Math.max(1, Math.min(720, Number(payload.minutes) || 30));
        const now = new Date();
        const started = new Date(now.getTime() - mins * 60000);
        const manual: TrackedSession = {
          id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sessionDate: (payload.date as string) || now.toISOString().slice(0, 10),
          platform: 'manual',
          platformDisplayName: 'Manual Entry',
          topic: String(payload.topic || 'Focused Self-Study').trim(),
          category: (payload.category as SubjectCategory) || 'Coursework (General)',
          durationSeconds: mins * 60,
          source: 'manual',
          startedAt: started.toISOString(),
          endedAt: now.toISOString(),
          synced: false,
        };
        const existing = await loadSessions();
        await saveSessions([manual, ...existing]);
        sendResponse({ ok: true, session: manual });
        return;
      }

      if (payload.type === 'DELETE_SESSION') {
        const sessions = await loadSessions();
        await saveSessions(sessions.filter((s) => s.id !== payload.id));
        sendResponse({ ok: true });
        return;
      }

      if (payload.type === 'CLEAR_HISTORY') {
        const scope = payload.scope as 'extension' | 'all';
        if (scope === 'extension') {
          const sessions = await loadSessions();
          await saveSessions(sessions.filter((s) => s.source !== 'extension'));
          const auth = await loadBackendAuth();
          const state = await loadRuntimeState();
          if (auth.token) {
            await clearRemoteExtensionHistory(state.apiBaseUrl, auth.token).catch(() => {});
          }
        } else {
          await saveSessions([]);
        }
        sendResponse({ ok: true });
        return;
      }

      if (payload.type === 'UPDATE_SETTINGS') {
        const state = await loadRuntimeState();
        const next: TrackerRuntimeState = {
          ...state,
          dailyGoalMinutes:
            typeof payload.dailyGoalMinutes === 'number'
              ? Math.max(10, Math.min(720, payload.dailyGoalMinutes))
              : state.dailyGoalMinutes,
          apiBaseUrl:
            typeof payload.apiBaseUrl === 'string' && payload.apiBaseUrl.trim()
              ? payload.apiBaseUrl.trim()
              : state.apiBaseUrl,
        };
        await saveRuntimeState(next);
        sendResponse({ ok: true });
        return;
      }

      if (payload.type === 'ADD_CUSTOM_DOMAIN') {
        const raw = String(payload.domain || '')
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\//, '')
          .split('/')[0];
        if (!raw || !raw.includes('.')) {
          sendResponse({ ok: false, error: 'Enter a valid domain (e.g. cp-algorithms.com)' });
          return;
        }
        const state = await loadRuntimeState();
        if (!state.customDomains.includes(raw)) {
          await saveRuntimeState({ ...state, customDomains: [...state.customDomains, raw] });
          await inspectCurrentActiveTab();
        }
        sendResponse({ ok: true });
        return;
      }

      if (payload.type === 'REMOVE_CUSTOM_DOMAIN') {
        const state = await loadRuntimeState();
        await saveRuntimeState({
          ...state,
          customDomains: state.customDomains.filter((d) => d !== payload.domain),
        });
        await inspectCurrentActiveTab();
        sendResponse({ ok: true });
        return;
      }

      if (payload.type === 'LOGIN_BACKEND') {
        const state = await loadRuntimeState();
        const res = await loginExtensionToBackend(
          state.apiBaseUrl,
          String(payload.email || ''),
          String(payload.password || '')
        );
        sendResponse({ ok: true, email: res.email });
        return;
      }

      if (payload.type === 'LOGOUT_BACKEND') {
        await saveBackendAuth(null, null);
        sendResponse({ ok: true });
        return;
      }

      if (payload.type === 'SYNC_TO_BACKEND') {
        await applyEvent({ type: 'HEARTBEAT' });
        const [state, sessions, auth] = await Promise.all([
          loadRuntimeState(),
          loadSessions(),
          loadBackendAuth(),
        ]);
        if (!auth.token) {
          sendResponse({ ok: false, error: 'Sign in with your PlaceX backend account first.' });
          return;
        }
        const result = await syncSessionsToBackend(
          state.apiBaseUrl,
          auth.token,
          sessions,
          state.dailyGoalMinutes
        );
        const syncedSet = new Set(result.syncedIds);
        await saveSessions(
          sessions.map((s) => (syncedSet.has(s.id) ? { ...s, synced: true } : s))
        );
        await saveRuntimeState({ ...state, lastSyncedAt: new Date().toISOString() });
        sendResponse({ ok: true, syncedCount: result.syncedCount });
        return;
      }

      sendResponse({ ok: false, error: 'Unknown message command' });
    } catch (err) {
      sendResponse({
        ok: false,
        error: err instanceof Error ? err.message : 'Unexpected extension error',
      });
    }
  });
  return true;
});
