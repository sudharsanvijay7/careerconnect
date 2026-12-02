/**
 * Tests that do NOT need a database: routing, validation, auth guards, schemas.
 */
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import { registerSchema, createJobSchema, applySchema } from '../src/validators';
import { signToken, verifyToken } from '../src/services/token';

describe('app basics', () => {
  it('responds to health checks', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('sets security headers and hides x-powered-by', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('rejects malformed JSON with 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.status).toBe(400);
  });
});

describe('CORS', () => {
  it('allows the configured client origin and blocks others', async () => {
    const ok = await request(app).get('/health').set('Origin', 'http://localhost:5173');
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(ok.headers['access-control-allow-credentials']).toBe('true');
    const bad = await request(app).get('/health').set('Origin', 'https://evil.example.com');
    expect(bad.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('request validation (no DB needed)', () => {
  it('rejects weak passwords and bad emails on register', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short', role: 'jobseeker' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  it('does not allow registering as admin', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Eve Admin', email: 'eve@test.dev', password: 'Passw0rdTest', role: 'admin' });
    expect(res.status).toBe(400);
  });

  it('requires a company name for recruiters', async () => {
    const parsed = registerSchema.safeParse({
      name: 'Rec Ruiter',
      email: 'r@test.dev',
      password: 'Passw0rdTest',
      role: 'recruiter',
    });
    expect(parsed.success).toBe(false);
  });

  it('validates contact form input', async () => {
    const res = await request(app)
      .post('/api/contact')
      .send({ name: '', email: 'x', subject: '', message: 'hi' });
    expect(res.status).toBe(400);
  });

  it('validates job salary range', () => {
    const base = {
      title: 'Engineer',
      description: 'A sufficiently long job description for validation.',
      category: 'Software Development',
      location: 'Remote',
      employmentType: 'Full-time',
      experienceLevel: 'Mid',
    };
    expect(createJobSchema.safeParse({ ...base, salaryMin: 100, salaryMax: 50 }).success).toBe(
      false,
    );
    expect(createJobSchema.safeParse({ ...base, salaryMin: 50, salaryMax: 100 }).success).toBe(
      true,
    );
    expect(createJobSchema.safeParse({ ...base, category: 'Nonsense' }).success).toBe(false);
  });

  it('coerces multipart booleans on apply', () => {
    const r = applySchema.parse({ jobId: 'abc', useProfileResume: 'true' });
    expect(r.useProfileResume).toBe(true);
  });
});

describe('auth guards (no DB needed)', () => {
  const protectedRoutes: [string, string][] = [
    ['get', '/api/auth/me'],
    ['get', '/api/users/profile'],
    ['post', '/api/jobs'],
    ['get', '/api/jobs/mine'],
    ['post', '/api/applications'],
    ['get', '/api/applications/my'],
    ['get', '/api/saved-jobs'],
    ['get', '/api/admin/dashboard'],
    ['get', '/api/admin/users'],
    ['get', '/api/dashboard/seeker'],
    ['get', '/api/dashboard/recruiter'],
  ];

  it.each(protectedRoutes)('%s %s requires authentication', async (method, path) => {
    const res = await (request(app) as unknown as Record<string, (p: string) => request.Test>)[
      method
    ](path);
    expect(res.status).toBe(401);
  });

  it('rejects garbage and wrongly-signed tokens', async () => {
    const bad = await request(app).get('/api/auth/me').set('Authorization', 'Bearer garbage');
    expect(bad.status).toBe(401);
    const forged = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', role: 'admin' },
      'some-other-secret',
    );
    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });

  it('rejects expired tokens', async () => {
    const expired = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', role: 'admin' },
      process.env.JWT_SECRET || 'test-secret-test-secret-test-secret-123',
      { expiresIn: -10 },
    );
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });

  it('signs and verifies tokens with role claim', () => {
    const t = signToken('507f1f77bcf86cd799439011', 'recruiter');
    const p = verifyToken(t);
    expect(p.sub).toBe('507f1f77bcf86cd799439011');
    expect(p.role).toBe('recruiter');
  });

  it('clears the cookie on logout', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
    expect(String(res.headers['set-cookie'])).toContain('cc_token=;');
  });

  it('never serves resumes through the public files route', async () => {
    const res = await request(app).get('/api/files/resume-abc.pdf');
    expect(res.status).toBe(404);
  });

  it('rejects invalid ObjectIds with 400', async () => {
    const res = await request(app).get('/api/jobs/not-an-id');
    expect(res.status).toBe(400);
  });
});
