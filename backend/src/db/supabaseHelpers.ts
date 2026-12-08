import { PostgrestError } from '@supabase/supabase-js';
import { AppError } from '../errors/AppError.js';
import { PaginationParams } from '../types/index.js';

export function parsePagination(query: { page?: unknown; limit?: unknown }): PaginationParams {
  const rawPage = Number(query.page ?? 1);
  const rawLimit = Number(query.limit ?? 20);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 20;
  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
}

export function mapSupabaseError(error: PostgrestError | { message: string; code?: string; details?: string }): AppError {
  const code = error.code ?? '';
  if (code === '23505') {
    return AppError.conflict('A record with that unique identifier already exists.', error.details, 'DUPLICATE_RECORD');
  }
  if (code === '23503') {
    return AppError.badRequest('Referenced record does not exist.', error.details, 'FOREIGN_KEY_VIOLATION');
  }
  if (code === '23514' || code === '22P02') {
    return AppError.badRequest('Invalid field format or constraint violation.', error.message, 'INVALID_INPUT');
  }
  if (code === '42501') {
    return AppError.forbidden('Database row-level security policy rejected this operation.', 'RLS_FORBIDDEN');
  }
  if (code === 'PGRST116') {
    return AppError.notFound('Requested record was not found.');
  }
  return new AppError(500, 'DATABASE_ERROR', error.message || 'Database operation failed');
}

export function unwrapData<T>(result: { data: T | null; error: PostgrestError | null }, notFoundMessage?: string): T {
  if (result.error) {
    throw mapSupabaseError(result.error);
  }
  if (result.data === null) {
    throw AppError.notFound(notFoundMessage ?? 'Record not found');
  }
  return result.data;
}
