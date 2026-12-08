import crypto from 'node:crypto';
import path from 'node:path';
import { env } from '../config/env.js';
import { getSupabaseUserClient } from '../config/supabase.js';
import { unwrapData } from '../db/supabaseHelpers.js';
import { AppError } from '../errors/AppError.js';
import { EvidenceClassification } from '../integrations/platformRegistry.js';
import { AuthenticatedUser } from '../types/index.js';

export async function getOwnProfile(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb.from('profiles').select('*').eq('id', auth.id).single();
  return unwrapData(res, 'Student profile not found');
}

export async function updateOwnProfile(auth: AuthenticatedUser, payload: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const dbPatch: Record<string, unknown> = {};
  if (payload.fullName !== undefined) dbPatch.full_name = payload.fullName;
  if (payload.college !== undefined) dbPatch.college = payload.college;
  if (payload.degree !== undefined) dbPatch.degree = payload.degree;
  if (payload.branch !== undefined) dbPatch.branch = payload.branch;
  if (payload.graduationYear !== undefined) dbPatch.graduation_year = payload.graduationYear;
  if (payload.cgpa !== undefined) dbPatch.cgpa = payload.cgpa;
  if (payload.targetRole !== undefined) dbPatch.target_role = payload.targetRole;
  if (payload.targetCompanies !== undefined) dbPatch.target_companies = payload.targetCompanies;
  if (payload.technicalSkills !== undefined) dbPatch.technical_skills = payload.technicalSkills;
  if (payload.preferredLocations !== undefined) dbPatch.preferred_locations = payload.preferredLocations;
  if (payload.headline !== undefined) dbPatch.headline = payload.headline;
  if (payload.bio !== undefined) dbPatch.bio = payload.bio;
  if (payload.githubUrl !== undefined) dbPatch.github_url = payload.githubUrl;
  if (payload.linkedinUrl !== undefined) dbPatch.linkedin_url = payload.linkedinUrl;
  if (payload.portfolioUrl !== undefined) dbPatch.portfolio_url = payload.portfolioUrl;

  const res = await sb.from('profiles').update(dbPatch).eq('id', auth.id).select('*').single();
  return unwrapData(res, 'Profile not found');
}

export async function listStudentProfilesForStaff(auth: AuthenticatedUser, offset = 0, limit = 20) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const { data, error, count } = await sb
    .from('profiles')
    .select(
      'id, email, full_name, role, college, degree, branch, graduation_year, cgpa, target_role, target_companies, technical_skills, preferred_locations, created_at',
      { count: 'exact' }
    )
    .eq('role', 'student')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw error;
  return { items: data ?? [], total: count ?? 0 };
}

// Platform connections
export async function listPlatformConnections(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb.from('platform_connections').select('*').eq('user_id', auth.id).order('platform');
  return unwrapData(res);
}

export async function upsertPlatformConnection(
  auth: AuthenticatedUser,
  input: { platform: string; username: string; profileUrl: string; metricsJson?: Record<string, unknown> }
) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('platform_connections')
    .upsert(
      {
        user_id: auth.id,
        platform: input.platform,
        username: input.username,
        profile_url: input.profileUrl,
        metrics_json: input.metricsJson ?? {},
      },
      { onConflict: 'user_id,platform' }
    )
    .select('*')
    .single();
  return unwrapData(res);
}

// Certificates + Storage Upload
export async function listCertificates(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb.from('certificates').select('*').eq('user_id', auth.id).order('created_at', { ascending: false });
  return unwrapData(res);
}

export async function createCertificate(auth: AuthenticatedUser, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const hasExternalUrl = Boolean(input.credentialUrl);
  const res = await sb
    .from('certificates')
    .insert({
      user_id: auth.id,
      title: input.title,
      issuer: input.issuer,
      credential_id: input.credentialId ?? null,
      credential_url: input.credentialUrl ?? null,
      issued_on: input.issuedOn ?? null,
      expires_on: input.expiresOn ?? null,
      source_platform: (input.sourcePlatform as string) ?? 'direct',
      verification_status: hasExternalUrl ? 'unverified' : 'manually_submitted',
    })
    .select('*')
    .single();
  return unwrapData(res);
}

export async function uploadCertificateWithFile(
  auth: AuthenticatedUser,
  file: Express.Multer.File,
  input: Record<string, unknown>
) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const safeBase = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
  const objectPath = `${auth.id}/${crypto.randomUUID()}-${safeBase}`;
  const bucket = env.SUPABASE_STORAGE_BUCKET_CERTIFICATES;

  const { error: uploadErr } = await sb.storage.from(bucket).upload(objectPath, file.buffer, {
    contentType: file.mimetype,
    upsert: false,
  });

  if (uploadErr) {
    throw AppError.badRequest(`Certificate storage upload failed: ${uploadErr.message}`, undefined, 'STORAGE_UPLOAD_FAILED');
  }

  const res = await sb
    .from('certificates')
    .insert({
      user_id: auth.id,
      title: input.title,
      issuer: input.issuer,
      credential_id: input.credentialId ?? null,
      credential_url: input.credentialUrl ?? null,
      issued_on: input.issuedOn ?? null,
      expires_on: input.expiresOn ?? null,
      storage_path: objectPath,
      file_name: safeBase,
      mime_type: file.mimetype,
      file_size_bytes: file.size,
      source_platform: (input.sourcePlatform as string) ?? 'direct',
      verification_status: 'manually_submitted',
    })
    .select('*')
    .single();

  if (res.error) {
    await sb.storage.from(bucket).remove([objectPath]);
  }

  return unwrapData(res);
}

export async function getCertificateSignedDownloadUrl(auth: AuthenticatedUser, id: string) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('certificates')
    .select('id, storage_path, file_name')
    .eq('id', id)
    .eq('user_id', auth.id)
    .single();
  const cert = unwrapData(res, 'Certificate not found') as {
    id: string;
    storage_path: string | null;
    file_name: string | null;
  };
  if (!cert.storage_path) {
    throw AppError.badRequest('This certificate does not have an uploaded file attached.', undefined, 'NO_FILE_ATTACHED');
  }

  const { data, error } = await sb.storage
    .from(env.SUPABASE_STORAGE_BUCKET_CERTIFICATES)
    .createSignedUrl(cert.storage_path, 120);

  if (error || !data?.signedUrl) {
    throw AppError.internal('Unable to generate signed certificate download URL');
  }

  return {
    certificateId: cert.id,
    fileName: cert.file_name,
    signedUrl: data.signedUrl,
    expiresInSeconds: 120,
  };
}

export async function deleteCertificate(auth: AuthenticatedUser, id: string) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('certificates')
    .delete()
    .eq('id', id)
    .eq('user_id', auth.id)
    .select('id, storage_path')
    .single();
  const removed = unwrapData(res, 'Certificate not found') as { id: string; storage_path: string | null };
  if (removed.storage_path) {
    await sb.storage.from(env.SUPABASE_STORAGE_BUCKET_CERTIFICATES).remove([removed.storage_path]);
  }
  return { id: removed.id };
}

// Projects
export async function listProjects(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb.from('projects').select('*').eq('user_id', auth.id).order('created_at', { ascending: false });
  return unwrapData(res);
}

export async function createProject(auth: AuthenticatedUser, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('projects')
    .insert({
      user_id: auth.id,
      title: input.title,
      summary: input.summary,
      tech_stack: input.techStack,
      impact_metric: input.impactMetric ?? null,
      repo_url: input.repoUrl ?? null,
      live_url: input.liveUrl ?? null,
      featured: Boolean(input.featured),
      source_platform: (input.sourcePlatform as string) ?? 'direct',
      verification_status: 'manually_submitted',
    })
    .select('*')
    .single();
  return unwrapData(res);
}

export async function deleteProject(auth: AuthenticatedUser, id: string) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb.from('projects').delete().eq('id', id).eq('user_id', auth.id).select('id').single();
  return unwrapData(res, 'Project not found');
}

// Internships
export async function listInternships(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb.from('internships').select('*').eq('user_id', auth.id).order('start_date', { ascending: false });
  return unwrapData(res);
}

export async function createInternship(auth: AuthenticatedUser, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('internships')
    .insert({
      user_id: auth.id,
      company_name: input.companyName,
      role_title: input.roleTitle,
      location: input.location ?? null,
      start_date: input.startDate,
      end_date: input.endDate ?? null,
      is_current: Boolean(input.isCurrent),
      highlights: input.highlights ?? '',
      source_platform: (input.sourcePlatform as string) ?? 'direct',
      verification_status: 'manually_submitted',
    })
    .select('*')
    .single();
  return unwrapData(res);
}

export async function deleteInternship(auth: AuthenticatedUser, id: string) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb.from('internships').delete().eq('id', id).eq('user_id', auth.id).select('id').single();
  return unwrapData(res, 'Internship not found');
}

// Unified Evidence Wallet
export interface EvidenceWalletItem {
  id: string;
  entityType: 'certificates' | 'projects' | 'internships' | 'skill_evidence' | 'platform_connections';
  title: string;
  subtitle: string;
  sourcePlatform: string;
  verificationStatus: EvidenceClassification;
  verificationDate: string | null;
  createdAt: string;
  referenceUrl: string | null;
  hasUploadedFile: boolean;
}

export async function getEvidenceWallet(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);

  const [certsRes, projectsRes, internRes, skillsRes, platformsRes] = await Promise.all([
    sb.from('certificates').select('*').eq('user_id', auth.id),
    sb.from('projects').select('*').eq('user_id', auth.id),
    sb.from('internships').select('*').eq('user_id', auth.id),
    sb.from('skill_evidence').select('*, skills(name)').eq('user_id', auth.id),
    sb.from('platform_connections').select('*').eq('user_id', auth.id),
  ]);

  const items: EvidenceWalletItem[] = [];

  for (const c of (certsRes.data ?? []) as Record<string, unknown>[]) {
    items.push({
      id: String(c.id),
      entityType: 'certificates',
      title: String(c.title),
      subtitle: `Issued by ${String(c.issuer)}`,
      sourcePlatform: String(c.source_platform ?? 'direct'),
      verificationStatus: (c.verification_status as EvidenceClassification) ?? 'manually_submitted',
      verificationDate: (c.verified_at as string | null) ?? null,
      createdAt: String(c.created_at),
      referenceUrl: (c.credential_url as string | null) ?? null,
      hasUploadedFile: Boolean(c.storage_path),
    });
  }

  for (const p of (projectsRes.data ?? []) as Record<string, unknown>[]) {
    items.push({
      id: String(p.id),
      entityType: 'projects',
      title: String(p.title),
      subtitle: String(p.impact_metric || p.summary).slice(0, 120),
      sourcePlatform: String(p.source_platform ?? 'direct'),
      verificationStatus: (p.verification_status as EvidenceClassification) ?? 'manually_submitted',
      verificationDate: (p.verified_at as string | null) ?? null,
      createdAt: String(p.created_at),
      referenceUrl: (p.repo_url as string | null) ?? (p.live_url as string | null) ?? null,
      hasUploadedFile: false,
    });
  }

  for (const i of (internRes.data ?? []) as Record<string, unknown>[]) {
    items.push({
      id: String(i.id),
      entityType: 'internships',
      title: `${String(i.role_title)} · ${String(i.company_name)}`,
      subtitle: String(i.location || 'Internship experience'),
      sourcePlatform: String(i.source_platform ?? 'direct'),
      verificationStatus: (i.verification_status as EvidenceClassification) ?? 'manually_submitted',
      verificationDate: (i.verified_at as string | null) ?? null,
      createdAt: String(i.created_at),
      referenceUrl: null,
      hasUploadedFile: false,
    });
  }

  for (const s of (skillsRes.data ?? []) as Record<string, unknown>[]) {
    items.push({
      id: String(s.id),
      entityType: 'skill_evidence',
      title: String(s.title),
      subtitle: `${String(s.evidence_type)} · ${String(s.proficiency_level)}% proficiency`,
      sourcePlatform: String(s.source_platform ?? 'direct'),
      verificationStatus: (s.verification_status as EvidenceClassification) ?? 'manually_submitted',
      verificationDate: (s.verified_at as string | null) ?? null,
      createdAt: String(s.created_at),
      referenceUrl: (s.source_url as string | null) ?? null,
      hasUploadedFile: false,
    });
  }

  for (const pl of (platformsRes.data ?? []) as Record<string, unknown>[]) {
    items.push({
      id: String(pl.id),
      entityType: 'platform_connections',
      title: `${String(pl.platform).toUpperCase()} (@${String(pl.username)})`,
      subtitle: `Status: ${String(pl.connection_status ?? 'connected')}`,
      sourcePlatform: String(pl.platform),
      verificationStatus: (pl.verification_status as EvidenceClassification) ?? 'unverified',
      verificationDate: (pl.verified_at as string | null) ?? (pl.last_synced_at as string | null) ?? null,
      createdAt: String(pl.created_at),
      referenceUrl: (pl.profile_url as string | null) ?? null,
      hasUploadedFile: false,
    });
  }

  items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const summary = {
    total: items.length,
    verified: items.filter((i) => i.verificationStatus === 'verified').length,
    imported: items.filter((i) => i.verificationStatus === 'imported').length,
    manually_submitted: items.filter((i) => i.verificationStatus === 'manually_submitted').length,
    unverified: items.filter((i) => i.verificationStatus === 'unverified').length,
  };

  return { summary, items };
}
