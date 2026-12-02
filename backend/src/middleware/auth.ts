import type { NextFunction, Request, Response } from 'express';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { COOKIE_NAME, verifyToken } from '../services/token';
import type { Role } from '../types';

function extractToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return req.cookies?.[COOKIE_NAME];
}

async function resolveUser(req: Request) {
  const token = extractToken(req);
  if (!token) return null;
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw AppError.unauthorized('Session expired or invalid. Please log in again.');
  }
  const user = await User.findById(payload.sub).select('name email role isActive');
  if (!user) throw AppError.unauthorized('Account no longer exists');
  if (!user.isActive) throw AppError.forbidden('Your account has been deactivated');
  return { id: user._id.toString(), role: user.role as Role, email: user.email, name: user.name };
}

/** Requires a valid session. */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const user = await resolveUser(req);
  if (!user) throw AppError.unauthorized();
  req.user = user;
  next();
}

/** Attaches req.user when a valid session exists, but never blocks. */
export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const user = await resolveUser(req);
    if (user) req.user = user;
  } catch {
    /* ignore invalid tokens on public routes */
  }
  next();
}

export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw AppError.unauthorized();
    if (!roles.includes(req.user.role)) throw AppError.forbidden();
    next();
  };
}
