import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env';

export interface StoredFile {
  url: string;
  publicId: string;
  originalName: string;
  mimeType: string;
  size: number;
  storage: 'cloudinary' | 'local';
}

export type FileKind = 'resume' | 'image';

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

if (env.cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/**
 * Resumes are stored as Cloudinary "authenticated" raw assets (not publicly guessable/readable);
 * images (avatars/logos) are public. Without Cloudinary credentials, files fall back to local disk
 * (development only) and are streamed through authorised endpoints.
 */
export async function saveFile(file: Express.Multer.File, kind: FileKind): Promise<StoredFile> {
  const base = {
    originalName: file.originalname.slice(0, 200),
    mimeType: file.mimetype,
    size: file.size,
  };

  if (env.cloudinaryConfigured) {
    const result = await new Promise<{ secure_url: string; public_id: string }>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          kind === 'resume'
            ? { folder: 'careerconnect/resumes', resource_type: 'raw', type: 'authenticated' }
            : { folder: 'careerconnect/images', resource_type: 'image' },
          (err, res) => (err || !res ? reject(err ?? new Error('Upload failed')) : resolve(res)),
        );
        stream.end(file.buffer);
      },
    );
    return { ...base, url: result.secure_url, publicId: result.public_id, storage: 'cloudinary' };
  }

  if (env.isProd)
    throw new Error(
      'Cloudinary is not configured; refusing to store files on local disk in production',
    );

  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
  const ext = path
    .extname(file.originalname)
    .toLowerCase()
    .replace(/[^.a-z0-9]/g, '');
  const name = `${kind}-${crypto.randomUUID()}${ext}`;
  await fs.promises.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return { ...base, url: '', publicId: name, storage: 'local' };
}

export async function deleteFile(
  f: { publicId?: string | null; storage?: string | null },
  kind: FileKind,
): Promise<void> {
  if (!f.publicId) return;
  try {
    if (f.storage === 'cloudinary' && env.cloudinaryConfigured) {
      await cloudinary.uploader.destroy(
        f.publicId,
        kind === 'resume'
          ? { resource_type: 'raw', type: 'authenticated' }
          : { resource_type: 'image' },
      );
    } else if (f.storage === 'local') {
      await fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(f.publicId)));
    }
  } catch {
    /* best-effort cleanup */
  }
}

/** Returns a signed Cloudinary URL for a private resume. */
export function signedResumeUrl(publicId: string): string {
  return cloudinary.url(publicId, {
    resource_type: 'raw',
    type: 'authenticated',
    sign_url: true,
    secure: true,
  });
}

export function localFilePath(publicId: string): string {
  return path.join(UPLOAD_DIR, path.basename(publicId));
}

/** Public URL for an image file (avatars/logos). Local files are served via /api/files/:name */
export function publicImageUrl(f: {
  url?: string | null;
  publicId?: string | null;
  storage?: string | null;
}) {
  if (!f.publicId) return '';
  if (f.storage === 'local') return `/api/files/${encodeURIComponent(f.publicId)}`;
  return f.url ?? '';
}
