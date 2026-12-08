import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '../errors/AppError.js';
import { env } from './env.js';

let anonClient: SupabaseClient | null = null;
let adminClient: SupabaseClient | null = null;

function assertSupabaseConfigured(): { url: string; anonKey: string; serviceRoleKey: string } {
  if (!env.isSupabaseConfigured || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw AppError.serviceUnavailable(
      'Supabase credentials are not configured. Set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in backend/.env.',
      'SUPABASE_NOT_CONFIGURED'
    );
  }
  return {
    url: env.SUPABASE_URL,
    anonKey: env.SUPABASE_ANON_KEY,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
  };
}

/**
 * Unauthenticated Supabase client for Auth sign-up, sign-in, and password recovery.
 */
export function getSupabaseAnonClient(): SupabaseClient {
  const { url, anonKey } = assertSupabaseConfigured();
  if (!anonClient) {
    anonClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return anonClient;
}

/**
 * User-scoped Supabase client carrying the caller's Bearer JWT so PostgreSQL RLS
 * enforces per-student isolation directly at the database layer.
 */
export function getSupabaseUserClient(accessToken: string): SupabaseClient {
  const { url, anonKey } = assertSupabaseConfigured();
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

/**
 * Privileged service-role client strictly for server-owned governance tasks
 * (audit log writes, role lookup/update by admin, server-side assessment grading).
 * NEVER expose this client or its key to frontend code.
 */
export function getSupabaseAdminClient(): SupabaseClient {
  const { url, serviceRoleKey } = assertSupabaseConfigured();
  if (!adminClient) {
    adminClient = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return adminClient;
}

export function resetSupabaseClientCache(): void {
  anonClient = null;
  adminClient = null;
}
