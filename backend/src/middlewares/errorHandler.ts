import { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const isProd = process.env.NODE_ENV === 'production';
  const status = (err as { status?: number }).status ?? 500;

  res.status(status).json({
    error: isProd && status === 500 ? 'Error interno del servidor' : err.message,
    ...(isProd ? {} : { stack: err.stack }),
  });
}
