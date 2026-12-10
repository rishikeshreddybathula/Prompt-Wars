import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import multer from 'multer';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation error',
      details: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    res.status(400).json({
      error: `Upload error: ${err.message}`,
    });
    return;
  }

  if (err instanceof Error) {
    const status = (err as Error & { status?: number }).status || 500;
    res.status(status).json({
      error: err.message || 'Internal server error',
    });
    return;
  }

  res.status(500).json({ error: 'Unknown server error' });
}
