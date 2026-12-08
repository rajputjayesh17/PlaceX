import { env } from '../config/env.js';
import { log } from '../config/logger.js';
import { getSupabaseAdminClient } from '../config/supabase.js';
import { UserRole } from '../types/index.js';

export interface AuditEntryInput {
  actorId: string | null;
  actorRole: UserRole | 'anonymous';
  action: string;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

export async function recordAuditLog(input: AuditEntryInput): Promise<void> {
  if (!env.isSupabaseConfigured) return;
  try {
    const admin = getSupabaseAdminClient();
    await admin.from('audit_logs').insert({
      actor_id: input.actorId,
      actor_role: input.actorRole,
      action: input.action,
      entity_type: input.entityType,
      entity_id: input.entityId ?? null,
      metadata_json: input.metadata ?? {},
      ip_address: input.ipAddress ?? null,
    });
  } catch (err) {
    log('warn', 'Failed to persist audit log entry', {
      action: input.action,
      error: err instanceof Error ? err.message : 'unknown',
    });
  }
}

export async function listAuditLogs(limit = 50, offset = 0) {
  const admin = getSupabaseAdminClient();
  const { data, error, count } = await admin
    .from('audit_logs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw error;
  return { items: data ?? [], total: count ?? 0 };
}
