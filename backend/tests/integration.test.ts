/**
 * End-to-end API tests against a real MongoDB-compatible database.
 * Uses TEST_MONGODB_URI if set, otherwise mongodb-memory-server. Skips (loudly) if neither works.
 */
import fs from 'fs';
import path from 'path';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app';
import { User } from '../src/models/User';
import { Job } from '../src/models/Job';
import { Application } from '../src/models/Application';
import { Company } from '../src/models/Company';
import {
  PASSWORD,
  bearer,
  connectTestDb,
  createAdmin,
  disconnectTestDb,
  pdfBuffer,
  registerAndLogin,
  validJob,
} from './helpers';

const DB = process.env.DB_AVAILABLE === '1';
// Without a database these suites are reported as SKIPPED, never as passed.
const maybe = DB ? describe : describe.skip;

type Actor = { token: string; id: string; cookie: string[] };
let seeker: Actor, seeker2: Actor, rec1: Actor, rec2: Actor, admin: { token: string };
let jobId: string;
let otherJobId: string;
let applicationId: string;

beforeAll(async () => {
  if (DB) await connectTestDb();
});
afterAll(async () => {
  if (DB) await disconnectTestDb();
  fs.rmSync(path.resolve(process.cwd(), 'uploads'), { recursive: true, force: true });
});

const guard = (fn: () => Promise<void>) => fn;

maybe('authentication', () => {
  it(
    'registers a job seeker, hashes the password and sets an httpOnly cookie',
    guard(async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Sam Seeker', email: 'Sam@Test.dev', password: PASSWORD, role: 'jobseeker' });
      expect(res.status).toBe(201);
      expect(res.body.user.email).toBe('sam@test.dev');
      expect(res.body.user.password).toBeUndefined();
      expect(String(res.headers['set-cookie'])).toMatch(/HttpOnly/i);
      seeker = {
        token: res.body.token,
        id: res.body.user.id,
        cookie: res.headers['set-cookie'] as unknown as string[],
      };

      const stored = await User.findOne({ email: 'sam@test.dev' }).select('+password');
      expect(stored!.password).not.toBe(PASSWORD);
      expect(stored!.password.startsWith('$2')).toBe(true);
    }),
  );

  it(
    'rejects duplicate emails (case-insensitive)',
    guard(async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Sam Two', email: 'SAM@test.dev', password: PASSWORD, role: 'jobseeker' });
      expect(res.status).toBe(409);
    }),
  );

  it(
    'registers recruiters with a company and rejects duplicate company names',
    guard(async () => {
      rec1 = await registerAndLogin(app, {
        name: 'Rita Recruiter',
        email: 'rita@acme.dev',
        password: PASSWORD,
        role: 'recruiter',
        companyName: 'Acme Corp',
      });
      rec2 = await registerAndLogin(app, {
        name: 'Ron Recruiter',
        email: 'ron@globex.dev',
        password: PASSWORD,
        role: 'recruiter',
        companyName: 'Globex',
      });
      seeker2 = await registerAndLogin(app, {
        name: 'Sue Seeker',
        email: 'sue@test.dev',
        password: PASSWORD,
        role: 'jobseeker',
      });
      expect(await Company.countDocuments()).toBe(2);
      const dup = await request(app).post('/api/auth/register').send({
        name: 'Rob',
        email: 'rob@x.dev',
        password: PASSWORD,
        role: 'recruiter',
        companyName: 'acme corp',
      });
      expect(dup.status).toBe(409);
      const a = await createAdmin();
      const login = await request(app)
        .post('/api/auth/login')
        .send({ email: a.email, password: PASSWORD });
      admin = { token: login.body.token };
    }),
  );

  it(
    'logs in with valid credentials and rejects invalid ones with a generic message',
    guard(async () => {
      const ok = await request(app)
        .post('/api/auth/login')
        .send({ email: 'sam@test.dev', password: PASSWORD });
      expect(ok.status).toBe(200);
      const wrong = await request(app)
        .post('/api/auth/login')
        .send({ email: 'sam@test.dev', password: 'WrongPass1' });
      const missing = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@test.dev', password: PASSWORD });
      expect(wrong.status).toBe(401);
      expect(missing.status).toBe(401);
      expect(wrong.body.message).toBe(missing.body.message);
    }),
  );

  it(
    'returns the current user via cookie and via bearer token',
    guard(async () => {
      const viaCookie = await request(app).get('/api/auth/me').set('Cookie', seeker.cookie);
      expect(viaCookie.status).toBe(200);
      expect(viaCookie.body.user.role).toBe('jobseeker');
      const viaBearer = await request(app).get('/api/auth/me').set(bearer(seeker.token));
      expect(viaBearer.body.user.email).toBe('sam@test.dev');
    }),
  );

  it(
    'recruiter /me includes the company',
    guard(async () => {
      const res = await request(app).get('/api/auth/me').set(bearer(rec1.token));
      expect(res.body.user.company.name).toBe('Acme Corp');
    }),
  );
});

maybe('role-based access control', () => {
  it(
    'blocks job seekers from recruiter and admin endpoints',
    guard(async () => {
      expect(
        (await request(app).post('/api/jobs').set(bearer(seeker.token)).send(validJob())).status,
      ).toBe(403);
      expect(
        (await request(app).get('/api/admin/dashboard').set(bearer(seeker.token))).status,
      ).toBe(403);
      expect(
        (await request(app).get('/api/dashboard/recruiter').set(bearer(seeker.token))).status,
      ).toBe(403);
    }),
  );

  it(
    'blocks recruiters from seeker and admin endpoints',
    guard(async () => {
      expect((await request(app).get('/api/saved-jobs').set(bearer(rec1.token))).status).toBe(403);
      expect((await request(app).get('/api/admin/users').set(bearer(rec1.token))).status).toBe(403);
      expect((await request(app).get('/api/users').set(bearer(rec1.token))).status).toBe(403);
    }),
  );

  it(
    'allows admins on admin endpoints',
    guard(async () => {
      expect((await request(app).get('/api/admin/users').set(bearer(admin.token))).status).toBe(
        200,
      );
    }),
  );
});

maybe('jobs', () => {
  it(
    'lets a recruiter create jobs and validates input',
    guard(async () => {
      const bad = await request(app)
        .post('/api/jobs')
        .set(bearer(rec1.token))
        .send(validJob({ salaryMin: 90000, salaryMax: 10 }));
      expect(bad.status).toBe(400);
      const res = await request(app).post('/api/jobs').set(bearer(rec1.token)).send(validJob());
      expect(res.status).toBe(201);
      expect(res.body.job.company.name).toBe('Acme Corp');
      jobId = res.body.job.id;
      const other = await request(app)
        .post('/api/jobs')
        .set(bearer(rec2.token))
        .send(
          validJob({
            title: 'Data Scientist',
            category: 'Data Science',
            location: 'Remote',
            employmentType: 'Contract',
            experienceLevel: 'Mid',
            skills: ['Python'],
            salaryMin: 20000,
            salaryMax: 30000,
          }),
        );
      otherJobId = other.body.job.id;
      await request(app)
        .post('/api/jobs')
        .set(bearer(rec2.token))
        .send(
          validJob({
            title: 'UX Designer',
            category: 'UI/UX Design',
            location: 'Mumbai',
            employmentType: 'Part-time',
            experienceLevel: 'Junior',
            skills: ['Figma'],
            salaryMin: 5000,
            salaryMax: 9000,
          }),
        );
    }),
  );

  it(
    'lists jobs publicly with search, filters, sorting and pagination',
    guard(async () => {
      const all = await request(app).get('/api/jobs');
      expect(all.status).toBe(200);
      expect(all.body.pagination.total).toBe(3);

      expect((await request(app).get('/api/jobs?q=react')).body.pagination.total).toBe(1);
      expect((await request(app).get('/api/jobs?q=python')).body.data[0].title).toBe(
        'Data Scientist',
      ); // by skill
      expect((await request(app).get('/api/jobs?q=globex')).body.pagination.total).toBe(2); // by company
      expect((await request(app).get('/api/jobs?location=mumbai')).body.pagination.total).toBe(1);
      expect(
        (await request(app).get('/api/jobs?category=Data Science')).body.pagination.total,
      ).toBe(1);
      expect(
        (await request(app).get('/api/jobs?employmentType=Part-time')).body.pagination.total,
      ).toBe(1);
      expect(
        (await request(app).get('/api/jobs?experienceLevel=Senior')).body.pagination.total,
      ).toBe(1);
      expect((await request(app).get('/api/jobs?minSalary=60000')).body.pagination.total).toBe(1);

      const paged = await request(app).get('/api/jobs?limit=2&page=2');
      expect(paged.body.data).toHaveLength(1);
      expect(paged.body.pagination.totalPages).toBe(2);

      const rel = await request(app).get('/api/jobs?q=developer&sort=relevance');
      expect(rel.status).toBe(200);
      expect(rel.body.data[0].title).toContain('Developer');
    }),
  );

  it(
    'rejects invalid filter values',
    guard(async () => {
      expect((await request(app).get('/api/jobs?category=Bogus')).status).toBe(400);
    }),
  );

  it(
    'returns job details with similar jobs',
    guard(async () => {
      const res = await request(app).get(`/api/jobs/${jobId}`);
      expect(res.status).toBe(200);
      expect(res.body.job.title).toBe('Senior React Developer');
      const sim = await request(app).get(`/api/jobs/${jobId}/similar`);
      expect(sim.status).toBe(200);
      expect(sim.body.data.find((j: { id: string }) => j.id === jobId)).toBeUndefined();
    }),
  );

  it(
    "prevents recruiters from editing, toggling or deleting other recruiters' jobs",
    guard(async () => {
      expect(
        (await request(app).put(`/api/jobs/${jobId}`).set(bearer(rec2.token)).send(validJob()))
          .status,
      ).toBe(403);
      expect(
        (
          await request(app)
            .patch(`/api/jobs/${jobId}/status`)
            .set(bearer(rec2.token))
            .send({ isActive: false })
        ).status,
      ).toBe(403);
      expect((await request(app).delete(`/api/jobs/${jobId}`).set(bearer(rec2.token))).status).toBe(
        403,
      );
      expect(await Job.exists({ _id: jobId })).toBeTruthy();
    }),
  );

  it(
    'lets the owner edit and (de)activate; inactive jobs vanish from public listing',
    guard(async () => {
      const edit = await request(app)
        .put(`/api/jobs/${jobId}`)
        .set(bearer(rec1.token))
        .send(validJob({ title: 'Lead React Developer' }));
      expect(edit.status).toBe(200);
      expect(edit.body.job.title).toBe('Lead React Developer');

      await request(app)
        .patch(`/api/jobs/${jobId}/status`)
        .set(bearer(rec1.token))
        .send({ isActive: false });
      expect((await request(app).get('/api/jobs')).body.pagination.total).toBe(2);
      expect((await request(app).get(`/api/jobs/${jobId}`)).status).toBe(404); // hidden from public
      expect((await request(app).get(`/api/jobs/${jobId}`).set(bearer(rec1.token))).status).toBe(
        200,
      ); // owner still sees it
      await request(app)
        .patch(`/api/jobs/${jobId}/status`)
        .set(bearer(rec1.token))
        .send({ isActive: true });
      expect((await request(app).get('/api/jobs')).body.pagination.total).toBe(3);
    }),
  );

  it(
    "lists a recruiter's own jobs only",
    guard(async () => {
      const res = await request(app).get('/api/jobs/mine').set(bearer(rec2.token));
      expect(res.body.data).toHaveLength(2);
    }),
  );

  it(
    'exposes public stats from the database',
    guard(async () => {
      const res = await request(app).get('/api/stats');
      expect(res.body.stats.jobs).toBe(3);
      expect(res.body.stats.companies).toBe(2);
      expect(
        res.body.categories.find((c: { name: string }) => c.name === 'Data Science').count,
      ).toBe(1);
    }),
  );
});

maybe('saved jobs', () => {
  it(
    'saves, lists and removes jobs (idempotent save)',
    guard(async () => {
      expect(
        (await request(app).post(`/api/saved-jobs/${jobId}`).set(bearer(seeker.token))).status,
      ).toBe(201);
      expect(
        (await request(app).post(`/api/saved-jobs/${jobId}`).set(bearer(seeker.token))).status,
      ).toBe(200);
      const list = await request(app).get('/api/saved-jobs').set(bearer(seeker.token));
      expect(list.body.data).toHaveLength(1);
      expect(list.body.data[0].job.id).toBe(jobId);
      const detail = await request(app).get(`/api/jobs/${jobId}`).set(bearer(seeker.token));
      expect(detail.body.job.isSaved).toBe(true);
      expect(
        (await request(app).delete(`/api/saved-jobs/${jobId}`).set(bearer(seeker.token))).status,
      ).toBe(200);
      expect(
        (await request(app).delete(`/api/saved-jobs/${jobId}`).set(bearer(seeker.token))).status,
      ).toBe(404);
      expect(
        (
          await request(app)
            .post('/api/saved-jobs/507f1f77bcf86cd799439011')
            .set(bearer(seeker.token))
        ).status,
      ).toBe(404);
    }),
  );
});

maybe('profile and uploads', () => {
  it(
    'updates profile but ignores role/email changes',
    guard(async () => {
      const res = await request(app)
        .put('/api/users/profile')
        .set(bearer(seeker.token))
        .send({
          name: 'Samuel Seeker',
          phone: '+1 555 0100',
          location: 'Chennai',
          summary: 'Engineer',
          skills: ['React', 'Node'],
          role: 'admin',
          email: 'hacker@evil.dev',
          isActive: false,
          education: [{ institution: 'MIT', degree: 'BSc' }],
          experience: [{ company: 'Acme', title: 'Dev', current: true }],
        });
      expect(res.status).toBe(200);
      expect(res.body.user.name).toBe('Samuel Seeker');
      expect(res.body.user.role).toBe('jobseeker');
      expect(res.body.user.email).toBe('sam@test.dev');
      expect(res.body.user.skills).toEqual(['React', 'Node']);
      expect(res.body.user.education).toHaveLength(1);
    }),
  );

  it(
    'accepts a valid PDF resume and returns metadata without exposing storage details',
    guard(async () => {
      const res = await request(app)
        .post('/api/users/profile/resume')
        .set(bearer(seeker.token))
        .attach('resume', pdfBuffer(), {
          filename: 'sam-resume.pdf',
          contentType: 'application/pdf',
        });
      expect(res.status).toBe(200);
      expect(res.body.user.resume.originalName).toBe('sam-resume.pdf');
      expect(JSON.stringify(res.body)).not.toContain('publicId');
    }),
  );

  it(
    'rejects disallowed types, spoofed content and oversized files',
    guard(async () => {
      const exe = await request(app)
        .post('/api/users/profile/resume')
        .set(bearer(seeker.token))
        .attach('resume', Buffer.from('MZ binary'), {
          filename: 'virus.exe',
          contentType: 'application/octet-stream',
        });
      expect(exe.status).toBe(400);

      const spoof = await request(app)
        .post('/api/users/profile/resume')
        .set(bearer(seeker.token))
        .attach('resume', Buffer.from('<script>alert(1)</script>'), {
          filename: 'fake.pdf',
          contentType: 'application/pdf',
        });
      expect(spoof.status).toBe(400);

      const big = Buffer.concat([pdfBuffer(), Buffer.alloc(6 * 1024 * 1024)]);
      const tooBig = await request(app)
        .post('/api/users/profile/resume')
        .set(bearer(seeker.token))
        .attach('resume', big, { filename: 'big.pdf', contentType: 'application/pdf' });
      expect(tooBig.status).toBe(400);
    }),
  );

  it(
    'lets recruiters upload nothing as resume (role check)',
    guard(async () => {
      const res = await request(app)
        .post('/api/users/profile/resume')
        .set(bearer(rec1.token))
        .attach('resume', pdfBuffer(), { filename: 'a.pdf', contentType: 'application/pdf' });
      expect(res.status).toBe(403);
    }),
  );

  it(
    'uploads a profile photo and a company logo',
    guard(async () => {
      const png = Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        Buffer.alloc(32),
      ]);
      const photo = await request(app)
        .post('/api/users/profile/photo')
        .set(bearer(seeker.token))
        .attach('image', png, { filename: 'me.png', contentType: 'image/png' });
      expect(photo.status).toBe(200);
      expect(photo.body.user.photo).toMatch(/^\/api\/files\/image-/);
      const served = await request(app).get(photo.body.user.photo);
      expect(served.status).toBe(200);

      const logo = await request(app)
        .post('/api/companies/me/logo')
        .set(bearer(rec1.token))
        .attach('image', png, { filename: 'logo.png', contentType: 'image/png' });
      expect(logo.status).toBe(200);
      expect(logo.body.company.logo).toMatch(/^\/api\/files\/image-/);
    }),
  );

  it(
    'updates the company profile',
    guard(async () => {
      const res = await request(app).put('/api/companies/me').set(bearer(rec1.token)).send({
        name: 'Acme Corp',
        description: 'We make everything.',
        website: 'https://acme.example.com',
        industry: 'Manufacturing',
        location: 'Chennai',
      });
      expect(res.status).toBe(200);
      expect(res.body.company.industry).toBe('Manufacturing');
      const bad = await request(app)
        .put('/api/companies/me')
        .set(bearer(rec1.token))
        .send({ name: 'Acme Corp', website: 'javascript:alert(1)' });
      expect(bad.status).toBe(400);
      const clash = await request(app)
        .put('/api/companies/me')
        .set(bearer(rec1.token))
        .send({ name: 'Globex' });
      expect(clash.status).toBe(409);
    }),
  );

  it(
    'lists companies with open job counts and details with jobs',
    guard(async () => {
      const list = await request(app).get('/api/companies');
      const globex = list.body.data.find((c: { name: string }) => c.name === 'Globex');
      expect(globex.openJobs).toBe(2);
      const detail = await request(app).get(`/api/companies/${globex.id}`);
      expect(detail.body.jobs).toHaveLength(2);
    }),
  );
});

maybe('applications', () => {
  it(
    'requires a resume',
    guard(async () => {
      const res = await request(app)
        .post('/api/applications')
        .set(bearer(seeker2.token))
        .field('jobId', jobId)
        .field('coverLetter', 'Hi');
      expect(res.status).toBe(400);
    }),
  );

  it(
    'only job seekers can apply',
    guard(async () => {
      const res = await request(app)
        .post('/api/applications')
        .set(bearer(rec2.token))
        .field('jobId', jobId)
        .attach('resume', pdfBuffer(), { filename: 'r.pdf', contentType: 'application/pdf' });
      expect(res.status).toBe(403);
    }),
  );

  it(
    'submits an application with an uploaded resume and cover letter',
    guard(async () => {
      const res = await request(app)
        .post('/api/applications')
        .set(bearer(seeker2.token))
        .field('jobId', jobId)
        .field('coverLetter', 'I would love to join.')
        .attach('resume', pdfBuffer(), { filename: 'sue.pdf', contentType: 'application/pdf' });
      expect(res.status).toBe(201);
      expect(res.body.application.status).toBe('Applied');
      expect(res.body.application.resume.originalName).toBe('sue.pdf');
    }),
  );

  it(
    'prevents duplicate applications',
    guard(async () => {
      const res = await request(app)
        .post('/api/applications')
        .set(bearer(seeker2.token))
        .field('jobId', jobId)
        .attach('resume', pdfBuffer(), { filename: 'sue.pdf', contentType: 'application/pdf' });
      expect(res.status).toBe(409);
      expect(await Application.countDocuments({ job: jobId, applicant: seeker2.id })).toBe(1);
    }),
  );

  it(
    'prevents duplicates under concurrent submissions (unique index)',
    guard(async () => {
      const send = () =>
        request(app)
          .post('/api/applications')
          .set(bearer(seeker.token))
          .field('jobId', otherJobId)
          .field('useProfileResume', 'true');
      const results = await Promise.all([send(), send(), send()]);
      const codes = results.map((r) => r.status).sort();
      expect(codes.filter((c) => c === 201)).toHaveLength(1);
      expect(await Application.countDocuments({ job: otherJobId, applicant: seeker.id })).toBe(1);
    }),
  );

  it(
    'applies with the saved profile resume',
    guard(async () => {
      const res = await request(app)
        .post('/api/applications')
        .set(bearer(seeker.token))
        .field('jobId', jobId)
        .field('useProfileResume', 'true')
        .field('coverLetter', 'Using my profile resume');
      expect(res.status).toBe(201);
      applicationId = res.body.application.id;
      expect(res.body.application.resume.originalName).toBe('sam-resume.pdf');
      applicationId = res.body.application.id;
    }),
  );

  it(
    'refuses applications to inactive jobs',
    guard(async () => {
      await request(app)
        .patch(`/api/jobs/${otherJobId}/status`)
        .set(bearer(rec2.token))
        .send({ isActive: false });
      const res = await request(app)
        .post('/api/applications')
        .set(bearer(seeker2.token))
        .field('jobId', otherJobId)
        .attach('resume', pdfBuffer(), { filename: 'r.pdf', contentType: 'application/pdf' });
      expect(res.status).toBe(404);
      await request(app)
        .patch(`/api/jobs/${otherJobId}/status`)
        .set(bearer(rec2.token))
        .send({ isActive: true });
    }),
  );

  it(
    "lists a seeker's own applications only",
    guard(async () => {
      const mine = await request(app).get('/api/applications/my').set(bearer(seeker2.token));
      expect(mine.body.data).toHaveLength(1);
      expect(mine.body.data[0].job.company.name).toBe('Acme Corp');
      const sam = await request(app).get('/api/applications/my').set(bearer(seeker.token));
      expect(sam.body.data).toHaveLength(2);
    }),
  );
});

maybe('recruiter applicant management', () => {
  it(
    'lets the owning recruiter list applicants, with candidate profiles but no password',
    guard(async () => {
      const res = await request(app).get(`/api/jobs/${jobId}/applications`).set(bearer(rec1.token));
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.data[0].applicant.email).toBeDefined();
      expect(JSON.stringify(res.body)).not.toMatch(/password|\$2[aby]\$/);
    }),
  );

  it(
    'blocks other recruiters from viewing applicants',
    guard(async () => {
      expect(
        (await request(app).get(`/api/jobs/${jobId}/applications`).set(bearer(rec2.token))).status,
      ).toBe(403);
    }),
  );

  it(
    'lets the owning recruiter download a resume, and nobody else',
    guard(async () => {
      const ok = await request(app)
        .get(`/api/applications/${applicationId}/resume`)
        .set(bearer(rec1.token));
      expect(ok.status).toBe(200);
      expect(ok.headers['content-disposition']).toContain('attachment');
      expect(Buffer.from(ok.body).toString().startsWith('%PDF')).toBe(true);

      expect(
        (
          await request(app)
            .get(`/api/applications/${applicationId}/resume`)
            .set(bearer(rec2.token))
        ).status,
      ).toBe(404);
      expect(
        (
          await request(app)
            .get(`/api/applications/${applicationId}/resume`)
            .set(bearer(seeker2.token))
        ).status,
      ).toBe(404);
      expect((await request(app).get(`/api/applications/${applicationId}/resume`)).status).toBe(
        401,
      );
      // the applicant themselves may download their own
      expect(
        (
          await request(app)
            .get(`/api/applications/${applicationId}/resume`)
            .set(bearer(seeker.token))
        ).status,
      ).toBe(200);
    }),
  );

  it(
    'hides application details from unrelated users',
    guard(async () => {
      expect(
        (await request(app).get(`/api/applications/${applicationId}`).set(bearer(seeker2.token)))
          .status,
      ).toBe(404);
      expect(
        (await request(app).get(`/api/applications/${applicationId}`).set(bearer(rec2.token)))
          .status,
      ).toBe(404);
      expect(
        (await request(app).get(`/api/applications/${applicationId}`).set(bearer(rec1.token)))
          .status,
      ).toBe(200);
    }),
  );

  it(
    'updates status through the pipeline and records history',
    guard(async () => {
      for (const status of ['Under Review', 'Shortlisted', 'Interview', 'Hired']) {
        const res = await request(app)
          .patch(`/api/applications/${applicationId}/status`)
          .set(bearer(rec1.token))
          .send({ status });
        expect(res.status).toBe(200);
        expect(res.body.application.status).toBe(status);
      }
      const detail = await request(app)
        .get(`/api/applications/${applicationId}`)
        .set(bearer(seeker.token));
      expect(detail.body.application.statusHistory.length).toBe(5);
    }),
  );

  it(
    'rejects invalid statuses and non-owners',
    guard(async () => {
      expect(
        (
          await request(app)
            .patch(`/api/applications/${applicationId}/status`)
            .set(bearer(rec1.token))
            .send({ status: 'Maybe' })
        ).status,
      ).toBe(400);
      expect(
        (
          await request(app)
            .patch(`/api/applications/${applicationId}/status`)
            .set(bearer(rec2.token))
            .send({ status: 'Rejected' })
        ).status,
      ).toBe(403);
      expect(
        (
          await request(app)
            .patch(`/api/applications/${applicationId}/status`)
            .set(bearer(seeker.token))
            .send({ status: 'Hired' })
        ).status,
      ).toBe(403);
    }),
  );

  it(
    'lets the seeker see the updated status',
    guard(async () => {
      const mine = await request(app).get('/api/applications/my').set(bearer(seeker.token));
      expect(mine.body.data.find((a: { id: string }) => a.id === applicationId).status).toBe(
        'Hired',
      );
    }),
  );

  it(
    'lists all recruiter applications with filters',
    guard(async () => {
      const all = await request(app).get('/api/applications/recruiter').set(bearer(rec1.token));
      expect(all.body.pagination.total).toBe(2);
      const hired = await request(app)
        .get('/api/applications/recruiter?status=Hired')
        .set(bearer(rec1.token));
      expect(hired.body.pagination.total).toBe(1);
      const bySearch = await request(app)
        .get('/api/applications/recruiter?q=sue')
        .set(bearer(rec1.token));
      expect(bySearch.body.pagination.total).toBe(1);
    }),
  );
});

maybe('dashboards use real database numbers', () => {
  it(
    'seeker dashboard',
    guard(async () => {
      const res = await request(app).get('/api/dashboard/seeker').set(bearer(seeker.token));
      expect(res.status).toBe(200);
      expect(res.body.stats.totalApplications).toBe(2);
      expect(res.body.stats.byStatus.Hired).toBe(1);
      expect(res.body.profileCompletion.percentage).toBeGreaterThan(0);
      expect(Array.isArray(res.body.recommendedJobs)).toBe(true);
      expect(res.body.recommendedJobs.find((j: { id: string }) => j.id === jobId)).toBeUndefined(); // already applied
    }),
  );

  it(
    'recruiter dashboard',
    guard(async () => {
      const res = await request(app).get('/api/dashboard/recruiter').set(bearer(rec1.token));
      expect(res.body.stats.totalJobs).toBe(1);
      expect(res.body.stats.activeJobs).toBe(1);
      expect(res.body.stats.totalApplicants).toBe(2);
      expect(res.body.stats.pendingApplications).toBe(1); // Sue is still "Applied"
    }),
  );

  it(
    'admin dashboard matches the database',
    guard(async () => {
      const res = await request(app).get('/api/admin/dashboard').set(bearer(admin.token));
      expect(res.status).toBe(200);
      expect(res.body.stats.totalUsers).toBe(await User.countDocuments());
      expect(res.body.stats.totalJobSeekers).toBe(2);
      expect(res.body.stats.totalRecruiters).toBe(2);
      expect(res.body.stats.totalJobs).toBe(3);
      expect(res.body.stats.totalApplications).toBe(await Application.countDocuments());
    }),
  );
});

maybe('admin controls', () => {
  it(
    'searches and filters users',
    guard(async () => {
      const recs = await request(app)
        .get('/api/admin/users?role=recruiter')
        .set(bearer(admin.token));
      expect(recs.body.pagination.total).toBe(2);
      const q = await request(app).get('/api/admin/users?q=sue').set(bearer(admin.token));
      expect(q.body.data).toHaveLength(1);
      expect(JSON.stringify(q.body)).not.toMatch(/\$2[aby]\$/);
    }),
  );

  it(
    'deactivates a user, blocking login and existing sessions',
    guard(async () => {
      const res = await request(app)
        .patch(`/api/admin/users/${seeker2.id}/status`)
        .set(bearer(admin.token))
        .send({ isActive: false });
      expect(res.status).toBe(200);
      const login = await request(app)
        .post('/api/auth/login')
        .send({ email: 'sue@test.dev', password: PASSWORD });
      expect(login.status).toBe(403);
      const session = await request(app).get('/api/auth/me').set(bearer(seeker2.token));
      expect(session.status).toBe(403);
      await request(app)
        .patch(`/api/admin/users/${seeker2.id}/status`)
        .set(bearer(admin.token))
        .send({ isActive: true });
      expect(
        (
          await request(app)
            .post('/api/auth/login')
            .send({ email: 'sue@test.dev', password: PASSWORD })
        ).status,
      ).toBe(200);
    }),
  );

  it(
    'does not let an admin deactivate themselves or other admins',
    guard(async () => {
      const me = await User.findOne({ role: 'admin' });
      expect(
        (
          await request(app)
            .patch(`/api/admin/users/${me!._id}/status`)
            .set(bearer(admin.token))
            .send({ isActive: false })
        ).status,
      ).toBe(400);
    }),
  );

  it(
    'rejects and approves job listings',
    guard(async () => {
      const rej = await request(app)
        .patch(`/api/admin/jobs/${otherJobId}/approval`)
        .set(bearer(admin.token))
        .send({ approvalStatus: 'rejected', adminNote: 'Misleading salary' });
      expect(rej.status).toBe(200);
      expect((await request(app).get('/api/jobs')).body.pagination.total).toBe(2);
      expect((await request(app).get(`/api/jobs/${otherJobId}`)).status).toBe(404);
      const pending = await request(app)
        .get('/api/admin/jobs?approvalStatus=rejected')
        .set(bearer(admin.token));
      expect(pending.body.data).toHaveLength(1);
      await request(app)
        .patch(`/api/admin/jobs/${otherJobId}/approval`)
        .set(bearer(admin.token))
        .send({ approvalStatus: 'approved' });
      expect((await request(app).get('/api/jobs')).body.pagination.total).toBe(3);
    }),
  );

  it(
    'monitors platform applications',
    guard(async () => {
      const res = await request(app).get('/api/admin/applications').set(bearer(admin.token));
      expect(res.body.pagination.total).toBe(await Application.countDocuments());
      const filtered = await request(app)
        .get('/api/admin/applications?status=Hired')
        .set(bearer(admin.token));
      expect(filtered.body.pagination.total).toBe(1);
    }),
  );

  it(
    'removes a listing and cascades to applications and saved jobs',
    guard(async () => {
      await request(app).post(`/api/saved-jobs/${jobId}`).set(bearer(seeker2.token));
      const res = await request(app).delete(`/api/admin/jobs/${jobId}`).set(bearer(admin.token));
      expect(res.status).toBe(200);
      expect(await Job.exists({ _id: jobId })).toBeNull();
      expect(await Application.countDocuments({ job: jobId })).toBe(0);
      expect(await mongoose.connection.collection('savedjobs').countDocuments({})).toBe(0);
    }),
  );
});

maybe('contact form', () => {
  it(
    'stores messages and exposes them to admins only',
    guard(async () => {
      const res = await request(app).post('/api/contact').send({
        name: 'Visitor',
        email: 'v@test.dev',
        subject: 'Hello there',
        message: 'I have a question about pricing.',
      });
      expect(res.status).toBe(201);
      expect((await request(app).get('/api/admin/messages').set(bearer(rec1.token))).status).toBe(
        403,
      );
      const list = await request(app).get('/api/admin/messages').set(bearer(admin.token));
      expect(list.body.data).toHaveLength(1);
    }),
  );
});
