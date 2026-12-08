import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import * as supabaseConfig from '../src/config/supabase.js';

function makeQueryBuilder(result: { data?: unknown; error?: unknown; count?: number | null }) {
  const resolved = Promise.resolve({
    data: result.data ?? null,
    error: result.error ?? null,
    count: result.count ?? null,
  });

  const builder: Record<string, unknown> = {
    select: vi.fn(() => builder),
    insert: vi.fn(() => builder),
    update: vi.fn(() => builder),
    upsert: vi.fn(() => builder),
    delete: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    order: vi.fn(() => builder),
    single: vi.fn(() => resolved),
    maybeSingle: vi.fn(() => resolved),
    then: resolved.then.bind(resolved),
  };

  return builder;
}

describe('PlaceX Backend — Extension Learning Sync & Analytics Endpoints', () => {
  const STUDENT_ID = '11111111-1111-4111-8111-111111111111';

  beforeEach(() => {
    vi.restoreAllMocks();
    env.isSupabaseConfigured = true;

    vi.spyOn(supabaseConfig, 'getSupabaseAnonClient').mockReturnValue({
      auth: {
        getUser: vi.fn(async () => ({
          data: { user: { id: STUDENT_ID, email: 'student@demo.edu' } },
          error: null,
        })),
      },
    } as never);

    vi.spyOn(supabaseConfig, 'getSupabaseAdminClient').mockReturnValue({
      from: vi.fn(() => makeQueryBuilder({ data: { role: 'student' } })),
    } as never);
  });

  it('syncs extension active learning sessions idempotently and rejects future timestamps', async () => {
    let insertedRows: Record<string, unknown>[] = [];
    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'activity_sessions') {
          return {
            upsert: vi.fn((rows: Record<string, unknown>[]) => {
              insertedRows = rows;
              return makeQueryBuilder({ data: rows });
            }),
          };
        }
        return makeQueryBuilder({ data: {} });
      }),
    } as never);

    const app = createApp();
    const pastEnd = new Date(Date.now() - 60_000).toISOString();
    const pastStart = new Date(Date.now() - 1860_000).toISOString();

    const okSync = await request(app)
      .post('/api/v1/learning/sessions/sync')
      .set('Authorization', 'Bearer tok')
      .send({
        dailyGoalMinutes: 120,
        sessions: [
          {
            clientSessionId: 'ext-sync-1',
            sessionDate: '2026-12-08',
            platform: 'leetcode',
            topic: 'Binary Search',
            category: 'DSA & Algorithms',
            durationSeconds: 1800,
            startedAt: pastStart,
            endedAt: pastEnd,
          },
        ],
      });

    expect(okSync.status).toBe(201);
    expect(okSync.body.data.syncedCount).toBe(1);
    expect(okSync.body.data.disclaimer).toContain('not proof of attention or learning');
    expect(insertedRows[0].source).toBe('extension');
    expect(insertedRows[0].duration_minutes).toBe(30);

    // Reject fabricated future timestamps
    const futureDate = new Date(Date.now() + 3600_000).toISOString();
    const badSync = await request(app)
      .post('/api/v1/learning/sessions/sync')
      .set('Authorization', 'Bearer tok')
      .send({
        sessions: [
          {
            clientSessionId: 'ext-future-1',
            sessionDate: '2026-12-08',
            platform: 'leetcode',
            topic: 'Fake Future',
            category: 'DSA & Algorithms',
            durationSeconds: 600,
            startedAt: pastStart,
            endedAt: futureDate,
          },
        ],
      });
    expect(badSync.status).toBe(400);
    expect(badSync.body.error.code).toBe('FUTURE_TIMESTAMP_REJECTED');
  });

  it('computes learning analytics (extension vs manual, platform breakdown) and clears extension history cleanly', async () => {
    const today = new Date().toISOString().slice(0, 10);
    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'profiles') return makeQueryBuilder({ data: { daily_learning_goal_minutes: 90 } });
        if (table === 'activity_sessions') {
          return {
            select: vi.fn(() =>
              makeQueryBuilder({
                data: [
                  { session_date: today, category: 'DSA & Algorithms', duration_minutes: 60, duration_seconds: 3600, source: 'extension', platform: 'leetcode' },
                  { session_date: today, category: 'CS Fundamentals', duration_minutes: 30, duration_seconds: 1800, source: 'manual', platform: 'manual' },
                ],
              })
            ),
            delete: vi.fn(() => makeQueryBuilder({ data: [{ id: 'del-1' }] })),
          };
        }
        return makeQueryBuilder({ data: {} });
      }),
    } as never);

    const app = createApp();
    const analytics = await request(app)
      .get('/api/v1/learning/analytics')
      .set('Authorization', 'Bearer tok');
    expect(analytics.status).toBe(200);
    expect(analytics.body.data.dailyMinutes).toBe(90);
    expect(analytics.body.data.dailyGoalProgressPct).toBe(100);
    expect(analytics.body.data.extensionMinutes).toBe(60);
    expect(analytics.body.data.manualMinutes).toBe(30);

    const clear = await request(app)
      .delete('/api/v1/learning/sessions?source=extension')
      .set('Authorization', 'Bearer tok');
    expect(clear.status).toBe(200);
    expect(clear.body.data.deletedCount).toBe(1);
    expect(clear.body.data.source).toBe('extension');
  });
});
