export type UserRole = 'student' | 'placement_officer' | 'admin';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  accessToken: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}

export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
}

declare module 'express-serve-static-core' {
  interface Request {
    requestId?: string;
    auth?: AuthenticatedUser;
  }
}
