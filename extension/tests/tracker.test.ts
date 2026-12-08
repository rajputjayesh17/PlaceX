import { beforeEach, describe, expect, it, vi } from 'vitest';
import { categorizeSubjectFromUrl, matchApprovedPlatform } from '../src/shared/platforms.js';
import { syncSessionsToBackend } from '../src/shared/storage.js';
import {
  computeLearningReport,
  DEFAULT_RUNTIME_STATE,
  getBadgeStatus,
  isActivelyTracking,
  MAX_SEGMENT_SECONDS,
  mergeOrAppendSession,
  transitionTrackerState,
} from '../src/shared/trackerEngine.js';
import { TrackedSession } from '../src/shared/types.js';

describe('PlaceX Active Learning Tracker — Privacy, State Machine & Sync', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('requires explicit opt-in and ignores non-allowlisted websites', () => {
    expect(isActivelyTracking(DEFAULT_RUNTIME_STATE)).toBe(false);
    expect(getBadgeStatus(DEFAULT_RUNTIME_STATE)).toBe('OFF');

    // Non-learning sites never match allowlist
    expect(matchApprovedPlatform('https://www.youtube.com/watch?v=abc', 'Music')).toBeNull();
    expect(matchApprovedPlatform('https://mail.google.com/mail/u/0/', 'Inbox')).toBeNull();
    expect(matchApprovedPlatform('chrome://settings/', 'Settings')).toBeNull();

    // Approved platforms match cleanly
    const lc = matchApprovedPlatform('https://leetcode.com/problems/coin-change/', 'Coin Change - LeetCode');
    expect(lc?.platformId).toBe('leetcode');
    expect(lc?.subject).toBe('DSA & Algorithms');

    const cf = matchApprovedPlatform('https://codeforces.com/problemset/problem/1900/C', 'Problem - Codeforces');
    expect(cf?.platformId).toBe('codeforces');
    expect(cf?.subject).toBe('DSA & Algorithms');

    // Custom approved domain support
    const custom = matchApprovedPlatform('https://cp-algorithms.com/graph/dijkstra.html', 'Dijkstra', ['cp-algorithms.com']);
    expect(custom?.platformId).toBe('cp-algorithms.com');
  });

  it('categorizes subjects reliably and avoids guessing ambiguous courses', () => {
    expect(categorizeSubjectFromUrl('geeksforgeeks', 'DSA & Algorithms', '/operating-systems/')).toBe('CS Fundamentals');
    expect(categorizeSubjectFromUrl('coursera', 'Coursework (General)', '/learn/react-basics')).toBe('Frontend');
    expect(categorizeSubjectFromUrl('udemy', 'Coursework (General)', '/course/postgresql-bootcamp')).toBe('Databases & Cloud');
    expect(categorizeSubjectFromUrl('coursera', 'Coursework (General)', '/learn/career-success')).toBe('Coursework (General)');
  });

  it('counts time ONLY when enabled, focused, active, and on an approved tab; pauses on all pause triggers', () => {
    const t0 = Date.parse('2026-12-08T10:00:00Z');
    const leetcode = matchApprovedPlatform('https://leetcode.com/problems/two-sum/', 'Two Sum');

    // 1. Opt in & enable
    let res = transitionTrackerState(DEFAULT_RUNTIME_STATE, { type: 'OPT_IN_AND_ENABLE' }, t0);
    expect(isActivelyTracking(res.nextState)).toBe(false); // no active approved tab yet

    // 2. Navigate to LeetCode -> starts tracking
    res = transitionTrackerState(res.nextState, { type: 'TAB_UPDATED', tabId: 10, matched: leetcode }, t0 + 1000);
    expect(isActivelyTracking(res.nextState)).toBe(true);
    expect(getBadgeStatus(res.nextState)).toBe('TRACKING');

    // 3. Switch away after 120s -> commits 120s session and pauses
    res = transitionTrackerState(res.nextState, { type: 'TAB_UPDATED', tabId: 11, matched: null }, t0 + 121_000);
    expect(res.committedSession).not.toBeNull();
    expect(res.committedSession?.durationSeconds).toBe(120);
    expect(res.committedSession?.source).toBe('extension');
    expect(isActivelyTracking(res.nextState)).toBe(false);
    expect(getBadgeStatus(res.nextState)).toBe('PAUSED');

    // 4. Return to LeetCode, then browser loses focus after 45s -> commits 45s & pauses
    res = transitionTrackerState(res.nextState, { type: 'TAB_UPDATED', tabId: 10, matched: leetcode }, t0 + 200_000);
    res = transitionTrackerState(res.nextState, { type: 'WINDOW_FOCUS', focused: false }, t0 + 245_000);
    expect(res.committedSession?.durationSeconds).toBe(45);
    expect(isActivelyTracking(res.nextState)).toBe(false);

    // 5. Regain focus, then user goes idle after 30s -> commits 30s & stops
    res = transitionTrackerState(res.nextState, { type: 'WINDOW_FOCUS', focused: true }, t0 + 300_000);
    res = transitionTrackerState(res.nextState, { type: 'IDLE_CHANGED', idleState: 'idle' }, t0 + 330_000);
    expect(res.committedSession?.durationSeconds).toBe(30);
    expect(getBadgeStatus(res.nextState)).toBe('IDLE');

    // 6. Active again, then tab closes after 5s (<10s micro-glance) -> discarded, not fabricated
    res = transitionTrackerState(res.nextState, { type: 'IDLE_CHANGED', idleState: 'active' }, t0 + 400_000);
    res = transitionTrackerState(res.nextState, { type: 'TAB_CLOSED', tabId: 10 }, t0 + 405_000);
    expect(res.committedSession).toBeNull();
    expect(res.nextState.activeTabId).toBeNull();

    // 7. User pause & disable
    res = transitionTrackerState(res.nextState, { type: 'TAB_UPDATED', tabId: 12, matched: leetcode }, t0 + 500_000);
    res = transitionTrackerState(res.nextState, { type: 'SET_PAUSED', paused: true }, t0 + 560_000);
    expect(res.committedSession?.durationSeconds).toBe(60);
    expect(getBadgeStatus(res.nextState)).toBe('PAUSED');

    res = transitionTrackerState(res.nextState, { type: 'SET_ENABLED', enabled: false }, t0 + 600_000);
    expect(getBadgeStatus(res.nextState)).toBe('OFF');
  });

  it('caps single continuous segments to prevent sleep-time fabrication and merges contiguous heartbeats', () => {
    const t0 = Date.parse('2026-12-08T10:00:00Z');
    const gh = matchApprovedPlatform('https://github.com/org/repo', 'Repo');
    let res = transitionTrackerState(DEFAULT_RUNTIME_STATE, { type: 'OPT_IN_AND_ENABLE' }, t0);
    res = transitionTrackerState(res.nextState, { type: 'TAB_UPDATED', tabId: 1, matched: gh }, t0);

    // Simulate 3-hour sleep jump -> clamped to MAX_SEGMENT_SECONDS (15 min)
    res = transitionTrackerState(res.nextState, { type: 'HEARTBEAT' }, t0 + 3 * 3600 * 1000);
    expect(res.committedSession?.durationSeconds).toBe(MAX_SEGMENT_SECONDS);

    const s1 = res.committedSession!;
    const s2: TrackedSession = {
      ...s1,
      id: 'ext-next',
      startedAt: new Date(Date.parse(s1.endedAt) + 30_000).toISOString(),
      endedAt: new Date(Date.parse(s1.endedAt) + 90_000).toISOString(),
      durationSeconds: 60,
    };
    const merged = mergeOrAppendSession([s1], s2);
    expect(merged).toHaveLength(1);
    expect(merged[0].durationSeconds).toBe(MAX_SEGMENT_SECONDS + 60);
  });

  it('computes daily, weekly, monthly, platform-wise reports and streaks accurately', () => {
    const sessions: TrackedSession[] = [
      {
        id: '1',
        sessionDate: '2026-12-08',
        platform: 'leetcode',
        platformDisplayName: 'LeetCode',
        topic: 'DP',
        category: 'DSA & Algorithms',
        durationSeconds: 3600,
        source: 'extension',
        startedAt: '2026-12-08T08:00:00Z',
        endedAt: '2026-12-08T09:00:00Z',
        synced: false,
      },
      {
        id: '2',
        sessionDate: '2026-12-07',
        platform: 'manual',
        platformDisplayName: 'Manual Entry',
        topic: 'OS Revision',
        category: 'CS Fundamentals',
        durationSeconds: 1800,
        source: 'manual',
        startedAt: '2026-12-07T08:00:00Z',
        endedAt: '2026-12-07T08:30:00Z',
        synced: false,
      },
      {
        id: '3',
        sessionDate: '2026-11-20',
        platform: 'coursera',
        platformDisplayName: 'Coursera',
        topic: 'Backend Systems',
        category: 'Backend & Systems',
        durationSeconds: 2400,
        source: 'extension',
        startedAt: '2026-11-20T08:00:00Z',
        endedAt: '2026-11-20T08:40:00Z',
        synced: true,
      },
    ];

    const report = computeLearningReport(sessions, 90, new Date('2026-12-08T12:00:00Z'));
    expect(report.dailyMinutes).toBe(60);
    expect(report.dailyGoalPct).toBe(67);
    expect(report.weeklyMinutes).toBe(90);
    expect(report.monthlyMinutes).toBe(130);
    expect(report.extensionMinutes).toBe(100);
    expect(report.manualMinutes).toBe(30);
    expect(report.streakDays).toBe(2);
    expect(report.byPlatform[0].platform).toBe('leetcode');
  });

  it('syncs unsynced extension and manual sessions cleanly to PlaceX backend API', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { syncedCount: 1 } }), { status: 201 })
    );

    const sessions: TrackedSession[] = [
      {
        id: 'ext-100',
        sessionDate: '2026-12-08',
        platform: 'leetcode',
        platformDisplayName: 'LeetCode',
        topic: 'Graphs',
        category: 'DSA & Algorithms',
        durationSeconds: 1500,
        source: 'extension',
        startedAt: '2026-12-08T08:00:00Z',
        endedAt: '2026-12-08T08:25:00Z',
        synced: false,
      },
      {
        id: 'manual-200',
        sessionDate: '2026-12-08',
        platform: 'manual',
        platformDisplayName: 'Manual Entry',
        topic: 'System Design Notes',
        category: 'Backend & Systems',
        durationSeconds: 1800,
        source: 'manual',
        startedAt: '2026-12-08T09:00:00Z',
        endedAt: '2026-12-08T09:30:00Z',
        synced: false,
      },
    ];

    const res = await syncSessionsToBackend('http://localhost:4000/api/v1', 'jwt-token', sessions, 90);
    expect(res.syncedCount).toBe(2);
    expect(res.syncedIds).toEqual(['ext-100', 'manual-200']);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0][0])).toContain('/learning/sessions/sync');
    expect(String(fetchMock.mock.calls[1][0])).toContain('/learning/sessions');
  });
});
