import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { getHealth } from './controllers/health.controller.js';
import { AppError } from './errors/AppError.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { apiRateLimiter } from './middleware/rateLimit.middleware.js';
import { requestIdMiddleware } from './middleware/requestId.middleware.js';
import apiRouter from './routes/index.js';

export function createApp(): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.use(requestIdMiddleware);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.allowedOrigins.includes(origin) || origin.startsWith('chrome-extension://')) {
          callback(null, true);
          return;
        }
        callback(AppError.forbidden(`Origin ${origin} is not permitted by CORS`, 'CORS_FORBIDDEN'));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use('/api', apiRateLimiter);

  // Explicit health endpoint requested at /api/health and versioned /api/v1/health
  app.get('/api/health', getHealth);
  app.use(env.API_PREFIX, apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
