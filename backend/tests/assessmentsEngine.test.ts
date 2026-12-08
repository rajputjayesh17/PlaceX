import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { ASSESSMENT_CATEGORIES } from '../src/assessments/questionBank.js';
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
    delete: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    order: vi.fn(() => builder),
    single: vi.fn(() => resolved),
    maybeSingle: vi.fn(() => resolved),
    then: resolved.then.bind(resolved),
  };

  return builder;
}

describe('PlaceX Internal Assessment System & Judge0 Isolated Execution', () => {
  const STUDENT_ID = '11111111-1111-4111-8111-111111111111';
  const ASSESSMENT_ID = '10000000-0000-4000-8000-000000000001';
  const QUESTION_ID = '20000000-0000-4000-8000-000000000001';

  beforeEach(() => {
    vi.restoreAllMocks();
    env.isSupabaseConfigured = true;
    env.JUDGE0_API_URL = undefined;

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

  it('exposes original question bank covering all 12 categories without leaking hidden test cases or answers', async () => {
    const app = createApp();
    const res = await request(app).get('/api/v1/assessments/question-bank');
    expect(res.status).toBe(200);

    const items = res.body.data as {
      category: string;
      isPracticeSimulation: boolean;
      simulationLabel?: string;
      questions: Record<string, unknown>[];
    }[];

    const presentCategories = new Set(items.map((a) => a.category));
    for (const cat of ASSESSMENT_CATEGORIES) {
      expect(presentCategories.has(cat), `Missing category ${cat}`).toBe(true);
    }

    // Ensure hidden test cases and answer keys are omitted
    for (const a of items) {
      for (const q of a.questions) {
        expect(q.hiddenTestCases).toBeUndefined();
        expect(q.correctOptionIndex).toBeUndefined();
      }
    }

    // Practice simulation has explicit non-official label
    const sim = items.find((a) => a.isPracticeSimulation);
    expect(sim?.simulationLabel).toContain('not an official company hiring test');
  });

  it('uses clearly labelled Demo Mode when JUDGE0_API_URL is unconfigured without running user code on server', async () => {
    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn(() =>
        makeQueryBuilder({
          data: {
            id: QUESTION_ID,
            assessment_id: ASSESSMENT_ID,
            question_type: 'coding',
            sample_test_cases_json: [{ stdin: '3 2\n1 1 1\n', expectedOutput: '2' }],
            time_limit_seconds: 2,
            memory_limit_kb: 128000,
          },
        })
      ),
    } as never);

    const app = createApp();

    // Rejects unbalanced delimiters in Demo Mode cleanly
    const badSyntax = await request(app)
      .post(`/api/v1/assessments/${ASSESSMENT_ID}/questions/${QUESTION_ID}/run`)
      .set('Authorization', 'Bearer tok')
      .send({
        language: 'python',
        sourceCode: 'def solve(:\n  print(1)\n  return 0',
      });
    expect(badSyntax.status).toBe(200);
    expect(badSyntax.body.data.executionMode).toBe('demo_mode');
    expect(badSyntax.body.data.verdict).toBe('Compilation Error');
    expect(badSyntax.body.data.demoNotice).toContain('Judge0 execution provider is not configured');

    // Accepts clean code structure in Demo Mode
    const cleanDemo = await request(app)
      .post(`/api/v1/assessments/${ASSESSMENT_ID}/questions/${QUESTION_ID}/run`)
      .set('Authorization', 'Bearer tok')
      .send({
        language: 'python',
        sourceCode: 'def solve(nums, k):\n    freq = {0: 1}\n    ans = 0\n    return ans\nprint(solve([1,1,1], 2))',
      });
    expect(cleanDemo.status).toBe(200);
    expect(cleanDemo.body.data.executionMode).toBe('demo_mode');
    expect(cleanDemo.body.data.verdict).toBe('Demo Verified');
  });

  it('executes code against isolated Judge0 API with time/memory limits and redacts hidden test cases', async () => {
    env.JUDGE0_API_URL = 'https://judge0-sandbox.example.com';

    let capturedJudge0Payload: Record<string, unknown> = {};
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      capturedJudge0Payload = JSON.parse(String(init?.body ?? '{}'));
      return new Response(
        JSON.stringify({
          stdout: Buffer.from('2\n').toString('base64'),
          stderr: null,
          compile_output: null,
          time: '0.018',
          memory: 9400,
          status: { id: 3, description: 'Accepted' },
        }),
        { status: 200 }
      );
    });

    vi.spyOn(supabaseConfig, 'getSupabaseAdminClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'profiles') return makeQueryBuilder({ data: { role: 'student' } });
        if (table === 'questions') {
          return makeQueryBuilder({
            data: {
              id: QUESTION_ID,
              question_type: 'coding',
              sample_test_cases_json: [{ stdin: '3 2\n1 1 1\n', expectedOutput: '2' }],
              hidden_test_cases_json: [{ stdin: '5 0\n1 -1 1 -1 0\n', expectedOutput: '6' }],
              time_limit_seconds: 2,
              memory_limit_kb: 128000,
              points: 100,
            },
          });
        }
        return makeQueryBuilder({
          data: { id: 'res-j0', score: 100, percentage: 100, correct_count: 2, total_questions: 2 },
        });
      }),
    } as never);

    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'assessments') return makeQueryBuilder({ data: { id: ASSESSMENT_ID, max_score: 100 } });
        if (table === 'submissions') return makeQueryBuilder({ data: { id: 'sub-j0' } });
        return makeQueryBuilder({ data: {} });
      }),
    } as never);

    const app = createApp();
    const res = await request(app)
      .post(`/api/v1/assessments/${ASSESSMENT_ID}/questions/${QUESTION_ID}/submit-code`)
      .set('Authorization', 'Bearer tok')
      .send({
        language: 'python',
        sourceCode: 'print(2)',
      });

    expect(res.status).toBe(201);
    const { execution } = res.body.data;
    expect(execution.executionMode).toBe('judge0_isolated');
    expect(execution.verdict).toBe('Accepted');
    expect(execution.passedCount).toBe(2);
    expect(execution.totalCount).toBe(2);
    expect(capturedJudge0Payload.cpu_time_limit).toBe(2);
    expect(capturedJudge0Payload.memory_limit).toBe(128000);

    // Sample case includes stdin/expectedOutput; Hidden case redacts stdin/expectedOutput!
    expect(execution.cases[0].isHidden).toBe(false);
    expect(execution.cases[0].expectedOutput).toBe('2');
    expect(execution.cases[1].isHidden).toBe(true);
    expect(execution.cases[1].stdin).toBeUndefined();
    expect(execution.cases[1].expectedOutput).toBeUndefined();
  });

  it('computes topic-wise, difficulty-wise, improvement analytics & assessment recommendations', async () => {
    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'assessment_results') {
          return makeQueryBuilder({
            data: [
              {
                percentage: 60,
                correct_count: 3,
                total_questions: 5,
                graded_at: '2026-12-01T10:00:00Z',
                assessments: {
                  id: ASSESSMENT_ID,
                  title: 'Array Prefix',
                  category: 'Data Structures and Algorithms',
                  topic: 'Hashing',
                  difficulty: 'Intermediate',
                },
              },
              {
                percentage: 90,
                correct_count: 9,
                total_questions: 10,
                graded_at: '2026-12-05T10:00:00Z',
                assessments: {
                  id: '10000000-0000-4000-8000-000000000002',
                  title: 'Python Lab',
                  category: 'Python',
                  topic: 'Dicts',
                  difficulty: 'Beginner',
                },
              },
            ],
          });
        }
        return makeQueryBuilder({
          data: [
            { id: ASSESSMENT_ID, title: 'Array Prefix', category: 'Data Structures and Algorithms', topic: 'Hashing', difficulty: 'Intermediate' },
            { id: '10000000-0000-4000-8000-000000000008', title: 'OS Locks', category: 'Operating Systems', topic: 'OS', difficulty: 'Intermediate' },
          ],
        });
      }),
    } as never);

    const app = createApp();
    const res = await request(app)
      .get('/api/v1/assessments/analytics/me')
      .set('Authorization', 'Bearer tok');

    expect(res.status).toBe(200);
    expect(res.body.data.attemptsCount).toBe(2);
    expect(res.body.data.averageScore).toBe(75);
    expect(res.body.data.accuracyPct).toBe(80);
    expect(res.body.data.categoriesSupported).toHaveLength(12);
    expect(res.body.data.recommendations[0].category).toBe('Data Structures and Algorithms');
    expect(res.body.data.recommendations[0].reason).toContain('Strengthen weak category');
  });
});
