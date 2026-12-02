/* eslint-disable @typescript-eslint/no-require-imports -- fresh module instances are required per test */
/**
 * Deployment-safety tests.
 *  - Production config validation (env.ts)
 *  - Cloudinary integration contract with the SDK MOCKED (does NOT prove real Cloudinary works)
 *  - Seed guard (needs a DB; skipped without one)
 *  - CORS + health behaviour
 */
import request from 'supertest';

const BASE_ENV = { ...process.env };
afterEach(() => {
  process.env = { ...BASE_ENV };
  jest.resetModules();
  jest.dontMock('cloudinary');
});

const prodEnv = (over: Record<string, string> = {}) => {
  process.env.NODE_ENV = 'production';
  process.env.JWT_SECRET = 'x'.repeat(40);
  process.env.MONGODB_URI = 'mongodb+srv://u:p@cluster.mongodb.net/careerconnect';
  process.env.CLIENT_URL = 'https://careerconnect.netlify.app';
  process.env.CLOUDINARY_CLOUD_NAME = 'demo';
  process.env.CLOUDINARY_API_KEY = 'key';
  process.env.CLOUDINARY_API_SECRET = 'secret';
  Object.assign(process.env, over);
};

describe('production configuration validation', () => {
  it('accepts a complete production config', () => {
    prodEnv();
    jest.isolateModules(() => {
      expect(() => require('../src/config/env')).not.toThrow();
    });
  });

  it.each([
    ['missing MONGODB_URI', { MONGODB_URI: '' }, /MONGODB_URI/],
    ['http CLIENT_URL', { CLIENT_URL: 'http://localhost:5173' }, /CLIENT_URL/],
    ['missing Cloudinary secret', { CLOUDINARY_API_SECRET: '' }, /CLOUDINARY/],
    ['short JWT secret', { JWT_SECRET: 'short' }, /JWT_SECRET/],
  ])('rejects %s', (_n, over, re) => {
    prodEnv(over);
    jest.isolateModules(() => {
      expect(() => require('../src/config/env')).toThrow(re);
    });
  });
});

describe('Cloudinary storage contract (SDK mocked)', () => {
  function load() {
    prodEnv();
    process.env.NODE_ENV = 'test';
    const upload_stream = jest.fn((opts: object, cb: (e: unknown, r: unknown) => void) => ({
      end: () =>
        cb(null, { secure_url: 'https://res.cloudinary.com/demo/x', public_id: 'careerconnect/x' }),
    }));
    const destroy = jest.fn().mockResolvedValue({ result: 'ok' });
    const url = jest.fn().mockReturnValue('https://res.cloudinary.com/signed');
    const config = jest.fn();
    jest.doMock('cloudinary', () => ({
      v2: { config, uploader: { upload_stream, destroy }, url },
    }));
    const storage = require('../src/services/storage') as typeof import('../src/services/storage');
    return { storage, upload_stream, destroy, url, config };
  }
  const file = (name: string, mime: string) =>
    ({
      originalname: name,
      mimetype: mime,
      size: 10,
      buffer: Buffer.from('%PDF-1.4'),
    }) as Express.Multer.File;

  it('stores resumes as private (authenticated, raw) assets', async () => {
    const { storage, upload_stream, config } = load();
    const r = await storage.saveFile(file('cv.pdf', 'application/pdf'), 'resume');
    expect(config).toHaveBeenCalledWith(
      expect.objectContaining({ cloud_name: 'demo', secure: true }),
    );
    expect(upload_stream.mock.calls[0][0]).toMatchObject({
      resource_type: 'raw',
      type: 'authenticated',
    });
    expect(r).toMatchObject({ storage: 'cloudinary', publicId: 'careerconnect/x' });
  });

  it('stores images as public image assets', async () => {
    const { storage, upload_stream } = load();
    await storage.saveFile(file('logo.png', 'image/png'), 'image');
    expect(upload_stream.mock.calls[0][0]).toMatchObject({ resource_type: 'image' });
    expect(upload_stream.mock.calls[0][0]).not.toHaveProperty('type');
  });

  it('deletes with the matching resource type', async () => {
    const { storage, destroy } = load();
    await storage.deleteFile({ publicId: 'a', storage: 'cloudinary' }, 'resume');
    await storage.deleteFile({ publicId: 'b', storage: 'cloudinary' }, 'image');
    expect(destroy).toHaveBeenNthCalledWith(1, 'a', {
      resource_type: 'raw',
      type: 'authenticated',
    });
    expect(destroy).toHaveBeenNthCalledWith(2, 'b', { resource_type: 'image' });
  });

  it('issues signed URLs for resumes', () => {
    const { storage, url } = load();
    storage.signedResumeUrl('careerconnect/x');
    expect(url).toHaveBeenCalledWith(
      'careerconnect/x',
      expect.objectContaining({ sign_url: true, type: 'authenticated', resource_type: 'raw' }),
    );
  });
});

describe('CORS and health', () => {
  const app = () => require('../src/app').default;
  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    process.env.CLIENT_URL = 'https://careerconnect.netlify.app/';
    jest.resetModules();
  });

  it('allows the configured Netlify origin (trailing slash tolerated) with credentials', async () => {
    const res = await request(app())
      .options('/api/auth/login')
      .set('Origin', 'https://careerconnect.netlify.app')
      .set('Access-Control-Request-Method', 'POST');
    expect(res.headers['access-control-allow-origin']).toBe('https://careerconnect.netlify.app');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('gives no CORS headers (and no 500) to other origins', async () => {
    const res = await request(app()).get('/health').set('Origin', 'https://evil.example');
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('liveness /health is up regardless of DB', async () => {
    expect((await request(app()).get('/health')).body.status).toBe('ok');
  });
});
