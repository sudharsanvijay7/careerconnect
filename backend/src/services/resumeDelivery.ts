import fs from 'fs';
import type { Response } from 'express';
import { AppError } from '../utils/AppError';
import { localFilePath, signedResumeUrl } from './storage';

interface ResumeFile {
  publicId?: string | null;
  storage?: string | null;
  originalName?: string | null;
  mimeType?: string | null;
}

/**
 * Delivers a resume to an already-authorised caller.
 * Cloudinary: returns a signed URL as JSON. Local (dev): streams the file as an attachment.
 */
export async function sendResume(res: Response, resume: ResumeFile) {
  if (!resume.publicId) throw AppError.notFound('Resume not available');

  if (resume.storage === 'cloudinary') {
    return res.json({
      success: true,
      url: signedResumeUrl(resume.publicId),
      fileName: resume.originalName,
    });
  }

  const file = localFilePath(resume.publicId);
  if (!fs.existsSync(file)) throw AppError.notFound('Resume file is missing');
  const safeName = (resume.originalName || 'resume').replace(/[^\w.\- ]/g, '_');
  res.setHeader('Content-Type', resume.mimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  fs.createReadStream(file).pipe(res);
}
