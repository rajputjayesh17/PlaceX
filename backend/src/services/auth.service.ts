import { env } from '../config/env.js';
import { getSupabaseAdminClient, getSupabaseAnonClient, getSupabaseUserClient } from '../config/supabase.js';
import { AppError } from '../errors/AppError.js';
import { AuthenticatedUser } from '../types/index.js';
import { recordAuditLog } from './audit.service.js';

export interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
  college?: string;
  graduationYear?: number;
  targetRole?: string;
}

export async function registerStudent(input: RegisterInput, ipAddress?: string) {
  const anon = getSupabaseAnonClient();
  const { data, error } = await anon.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName,
      },
    },
  });

  if (error) {
    throw AppError.badRequest(error.message, undefined, 'AUTH_SIGNUP_FAILED');
  }

  if (data.user) {
    const admin = getSupabaseAdminClient();
    await admin.from('profiles').upsert(
      {
        id: data.user.id,
        email: input.email,
        full_name: input.fullName,
        role: 'student',
        college: input.college ?? null,
        graduation_year: input.graduationYear ?? null,
        target_role: input.targetRole ?? null,
      },
      { onConflict: 'id' }
    );

    await recordAuditLog({
      actorId: data.user.id,
      actorRole: 'student',
      action: 'auth.register',
      entityType: 'profiles',
      entityId: data.user.id,
      ipAddress,
    });
  }

  return {
    user: data.user
      ? { id: data.user.id, email: data.user.email, role: 'student' }
      : null,
    session: data.session
      ? {
          accessToken: data.session.access_token,
          refreshToken: data.session.refresh_token,
          expiresAt: data.session.expires_at,
        }
      : null,
    requiresEmailVerification: !data.session,
  };
}

export async function loginWithPassword(email: string, password: string, ipAddress?: string) {
  const anon = getSupabaseAnonClient();
  const { data, error } = await anon.auth.signInWithPassword({ email, password });

  if (error || !data.session || !data.user) {
    throw AppError.unauthorized(error?.message || 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const admin = getSupabaseAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('id, email, full_name, role')
    .eq('id', data.user.id)
    .maybeSingle();

  const role = (profile?.role as 'student' | 'placement_officer' | 'admin' | undefined) ?? 'student';

  await recordAuditLog({
    actorId: data.user.id,
    actorRole: role,
    action: 'auth.login',
    entityType: 'profiles',
    entityId: data.user.id,
    ipAddress,
  });

  return {
    user: {
      id: data.user.id,
      email: data.user.email ?? email,
      fullName: profile?.full_name ?? '',
      role,
    },
    session: {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at,
    },
  };
}

export async function refreshAuthSession(refreshToken: string) {
  const anon = getSupabaseAnonClient();
  const { data, error } = await anon.auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session) {
    throw AppError.unauthorized(error?.message || 'Unable to refresh session', 'REFRESH_FAILED');
  }
  return {
    accessToken: data.session.access_token,
    refreshToken: data.session.refresh_token,
    expiresAt: data.session.expires_at,
  };
}

export async function logoutSession(auth: AuthenticatedUser, ipAddress?: string) {
  const admin = getSupabaseAdminClient();
  await admin.auth.admin.signOut(auth.accessToken);
  await recordAuditLog({
    actorId: auth.id,
    actorRole: auth.role,
    action: 'auth.logout',
    entityType: 'profiles',
    entityId: auth.id,
    ipAddress,
  });
  return { signedOut: true };
}

export async function requestPasswordRecovery(email: string, redirectTo?: string) {
  const anon = getSupabaseAnonClient();
  const { error } = await anon.auth.resetPasswordForEmail(email, {
    redirectTo: redirectTo ?? env.AUTH_REDIRECT_URL,
  });
  if (error) {
    throw AppError.badRequest(error.message, undefined, 'PASSWORD_RECOVERY_FAILED');
  }
  return {
    message: 'If an account matches that email, password recovery instructions have been dispatched.',
  };
}

export async function updateAuthenticatedPassword(auth: AuthenticatedUser, newPassword: string) {
  const userClient = getSupabaseUserClient(auth.accessToken);
  const { error } = await userClient.auth.updateUser({ password: newPassword });
  if (error) {
    throw AppError.badRequest(error.message, undefined, 'PASSWORD_UPDATE_FAILED');
  }
  return { updated: true };
}
