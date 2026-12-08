import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import * as supabaseConfig from '../src/config/supabase.js';
import {
  COMPANY_CATEGORIES,
  COMPANY_CATALOG,
  estimateCompensationBands,
  evaluateCompanyRoleMatch,
  extractCompensationFactors,
  REFERENCE_SALARY_RECORDS,
} from '../src/intelligence/careerSalaryEngine.js';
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

describe('PlaceX Company Explorer & Salary Intelligence Engine', () => {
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

  it('covers all 6 company categories with complete fresher eligibility, assessment topics, and application URLs', () => {
    const presentCats = new Set(COMPANY_CATALOG.map((c) => c.category));
    for (const cat of COMPANY_CATEGORIES) {
      expect(presentCats.has(cat), `Missing category ${cat}`).toBe(true);
    }

    for (const c of COMPANY_CATALOG) {
      expect(c.industry.length).toBeGreaterThan(2);
      expect(c.roles.length).toBeGreaterThan(0);
      expect(c.locations.length).toBeGreaterThan(0);
      expect(c.requiredSkills.length).toBeGreaterThan(0);
      expect(c.assessmentTopics.length).toBeGreaterThan(0);
      expect(c.fresherEligibility.minCgpa).toBeGreaterThanOrEqual(0);
      expect(c.applicationUrl.startsWith('https://')).toBe(true);
    }
  });

  it('matches companies against verified skills and drops confidence when student evidence is insufficient', () => {
    const sparseReport = computeSkillIntelligence(SAMPLE_DATASET_PASSIVE_ONLY);
    const fullReport = computeSkillIntelligence(SAMPLE_DATASET_FULL_STUDENT);

    const razorpay = COMPANY_CATALOG.find((c) => c.slug === 'razorpay')!;
    const google = COMPANY_CATALOG.find((c) => c.slug === 'google-india')!;

    const sparseMatch = evaluateCompanyRoleMatch({
      company: razorpay,
      skillReport: sparseReport,
      studentCgpa: 6.5, // below Razorpay 7.0 CGPA bar
    });

    expect(sparseMatch.matchScore).toBe(0);
    expect(sparseMatch.skillGapPct).toBe(100);
    expect(sparseMatch.matchConfidence).toBe('Insufficient');
    expect(sparseMatch.cgpaEligible).toBe(false);
    expect(sparseMatch.missingSkills.length).toBe(razorpay.requiredSkills.length);

    const fullMatch = evaluateCompanyRoleMatch({
      company: razorpay,
      skillReport: fullReport,
      studentCgpa: 8.6,
      completedAssessmentCategories: new Set(['JavaScript event loops', 'SQL and DBMS', 'Query Indexing & CTEs']),
    });

    expect(fullMatch.matchScore).toBeGreaterThan(60);
    expect(fullMatch.cgpaEligible).toBe(true);
    expect(fullMatch.matchingSkills.length).toBeGreaterThan(0);
    expect(['High', 'Moderate']).toContain(fullMatch.matchConfidence);
    expect(fullMatch.recommendedPreparation.length).toBeGreaterThan(0);

    // Google bar checks DP / Trees / OS where DP is weak -> lower match score than Razorpay
    const googleMatch = evaluateCompanyRoleMatch({
      company: google,
      skillReport: fullReport,
      studentCgpa: 8.6,
    });
    expect(fullMatch.matchScore).toBeGreaterThanOrEqual(googleMatch.matchScore);
  });

  it('tags every salary record with source, year, role, location, comp type, verification status, and separates CTC from fixed base', () => {
    for (const r of REFERENCE_SALARY_RECORDS) {
      expect(r.source.length).toBeGreaterThan(3);
      expect(r.year).toBeGreaterThanOrEqual(2023);
      expect(r.role.length).toBeGreaterThan(2);
      expect(r.location.length).toBeGreaterThan(2);
      expect(r.compensationType).toBeTruthy();
      expect(r.verificationStatus).toBe('sample_reference');
      expect(r.fixedBaseMedianLpa).toBeLessThanOrEqual(r.p50Lpa);
      expect(r.p25Lpa).toBeLessThanOrEqual(r.p50Lpa);
      expect(r.p50Lpa).toBeLessThanOrEqual(r.p90Lpa);
    }

    // Also inspect 2023->2026 historical reference points exist
    const years = new Set(REFERENCE_SALARY_RECORDS.map((r) => r.year));
    expect(years.has(2023)).toBe(true);
    expect(years.has(2024)).toBe(true);
    expect(years.has(2025)).toBe(true);
    expect(years.has(2026)).toBe(true);
  });

  it('computes honest 9-factor Salary Estimator ranges and increases confidence only with verified data', () => {
    const sparseReport = computeSkillIntelligence(SAMPLE_DATASET_PASSIVE_ONLY);
    const sparseFactors = extractCompensationFactors({
      skillReport: sparseReport,
      projectsCount: 0,
      verifiedProjectsCount: 0,
      internshipsCount: 0,
      verifiedInternshipsCount: 0,
      certificatesCount: 0,
      verifiedCertificatesCount: 0,
      overallReadinessScore: 30,
    });

    const sparseEstimate = estimateCompensationBands({
      factors: sparseFactors,
      missingSkills: ['Dynamic Programming', 'SQL'],
      targetRole: 'Full-Stack Engineer',
      targetCity: 'Bengaluru',
      availableSalaryRecords: REFERENCE_SALARY_RECORDS,
    });
    expect(sparseEstimate.confidenceLevel).toBe('Insufficient');
    expect(sparseEstimate.assumptions.length).toBeGreaterThan(2);
    expect(sparseEstimate.disclaimer.toLowerCase()).toContain('do not guarantee');
    // CTC range strictly differs from Fixed Base range
    expect(sparseEstimate.currentRealistic.fixedBaseMaxLpa).toBeLessThan(sparseEstimate.currentRealistic.ctcMaxLpa);

    const fullReport = computeSkillIntelligence(SAMPLE_DATASET_FULL_STUDENT);
    const fullFactors = extractCompensationFactors({
      skillReport: fullReport,
      projectsCount: 2,
      verifiedProjectsCount: 1,
      internshipsCount: 1,
      verifiedInternshipsCount: 1,
      certificatesCount: 2,
      verifiedCertificatesCount: 0,
      overallReadinessScore: 79,
    });

    const baselineEst = estimateCompensationBands({
      factors: fullFactors,
      missingSkills: ['React & Frontend Architecture'],
      targetRole: 'Full-Stack Engineer',
      targetCity: 'Bengaluru',
      availableSalaryRecords: REFERENCE_SALARY_RECORDS,
    });
    expect(baselineEst.confidenceLevel).toBe('Moderate'); // Moderate because no verified DB salary rows yet
    expect(baselineEst.stretchTarget.ctcMaxLpa).toBeGreaterThan(baselineEst.currentRealistic.ctcMaxLpa);
    expect(baselineEst.longTermTarget.ctcMaxLpa).toBeGreaterThan(baselineEst.stretchTarget.ctcMaxLpa);

    // Growth simulator check: higher hypothetical DSA & Dev raises projected band cleanly with Low hypothetical confidence
    const simEst = estimateCompensationBands({
      factors: fullFactors,
      missingSkills: [],
      targetRole: 'Full-Stack Engineer',
      targetCity: 'Bengaluru',
      availableSalaryRecords: REFERENCE_SALARY_RECORDS,
      simulationOverrides: {
        dsaScore: 92,
        devScore: 90,
        assessmentReadinessPct: 92,
        verifiedProjectsCount: 3,
        internshipsCount: 2,
      },
    });
    expect(simEst.confidenceLevel).toBe('Low');
    expect(simEst.currentRealistic.ctcMaxLpa).toBeGreaterThan(baselineEst.currentRealistic.ctcMaxLpa);
    expect(simEst.disclaimer.toLowerCase()).toContain('do not guarantee');
  });

  it('serves protected Company Match, Salary Intelligence, and Salary Simulator API endpoints accurately', async () => {
    const app = createApp();

    const unauth = await request(app).get('/api/v1/companies/matches');
    expect(unauth.status).toBe(401);

    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === 'profiles') {
          return makeQueryBuilder({
            data: { cgpa: 8.5, target_role: 'Backend Engineer', target_companies: ['Razorpay'], technical_skills: ['Node.js'] },
          });
        }
        if (table === 'salary_records') {
          return makeQueryBuilder({
            data: [
              {
                id: 'sal-db-1',
                company_name: 'Razorpay',
                role_title: 'Backend Engineer',
                city: 'Bengaluru',
                experience_band: 'Campus Fresher',
                p25_lpa: 17,
                p50_lpa: 20,
                p75_lpa: 23,
                p90_lpa: 25,
                base_share_pct: 76,
                bonus_share_pct: 10,
                equity_share_pct: 14,
                sample_size: 12,
                verified: true,
                verification_status: 'verified',
                source: 'Placement Office Verified',
                compensation_type: 'CTC (Fixed + Variable + Equity)',
                recorded_year: 2026,
              },
            ],
          });
        }
        return makeQueryBuilder({ data: [] });
      }),
    } as never);

    const matchRes = await request(app)
      .get('/api/v1/companies/matches?category=Product-Based%20Companies')
      .set('Authorization', 'Bearer valid-student-token');
    expect(matchRes.status).toBe(200);
    expect(matchRes.body.data.categoriesSupported.length).toBe(6);
    expect(matchRes.body.data.matches.every((m: { company: { category: string } }) => m.company.category === 'Product-Based Companies')).toBe(true);

    const salRes = await request(app)
      .get('/api/v1/companies/salary-intelligence?role=Backend%20Engineer&city=Bengaluru')
      .set('Authorization', 'Bearer valid-student-token');
    expect(salRes.status).toBe(200);
    expect(salRes.body.data.verifiedDbRecordsCount).toBe(1);
    expect(salRes.body.data.estimate.disclaimer).toContain('do not guarantee');

    const simRes = await request(app)
      .post('/api/v1/companies/salary-simulate')
      .set('Authorization', 'Bearer valid-student-token')
      .send({ dsaScore: 88, devScore: 85, assessmentReadinessPct: 86, targetCity: 'Bengaluru' });
    expect(simRes.status).toBe(200);
    expect(simRes.body.data.simulated.currentRealistic.ctcMaxLpa).toBeGreaterThanOrEqual(
      simRes.body.data.baseline.currentRealistic.ctcMaxLpa
    );
  });

  it('forces student-submitted salary records to remain unverified (student_reported)', async () => {
    const app = createApp();
    let insertedPayload: Record<string, unknown> | null = null;

    vi.spyOn(supabaseConfig, 'getSupabaseUserClient').mockReturnValue({
      from: vi.fn(() => ({
        insert: vi.fn((payload: Record<string, unknown>) => {
          insertedPayload = payload;
          return {
            select: vi.fn(() => ({
              single: vi.fn(async () => ({ data: { id: 'sal-new', ...payload }, error: null })),
            })),
          };
        }),
      })),
    } as never);

    const res = await request(app)
      .post('/api/v1/companies/salaries')
      .set('Authorization', 'Bearer valid-student-token')
      .send({
        companyName: 'Freshworks',
        roleTitle: 'Full-Stack Engineer',
        city: 'Chennai',
        experienceBand: 'Campus Fresher',
        p25Lpa: 10,
        p50Lpa: 12,
        p75Lpa: 14,
        p90Lpa: 15,
        source: 'Campus Alumni Offer Survey',
      });

    expect(res.status).toBe(201);
    expect(insertedPayload).not.toBeNull();
    expect(insertedPayload!.verified).toBe(false);
    expect(insertedPayload!.verification_status).toBe('unverified');
  });
});
