import express, { Express } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import path from 'path';
import { env } from './config/env';
import { healthRouter } from './routes/health';
import { errorHandler } from './middleware/error-handler';

export interface AppOptions {
  isProduction?: boolean;
  frontendDistPath?: string;
}

export function createApp(options: AppOptions = {}): Express {
  const app = express();
  const isProduction = options.isProduction ?? env.NODE_ENV === 'production';
  const frontendDistPath =
    options.frontendDistPath ?? path.resolve(__dirname, '../../frontend/dist');

  // Security
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    })
  );

  // Parsing
  app.use(express.json());
  app.use(cookieParser());

  // API Routes
  app.use('/api', healthRouter);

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
