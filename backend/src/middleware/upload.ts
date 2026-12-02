import multer from 'multer';
import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';

const RESUME_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const RESUME_EXT = new Set(['.pdf', '.doc', '.docx']);
const IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp']);

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const ext = (name: string) => {
  const i = name.lastIndexOf('.');
  return i === -1 ? '' : name.slice(i).toLowerCase();
};

export const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_RESUME_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!RESUME_MIMES.has(file.mimetype) || !RESUME_EXT.has(ext(file.originalname))) {
      return cb(AppError.badRequest('Resume must be a PDF, DOC or DOCX file'));
    }
    cb(null, true);
  },
}).single('resume');

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!IMAGE_MIMES.has(file.mimetype) || !IMAGE_EXT.has(ext(file.originalname))) {
      return cb(AppError.badRequest('Image must be PNG, JPG or WEBP'));
    }
    cb(null, true);
  },
}).single('image');

const starts = (buf: Buffer, bytes: number[]) => bytes.every((b, i) => buf[i] === b);

/** Verifies file content (magic bytes) matches an allowed type, not just the client-declared MIME. */
export function verifyMagicBytes(kind: 'resume' | 'image') {
  return (req: Request, _res: Response, next: NextFunction) => {
    const file = req.file;
    if (!file) return next();
    const b = file.buffer;
    const pdf = starts(b, [0x25, 0x50, 0x44, 0x46]);
    const zip = starts(b, [0x50, 0x4b, 0x03, 0x04]);
    const ole = starts(b, [0xd0, 0xcf, 0x11, 0xe0]);
    const png = starts(b, [0x89, 0x50, 0x4e, 0x47]);
    const jpg = starts(b, [0xff, 0xd8, 0xff]);
    const webp = starts(b, [0x52, 0x49, 0x46, 0x46]) && b.subarray(8, 12).toString() === 'WEBP';
    const ok = kind === 'resume' ? pdf || zip || ole : png || jpg || webp;
    if (!ok) throw AppError.badRequest('File content does not match an allowed file type');
    next();
  };
}
