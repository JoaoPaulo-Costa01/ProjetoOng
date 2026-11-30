import { Request, Response, NextFunction } from 'express';

interface AppError extends Error {
  statusCode?: number;
  code?: string;
}

export function errorHandler(
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const statusCode = err.statusCode ?? 500;
  const code = err.code ?? 'INTERNAL_ERROR';
  const message = statusCode === 500
    ? 'Erro interno do servidor'
    : err.message;

  if (statusCode === 500) {
    console.error('Erro inesperado:', err.message);
  }

  res.status(statusCode).json({
    error: {
      code,
      message,
    },
  });
}
