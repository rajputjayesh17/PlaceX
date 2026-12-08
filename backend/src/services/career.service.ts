import crypto from 'node:crypto';
import path from 'node:path';
import { env } from '../config/env.js';
import { getSupabaseAdminClient, getSupabaseUserClient } from '../config/supabase.js';
import { unwrapData } from '../db/supabaseHelpers.js';
import { AppError } from '../errors/AppError.js';
import { analyzeResumeAgainstJd } from '../intelligence/aiCareerEngine.js';
import { getOwnSkillIntelligence } from './skills.service.js';
import { AuthenticatedUser, UserRole } from '../types/index.js';
import { recordAuditLog } from './audit.service.js';

// ---------------------------------------------------------------------------
// Resumes & Supabase Storage
// ---------------------------------------------------------------------------
export async function listOwnResumes(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb.from('resumes').select('*').eq('user_id', auth.id).order('created_at', { ascending: false });
  return unwrapData(res);
}

export async function uploadResumeToStorage(
  auth: AuthenticatedUser,
  file: Express.Multer.File,
  meta: { label: string; targetRole: string; extractedText?: string; isPrimary?: boolean }
) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const safeBase = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
  const objectPath = `${auth.id}/${crypto.randomUUID()}-${safeBase}`;
  const bucket = env.SUPABASE_STORAGE_BUCKET_RESUMES;

  const { error: uploadErr } = await sb.storage.from(bucket).upload(objectPath, file.buffer, {
    contentType: file.mimetype,
    upsert: false,
  });

  if (uploadErr) {
    throw AppError.badRequest(`Storage upload failed: ${uploadErr.message}`, undefined, 'STORAGE_UPLOAD_FAILED');
  }

  const res = await sb
    .from('resumes')
    .insert({
      user_id: auth.id,
      label: meta.label,
      target_role: meta.targetRole,
      file_name: safeBase,
      mime_type: file.mimetype,
      file_size_bytes: file.size,
      storage_bucket: bucket,
      storage_path: objectPath,
      extracted_text: meta.extractedText ?? '',
      is_primary: Boolean(meta.isPrimary),
    })
    .select('*')
    .single();

  if (res.error) {
    // Clean up orphaned object if metadata insert fails
    await sb.storage.from(bucket).remove([objectPath]);
  }

  return unwrapData(res);
}

export async function getResumeSignedDownloadUrl(auth: AuthenticatedUser, resumeId: string) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('resumes')
    .select('id, user_id, storage_bucket, storage_path, file_name')
    .eq('id', resumeId)
    .eq('user_id', auth.id)
    .single();
  const resume = unwrapData(res, 'Resume not found') as {
    id: string;
    storage_bucket: string;
    storage_path: string;
    file_name: string;
  };

  const { data, error } = await sb.storage
    .from(resume.storage_bucket)
    .createSignedUrl(resume.storage_path, 120);

  if (error || !data?.signedUrl) {
    throw AppError.internal('Unable to generate signed resume download URL');
  }

  return {
    resumeId: resume.id,
    fileName: resume.file_name,
    signedUrl: data.signedUrl,
    expiresInSeconds: 120,
  };
}

export async function deleteOwnResume(auth: AuthenticatedUser, resumeId: string) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('resumes')
    .delete()
    .eq('id', resumeId)
    .eq('user_id', auth.id)
    .select('id, storage_bucket, storage_path')
    .single();
  const removed = unwrapData(res, 'Resume not found') as {
    id: string;
    storage_bucket: string;
    storage_path: string;
  };

  await sb.storage.from(removed.storage_bucket).remove([removed.storage_path]);
  return { deletedId: removed.id };
}

// ---------------------------------------------------------------------------
// Job Applications
// ---------------------------------------------------------------------------
export async function listOwnApplications(auth: AuthenticatedUser, stage?: string) {
  const sb = getSupabaseUserClient(auth.accessToken);
  let query = sb.from('job_applications').select('*').eq('user_id', auth.id).order('updated_at', { ascending: false });
  if (stage) query = query.eq('stage', stage);
  const res = await query;
  return unwrapData(res);
}

export async function createApplication(auth: AuthenticatedUser, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('job_applications')
    .insert({
      user_id: auth.id,
      company_id: input.companyId ?? null,
      job_role_id: input.jobRoleId ?? null,
      resume_id: input.resumeId ?? null,
      company_name: input.companyName,
      role_title: input.roleTitle,
      location: input.location ?? 'Remote',
      stage: input.stage ?? 'Saved',
      ctc_label: input.ctcLabel ?? null,
      applied_date: input.appliedDate ?? new Date().toISOString().slice(0, 10),
      next_milestone_date: input.nextMilestoneDate ?? null,
      match_score: input.matchScore ?? null,
      source: input.source ?? 'Company Career Site',
      notes: input.notes ?? '',
    })
    .select('*')
    .single();
  return unwrapData(res);
}

export async function updateOwnApplication(auth: AuthenticatedUser, id: string, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const patch: Record<string, unknown> = {};
  if (input.stage !== undefined) patch.stage = input.stage;
  if (input.notes !== undefined) patch.notes = input.notes;
  if (input.nextMilestoneDate !== undefined) patch.next_milestone_date = input.nextMilestoneDate;
  if (input.ctcLabel !== undefined) patch.ctc_label = input.ctcLabel;
  if (input.resumeId !== undefined) patch.resume_id = input.resumeId;
  if (input.location !== undefined) patch.location = input.location;

  const res = await sb
    .from('job_applications')
    .update(patch)
    .eq('id', id)
    .eq('user_id', auth.id)
    .select('*')
    .single();
  return unwrapData(res, 'Application not found');
}

export async function deleteOwnApplication(auth: AuthenticatedUser, id: string) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('job_applications')
    .delete()
    .eq('id', id)
    .eq('user_id', auth.id)
    .select('id')
    .single();
  return unwrapData(res, 'Application not found');
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------
export async function listOwnNotifications(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('notifications')
    .select('*')
    .eq('user_id', auth.id)
    .order('created_at', { ascending: false });
  return unwrapData(res);
}

export async function markNotificationRead(auth: AuthenticatedUser, id: string, isRead: boolean) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('notifications')
    .update({ is_read: isRead })
    .eq('id', id)
    .eq('user_id', auth.id)
    .select('*')
    .single();
  return unwrapData(res, 'Notification not found');
}

// ---------------------------------------------------------------------------
// Admin Governance (Role Updates)
// ---------------------------------------------------------------------------
export async function updateUserRoleByAdmin(
  auth: AuthenticatedUser,
  targetUserId: string,
  newRole: UserRole,
  ipAddress?: string
) {
  const admin = getSupabaseAdminClient();
  const res = await admin
    .from('profiles')
    .update({ role: newRole })
    .eq('id', targetUserId)
    .select('id, email, full_name, role')
    .single();
  const updated = unwrapData(res, 'Target user profile not found');

  await recordAuditLog({
    actorId: auth.id,
    actorRole: auth.role,
    action: 'admin.role_change',
    entityType: 'profiles',
    entityId: targetUserId,
    metadata: { newRole },
    ipAddress,
  });

  return updated;
}

export async function analyzeResumeWithJobDescription(
  auth: AuthenticatedUser,
  input: {
    resumeId?: string;
    resumeText?: string;
    jobDescriptionText: string;
    targetRole: string;
    targetCompany?: string;
  }
) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const [skillReport, projectsRes, internRes, resumeRes] = await Promise.all([
    getOwnSkillIntelligence(auth, { role: input.targetRole }),
    sb.from('projects').select('id, title, summary, tech_stack, repo_url').eq('user_id', auth.id),
    sb.from('internships').select('id, company_name, role_title, highlights, start_date, end_date, verified_by_officer').eq('user_id', auth.id),
    input.resumeId
      ? sb.from('resumes').select('extracted_text').eq('id', input.resumeId).eq('user_id', auth.id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (projectsRes.error) throw projectsRes.error;
  if (internRes.error) throw internRes.error;
  if (resumeRes.error) throw resumeRes.error;

  const extracted = (resumeRes.data as { extracted_text?: string } | null)?.extracted_text ?? '';
  const rawResumeText = input.resumeText?.trim() || extracted;
  if (!rawResumeText) {
    throw AppError.badRequest('Provide resumeText or a resumeId with extracted text.', undefined, 'EMPTY_RESUME_TEXT');
  }

  const projects = ((projectsRes.data ?? []) as Array<Record<string, unknown>>).map((p) => ({
    id: String(p.id),
    title: String(p.title),
    summary: p.summary ? String(p.summary) : undefined,
    techStack: Array.isArray(p.tech_stack) ? (p.tech_stack as string[]) : [],
    repoUrl: p.repo_url ? String(p.repo_url) : undefined,
  }));
  const internships = ((internRes.data ?? []) as Array<Record<string, unknown>>).map((i) => ({
    id: String(i.id),
    companyName: String(i.company_name),
    roleTitle: String(i.role_title),
    highlights: i.highlights ? String(i.highlights) : undefined,
    startDate: String(i.start_date ?? ''),
    endDate: i.end_date ? String(i.end_date) : null,
    verifiedByOfficer: Boolean(i.verified_by_officer),
  }));

  return analyzeResumeAgainstJd({
    rawResumeText,
    rawJobDescription: input.jobDescriptionText,
    targetRole: input.targetRole,
    targetCompany: input.targetCompany,
    studentProjects: projects,
    studentInternships: internships,
    skillReport,
  });
}
