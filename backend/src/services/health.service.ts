import { env } from '../config/env.js';
import { getSupabaseAdminClient } from '../config/supabase.js';

export async function checkSystemHealth() {
  const base = {
    service: 'placementiq-backend',
    status: 'ok' as 'ok' | 'degraded',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    supabase: {
      configured: env.isSupabaseConfigured,
      databaseReachable: false,
      authReachable: false,
    },
  };

  if (!env.isSupabaseConfigured) {
    return {
      ...base,
      status: 'degraded' as const,
      note: 'Supabase credentials are not configured in backend/.env; health check did not query a live database.',
    };
  }

  try {
    const admin = getSupabaseAdminClient();
    const { error: dbErr } = await admin.from('skills').select('id', { count: 'exact', head: true });
    const { error: authErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });

    const databaseReachable = !dbErr;
    const authReachable = !authErr;

    return {
      ...base,
      status: databaseReachable && authReachable ? ('ok' as const) : ('degraded' as const),
      supabase: {
        configured: true,
        databaseReachable,
        authReachable,
      },
    };
  } catch {
    return {
      ...base,
      status: 'degraded' as const,
    };
  }
}
