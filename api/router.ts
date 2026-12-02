import type { Request, Response } from 'express';
import app from '../backend/src/app';
import { restoreVercelApiPath } from '../backend/src/config/vercel-api-path';

export default function handler(req: Request, res: Response): void {
  req.url = restoreVercelApiPath(req.url ?? '/');
  app(req, res);
}
