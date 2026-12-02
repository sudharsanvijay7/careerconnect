import mongoose from 'mongoose';
import { AppError } from './AppError';

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function assertObjectId(id: string | string[] | undefined, label = 'id'): string {
  const value = Array.isArray(id) ? id[0] : id;
  if (!value || !mongoose.isValidObjectId(value)) {
    throw AppError.badRequest(`Invalid ${label}`);
  }
  return value;
}

export function pagination(page: number, limit: number) {
  return { skip: (page - 1) * limit, limit };
}

export function pageMeta(total: number, page: number, limit: number) {
  return { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}
