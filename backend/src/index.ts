import { createApp } from './app.js';
import { env } from './config/env.js';
import { log } from './config/logger.js';

const app = createApp();

const server = app.listen(env.PORT, () => {
  log('info', 'PlacementIQ backend listening', {
    port: env.PORT,
    apiPrefix: env.API_PREFIX,
    environment: env.NODE_ENV,
    supabaseConfigured: env.isSupabaseConfigured,
  });
});

function shutdown(signal: string): void {
  log('info', `Received ${signal}, closing HTTP server`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
