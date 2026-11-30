import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../config/database';
import { env } from '../config/env';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = req.cookies?.token as string | undefined;

  if (!token) {
    res.status(401).json({
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Autenticação necessária',
      },
    });
    return;
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as { sub?: string | number };
    const userId = Number(payload.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      res.status(401).json({
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Sessão inválida ou expirada',
        },
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true },
    });

    if (!user) {
      res.status(401).json({
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Sessão inválida ou expirada',
        },
      });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Sessão inválida ou expirada',
      },
    });
  }
}
