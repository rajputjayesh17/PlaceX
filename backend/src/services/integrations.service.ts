import { env } from '../config/env.js';
import { getSupabaseAdminClient, getSupabaseUserClient } from '../config/supabase.js';
import { unwrapData } from '../db/supabaseHelpers.js';
import { AppError } from '../errors/AppError.js';
import { syncCodeforcesProfile } from '../integrations/adapters/codeforces.adapter.js';
import { analyzeGitHubRepository, syncGitHubProfile } from '../integrations/adapters/github.adapter.js';
import { syncGitLabProfile } from '../integrations/adapters/gitlab.adapter.js';
import {
  AuthorizedImportPayload,
  parseAuthorizedPlatformImport,
  validatePlatformProfileUrl,
} from '../integrations/adapters/manualImport.adapter.js';
import { PLATFORM_REGISTRY, SupportedPlatformId } from '../integrations/platformRegistry.js';
import { AuthenticatedUser } from '../types/index.js';
import { recordAuditLog } from './audit.service.js';

export function listSupportedPlatforms() {
  return Object.values(PLATFORM_REGISTRY);
}

export function getGitHubOAuthAuthorizeUrl(redirectUri?: string) {
  if (!env.GITHUB_CLIENT_ID) {
    throw AppError.serviceUnavailable(
      'GitHub OAuth is not configured on this server (GITHUB_CLIENT_ID is missing in backend/.env). Use public REST sync or supply an authorized user accessToken.',
      'GITHUB_OAUTH_NOT_CONFIGURED'
    );
  }
  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
  url.searchParams.set('scope', 'read:user public_repo');
  if (redirectUri) {
    url.searchParams.set('redirect_uri', redirectUri);
  }
  return { authorizeUrl: url.toString() };
}

export async function connectPlatformAccount(
  auth: AuthenticatedUser,
  input: { platform: SupportedPlatformId; username: string; profileUrl: string }
) {
  const descriptor = PLATFORM_REGISTRY[input.platform];
  const normalizedUrl = validatePlatformProfileUrl(input.platform, input.profileUrl);
  const sb = getSupabaseUserClient(auth.accessToken);

  const res = await sb
    .from('platform_connections')
    .upsert(
      {
        user_id: auth.id,
        platform: input.platform,
        username: input.username.trim(),
        profile_url: normalizedUrl,
        connection_status: descriptor.supportsLiveSync ? 'connected' : 'manual_only',
        capability_mode: descriptor.capabilityMode,
        verification_status: 'unverified',
        verified: false,
        limitations_note: descriptor.limitations,
      },
      { onConflict: 'user_id,platform' }
    )
    .select('*')
    .single();

  return unwrapData(res);
}

export async function syncOfficialPlatform(
  auth: AuthenticatedUser,
  platform: SupportedPlatformId,
  options: { username?: string; accessToken?: string }
) {
  const descriptor = PLATFORM_REGISTRY[platform];
  if (!descriptor.supportsLiveSync) {
    throw AppError.badRequest(
      `${descriptor.displayName} does not support live automated sync. ${descriptor.limitations}`,
      { capabilityMode: descriptor.capabilityMode, supportedImportFormats: descriptor.supportedImportFormats },
      'PLATFORM_LIVE_SYNC_UNSUPPORTED'
    );
  }

  const sb = getSupabaseUserClient(auth.accessToken);
  let resolvedHandle = options.username?.trim();
  if (!resolvedHandle) {
    const existing = await sb
      .from('platform_connections')
      .select('username')
      .eq('user_id', auth.id)
      .eq('platform', platform)
      .maybeSingle();
    resolvedHandle = (existing.data?.username as string | undefined) ?? undefined;
  }

  if (!resolvedHandle) {
    throw AppError.badRequest(
      `Connect your ${descriptor.displayName} username first or supply username in the sync request.`,
      undefined,
      'MISSING_PLATFORM_USERNAME'
    );
  }

  let metrics: Record<string, unknown>;
  let profileUrl = '';

  if (platform === 'github') {
    const gh = await syncGitHubProfile(resolvedHandle, options.accessToken);
    metrics = gh as unknown as Record<string, unknown>;
    profileUrl = gh.profileUrl;
  } else if (platform === 'codeforces') {
    const cf = await syncCodeforcesProfile(resolvedHandle);
    metrics = cf as unknown as Record<string, unknown>;
    profileUrl = cf.profileUrl;
  } else if (platform === 'gitlab') {
    const gl = await syncGitLabProfile(resolvedHandle);
    metrics = gl as unknown as Record<string, unknown>;
    profileUrl = gl.profileUrl;
  } else {
    throw AppError.badRequest('Live sync is not implemented for this platform');
  }

  const now = new Date().toISOString();
  const res = await sb
    .from('platform_connections')
    .upsert(
      {
        user_id: auth.id,
        platform,
        username: resolvedHandle,
        profile_url: profileUrl,
        connection_status: 'connected',
        capability_mode: descriptor.capabilityMode,
        verification_status: 'verified',
        verified: true,
        verified_at: now,
        last_synced_at: now,
        sync_error: null,
        limitations_note: descriptor.limitations,
        metrics_json: metrics,
      },
      { onConflict: 'user_id,platform' }
    )
    .select('*')
    .single();

  return unwrapData(res);
}

export async function importAuthorizedPlatformData(
  auth: AuthenticatedUser,
  platform: SupportedPlatformId,
  payload: AuthorizedImportPayload
) {
  const descriptor = PLATFORM_REGISTRY[platform];
  const normalized = parseAuthorizedPlatformImport(platform, payload);
  const sb = getSupabaseUserClient(auth.accessToken);

  const existing = await sb
    .from('platform_connections')
    .select('id, username, profile_url, metrics_json')
    .eq('user_id', auth.id)
    .eq('platform', platform)
    .maybeSingle();

  const mergedMetrics = {
    ...((existing.data?.metrics_json as Record<string, unknown> | undefined) ?? {}),
    ...normalized.metricsJson,
  };

  const connectionRes = await sb
    .from('platform_connections')
    .upsert(
      {
        user_id: auth.id,
        platform,
        username: (existing.data?.username as string | undefined) ?? 'imported-user',
        profile_url:
          (existing.data?.profile_url as string | undefined) ?? `https://${descriptor.urlHostHints[0]}`,
        connection_status: descriptor.supportsLiveSync ? 'connected' : 'manual_only',
        capability_mode: descriptor.capabilityMode,
        verification_status: 'imported',
        verified: false,
        last_synced_at: normalized.importedAt,
        limitations_note: descriptor.limitations,
        metrics_json: mergedMetrics,
      },
      { onConflict: 'user_id,platform' }
    )
    .select('*')
    .single();

  const insertedCertificates = [];
  for (const cert of normalized.certificatesToInsert) {
    const cRes = await sb
      .from('certificates')
      .insert({
        user_id: auth.id,
        title: cert.title,
        issuer: cert.issuer,
        credential_id: cert.credentialId ?? null,
        credential_url: cert.credentialUrl ?? null,
        issued_on: cert.issuedOn ?? null,
        source_platform: platform,
        verification_status: 'imported',
      })
      .select('*')
      .single();
    insertedCertificates.push(unwrapData(cRes));
  }

  const insertedInternships = [];
  for (const intern of normalized.internshipsToInsert) {
    const iRes = await sb
      .from('internships')
      .insert({
        user_id: auth.id,
        company_name: intern.companyName,
        role_title: intern.roleTitle,
        location: intern.location ?? null,
        start_date: intern.startDate,
        end_date: intern.endDate ?? null,
        highlights: intern.highlights ?? '',
        source_platform: platform,
        verification_status: 'imported',
      })
      .select('*')
      .single();
    insertedInternships.push(unwrapData(iRes));
  }

  return {
    connection: unwrapData(connectionRes),
    importedCertificatesCount: insertedCertificates.length,
    importedInternshipsCount: insertedInternships.length,
    classification: 'imported' as const,
  };
}

export async function analyzeAndOptionallySaveGitHubRepo(
  auth: AuthenticatedUser,
  input: { repository: string; accessToken?: string; saveToProjects: boolean }
) {
  const analysis = await analyzeGitHubRepository(input.repository, input.accessToken);
  let savedProject = null;

  if (input.saveToProjects) {
    const sb = getSupabaseUserClient(auth.accessToken);
    const res = await sb
      .from('projects')
      .insert({
        user_id: auth.id,
        title: analysis.repo,
        summary:
          analysis.description ||
          `GitHub repository (${analysis.fullName}) analyzed via official GitHub REST API.`,
        tech_stack: analysis.languages.slice(0, 6).map((l) => l.name),
        impact_metric: `${analysis.complexityIndicators.level} structure · ${analysis.stars} stars · ${analysis.structure.totalFilesSampled} files sampled`,
        repo_url: analysis.url,
        featured: true,
        source_platform: 'github',
        verification_status: 'verified',
        verified_at: analysis.analyzedAt,
        analysis_json: analysis,
      })
      .select('*')
      .single();
    savedProject = unwrapData(res);
  }

  return { analysis, savedProject };
}

export async function verifyEvidenceRecordByOfficer(
  auth: AuthenticatedUser,
  id: string,
  entityType: 'certificates' | 'projects' | 'internships' | 'skill_evidence' | 'platform_connections',
  verificationStatus: 'verified' | 'unverified',
  ipAddress?: string
) {
  const admin = getSupabaseAdminClient();
  const now = verificationStatus === 'verified' ? new Date().toISOString() : null;
  const patch: Record<string, unknown> = {
    verification_status: verificationStatus,
    verified_at: now,
  };
  if (entityType === 'internships') patch.verified_by_officer = verificationStatus === 'verified';
  if (entityType === 'skill_evidence' || entityType === 'platform_connections') {
    patch.verified = verificationStatus === 'verified';
    if (entityType === 'skill_evidence') patch.verified_by = verificationStatus === 'verified' ? auth.id : null;
  }

  const res = await admin.from(entityType).update(patch).eq('id', id).select('*').single();
  const updated = unwrapData(res, 'Evidence record not found');

  await recordAuditLog({
    actorId: auth.id,
    actorRole: auth.role,
    action: `evidence.${verificationStatus}`,
    entityType,
    entityId: id,
    ipAddress,
  });

  return updated;
}
