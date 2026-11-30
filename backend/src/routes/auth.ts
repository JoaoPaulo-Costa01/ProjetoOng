import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../config/database';
import { env } from '../config/env';
import { requireAuth } from '../middleware/require-auth';
import { createLoginRateLimiter, RateLimitOptions } from '../middleware/rate-limit';

const EIGHT_HOURS_MS = 8 * 60 * 60 * 1000;

const loginSchema = z.object({
  email: z
    .string({ required_error: 'Informe o e-mail' })
    .trim()
    .toLowerCase()
    .email('Informe um e-mail válido'),
  password: z
    .string({ required_error: 'Informe a senha' })
    .min(1, 'Informe a senha'),
});

export interface AuthRouterOptions {
  isProduction: boolean;
  loginRateLimit?: RateLimitOptions;
}

export function createAuthRouter(options: AuthRouterOptions): Router {
  const router = Router();
  const loginLimiter = createLoginRateLimiter(options.loginRateLimit);

  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: options.isProduction,
    path: '/',
  };

  router.post('/login', loginLimiter, async (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.issues[0]?.message ?? 'Dados inválidos',
            details: parsed.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              message: issue.message,
            })),
          },
        });
        return;
      }

      const { email, password } = parsed.data;
      const user = await prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          name: true,
          email: true,
          passwordHash: true,
        },
      });

      const isValid = user ? await bcrypt.compare(password, user.passwordHash) : false;

      if (!user || !isValid) {
        res.status(401).json({
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'E-mail ou senha incorretos',
          },
        });
        return;
      }

      const token = jwt.sign({ sub: String(user.id) }, env.JWT_SECRET, {
        expiresIn: '8h',
      });

      res.cookie('token', token, {
        ...cookieOptions,
        maxAge: EIGHT_HOURS_MS,
      });

      res.status(200).json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout', requireAuth, (_req, res) => {
    res.clearCookie('token', cookieOptions);
    res.status(204).send();
  });

  router.get('/me', requireAuth, (req, res) => {
    res.status(200).json({ user: req.user });
  });

  return router;
}
