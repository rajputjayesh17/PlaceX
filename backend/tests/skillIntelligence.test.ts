import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import * as supabaseConfig from '../src/config/supabase.js';
import {
  computeSkillIntelligence,
  SAMPLE_DATASET_FULL_STUDENT,
  SAMPLE_DATASET_PASSIVE_ONLY,
} from '../src/intelligence/skillIntelligenceEngine.js';

function makeQueryBuilder(result: { data?: unknown; error?: unknown; count?: number | null }) {
  const resolved = Promise.resolve({
    data: result.data ?? null,
    error: result.error ?? null,
    count: result.count ?? null,
  });

  const builder: Record<string, unknown> = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    order: vi.fn(() => builder),
    single: vi.fn(() => resolved),
    maybeSingle: vi.fn(() => resolved),
    then: resolved.then.bind(resolved),
  };

  return builder;
}

describe('PlaceX Skill Intelligence Engine — Sample Dataset & API Verification', () => {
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

  it('never treats study time or self-declared tags as proof of proficiency', () => {
    const report = computeSkillIntelligence(SAMPLE_DATASET_PASSIVE_ONLY);

    expect(report.dataMode).toBe('insufficient_student_records');
    expect(report.summary.overallDemonstratedIndex).toBeNull();
    expect(report.summary.verifiedSkillsCount).toBe(0);
    expect(report.summary.estimatedSkillsCount).toBe(0);
    expect(report.summary.insufficientEvidenceCount).toBe(report.skills.length);

    // Total study hours must still be captured honestly in consistency & effort analytics
    expect(report.consistency.totalStudyHours).toBe(7);
    expect(report.consistency.extensionStudyHours).toBe(4);
    expect(report.consistency.manualStudyHours).toBe(3);

    const pythonSkill = report.skills.find((s) => s.skillId === 'lang-python');
    expect(pythonSkill).toBeDefined();
    expect(pythonSkill?.estimatedProficiency).toBeNull();
    expect(pythonSkill?.classification).toBe('insufficient_evidence');
    expect(pythonSkill?.confidence).toBe('Insufficient');
    expect(pythonSkill?.studyHoursLogged).toBeGreaterThan(0);

    // Backend Engineer role gaps & passive-study alerts are triggered
    expect(report.missingSkills.length).toBeGreaterThan(0);
    expect(report.weaknesses.some((w) => w.kind === 'high_effort_low_improvement')).toBe(true);
    expect(report.weaknesses.some((w) => w.kind === 'missing_role_skill')).toBe(true);
  });

  it('accurately separates Verified vs Estimated skills, detects DP stagnation, and prioritizes recommendations', () => {
    const report = computeSkillIntelligence(SAMPLE_DATASET_FULL_STUDENT);

    expect(report.dataMode).toBe('evaluated_from_student_records');
    expect(report.summary.overallDemonstratedIndex).not.toBeNull();
    expect(report.summary.verifiedSkillsCount).toBeGreaterThan(0);
    expect(report.summary.estimatedSkillsCount).toBeGreaterThan(0);

    // JS/TS backed by internal assessment + verified GitHub repo analysis + GitHub stats => Verified + High confidence
    const jsSkill = report.skills.find((s) => s.skillId === 'lang-javascript-ts');
    expect(jsSkill?.classification).toBe('verified');
    expect(jsSkill?.confidence).toBe('High');
    expect(jsSkill?.estimatedProficiency).toBeGreaterThan(75);
    expect(jsSkill?.supportingEvidence.length).toBeGreaterThanOrEqual(2);
    expect(jsSkill?.formulaBreakdown).toContain('=');

    // Operating Systems only has manually_submitted NPTEL certificate => Estimated (Low confidence), NOT Verified
    const osSkill = report.skills.find((s) => s.skillId === 'os-concurrency');
    expect(osSkill?.classification).toBe('estimated');
    expect(osSkill?.confidence).toBe('Low');

    // Computer Networks only has 75 mins passive study => Insufficient Evidence
    const netSkill = report.skills.find((s) => s.skillId === 'computer-networks');
    expect(netSkill?.estimatedProficiency).toBeNull();
    expect(netSkill?.classification).toBe('insufficient_evidence');

    // Dynamic Programming: repeated low scores (~52%, 54%) + 3.5h study => repeatedly_incorrect + high_effort_low_improvement + stagnant
    const dpSkill = report.skills.find((s) => s.skillId === 'dsa-dp');
    expect(dpSkill?.isStagnant).toBe(true);
    expect(report.weaknesses.some((w) => w.kind === 'repeated_incorrect_topic' && w.subject.includes('Dynamic Programming'))).toBe(true);
    expect(report.weaknesses.some((w) => w.kind === 'high_effort_low_improvement' && w.subject === 'Dynamic Programming')).toBe(true);

    // Frontend React has 0 objective evidence yet for Full-Stack Engineer => missing role skill
    const reactMissing = report.missingSkills.find((m) => m.skillId === 'frontend-react');
    expect(reactMissing).toBeDefined();
    expect(reactMissing?.status).toBe('missing');

    // Top recommended assessments target weak / missing categories first
    expect(report.recommendedAssessments.length).toBeGreaterThan(0);
    expect(report.recommendedAssessments[0]?.urgency).toBe('Critical');
  });

  it('distinguishes verified Judge0 execution from static Demo Mode in weight and classification', () => {
    const judge0Report = computeSkillIntelligence({
      targetRole: 'Backend Engineer',
      assessments: [],
      codingSubmissions: [
        {
          id: 'c-1',
          title: 'Python Frequency Map',
          category: 'Python',
          topic: 'String Hashing',
          language: 'python',
          difficulty: 'Intermediate',
          passedCases: 4,
          totalCases: 4,
          accuracyPct: 100,
          mode: 'judge0_isolated',
          submittedAt: '2026-12-08T10:00:00Z',
        },
      ],
      projects: [],
      certificates: [],
      internships: [],
      platforms: [],
      studySessions: [],
    });

    const demoOnlyReport = computeSkillIntelligence({
      targetRole: 'Backend Engineer',
      assessments: [],
      codingSubmissions: [
        {
          id: 'c-2',
          title: 'Python Frequency Map',
          category: 'Python',
          topic: 'String Hashing',
          language: 'python',
          difficulty: 'Intermediate',
          passedCases: 4,
          totalCases: 4,
          accuracyPct: 100,
          mode: 'demo_mode',
          submittedAt: '2026-12-08T10:00:00Z',
        },
      ],
      projects: [],
      certificates: [],
      internships: [],
      platforms: [],
      studySessions: [],
    });

    const judgePy = judge0Report.skills.find((s) => s.skillId === 'lang-python');
    const demoPy = demoOnlyReport.skills.find((s) => s.skillId === 'lang-python');

    expect(judgePy?.classification).toBe('verified');
    expect(demoPy?.classification).toBe('estimated');
    expect(demoPy?.confidence).toBe('Low');
  });

  it('exposes scoring methodology publicly and protects GET /api/v1/skills/intelligence', async () => {
    const app = createApp();

    const methRes = await request(app).get('/api/v1/skills/intelligence/methodology');
    expect(methRes.status).toBe(200);
    expect(methRes.body.data.version).toBe('2.0.0-evidence-weighted');
    expect(
      methRes.body.data.sourceWeights.find((w: { source: string }) => w.source.includes('Self-Reported')).baseWeight
    ).toBe(0);

    const unauthRes = await request(app).get('/api/v1/skills/intelligence');
    expect(unauthRes.status).toBe(401);

    // Authenticated request against mocked RLS tables with real empty records -> insufficient_student_records
    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'profiles') {
          return makeQueryBuilder({
            data: { target_role: 'Data & ML Engineer', target_companies: ['Microsoft'], technical_skills: ['Python', 'SQL'] },
          });
        }
        return makeQueryBuilder({ data: [] });
      }),
    } as never);

    const authRes = await request(app)
      .get('/api/v1/skills/intelligence')
      .set('Authorization', 'Bearer valid-student-token');

    expect(authRes.status).toBe(200);
    expect(authRes.body.data.targetRole).toBe('Data & ML Engineer');
    expect(authRes.body.data.dataMode).toBe('insufficient_student_records');
    expect(authRes.body.data.summary.overallDemonstratedIndex).toBeNull();
  });

  it('aggregates live student rows without double-counting coding submissions stored in assessment_results', async () => {
    const app = createApp();
    const codingSubId = 'sub-judge0-99';

    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'profiles') {
          return makeQueryBuilder({
            data: { target_role: 'Full-Stack Engineer', target_companies: [], technical_skills: ['TypeScript'] },
          });
        }
        if (table === 'submissions') {
          return makeQueryBuilder({
            data: [
              {
                id: codingSubId,
                assessment_id: 'a-1',
                language: 'python',
                execution_mode: 'judge0_isolated',
                passed_cases: 5,
                total_cases: 5,
                submitted_at: '2026-12-07T12:00:00Z',
                assessments: { id: 'a-1', title: 'Subarray Sum K', category: 'Data Structures and Algorithms', topic: 'Prefix Sums', difficulty: 'Intermediate' },
              },
            ],
          });
        }
        if (table === 'assessment_results') {
          return makeQueryBuilder({
            data: [
              // Same submission mirrored in assessment_results MUST NOT double-count
              {
                id: 'res-mirrored',
                submission_id: codingSubId,
                assessment_id: 'a-1',
                percentage: 100,
                correct_count: 5,
                total_questions: 5,
                graded_at: '2026-12-07T12:00:00Z',
                assessments: { id: 'a-1', title: 'Subarray Sum K', category: 'Data Structures and Algorithms', topic: 'Prefix Sums', difficulty: 'Intermediate' },
              },
              // Separate MCQ assessment result SHOULD count
              {
                id: 'res-mcq',
                submission_id: 'sub-mcq-1',
                assessment_id: 'a-2',
                percentage: 85,
                correct_count: 17,
                total_questions: 20,
                graded_at: '2026-12-06T10:00:00Z',
                assessments: { id: 'a-2', title: 'SQL Joins Check', category: 'SQL and DBMS', topic: 'SQL Joins', difficulty: 'Intermediate' },
              },
            ],
          });
        }
        return makeQueryBuilder({ data: [] });
      }),
    } as never);

    const res = await request(app)
      .get('/api/v1/skills/intelligence?referenceDate=2026-12-08')
      .set('Authorization', 'Bearer valid-student-token');

    expect(res.status).toBe(200);
    const report = res.body.data;
    expect(report.improvementTimeline.length).toBe(2); // 1 coding + 1 MCQ (not 3!)
    const sqlSkill = report.skills.find((s: { skillId: string }) => s.skillId === 'sql-dbms');
    expect(sqlSkill.estimatedProficiency).toBe(85);
    expect(sqlSkill.classification).toBe('verified');
  });
});
