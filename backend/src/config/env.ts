import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().default(''),
  JWT_SECRET: z.string().default(''),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),
});

const parsed = schema.parse(process.env);

if (parsed.NODE_ENV === 'test' && !parsed.JWT_SECRET) {
  parsed.JWT_SECRET = 'test-secret-test-secret-test-secret-123';
}

if (parsed.NODE_ENV !== 'test') {
  if (parsed.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set and at least 32 characters long');
  }
}

if (parsed.NODE_ENV === 'production') {
  const problems: string[] = [];
  if (!parsed.MONGODB_URI) problems.push('MONGODB_URI is required');
  const origins = parsed.CLIENT_URL.split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (origins.length === 0 || origins.some((o) => !o.startsWith('https://'))) {
    problems.push(
      'CLIENT_URL must be your https:// Netlify URL(s) (comma-separated, no trailing slash)',
    );
  }
  if (!(
    parsed.CLOUDINARY_CLOUD_NAME &&
    parsed.CLOUDINARY_API_KEY &&
    parsed.CLOUDINARY_API_SECRET
  )) {
    problems.push(
      'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are required in production ' +
        '(local-disk storage is ephemeral on Render and is disabled in production)',
    );
  }
  if (problems.length) {
    throw new Error(`Invalid production configuration:\n - ${problems.join('\n - ')}`);
  }
}

export const env = {
  ...parsed,
  isProd: parsed.NODE_ENV === 'production',
  isTest: parsed.NODE_ENV === 'test',
  clientOrigins: parsed.CLIENT_URL.split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean),
  cloudinaryConfigured: Boolean(
    parsed.CLOUDINARY_CLOUD_NAME && parsed.CLOUDINARY_API_KEY && parsed.CLOUDINARY_API_SECRET,
  ),
};
