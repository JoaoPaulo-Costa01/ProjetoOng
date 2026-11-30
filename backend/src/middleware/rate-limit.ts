import { Request, Response, NextFunction } from 'express';

export interface RateLimitOptions {
  maxAttempts?: number;
  windowMs?: number;
}

interface AttemptEntry {
  count: number;
  resetAt: number;
}

export function createLoginRateLimiter(options: RateLimitOptions = {}) {
  const maxAttempts = options.maxAttempts ?? 10;
  const windowMs = options.windowMs ?? 15 * 60 * 1000;
  const attempts = new Map<string, AttemptEntry>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const current = attempts.get(key);

    if (!current || now >= current.resetAt) {
      attempts.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (current.count >= maxAttempts) {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Muitas tentativas de login. Tente novamente mais tarde.',
        },
      });
      return;
    }

    current.count += 1;
    next();
  };
}
