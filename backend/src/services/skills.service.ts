import { getSupabaseUserClient } from '../config/supabase.js';
import { unwrapData } from '../db/supabaseHelpers.js';
import {
  computeSkillIntelligence,
  SkillIntelligenceInput,
  SkillIntelligenceReport,
} from '../intelligence/skillIntelligenceEngine.js';
import { AuthenticatedUser } from '../types/index.js';

export async function listSkillCatalog(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb.from('skills').select('*').order('category').order('name');
  return unwrapData(res);
}

export async function createSkillCatalogEntry(
  auth: AuthenticatedUser,
  input: { slug: string; name: string; category: string; defaultTargetLevel: number; isCore: boolean }
) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('skills')
    .insert({
      slug: input.slug,
      name: input.name,
      category: input.category,
      default_target_level: input.defaultTargetLevel,
      is_core: input.isCore,
      created_by: auth.id,
    })
    .select('*')
    .single();
  return unwrapData(res);
}

export async function listOwnSkillEvidence(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('skill_evidence')
    .select('*, skills(id, slug, name, category)')
    .eq('user_id', auth.id)
    .order('updated_at', { ascending: false });
  return unwrapData(res);
}

export async function createSkillEvidence(auth: AuthenticatedUser, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('skill_evidence')
    .insert({
      user_id: auth.id,
      skill_id: input.skillId,
      proficiency_level: input.proficiencyLevel,
      target_level: input.targetLevel ?? 80,
      evidence_type: input.evidenceType,
      title: input.title,
      source_url: input.sourceUrl ?? null,
      notes: input.notes ?? '',
    })
    .select('*')
    .single();
  return unwrapData(res);
}

export async function updateOwnSkillEvidence(
  auth: AuthenticatedUser,
  id: string,
  input: Record<string, unknown>
) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const patch: Record<string, unknown> = {};
  if (input.proficiencyLevel !== undefined) patch.proficiency_level = input.proficiencyLevel;
  if (input.targetLevel !== undefined) patch.target_level = input.targetLevel;
  if (input.evidenceType !== undefined) patch.evidence_type = input.evidenceType;
  if (input.title !== undefined) patch.title = input.title;
  if (input.sourceUrl !== undefined) patch.source_url = input.sourceUrl;
  if (input.notes !== undefined) patch.notes = input.notes;

  const res = await sb
    .from('skill_evidence')
    .update(patch)
    .eq('id', id)
    .eq('user_id', auth.id)
    .select('*')
    .single();
  return unwrapData(res, 'Skill evidence record not found');
}

export async function deleteOwnSkillEvidence(auth: AuthenticatedUser, id: string) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb.from('skill_evidence').delete().eq('id', id).eq('user_id', auth.id).select('id').single();
  return unwrapData(res, 'Skill evidence record not found');
}

export function getIntelligenceMethodology(): SkillIntelligenceReport['methodology'] {
  return computeSkillIntelligence({
    targetRole: 'Full-Stack Engineer',
    assessments: [],
    codingSubmissions: [],
    projects: [],
    certificates: [],
    internships: [],
    platforms: [],
    studySessions: [],
  }).methodology;
}

interface RelAssessmentMeta {
  id: string;
  title: string;
  category: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

interface RelSkillMeta {
  name: string;
}

function resolveRel<T>(rel: T | T[] | null | undefined): T | null {
  if (!rel) return null;
  return Array.isArray(rel) ? (rel[0] ?? null) : rel;
}

export async function getOwnSkillIntelligence(
  auth: AuthenticatedUser,
  options: { role?: string; referenceDate?: string } = {}
): Promise<SkillIntelligenceReport> {
  const sb = getSupabaseUserClient(auth.accessToken);

  const [
    profileRes,
    skillEvRes,
    platformRes,
    certRes,
    projectRes,
    internshipRes,
    sessionRes,
    resultsRes,
    submissionsRes,
    jobRolesRes,
  ] = await Promise.all([
    sb.from('profiles').select('target_role, target_companies, technical_skills').eq('id', auth.id).maybeSingle(),
    sb
      .from('skill_evidence')
      .select('proficiency_level, target_level, evidence_type, title, verified, verification_status, last_practiced_at, skills(name)')
      .eq('user_id', auth.id),
    sb
      .from('platform_connections')
      .select('platform, username, connection_status, verification_status, metrics_json, last_synced_at')
      .eq('user_id', auth.id),
    sb
      .from('certificates')
      .select('id, title, issuer, source_platform, verification_status, issued_on, verified_at, created_at')
      .eq('user_id', auth.id),
    sb
      .from('projects')
      .select('id, title, summary, tech_stack, repo_url, verification_status, updated_at, analysis_json')
      .eq('user_id', auth.id),
    sb
      .from('internships')
      .select('id, company_name, role_title, highlights, start_date, end_date, is_current, verified_by_officer, verification_status')
      .eq('user_id', auth.id),
    sb
      .from('activity_sessions')
      .select('id, session_date, topic, category, duration_minutes, source, platform')
      .eq('user_id', auth.id),
    sb
      .from('assessment_results')
      .select('id, submission_id, assessment_id, percentage, correct_count, total_questions, feedback_json, graded_at, assessments(id, title, category, topic, difficulty)')
      .eq('user_id', auth.id)
      .order('graded_at', { ascending: true }),
    sb
      .from('submissions')
      .select('id, assessment_id, language, execution_mode, passed_cases, total_cases, submitted_at, assessments(id, title, category, topic, difficulty)')
      .eq('user_id', auth.id)
      .order('submitted_at', { ascending: true }),
    sb.from('job_roles').select('title, required_skills').eq('is_active', true),
  ]);

  if (profileRes.error) throw profileRes.error;
  if (skillEvRes.error) throw skillEvRes.error;
  if (platformRes.error) throw platformRes.error;
  if (certRes.error) throw certRes.error;
  if (projectRes.error) throw projectRes.error;
  if (internshipRes.error) throw internshipRes.error;
  if (sessionRes.error) throw sessionRes.error;
  if (resultsRes.error) throw resultsRes.error;
  if (submissionsRes.error) throw submissionsRes.error;
  if (jobRolesRes.error) throw jobRolesRes.error;

  const profileRow = profileRes.data as {
    target_role?: string | null;
    target_companies?: string[] | null;
    technical_skills?: string[] | null;
  } | null;

  const submissionsRows = (submissionsRes.data ?? []) as unknown as Array<{
    id: string;
    assessment_id: string;
    language?: string | null;
    execution_mode?: string | null;
    passed_cases?: number | null;
    total_cases?: number | null;
    submitted_at: string;
    assessments?: RelAssessmentMeta | RelAssessmentMeta[] | null;
  }>;

  const codingSubmissionIds = new Set(
    submissionsRows
      .filter((s) => s.execution_mode === 'judge0_isolated' || s.execution_mode === 'demo_mode')
      .map((s) => s.id)
  );

  const codingSubmissions: SkillIntelligenceInput['codingSubmissions'] = submissionsRows
    .filter((s) => s.execution_mode === 'judge0_isolated' || s.execution_mode === 'demo_mode')
    .map((s) => {
      const meta = resolveRel(s.assessments);
      const totalCases = Math.max(1, Number(s.total_cases ?? 1));
      const passedCases = Math.max(0, Number(s.passed_cases ?? 0));
      return {
        id: s.id,
        title: meta?.title ?? 'Coding Challenge',
        category: meta?.category ?? 'Data Structures and Algorithms',
        topic: meta?.topic,
        language: s.language ?? undefined,
        difficulty: meta?.difficulty ?? 'Intermediate',
        passedCases,
        totalCases,
        accuracyPct: Math.round((passedCases / totalCases) * 100),
        mode: s.execution_mode === 'judge0_isolated' ? 'judge0_isolated' : 'demo_mode',
        submittedAt: s.submitted_at,
      };
    });

  const resultsRows = (resultsRes.data ?? []) as unknown as Array<{
    id: string;
    submission_id: string;
    assessment_id: string;
    percentage: number;
    correct_count: number;
    total_questions: number;
    feedback_json?: Array<{ topic?: string; isCorrect?: boolean }> | null;
    graded_at: string;
    assessments?: RelAssessmentMeta | RelAssessmentMeta[] | null;
  }>;

  // Exclude coding-backed assessment_results rows already represented in codingSubmissions to avoid double-counting
  const assessments: SkillIntelligenceInput['assessments'] = resultsRows
    .filter((r) => !codingSubmissionIds.has(r.submission_id))
    .map((r) => {
      const meta = resolveRel(r.assessments);
      const breakdown = Array.isArray(r.feedback_json)
        ? r.feedback_json
            .filter((item) => typeof item?.isCorrect === 'boolean')
            .map((item) => ({
              topic: item.topic || meta?.topic || meta?.category || 'General',
              correct: Boolean(item.isCorrect),
              scorePct: item.isCorrect ? 100 : 0,
            }))
        : undefined;
      return {
        id: r.id,
        assessmentId: r.assessment_id,
        title: meta?.title ?? 'Assessment',
        category: meta?.category ?? 'Data Structures and Algorithms',
        topic: meta?.topic ?? meta?.category ?? 'General',
        difficulty: meta?.difficulty ?? 'Intermediate',
        percentage: Number(r.percentage ?? 0),
        correctCount: Number(r.correct_count ?? 0),
        totalQuestions: Math.max(1, Number(r.total_questions ?? 1)),
        gradedAt: r.graded_at,
        questionBreakdown: breakdown,
      };
    });

  const projectsRows = (projectRes.data ?? []) as Array<{
    id: string;
    title: string;
    summary?: string | null;
    tech_stack?: string[] | null;
    repo_url?: string | null;
    verification_status?: string | null;
    updated_at?: string | null;
    analysis_json?: {
      languages?: Array<{ name: string; percentage: number }>;
      structure?: { hasTestsDirectory?: boolean; hasCiWorkflow?: boolean; hasDockerConfig?: boolean };
      complexityIndicators?: { level?: 'Introductory' | 'Moderate' | 'Substantial' };
      analyzedAt?: string;
    } | null;
  }>;

  const projects: SkillIntelligenceInput['projects'] = projectsRows.map((p) => ({
    id: p.id,
    title: p.title,
    summary: p.summary ?? undefined,
    techStack: Array.isArray(p.tech_stack) ? p.tech_stack : [],
    repoUrl: p.repo_url ?? undefined,
    verificationStatus: p.verification_status ?? undefined,
    updatedAt: p.updated_at ?? undefined,
    analysis: p.analysis_json
      ? {
          languages: p.analysis_json.languages,
          hasTestsDirectory: p.analysis_json.structure?.hasTestsDirectory,
          hasCiWorkflow: p.analysis_json.structure?.hasCiWorkflow,
          hasDockerConfig: p.analysis_json.structure?.hasDockerConfig,
          complexityLevel: p.analysis_json.complexityIndicators?.level,
          analyzedAt: p.analysis_json.analyzedAt,
        }
      : null,
  }));

  const certRows = (certRes.data ?? []) as Array<{
    id: string;
    title: string;
    issuer: string;
    source_platform?: string | null;
    verification_status?: 'verified' | 'unverified' | 'manually_submitted' | 'imported' | null;
    issued_on?: string | null;
    verified_at?: string | null;
    created_at?: string | null;
  }>;

  const certificates: SkillIntelligenceInput['certificates'] = certRows.map((c) => ({
    id: c.id,
    title: c.title,
    issuer: c.issuer,
    sourcePlatform: c.source_platform ?? undefined,
    verificationStatus: c.verification_status ?? 'manually_submitted',
    issuedOn: c.issued_on ?? undefined,
    verifiedAt: c.verified_at ?? null,
    createdAt: c.created_at ?? undefined,
  }));

  const internRows = (internshipRes.data ?? []) as Array<{
    id: string;
    company_name: string;
    role_title: string;
    highlights?: string | null;
    start_date: string;
    end_date?: string | null;
    is_current?: boolean | null;
    verified_by_officer?: boolean | null;
    verification_status?: string | null;
  }>;

  const internships: SkillIntelligenceInput['internships'] = internRows.map((i) => ({
    id: i.id,
    companyName: i.company_name,
    roleTitle: i.role_title,
    highlights: i.highlights ?? undefined,
    startDate: i.start_date,
    endDate: i.end_date ?? null,
    isCurrent: Boolean(i.is_current),
    verifiedByOfficer: Boolean(i.verified_by_officer),
    verificationStatus: i.verification_status ?? undefined,
  }));

  const platRows = (platformRes.data ?? []) as Array<{
    platform: string;
    username: string;
    connection_status: string;
    verification_status: 'verified' | 'unverified' | 'manually_submitted' | 'imported';
    last_synced_at?: string | null;
    metrics_json?: Record<string, unknown> | null;
  }>;

  const platforms: SkillIntelligenceInput['platforms'] = platRows.map((p) => ({
    platform: p.platform,
    username: p.username,
    connectionStatus: p.connection_status,
    verificationStatus: p.verification_status,
    lastSyncedAt: p.last_synced_at ?? null,
    metrics: p.metrics_json ?? {},
  }));

  const sessRows = (sessionRes.data ?? []) as Array<{
    id: string;
    session_date: string;
    topic: string;
    category: string;
    duration_minutes: number;
    source?: string | null;
    platform?: string | null;
  }>;

  const studySessions: SkillIntelligenceInput['studySessions'] = sessRows.map((s) => ({
    id: s.id,
    date: s.session_date,
    topic: s.topic,
    category: s.category,
    minutes: Number(s.duration_minutes ?? 0),
    source: s.source === 'extension' ? 'extension' : 'manual',
    platform: s.platform ?? undefined,
  }));

  const evRows = (skillEvRes.data ?? []) as unknown as Array<{
    proficiency_level: number;
    target_level?: number | null;
    evidence_type: string;
    title: string;
    verified: boolean;
    verification_status?: string | null;
    last_practiced_at?: string | null;
    skills?: RelSkillMeta | RelSkillMeta[] | null;
  }>;

  const explicitEvidence: SkillIntelligenceInput['explicitEvidence'] = evRows.map((ev) => ({
    skillName: resolveRel(ev.skills)?.name ?? ev.title,
    proficiencyLevel: Number(ev.proficiency_level ?? 0),
    targetLevel: ev.target_level ?? undefined,
    evidenceType: ev.evidence_type,
    title: ev.title,
    verified: Boolean(ev.verified || ev.verification_status === 'verified'),
    verificationStatus: ev.verification_status ?? undefined,
    lastPracticedAt: ev.last_practiced_at ?? undefined,
  }));

  const jobRoles = (jobRolesRes.data ?? []) as Array<{ title: string; required_skills?: string[] | null }>;

  return computeSkillIntelligence({
    targetRole: options.role || profileRow?.target_role || 'Full-Stack Engineer',
    targetCompanies: profileRow?.target_companies ?? [],
    roleRequiredSkills: jobRoles.map((r) => ({
      roleTitle: r.title,
      skills: Array.isArray(r.required_skills) ? r.required_skills : [],
    })),
    technicalSkillsClaimed: profileRow?.technical_skills ?? [],
    assessments,
    codingSubmissions,
    projects,
    certificates,
    internships,
    platforms,
    studySessions,
    explicitEvidence,
    referenceDate: options.referenceDate,
  });
}
