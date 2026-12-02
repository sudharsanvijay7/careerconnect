import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';
import { env } from '../config/env';

export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  let status = 500;
  let message = 'Something went wrong on our side';
  let errors: Record<string, string> | undefined;

  if (err instanceof AppError) {
    status = err.statusCode;
    message = err.message;
  } else if (err instanceof ZodError) {
    status = 400;
    message = 'Validation failed';
    errors = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || 'body';
      if (!errors[key]) errors[key] = issue.message;
    }
    message = Object.values(errors)[0] ?? message;
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Validation failed';
    errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : `Upload error: ${err.message}`;
  } else if (typeof err === 'object' && err && (err as { code?: number }).code === 11000) {
    status = 409;
    const keys = Object.keys((err as { keyPattern?: object }).keyPattern ?? {});
    message = keys.includes('email')
      ? 'An account with this email already exists'
      : 'This record already exists';
  } else if (
    typeof err === 'object' &&
    err &&
    (err as { type?: string }).type === 'entity.parse.failed'
  ) {
    status = 400;
    message = 'Malformed JSON body';
  }

  if (status >= 500 && !env.isTest) console.error(err);

  res.status(status).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(!env.isProd && status >= 500 && err instanceof Error ? { stack: err.stack } : {}),
  });
}
