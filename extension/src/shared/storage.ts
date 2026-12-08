import { DEFAULT_RUNTIME_STATE } from './trackerEngine.js';
import { TrackedSession, TrackerRuntimeState } from './types.js';

const KEYS = {
  STATE: 'placex_tracker_state',
  SESSIONS: 'placex_tracked_sessions',
  TOKEN: 'placex_backend_token',
  EMAIL: 'placex_backend_email',
} as const;

export async function loadRuntimeState(): Promise<TrackerRuntimeState> {
  const res = await chrome.storage.local.get(KEYS.STATE);
  return { ...DEFAULT_RUNTIME_STATE, ...(res[KEYS.STATE] as Partial<TrackerRuntimeState> | undefined) };
}

export async function saveRuntimeState(state: TrackerRuntimeState): Promise<void> {
  await chrome.storage.local.set({ [KEYS.STATE]: state });
}

export async function loadSessions(): Promise<TrackedSession[]> {
  const res = await chrome.storage.local.get(KEYS.SESSIONS);
  const raw = res[KEYS.SESSIONS];
  return Array.isArray(raw) ? (raw as TrackedSession[]) : [];
}

export async function saveSessions(sessions: TrackedSession[]): Promise<void> {
  await chrome.storage.local.set({ [KEYS.SESSIONS]: sessions });
}

export async function loadBackendAuth(): Promise<{ token: string | null; email: string | null }> {
  const res = await chrome.storage.local.get([KEYS.TOKEN, KEYS.EMAIL]);
  return {
    token: (res[KEYS.TOKEN] as string | undefined) ?? null,
    email: (res[KEYS.EMAIL] as string | undefined) ?? null,
  };
}

export async function saveBackendAuth(token: string | null, email: string | null): Promise<void> {
  if (!token) {
    await chrome.storage.local.remove([KEYS.TOKEN, KEYS.EMAIL]);
  } else {
    await chrome.storage.local.set({ [KEYS.TOKEN]: token, [KEYS.EMAIL]: email });
  }
}

export async function loginExtensionToBackend(
  apiBaseUrl: string,
  email: string,
  password: string
): Promise<{ token: string; email: string }> {
  const resp = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const json = (await resp.json().catch(() => null)) as {
    success?: boolean;
    data?: { session?: { accessToken?: string }; user?: { email?: string } };
    error?: { message?: string };
  } | null;

  if (!resp.ok || !json?.success || !json.data?.session?.accessToken) {
    throw new Error(json?.error?.message ?? `Authentication failed (${resp.status})`);
  }
  const token = json.data.session.accessToken;
  const resolvedEmail = json.data.user?.email ?? email;
  await saveBackendAuth(token, resolvedEmail);
  return { token, email: resolvedEmail };
}

export async function syncSessionsToBackend(
  apiBaseUrl: string,
  token: string,
  sessions: TrackedSession[],
  dailyGoalMinutes: number
): Promise<{ syncedIds: string[]; syncedCount: number }> {
  const unsyncedExt = sessions.filter((s) => s.source === 'extension' && !s.synced && s.durationSeconds >= 10);
  const unsyncedManual = sessions.filter((s) => s.source === 'manual' && !s.synced);

  let totalSynced = 0;
  const syncedIds: string[] = [];

  if (unsyncedExt.length > 0) {
    const resp = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/learning/sessions/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        dailyGoalMinutes,
        sessions: unsyncedExt.map((s) => ({
          clientSessionId: s.id,
          sessionDate: s.sessionDate,
          platform: s.platform,
          topic: s.topic,
          category: s.category,
          durationSeconds: s.durationSeconds,
          startedAt: s.startedAt,
          endedAt: s.endedAt,
        })),
      }),
    });
    const json = (await resp.json().catch(() => null)) as {
      success?: boolean;
      error?: { message?: string };
    } | null;
    if (!resp.ok || !json?.success) {
      throw new Error(json?.error?.message ?? `Sync failed (${resp.status})`);
    }
    for (const item of unsyncedExt) {
      syncedIds.push(item.id);
      totalSynced += 1;
    }
  }

  for (const m of unsyncedManual) {
    const resp = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/learning/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        sessionDate: m.sessionDate,
        topic: m.topic,
        category: m.category,
        durationMinutes: Math.max(1, Math.round(m.durationSeconds / 60)),
        resourceType: 'Manual Study Entry',
        notes: 'Logged manually from PlaceX Chrome Extension',
        source: 'manual',
        platform: 'manual',
      }),
    });
    if (resp.ok) {
      syncedIds.push(m.id);
      totalSynced += 1;
    }
  }

  return { syncedIds, syncedCount: totalSynced };
}

export async function clearRemoteExtensionHistory(apiBaseUrl: string, token: string): Promise<void> {
  await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/learning/sessions?source=extension`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}
