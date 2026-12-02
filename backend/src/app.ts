import express, { Express } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import path from 'path';
import { env } from './config/env';
import { healthRouter } from './routes/health';
import { createAuthRouter } from './routes/auth';
import { createAnimalsRouter } from './routes/animals';
import { requireAuth } from './middleware/require-auth';
import { errorHandler } from './middleware/error-handler';
import { RateLimitOptions } from './middleware/rate-limit';
import { initializeVercelUser } from './config/database';

export interface AppOptions {
  isProduction?: boolean;
  frontendDistPath?: string;
  uploadsDir?: string;
  loginRateLimit?: RateLimitOptions;
}

export function createApp(options: AppOptions = {}): Express {
  const app = express();
  const isProduction = options.isProduction ?? env.NODE_ENV === 'production';
  const frontendDistPath =
    options.frontendDistPath ?? path.resolve(__dirname, '../../frontend/dist');
  const uploadsDir =
    options.uploadsDir ??
    (process.env.VERCEL
      ? '/tmp/projeto-ong-uploads'
      : path.resolve(__dirname, '../uploads'));
  const uploadsPublicPath = process.env.VERCEL ? '/api/uploads' : '/uploads';

  app.set('trust proxy', 1);
  if (process.env.VERCEL) {
    let initialization: Promise<void> | undefined;
    app.use((_req, _res, next) => {
      initialization ??= initializeVercelUser();
      initialization.then(() => next()).catch(next);
    });
  }
  app.use((req, res, next) => {
    const startedAt = Date.now();
    const requestPath = req.originalUrl.split('?')[0];
    res.on('finish', () => {
      console.info(
        `${req.method} ${requestPath} ${res.statusCode} ${Date.now() - startedAt}ms`
      );
    });
    next();
  });

  // Security
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        callback(null, origin === env.CORS_ORIGIN);
      },
      credentials: true,
    })
  );

  // Parsing
  app.use(express.json());
  app.use(cookieParser());

  // API Routes
  app.use('/api', healthRouter);
  app.use(
    '/api/auth',
    createAuthRouter({
      isProduction,
      loginRateLimit: options.loginRateLimit,
    })
  );
  app.use(
    '/api/uploads',
    requireAuth,
    express.static(uploadsDir, { fallthrough: true })
  );
  app.use(
    '/api/animals',
    requireAuth,
    createAnimalsRouter(uploadsDir, uploadsPublicPath)
  );

  // Protected uploads
  app.use('/uploads', requireAuth, express.static(uploadsDir));

  // API 404 handler (always JSON)
  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Rota não encontrada',
      },
    });
  });

  // Serve static frontend in production
  if (isProduction) {
    app.use(express.static(frontendDistPath));

    // Fallback to index.html for React Router (excluding /api and /uploads)
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        next();
        return;
      }
      res.sendFile(path.join(frontendDistPath, 'index.html'));
    });
  }

  // Error handler
  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;
