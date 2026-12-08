import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.js';
import * as supabaseConfig from '../src/config/supabase.js';
import { createApp } from '../src/app.js';
import { mapSupabaseError } from '../src/db/supabaseHelpers.js';

// Helper to build chainable Supabase query stub for mocked transport verification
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
    range: vi.fn(() => builder),
    single: vi.fn(() => resolved),
    maybeSingle: vi.fn(() => resolved),
    then: resolved.then.bind(resolved),
  };

  return builder;
}

describe('PlaceX Backend API (Unit & Mocked-SDK Integration Suite)', () => {
  const STUDENT_ID = '11111111-1111-4111-8111-111111111111';
  const OFFICER_ID = '22222222-2222-4222-8222-222222222222';
  const ADMIN_ID = '33333333-3333-4333-8333-333333333333';
  const ASSESSMENT_ID = '44444444-4444-4444-8444-444444444444';
  const QUESTION_1 = '55555555-5555-4555-8555-555555555555';
  const RESUME_ID = '66666666-6666-4666-8666-666666666666';

  beforeEach(() => {
    vi.restoreAllMocks();
    env.isSupabaseConfigured = true;
  });

  it('reports degraded health & 503 on auth endpoints when Supabase env vars are not configured', async () => {
    env.isSupabaseConfigured = false;
    const app = createApp();

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.success).toBe(true);
    expect(health.body.data.status).toBe('degraded');
    expect(health.body.data.supabase.configured).toBe(false);

    const loginAttempt = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'student@demo.edu', password: 'Password123' });
    expect(loginAttempt.status).toBe(503);
    expect(loginAttempt.body.error.code).toBe('SUPABASE_NOT_CONFIGURED');
  });

  it('returns structured 404 and malformed JSON 400 errors with requestId', async () => {
    const app = createApp();

    const missing = await request(app).get('/api/v1/nonexistent-endpoint');
    expect(missing.status).toBe(404);
    expect(missing.body.success).toBe(false);
    expect(missing.body.error.code).toBe('ROUTE_NOT_FOUND');
    expect(missing.body.error.requestId).toBeTruthy();

    const badJson = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(badJson.status).toBe(400);
    expect(badJson.body.error.code).toBe('INVALID_JSON');
  });

  it('validates registration & login inputs via Zod and handles Supabase Auth responses', async () => {
    const signUpMock = vi.fn().mockResolvedValue({
      data: {
        user: { id: STUDENT_ID, email: 'aarav@college.edu' },
        session: { access_token: 'tok-student', refresh_token: 'ref-1', expires_at: 9999999 },
      },
      error: null,
    });
    const signInMock = vi.fn().mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials' },
    });

    vi.spyOn(supabaseConfig, 'getSupabaseAnonClient').mockReturnValue({
      auth: { signUp: signUpMock, signInWithPassword: signInMock },
    } as never);

    vi.spyOn(supabaseConfig, 'getSupabaseAdminClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'profiles') return makeQueryBuilder({ data: { id: STUDENT_ID, role: 'student' } });
        return makeQueryBuilder({ data: {} });
      }),
    } as never);

    const app = createApp();

    // Weak password blocked by Zod before hitting Supabase
    const weakRes = await request(app).post('/api/v1/auth/register').send({
      email: 'aarav@college.edu',
      password: 'weak',
      fullName: 'Aarav',
    });
    expect(weakRes.status).toBe(400);
    expect(weakRes.body.error.code).toBe('VALIDATION_ERROR');
    expect(signUpMock).not.toHaveBeenCalled();

    // Valid registration creates student profile
    const okRes = await request(app).post('/api/v1/auth/register').send({
      email: 'aarav@college.edu',
      password: 'StrongPass1',
      fullName: 'Aarav Sharma',
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.data.user.role).toBe('student');

    // Invalid login maps to 401
    const badLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'aarav@college.edu',
      password: 'WrongPassword1',
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('enforces authentication and strict RBAC across Student, Placement Officer, and Admin roles', async () => {
    const tokenUsers: Record<string, { id: string; email: string; role: string }> = {
      'token-student': { id: STUDENT_ID, email: 'student@demo.edu', role: 'student' },
      'token-officer': { id: OFFICER_ID, email: 'officer@demo.edu', role: 'placement_officer' },
      'token-admin': { id: ADMIN_ID, email: 'admin@demo.edu', role: 'admin' },
    };

    vi.spyOn(supabaseConfig, 'getSupabaseAnonClient').mockReturnValue({
      auth: {
        getUser: vi.fn(async (token: string) => {
          const u = tokenUsers[token];
          return u ? { data: { user: { id: u.id, email: u.email } }, error: null } : { data: { user: null }, error: { message: 'bad token' } };
        }),
      },
    } as never);

    vi.spyOn(supabaseConfig, 'getSupabaseAdminClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'profiles') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn((_col: string, id: string) => ({
                maybeSingle: vi.fn(async () => {
                  const found = Object.values(tokenUsers).find((u) => u.id === id);
                  return { data: found ? { role: found.role } : null, error: null };
                }),
              })),
            })),
            update: vi.fn(() =>
              makeQueryBuilder({ data: { id: STUDENT_ID, email: 'student@demo.edu', role: 'placement_officer' } })
            ),
          };
        }
        return makeQueryBuilder({ data: [{ id: 'log-1', action: 'auth.login' }], count: 1 });
      }),
    } as never);

    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'companies') {
          return makeQueryBuilder({ data: { id: 'cmp-1', name: 'Razorpay', slug: 'razorpay' } });
        }
        return makeQueryBuilder({ data: [{ id: STUDENT_ID, email: 'student@demo.edu' }], count: 1 });
      }),
    } as never);

    const app = createApp();

    // Missing token -> 401
    const unauth = await request(app).get('/api/v1/profile/me');
    expect(unauth.status).toBe(401);

    // Invalid token -> 401
    const badTok = await request(app)
      .get('/api/v1/profile/me')
      .set('Authorization', 'Bearer forged-token');
    expect(badTok.status).toBe(401);
    expect(badTok.body.error.code).toBe('INVALID_TOKEN');

    // Student blocked from Placement Officer cohort endpoint -> 403
    const studentCohort = await request(app)
      .get('/api/v1/profile/students')
      .set('Authorization', 'Bearer token-student');
    expect(studentCohort.status).toBe(403);
    expect(studentCohort.body.error.code).toBe('INSUFFICIENT_ROLE');

    // Student blocked from creating company -> 403
    const studentCreateCompany = await request(app)
      .post('/api/v1/companies')
      .set('Authorization', 'Bearer token-student')
      .send({ name: 'Razorpay', slug: 'razorpay', tier: 'Fintech', location: 'Bengaluru' });
    expect(studentCreateCompany.status).toBe(403);

    // Placement Officer CAN list cohort students & create companies -> 200 / 201
    const officerCohort = await request(app)
      .get('/api/v1/profile/students')
      .set('Authorization', 'Bearer token-officer');
    expect(officerCohort.status).toBe(200);

    const officerCompany = await request(app)
      .post('/api/v1/companies')
      .set('Authorization', 'Bearer token-officer')
      .send({ name: 'Razorpay', slug: 'razorpay', tier: 'Fintech', location: 'Bengaluru' });
    expect(officerCompany.status).toBe(201);

    // Placement Officer blocked from Admin-only audit logs & role mutation -> 403
    const officerAudit = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', 'Bearer token-officer');
    expect(officerAudit.status).toBe(403);

    // Admin CAN update user role & view audit logs -> 200
    const adminRoleUpdate = await request(app)
      .patch(`/api/v1/admin/users/${STUDENT_ID}/role`)
      .set('Authorization', 'Bearer token-admin')
      .send({ role: 'placement_officer' });
    expect(adminRoleUpdate.status).toBe(200);
    expect(adminRoleUpdate.body.data.role).toBe('placement_officer');

    const adminLogs = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', 'Bearer token-admin');
    expect(adminLogs.status).toBe(200);
  });

  it('prevents student access to another student record (PGRST116/RLS mapping) and grades assessments server-side', async () => {
    vi.spyOn(supabaseConfig, 'getSupabaseAnonClient').mockReturnValue({
      auth: {
        getUser: vi.fn(async () => ({ data: { user: { id: STUDENT_ID, email: 's@demo.edu' } }, error: null })),
      },
    } as never);

    vi.spyOn(supabaseConfig, 'getSupabaseAdminClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'profiles') return makeQueryBuilder({ data: { role: 'student' } });
        if (table === 'questions') {
          return makeQueryBuilder({
            data: [
              {
                id: QUESTION_1,
                prompt: '0/1 Knapsack optimal space?',
                correct_option_index: 1,
                explanation: '1D reverse DP uses O(W).',
                points: 50,
              },
            ],
          });
        }
        if (table === 'assessment_results') {
          return makeQueryBuilder({
            data: { id: 'res-1', score: 100, max_score: 100, percentage: 100, correct_count: 1, total_questions: 1 },
          });
        }
        return makeQueryBuilder({ data: {} });
      }),
    } as never);

    const otherStudentAppId = '99999999-9999-4999-8999-999999999999';
    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'job_applications') {
          return makeQueryBuilder({ data: null, error: { code: 'PGRST116', message: '0 rows' } });
        }
        if (table === 'assessments') {
          return makeQueryBuilder({ data: { id: ASSESSMENT_ID, max_score: 100 } });
        }
        if (table === 'submissions') {
          return makeQueryBuilder({ data: { id: 'sub-1' } });
        }
        return makeQueryBuilder({ data: {} });
      }),
    } as never);

    const app = createApp();

    // Accessing another student's application returns 404 (filtered by user_id & RLS)
    const crossTenant = await request(app)
      .patch(`/api/v1/applications/${otherStudentAppId}`)
      .set('Authorization', 'Bearer tok')
      .send({ stage: 'Offer' });
    expect(crossTenant.status).toBe(404);

    // Invalid UUID rejected at validator layer -> 400
    const badId = await request(app)
      .patch('/api/v1/applications/not-a-uuid')
      .set('Authorization', 'Bearer tok')
      .send({ stage: 'Offer' });
    expect(badId.status).toBe(400);

    // Server-side assessment grading works without leaking answer key beforehand
    const submit = await request(app)
      .post(`/api/v1/assessments/${ASSESSMENT_ID}/submit`)
      .set('Authorization', 'Bearer tok')
      .send({ answers: { [QUESTION_1]: 1 } });
    expect(submit.status).toBe(201);
    expect(submit.body.data.score).toBe(100);
  });

  it('validates PDF file uploads strictly and issues signed Supabase Storage URLs', async () => {
    vi.spyOn(supabaseConfig, 'getSupabaseAnonClient').mockReturnValue({
      auth: {
        getUser: vi.fn(async () => ({ data: { user: { id: STUDENT_ID, email: 's@demo.edu' } }, error: null })),
      },
    } as never);

    vi.spyOn(supabaseConfig, 'getSupabaseAdminClient').mockReturnValue({
      from: vi.fn(() => makeQueryBuilder({ data: { role: 'student' } })),
    } as never);

    const uploadMock = vi.fn().mockResolvedValue({ data: { path: `${STUDENT_ID}/resume.pdf` }, error: null });
    const signedUrlMock = vi.fn().mockResolvedValue({
      data: { signedUrl: 'https://example.supabase.co/storage/v1/object/sign/resumes/test' },
      error: null,
    });

    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      storage: {
        from: vi.fn(() => ({
          upload: uploadMock,
          createSignedUrl: signedUrlMock,
          remove: vi.fn(),
        })),
      },
      from: vi.fn(() =>
        makeQueryBuilder({
          data: {
            id: RESUME_ID,
            user_id: STUDENT_ID,
            file_name: 'resume.pdf',
            storage_bucket: 'resumes',
            storage_path: `${STUDENT_ID}/resume.pdf`,
          },
        })
      ),
    } as never);

    const app = createApp();

    // Reject non-PDF MIME / extension
    const txtReject = await request(app)
      .post('/api/v1/resumes/upload')
      .set('Authorization', 'Bearer tok')
      .field('label', 'Main Resume')
      .field('targetRole', 'Full-Stack Engineer')
      .attach('file', Buffer.from('plain text'), { filename: 'evil.txt', contentType: 'text/plain' });
    expect(txtReject.status).toBe(400);
    expect(txtReject.body.error.code).toBe('INVALID_FILE_TYPE');

    // Reject spoofed .pdf without %PDF- magic bytes
    const spoofReject = await request(app)
      .post('/api/v1/resumes/upload')
      .set('Authorization', 'Bearer tok')
      .field('label', 'Main Resume')
      .field('targetRole', 'Full-Stack Engineer')
      .attach('file', Buffer.from('<script>alert(1)</script>'), {
        filename: 'spoof.pdf',
        contentType: 'application/pdf',
      });
    expect(spoofReject.status).toBe(400);
    expect(spoofReject.body.error.code).toBe('INVALID_PDF_SIGNATURE');

    // Accept valid %PDF- file
    const okUpload = await request(app)
      .post('/api/v1/resumes/upload')
      .set('Authorization', 'Bearer tok')
      .field('label', 'SDE Resume v1')
      .field('targetRole', 'Full-Stack Engineer')
      .attach('file', Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n'), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });
    expect(okUpload.status).toBe(201);
    expect(uploadMock).toHaveBeenCalledTimes(1);

    // Fetch short-lived signed URL
    const dlRes = await request(app)
      .get(`/api/v1/resumes/${RESUME_ID}/download-url`)
      .set('Authorization', 'Bearer tok');
    expect(dlRes.status).toBe(200);
    expect(dlRes.body.data.signedUrl).toContain('https://example.supabase.co');
  });

  it('maps PostgreSQL error codes cleanly via mapSupabaseError', () => {
    expect(mapSupabaseError({ code: '23505', message: 'duplicate' }).statusCode).toBe(409);
    expect(mapSupabaseError({ code: '42501', message: 'rls denied' }).statusCode).toBe(403);
    expect(mapSupabaseError({ code: '23503', message: 'fk' }).statusCode).toBe(400);
    expect(mapSupabaseError({ code: 'PGRST116', message: 'no rows' }).statusCode).toBe(404);
  });

  it('attaches standard rate-limit headers and enforces 429 when limit is exceeded', async () => {
    const app = createApp();
    const first = await request(app).get('/api/health');
    expect(first.headers['ratelimit-limit']).toBeDefined();
    expect(first.headers['ratelimit-remaining']).toBeDefined();

    // Exhaust auth rate limiter window (default 20 requests)
    let hit429 = false;
    for (let i = 0; i < 25; i++) {
      const res = await request(app).post('/api/v1/auth/login').send({ email: 'bad', password: '' });
      if (res.status === 429) {
        hit429 = true;
        expect(res.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
        break;
      }
    }
    expect(hit429).toBe(true);
  });
});
