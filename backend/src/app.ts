import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { env } from './config/env';
import { healthRouter } from './routes/health';
import { errorHandler } from './middleware/error-handler';

const app = express();

// Security
app.use(helmet());
app.use(cors({
  origin: env.CORS_ORIGIN,
  credentials: true,
}));

// Parsing
app.use(express.json());
app.use(cookieParser());

// Routes
app.use('/api', healthRouter);

// Error handler
app.use(errorHandler);

export default app;
