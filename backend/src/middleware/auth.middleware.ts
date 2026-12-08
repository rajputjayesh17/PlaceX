import { NextFunction, Request, Response } from 'express';
import { getSupabaseAdminClient, getSupabaseAnonClient } from '../config/supabase.js';
import { AppError } from '../errors/AppError.js';
import { UserRole } from '../types/index.js';

function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader) return null;
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') return null;
  const token = parts[1].trim();
  return token.length > 0 ? token : null;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractBearerToken(req.header('authorization'));
    if (!token) {
      throw AppError.unauthorized('Missing or malformed Authorization Bearer token');
    }

    const supabase = getSupabaseAnonClient();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      throw AppError.unauthorized('Invalid or expired access token', 'INVALID_TOKEN');
    }

    const admin = getSupabaseAdminClient();
    const { data: profileRow, error: profileError } = await admin
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError) {
      throw AppError.internal('Failed to resolve user authorization role');
    }

    const role = (profileRow?.role as UserRole | undefined) ?? 'student';

    req.auth = {
      id: data.user.id,
      email: data.user.email ?? '',
      role,
      accessToken: token,
    };
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(AppError.unauthorized('Authentication required'));
      return;
    }
    if (!allowedRoles.includes(req.auth.role)) {
      next(
        AppError.forbidden(
          `Access requires one of the following roles: ${allowedRoles.join(', ')}`,
          'INSUFFICIENT_ROLE'
        )
      );
      return;
    }
    next();
  };
}
