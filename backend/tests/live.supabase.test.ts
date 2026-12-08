import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';

/**
 * Live end-to-end verification against a real Supabase project.
 * Automatically skipped unless valid SUPABASE_URL, SUPABASE_ANON_KEY, and
 * SUPABASE_SERVICE_ROLE_KEY are provided in backend/.env.
 */
describe.skipIf(!env.isSupabaseConfigured)('Live Supabase Integration (Requires Configured .env)', () => {
  it('verifies live database & auth connectivity via GET /api/health', async () => {
    const app = createApp();
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.supabase.databaseReachable).toBe(true);
    expect(res.body.data.supabase.authReachable).toBe(true);
  });
});
