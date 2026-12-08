import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import * as supabaseConfig from '../src/config/supabase.js';
import { PLATFORM_REGISTRY, SupportedPlatformId } from '../src/integrations/platformRegistry.js';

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

describe('PlaceX Platform Integrations, GitHub Analyzer & Evidence Wallet', () => {
  const STUDENT_ID = '11111111-1111-4111-8111-111111111111';
  const CERT_ID = '77777777-7777-4777-8777-777777777777';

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

  it('lists all 11 supported platforms with explicit capability modes and limitations', async () => {
    const app = createApp();
    const res = await request(app).get('/api/v1/integrations/platforms');
    expect(res.status).toBe(200);
    const ids = (res.body.data as { id: string }[]).map((p) => p.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'leetcode',
        'geeksforgeeks',
        'codeforces',
        'github',
        'gitlab',
        'coursera',
        'udemy',
        'nptel',
        'exusskills',
        'linkedin',
        'internshala',
      ])
    );
    expect(ids).toHaveLength(11);
  });

  // -------------------------------------------------------------------------
  // Official Public API Platforms (Tested Separately): GitHub, Codeforces, GitLab
  // -------------------------------------------------------------------------
  it('1. GitHub: syncs official REST API profile & repository stats cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      if (target.endsWith('/users/demo-dev')) {
        return new Response(
          JSON.stringify({
            login: 'demo-dev',
            name: 'Demo Dev',
            bio: 'Full-stack student',
            html_url: 'https://github.com/demo-dev',
            public_repos: 14,
            followers: 28,
            following: 12,
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify([
          {
            name: 'edgecache',
            full_name: 'demo-dev/edgecache',
            description: 'LRU cache',
            language: 'TypeScript',
            stargazers_count: 19,
            forks_count: 3,
            fork: false,
            updated_at: '2026-12-01T10:00:00Z',
            html_url: 'https://github.com/demo-dev/edgecache',
          },
        ]),
        { status: 200 }
      );
    });

    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn(() =>
        makeQueryBuilder({
          data: {
            id: 'pc-gh',
            platform: 'github',
            username: 'demo-dev',
            verification_status: 'verified',
            connection_status: 'connected',
            metrics_json: { publicRepos: 14, totalStars: 19 },
          },
        })
      ),
    } as never);

    const app = createApp();
    const res = await request(app)
      .post('/api/v1/integrations/github/sync')
      .set('Authorization', 'Bearer tok')
      .send({ username: 'demo-dev' });

    expect(res.status).toBe(200);
    expect(res.body.data.verification_status).toBe('verified');
    expect(res.body.data.metrics_json.publicRepos).toBe(14);
  });

  it('2. Codeforces: syncs official user.info & user.status stats', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      if (target.includes('user.info')) {
        return new Response(
          JSON.stringify({
            status: 'OK',
            result: [{ handle: 'aarav_cf', rating: 1512, maxRating: 1560, rank: 'specialist', maxRank: 'specialist', contribution: 4 }],
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          status: 'OK',
          result: [
            { verdict: 'OK', problem: { contestId: 2000, index: 'C', tags: ['dp', 'graphs'] } },
            { verdict: 'WRONG_ANSWER', problem: { contestId: 2000, index: 'D', tags: ['trees'] } },
          ],
        }),
        { status: 200 }
      );
    });

    let persistedPayload: Record<string, unknown> = {};
    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn(() => ({
        select: vi.fn(() => makeQueryBuilder({ data: null })),
        upsert: vi.fn((payload: Record<string, unknown>) => {
          persistedPayload = payload;
          return makeQueryBuilder({ data: payload });
        }),
      })),
    } as never);

    const app = createApp();
    const res = await request(app)
      .post('/api/v1/integrations/codeforces/sync')
      .set('Authorization', 'Bearer tok')
      .send({ username: 'aarav_cf' });

    expect(res.status).toBe(200);
    expect(persistedPayload.verification_status).toBe('verified');
    expect((persistedPayload.metrics_json as { rating: number }).rating).toBe(1512);
    expect((persistedPayload.metrics_json as { acceptedProblemsInSample: number }).acceptedProblemsInSample).toBe(1);
  });

  it('3. GitLab: syncs official REST v4 user & public projects', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      if (target.includes('/api/v4/users?')) {
        return new Response(
          JSON.stringify([{ id: 42, username: 'aarav_gl', name: 'Aarav', web_url: 'https://gitlab.com/aarav_gl' }]),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify([
          {
            name: 'infra-cli',
            path_with_namespace: 'aarav_gl/infra-cli',
            description: 'CLI tool',
            star_count: 7,
            forks_count: 2,
            topics: ['typescript'],
            web_url: 'https://gitlab.com/aarav_gl/infra-cli',
            last_activity_at: '2026-12-03T00:00:00Z',
          },
        ]),
        { status: 200 }
      );
    });

    let persistedPayload: Record<string, unknown> = {};
    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn(() => ({
        select: vi.fn(() => makeQueryBuilder({ data: null })),
        upsert: vi.fn((payload: Record<string, unknown>) => {
          persistedPayload = payload;
          return makeQueryBuilder({ data: payload });
        }),
      })),
    } as never);

    const app = createApp();
    const res = await request(app)
      .post('/api/v1/integrations/gitlab/sync')
      .set('Authorization', 'Bearer tok')
      .send({ username: 'aarav_gl' });

    expect(res.status).toBe(200);
    expect((persistedPayload.metrics_json as { publicProjectsCount: number }).publicProjectsCount).toBe(1);
    expect((persistedPayload.metrics_json as { totalStars: number }).totalStars).toBe(7);
  });

  // -------------------------------------------------------------------------
  // URL / Manual / Authorized-Import Platforms (Tested Separately: all 8)
  // -------------------------------------------------------------------------
  const nonApiPlatforms: { id: SupportedPlatformId; host: string; sampleMetrics: Record<string, unknown> }[] = [
    { id: 'leetcode', host: 'https://leetcode.com/u/aarav_demo', sampleMetrics: { totalSolved: 312, contestRating: 1680 } },
    { id: 'geeksforgeeks', host: 'https://www.geeksforgeeks.org/user/aarav_demo/', sampleMetrics: { codingScore: 420 } },
    { id: 'coursera', host: 'https://www.coursera.org/user/aarav_demo', sampleMetrics: { completedCourses: 4 } },
    { id: 'udemy', host: 'https://www.udemy.com/user/aarav-demo/', sampleMetrics: { completedCourses: 3 } },
    { id: 'nptel', host: 'https://nptel.ac.in/noc/Ecertificate/?q=demo', sampleMetrics: { eliteBadges: 2 } },
    { id: 'exusskills', host: 'https://exusskills.com/profile/aarav', sampleMetrics: { tracksCompleted: 2 } },
    { id: 'linkedin', host: 'https://www.linkedin.com/in/aarav-demo/', sampleMetrics: { endorsements: 12 } },
    { id: 'internshala', host: 'https://internshala.com/student/aarav', sampleMetrics: { trainingsCompleted: 1 } },
  ];

  it.each(nonApiPlatforms)(
    'Platform "$id": connects URL cleanly, refuses scraping sync (400), and supports authorized import as "imported"',
    async ({ id, host, sampleMetrics }) => {
      vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
        from: vi.fn((table: string) => {
          if (table === 'platform_connections') {
            return {
              select: vi.fn(() => makeQueryBuilder({ data: { username: 'aarav', profile_url: host, metrics_json: {} } })),
              upsert: vi.fn((payload: Record<string, unknown>) => makeQueryBuilder({ data: payload })),
            };
          }
          return makeQueryBuilder({ data: { id: 'item-1', verification_status: 'imported' } });
        }),
      } as never);

      const app = createApp();

      // 1) Connect profile URL
      const connectRes = await request(app)
        .post('/api/v1/integrations/connect')
        .set('Authorization', 'Bearer tok')
        .send({ platform: id, username: 'aarav_demo', profileUrl: host });
      expect(connectRes.status).toBe(201);
      expect(connectRes.body.data.connection_status).toBe('manual_only');
      expect(connectRes.body.data.limitations_note).toBe(PLATFORM_REGISTRY[id].limitations);

      // 2) Live sync refused honestly without scraping
      const syncRes = await request(app)
        .post(`/api/v1/integrations/${id}/sync`)
        .set('Authorization', 'Bearer tok')
        .send({});
      expect(syncRes.status).toBe(400);
      expect(syncRes.body.error.code).toBe('PLATFORM_LIVE_SYNC_UNSUPPORTED');

      // 3) Authorized import marks classification as "imported" (not falsely "verified")
      const importRes = await request(app)
        .post(`/api/v1/integrations/${id}/import`)
        .set('Authorization', 'Bearer tok')
        .send({
          metrics: sampleMetrics,
          certificates: [{ title: `${id} verified cert export`, issuedOn: '2026-10-15' }],
        });
      expect(importRes.status).toBe(201);
      expect(importRes.body.data.classification).toBe('imported');
      expect(importRes.body.data.importedCertificatesCount).toBe(1);
    }
  );

  it('rejects mismatched host URLs when connecting a platform', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/api/v1/integrations/connect')
      .set('Authorization', 'Bearer tok')
      .send({
        platform: 'github',
        username: 'evil',
        profileUrl: 'https://not-github.example.com/user',
      });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('PLATFORM_URL_MISMATCH');
  });

  // -------------------------------------------------------------------------
  // GitHub Project Analyzer
  // -------------------------------------------------------------------------
  it('analyzes a GitHub repository (languages, tree structure, commits, README, complexity & disclaimer)', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      if (target.endsWith('/repos/aarav/edgecache')) {
        return new Response(
          JSON.stringify({
            name: 'edgecache',
            full_name: 'aarav/edgecache',
            html_url: 'https://github.com/aarav/edgecache',
            description: 'Distributed cache proxy',
            default_branch: 'main',
            topics: ['redis', 'typescript'],
            license: { spdx_id: 'MIT' },
            stargazers_count: 24,
            forks_count: 5,
            open_issues_count: 1,
            archived: false,
            pushed_at: '2026-12-07T00:00:00Z',
          }),
          { status: 200 }
        );
      }
      if (target.endsWith('/languages')) {
        return new Response(JSON.stringify({ TypeScript: 80000, Dockerfile: 20000 }), { status: 200 });
      }
      if (target.includes('/commits')) {
        return new Response(
          JSON.stringify([
            { commit: { message: 'feat: implement LRU eviction policy', author: { email: 'a@demo.dev', date: '2026-12-07T00:00:00Z' } } },
            { commit: { message: 'test: add concurrency unit tests', author: { email: 'a@demo.dev', date: '2026-12-06T00:00:00Z' } } },
          ]),
          { status: 200 }
        );
      }
      if (target.includes('/git/trees/')) {
        return new Response(
          JSON.stringify({
            truncated: false,
            tree: [
              { path: 'src', type: 'tree' },
              { path: 'src/index.ts', type: 'blob' },
              { path: 'tests', type: 'tree' },
              { path: 'tests/cache.test.ts', type: 'blob' },
              { path: '.github/workflows/ci.yml', type: 'blob' },
              { path: 'Dockerfile', type: 'blob' },
              { path: 'package.json', type: 'blob' },
            ],
          }),
          { status: 200 }
        );
      }
      if (target.endsWith('/readme')) {
        const content = Buffer.from('# EdgeCache\n## Installation\nRun npm install\n## Architecture\nRedis LRU\n').toString('base64');
        return new Response(JSON.stringify({ encoding: 'base64', content }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    });

    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn(() => makeQueryBuilder({ data: { id: 'proj-gh-1', title: 'edgecache', verification_status: 'verified' } })),
    } as never);

    const app = createApp();
    const res = await request(app)
      .post('/api/v1/integrations/github/analyze')
      .set('Authorization', 'Bearer tok')
      .send({ repository: 'https://github.com/aarav/edgecache', saveToProjects: true });

    expect(res.status).toBe(200);
    const { analysis, savedProject } = res.body.data;
    expect(analysis.fullName).toBe('aarav/edgecache');
    expect(analysis.languages[0].name).toBe('TypeScript');
    expect(analysis.languages[0].percentage).toBe(80);
    expect(analysis.structure.hasTestsDirectory).toBe(true);
    expect(analysis.structure.hasCiWorkflow).toBe(true);
    expect(analysis.documentation.hasReadme).toBe(true);
    expect(analysis.documentation.hasSetupSection).toBe(true);
    expect(analysis.complexityIndicators.level).toBe('Substantial');
    expect(analysis.disclaimer).toContain('Commit count and repository metadata alone do not measure coding ability');
    expect(savedProject.verification_status).toBe('verified');
  });

  // -------------------------------------------------------------------------
  // Certificate Upload & Unified Evidence Wallet
  // -------------------------------------------------------------------------
  it('validates certificate file upload (PNG/PDF) and aggregates unified Evidence Wallet classifications', async () => {
    const uploadMock = vi.fn().mockResolvedValue({ data: { path: `${STUDENT_ID}/cert.png` }, error: null });

    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      storage: {
        from: vi.fn(() => ({
          upload: uploadMock,
          createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: 'https://signed.example/cert.png' }, error: null }),
          remove: vi.fn(),
        })),
      },
      from: vi.fn((table: string) => {
        if (table === 'certificates') {
          return makeQueryBuilder({
            data: [
              {
                id: CERT_ID,
                title: 'AWS Cloud Practitioner',
                issuer: 'Coursera',
                source_platform: 'coursera',
                verification_status: 'manually_submitted',
                verified_at: null,
                storage_path: `${STUDENT_ID}/cert.png`,
                created_at: '2026-12-08T00:00:00Z',
              },
            ],
          });
        }
        if (table === 'platform_connections') {
          return makeQueryBuilder({
            data: [
              {
                id: 'pc-1',
                platform: 'github',
                username: 'aarav',
                connection_status: 'connected',
                verification_status: 'verified',
                verified_at: '2026-12-08T01:00:00Z',
                profile_url: 'https://github.com/aarav',
                created_at: '2026-12-08T01:00:00Z',
              },
            ],
          });
        }
        return makeQueryBuilder({ data: [] });
      }),
    } as never);

    const app = createApp();

    // Spoofed PNG header rejected
    const badPng = await request(app)
      .post('/api/v1/profile/certificates/upload')
      .set('Authorization', 'Bearer tok')
      .field('title', 'NPTEL Algorithms')
      .field('issuer', 'NPTEL')
      .attach('file', Buffer.from('not-a-png'), { filename: 'fake.png', contentType: 'image/png' });
    expect(badPng.status).toBe(400);
    expect(badPng.body.error.code).toBe('INVALID_CERTIFICATE_SIGNATURE');

    // Valid PNG magic header accepted
    const validPngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const okCert = await request(app)
      .post('/api/v1/profile/certificates/upload')
      .set('Authorization', 'Bearer tok')
      .field('title', 'NPTEL Algorithms')
      .field('issuer', 'NPTEL')
      .field('sourcePlatform', 'nptel')
      .attach('file', validPngBytes, { filename: 'nptel.png', contentType: 'image/png' });
    expect(okCert.status).toBe(201);
    expect(uploadMock).toHaveBeenCalledTimes(1);

    // Unified Evidence Wallet returns classified records
    const walletRes = await request(app)
      .get('/api/v1/profile/evidence-wallet')
      .set('Authorization', 'Bearer tok');
    expect(walletRes.status).toBe(200);
    expect(walletRes.body.data.summary.verified).toBe(1);
    expect(walletRes.body.data.summary.manually_submitted).toBe(1);
    expect(walletRes.body.data.items[0].sourcePlatform).toBe('github');
  });

  it('parses authorized CSV exports (e.g. LinkedIn positions & certificates) as "imported"', async () => {
    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'platform_connections') {
          return {
            select: vi.fn(() => makeQueryBuilder({ data: { username: 'aarav', profile_url: 'https://linkedin.com/in/aarav', metrics_json: {} } })),
            upsert: vi.fn((payload: Record<string, unknown>) => makeQueryBuilder({ data: payload })),
          };
        }
        return makeQueryBuilder({ data: { id: 'imp-row', verification_status: 'imported' } });
      }),
    } as never);

    const app = createApp();
    const csvText = [
      'Company Name,Title,Location,Start Date,End Date,Description',
      'Razorpay,Software Engineer Intern,Bengaluru,2026-05-01,2026-07-31,"Built idempotent webhook processor"',
    ].join('\n');

    const res = await request(app)
      .post('/api/v1/integrations/linkedin/import')
      .set('Authorization', 'Bearer tok')
      .send({ csvText });

    expect(res.status).toBe(201);
    expect(res.body.data.classification).toBe('imported');
    expect(res.body.data.importedInternshipsCount).toBe(1);
  });

  it('handles GitHub Analyzer errors cleanly and reports OAuth configuration state honestly', async () => {
    const app = createApp();

    // Unconfigured OAuth returns 503
    env.GITHUB_CLIENT_ID = undefined;
    const unconfOAuth = await request(app)
      .get('/api/v1/integrations/github/oauth-url')
      .set('Authorization', 'Bearer tok');
    expect(unconfOAuth.status).toBe(503);
    expect(unconfOAuth.body.error.code).toBe('GITHUB_OAUTH_NOT_CONFIGURED');

    // Configured OAuth returns official GitHub authorize URL
    env.GITHUB_CLIENT_ID = 'gh-client-123';
    const okOAuth = await request(app)
      .get('/api/v1/integrations/github/oauth-url')
      .set('Authorization', 'Bearer tok');
    expect(okOAuth.status).toBe(200);
    expect(okOAuth.body.data.authorizeUrl).toContain('https://github.com/login/oauth/authorize');
    expect(okOAuth.body.data.authorizeUrl).toContain('client_id=gh-client-123');
    env.GITHUB_CLIENT_ID = undefined;

    // Invalid repository format
    const badSlug = await request(app)
      .post('/api/v1/integrations/github/analyze')
      .set('Authorization', 'Bearer tok')
      .send({ repository: 'not-a-valid-repo' });
    expect(badSlug.status).toBe(400);
    expect(badSlug.body.error.code).toBe('INVALID_GITHUB_REPO');

    // 404 Not Found from GitHub API
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('{}', { status: 404 }));
    const notFoundRepo = await request(app)
      .post('/api/v1/integrations/github/analyze')
      .set('Authorization', 'Bearer tok')
      .send({ repository: 'nobody/missing-repo' });
    expect(notFoundRepo.status).toBe(404);
    expect(notFoundRepo.body.error.code).toBe('GITHUB_NOT_FOUND');

    // 403 Rate Limit from GitHub API
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('{}', { status: 403 }));
    const rateLimited = await request(app)
      .post('/api/v1/integrations/github/analyze')
      .set('Authorization', 'Bearer tok')
      .send({ repository: 'owner/rate-limited' });
    expect(rateLimited.status).toBe(429);
    expect(rateLimited.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('restricts evidence verification to Placement Officers and Admins', async () => {
    const app = createApp();

    // Student blocked (403)
    const studentTry = await request(app)
      .patch(`/api/v1/integrations/evidence/${CERT_ID}/verify`)
      .set('Authorization', 'Bearer tok')
      .send({ entityType: 'certificates', verificationStatus: 'verified' });
    expect(studentTry.status).toBe(403);
    expect(studentTry.body.error.code).toBe('INSUFFICIENT_ROLE');

    // Placement Officer succeeds (200)
    vi.spyOn(supabaseConfig, 'getSupabaseAdminClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'profiles') return makeQueryBuilder({ data: { role: 'placement_officer' } });
        if (table === 'certificates') {
          return makeQueryBuilder({ data: { id: CERT_ID, verification_status: 'verified' } });
        }
        return makeQueryBuilder({ data: {} });
      }),
    } as never);

    const officerOk = await request(app)
      .patch(`/api/v1/integrations/evidence/${CERT_ID}/verify`)
      .set('Authorization', 'Bearer tok')
      .send({ entityType: 'certificates', verificationStatus: 'verified' });
    expect(officerOk.status).toBe(200);
    expect(officerOk.body.data.verification_status).toBe('verified');
  });
});
