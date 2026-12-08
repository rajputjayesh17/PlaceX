import { getSupabaseUserClient } from '../config/supabase.js';
import { unwrapData } from '../db/supabaseHelpers.js';
import {
  COMPANY_CATEGORIES,
  COMPANY_CATALOG,
  CompanyCatalogItem,
  CompanyCategory,
  estimateCompensationBands,
  evaluateCompanyRoleMatch,
  extractCompensationFactors,
  REFERENCE_SALARY_RECORDS,
  SalaryRecordSpec,
  SalaryVerificationStatus,
} from '../intelligence/careerSalaryEngine.js';
import { getOwnSkillIntelligence } from './skills.service.js';
import { AuthenticatedUser } from '../types/index.js';

export async function listCompanies(auth: AuthenticatedUser, tier?: string) {
  const sb = getSupabaseUserClient(auth.accessToken);
  let query = sb.from('companies').select('*, job_roles(*)').order('name');
  if (tier) query = query.eq('tier', tier);
  const res = await query;
  return unwrapData(res);
}

export async function createCompany(auth: AuthenticatedUser, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('companies')
    .insert({
      name: input.name,
      slug: input.slug,
      category: input.category ?? 'Product-Based Companies',
      tier: input.tier,
      industry: input.industry ?? 'Software & Technology',
      location: input.location,
      locations: input.locations ?? [input.location],
      website_url: input.websiteUrl ?? null,
      application_url: input.applicationUrl ?? input.websiteUrl ?? null,
      hiring_status: input.hiringStatus ?? 'Actively Hiring',
      difficulty: input.difficulty ?? 'High',
      assessment_topics: input.assessmentTopics ?? [],
      overview: input.overview ?? '',
      created_by: auth.id,
    })
    .select('*')
    .single();
  return unwrapData(res);
}

export async function listJobRoles(auth: AuthenticatedUser, companyId?: string) {
  const sb = getSupabaseUserClient(auth.accessToken);
  let query = sb.from('job_roles').select('*, companies(id, name, tier, location)').order('title');
  if (companyId) query = query.eq('company_id', companyId);
  const res = await query;
  return unwrapData(res);
}

export async function createJobRole(auth: AuthenticatedUser, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('job_roles')
    .insert({
      company_id: input.companyId,
      title: input.title,
      role_family: input.roleFamily,
      location: input.location,
      employment_type: input.employmentType ?? 'Full-Time',
      ctc_range_lpa: input.ctcRangeLpa ?? null,
      required_skills: input.requiredSkills ?? [],
      interview_rounds: input.interviewRounds ?? [],
      min_cgpa: input.minCgpa ?? 0,
    })
    .select('*')
    .single();
  return unwrapData(res);
}

export async function listSalaryRecords(
  auth: AuthenticatedUser,
  filters: { role?: string; city?: string; experienceBand?: string }
) {
  const sb = getSupabaseUserClient(auth.accessToken);
  let query = sb.from('salary_records').select('*').order('p50_lpa', { ascending: false });
  if (filters.role) query = query.eq('role_title', filters.role);
  if (filters.city) query = query.eq('city', filters.city);
  if (filters.experienceBand) query = query.eq('experience_band', filters.experienceBand);
  const res = await query;
  return unwrapData(res);
}

export async function createSalaryRecord(auth: AuthenticatedUser, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const isStaff = auth.role === 'placement_officer' || auth.role === 'admin';
  const res = await sb
    .from('salary_records')
    .insert({
      company_id: input.companyId ?? null,
      company_name: input.companyName ?? null,
      job_role_id: input.jobRoleId ?? null,
      role_title: input.roleTitle,
      city: input.city,
      experience_band: input.experienceBand,
      p25_lpa: input.p25Lpa,
      p50_lpa: input.p50Lpa,
      p75_lpa: input.p75Lpa,
      p90_lpa: input.p90Lpa,
      base_share_pct: input.baseSharePct ?? 75,
      bonus_share_pct: input.bonusSharePct ?? 12,
      equity_share_pct: input.equitySharePct ?? 13,
      sample_size: input.sampleSize ?? 1,
      verified: isStaff,
      verification_status: isStaff ? 'verified' : 'unverified',
      source: (input.source as string) ?? (isStaff ? 'Placement Office Verified' : 'Student Reported'),
      compensation_type: (input.compensationType as string) ?? 'CTC (Fixed + Variable + Equity)',
      recorded_year: input.recordedYear ?? 2026,
      submitted_by: auth.id,
    })
    .select('*')
    .single();
  return unwrapData(res);
}

function mapDbSalaryRow(r: Record<string, unknown>): SalaryRecordSpec {
  const p50 = Number(r.p50_lpa ?? 0);
  const basePct = Number(r.base_share_pct ?? 75);
  const bonusPct = Number(r.bonus_share_pct ?? 12);
  const eqPct = Number(r.equity_share_pct ?? 13);
  const rawVerStatus = String(r.verification_status ?? '');
  const verificationStatus: SalaryVerificationStatus =
    rawVerStatus === 'verified' || Boolean(r.verified)
      ? 'verified'
      : rawVerStatus === 'sample_reference'
      ? 'sample_reference'
      : 'student_reported';

  const expRaw = String(r.experience_band ?? 'Campus Fresher');
  const experienceBand: SalaryRecordSpec['experienceBand'] =
    expRaw === '0-1 Years' || expRaw === '1-3 Years' ? expRaw : 'Campus Fresher';

  const compRaw = String(r.compensation_type ?? '');
  const compensationType: SalaryRecordSpec['compensationType'] =
    compRaw === 'Fixed + Performance Bonus' || compRaw === 'Fixed Cash Offer'
      ? compRaw
      : 'CTC (Fixed + Variable + Equity)';

  return {
    id: String(r.id),
    companyName: r.company_name ? String(r.company_name) : null,
    role: String(r.role_title ?? 'Full-Stack Engineer'),
    location: String(r.city ?? 'Bengaluru'),
    experienceBand,
    year: Number(r.recorded_year ?? 2026),
    p25Lpa: Number(r.p25_lpa ?? 0),
    p50Lpa: p50,
    p75Lpa: Number(r.p75_lpa ?? 0),
    p90Lpa: Number(r.p90_lpa ?? 0),
    baseSharePct: basePct,
    bonusSharePct: bonusPct,
    equitySharePct: eqPct,
    fixedBaseMedianLpa: Number(((p50 * basePct) / 100).toFixed(1)),
    variableMedianLpa: Number(((p50 * bonusPct) / 100).toFixed(1)),
    equityAnnualMedianLpa: Number(((p50 * eqPct) / 100).toFixed(1)),
    source: String(r.source ?? (verificationStatus === 'verified' ? 'Placement Office Verified' : 'Student Reported')),
    compensationType,
    verificationStatus,
    sampleSize: Number(r.sample_size ?? 1),
  };
}

export async function getCompanyRoleMatchReport(
  auth: AuthenticatedUser,
  filters: { category?: string; role?: string; city?: string } = {}
) {
  const sb = getSupabaseUserClient(auth.accessToken);

  const [skillReport, profileRes, dbCompaniesRes] = await Promise.all([
    getOwnSkillIntelligence(auth, { role: filters.role }),
    sb.from('profiles').select('cgpa, target_role').eq('id', auth.id).maybeSingle(),
    sb.from('companies').select('*, job_roles(*)').order('name'),
  ]);

  if (profileRes.error) throw profileRes.error;
  if (dbCompaniesRes.error) throw dbCompaniesRes.error;

  const profileRow = profileRes.data as { cgpa?: number | null; target_role?: string | null } | null;
  const studentCgpa = typeof profileRow?.cgpa === 'number' ? Number(profileRow.cgpa) : null;

  // Merge DB company entries cleanly with structured baseline COMPANY_CATALOG
  const mergedMap = new Map<string, CompanyCatalogItem>();
  for (const c of COMPANY_CATALOG) {
    mergedMap.set(c.name.toLowerCase(), c);
  }

  const dbCompanies = (dbCompaniesRes.data ?? []) as Array<Record<string, unknown>>;
  for (const row of dbCompanies) {
    const name = String(row.name ?? '');
    const key = name.toLowerCase();
    const jobRoles = Array.isArray(row.job_roles) ? (row.job_roles as Array<Record<string, unknown>>) : [];
    const existing = mergedMap.get(key);
    if (!existing) {
      const firstRole = jobRoles[0];
      mergedMap.set(key, {
        id: String(row.id),
        name,
        slug: String(row.slug ?? key.replace(/[^a-z0-9]+/g, '-')),
        category: ((row.category as CompanyCategory) || 'Product-Based Companies'),
        tier: String(row.tier ?? 'Technology'),
        industry: String(row.industry ?? 'Software & Technology'),
        roles: jobRoles.length > 0 ? jobRoles.map((jr) => String(jr.title)) : ['Software Engineer'],
        locations: Array.isArray(row.locations) && row.locations.length
          ? (row.locations as string[])
          : [String(row.location ?? 'Bengaluru')],
        primaryLocation: String(row.location ?? 'Bengaluru'),
        fresherEligibility: {
          eligibleDegrees: ['B.Tech', 'B.E.'],
          minCgpa: firstRole ? Number(firstRole.min_cgpa ?? 6.5) : 6.5,
          activeBacklogsAllowed: false,
          graduationBatches: [2026, 2027],
          notes: 'Seeded / officer-curated employer record.',
        },
        requiredSkills: firstRole && Array.isArray(firstRole.required_skills)
          ? (firstRole.required_skills as string[])
          : ['Arrays, Strings & Hashing', 'SQL, PostgreSQL & DBMS'],
        assessmentTopics: Array.isArray(row.assessment_topics) ? (row.assessment_topics as string[]) : ['Data Structures and Algorithms'],
        interviewRounds: firstRole && Array.isArray(firstRole.interview_rounds)
          ? (firstRole.interview_rounds as string[])
          : ['Online Assessment', 'Technical Interview', 'Hiring Manager'],
        hiringStatus: ((row.hiring_status as CompanyCatalogItem['hiringStatus']) || 'Actively Hiring'),
        difficulty: ((row.difficulty as CompanyCatalogItem['difficulty']) || 'High'),
        ctcRangeLabel: firstRole?.ctc_range_lpa ? String(firstRole.ctc_range_lpa) : 'Check official portal',
        fixedPaySharePct: 78,
        hiringNotes: String(row.overview ?? ''),
        overview: String(row.overview ?? ''),
        applicationUrl: String(row.application_url ?? row.website_url ?? ''),
      });
    }
  }

  const completedCats = new Set(skillReport.topicAccuracy.map((t) => t.topic));
  const preferredRole = filters.role || profileRow?.target_role || skillReport.targetRole;

  let matches = Array.from(mergedMap.values()).map((company) =>
    evaluateCompanyRoleMatch({
      company,
      skillReport,
      studentCgpa,
      completedAssessmentCategories: completedCats,
      preferredRole,
    })
  );

  if (filters.category && filters.category !== 'All') {
    matches = matches.filter((m) => m.company.category === filters.category);
  }
  if (filters.role && filters.role !== 'All') {
    const rLow = filters.role.toLowerCase();
    matches = matches.filter((m) => m.company.roles.some((r) => r.toLowerCase().includes(rLow)));
  }
  if (filters.city && filters.city !== 'All') {
    const cLow = filters.city.toLowerCase();
    matches = matches.filter((m) => m.company.locations.some((loc) => loc.toLowerCase().includes(cLow)));
  }

  matches.sort((a, b) => b.matchScore - a.matchScore);

  return {
    targetRole: preferredRole,
    categoriesSupported: COMPANY_CATEGORIES,
    studentCgpa,
    dataMode: skillReport.dataMode,
    matches,
  };
}

async function gatherStudentCompensationInputs(auth: AuthenticatedUser, targetRole?: string) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const [skillReport, projectsRes, internRes, certRes, salaryRes] = await Promise.all([
    getOwnSkillIntelligence(auth, { role: targetRole }),
    sb.from('projects').select('id, verification_status, analysis_json').eq('user_id', auth.id),
    sb.from('internships').select('id, verified_by_officer, verification_status').eq('user_id', auth.id),
    sb.from('certificates').select('id, verification_status').eq('user_id', auth.id),
    sb.from('salary_records').select('*').order('recorded_year', { ascending: false }),
  ]);

  if (projectsRes.error) throw projectsRes.error;
  if (internRes.error) throw internRes.error;
  if (certRes.error) throw certRes.error;
  if (salaryRes.error) throw salaryRes.error;

  const projectsRows = (projectsRes.data ?? []) as Array<{ verification_status?: string; analysis_json?: unknown }>;
  const internRows = (internRes.data ?? []) as Array<{ verified_by_officer?: boolean; verification_status?: string }>;
  const certRows = (certRes.data ?? []) as Array<{ verification_status?: string }>;

  const verifiedProjectsCount = projectsRows.filter(
    (p) => p.verification_status === 'verified' || Boolean(p.analysis_json)
  ).length;
  const verifiedInternshipsCount = internRows.filter(
    (i) => Boolean(i.verified_by_officer) || i.verification_status === 'verified'
  ).length;
  const verifiedCertificatesCount = certRows.filter((c) => c.verification_status === 'verified').length;

  const evalSkills = skillReport.skills.filter((s) => s.estimatedProficiency !== null);
  const overallReadinessScore =
    skillReport.summary.overallDemonstratedIndex ?? (evalSkills.length ? 50 : 30);

  const factors = extractCompensationFactors({
    skillReport,
    projectsCount: projectsRows.length,
    verifiedProjectsCount,
    internshipsCount: internRows.length,
    verifiedInternshipsCount,
    certificatesCount: certRows.length,
    verifiedCertificatesCount,
    overallReadinessScore,
  });

  const dbSalaryRecords = ((salaryRes.data ?? []) as Array<Record<string, unknown>>).map(mapDbSalaryRow);

  return { skillReport, factors, dbSalaryRecords };
}

export async function getSalaryIntelligenceReport(
  auth: AuthenticatedUser,
  options: {
    role?: string;
    city?: string;
    experienceBand?: string;
    company?: string;
    includeReferenceSamples?: boolean;
  } = {}
) {
  const { skillReport, factors, dbSalaryRecords } = await gatherStudentCompensationInputs(auth, options.role);
  const includeRefs = options.includeReferenceSamples !== false;

  const allRecords = includeRefs ? [...dbSalaryRecords, ...REFERENCE_SALARY_RECORDS] : dbSalaryRecords;
  const filteredRecords = allRecords.filter((rec) => {
    const rOk = !options.role || options.role === 'All' || rec.role.toLowerCase() === options.role.toLowerCase();
    const cOk = !options.city || options.city === 'All' || rec.location.toLowerCase() === options.city.toLowerCase();
    const eOk =
      !options.experienceBand ||
      options.experienceBand === 'All' ||
      rec.experienceBand === options.experienceBand;
    const compOk =
      !options.company ||
      options.company === 'All' ||
      (rec.companyName ?? '').toLowerCase().includes(options.company.toLowerCase());
    return rOk && cOk && eOk && compOk;
  });

  const missingSkillNames = skillReport.missingSkills.map((m) => m.skillName);

  const estimate = estimateCompensationBands({
    factors,
    missingSkills: missingSkillNames,
    targetRole: options.role && options.role !== 'All' ? options.role : skillReport.targetRole,
    targetCity: options.city && options.city !== 'All' ? options.city : 'Bengaluru',
    experienceBand:
      options.experienceBand === '0-1 Years' || options.experienceBand === '1-3 Years'
        ? options.experienceBand
        : 'Campus Fresher',
    availableSalaryRecords: allRecords,
  });

  return {
    verifiedDbRecordsCount: dbSalaryRecords.filter((r) => r.verificationStatus === 'verified').length,
    studentReportedDbRecordsCount: dbSalaryRecords.filter((r) => r.verificationStatus === 'student_reported').length,
    referenceRecordsCount: includeRefs ? REFERENCE_SALARY_RECORDS.length : 0,
    records: filteredRecords,
    estimate,
  };
}

export async function simulateSalaryScenario(
  auth: AuthenticatedUser,
  input: {
    targetRole?: string;
    targetCity?: string;
    experienceBand?: 'Campus Fresher' | '0-1 Years' | '1-3 Years';
    dsaScore?: number;
    devScore?: number;
    assessmentReadinessPct?: number;
    verifiedProjectsCount?: number;
    internshipsCount?: number;
  }
) {
  const { skillReport, factors, dbSalaryRecords } = await gatherStudentCompensationInputs(auth, input.targetRole);
  const allRecords = [...dbSalaryRecords, ...REFERENCE_SALARY_RECORDS];
  const missingSkillNames = skillReport.missingSkills.map((m) => m.skillName);

  const baseline = estimateCompensationBands({
    factors,
    missingSkills: missingSkillNames,
    targetRole: input.targetRole || skillReport.targetRole,
    targetCity: input.targetCity || 'Bengaluru',
    experienceBand: input.experienceBand || 'Campus Fresher',
    availableSalaryRecords: allRecords,
  });

  const simulated = estimateCompensationBands({
    factors,
    missingSkills: missingSkillNames,
    targetRole: input.targetRole || skillReport.targetRole,
    targetCity: input.targetCity || 'Bengaluru',
    experienceBand: input.experienceBand || 'Campus Fresher',
    availableSalaryRecords: allRecords,
    simulationOverrides: {
      dsaScore: input.dsaScore,
      devScore: input.devScore,
      assessmentReadinessPct: input.assessmentReadinessPct,
      verifiedProjectsCount: input.verifiedProjectsCount,
      internshipsCount: input.internshipsCount,
      targetCity: input.targetCity,
      targetRole: input.targetRole,
    },
  });

  return {
    baseline,
    simulated,
  };
}
