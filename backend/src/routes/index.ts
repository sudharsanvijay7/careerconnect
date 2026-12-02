import { Router } from 'express';
import fs from 'fs';
import rateLimit from 'express-rate-limit';
import { authenticate, authorize, optionalAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { imageUpload, resumeUpload, verifyMagicBytes } from '../middleware/upload';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { localFilePath } from '../services/storage';
import {
  applySchema,
  approvalSchema,
  companySchema,
  contactSchema,
  createJobSchema,
  jobStatusSchema,
  loginSchema,
  profileSchema,
  registerSchema,
  statusSchema,
  updateJobSchema,
  userStatusSchema,
} from '../validators';
import * as auth from '../controllers/auth.controller';
import * as users from '../controllers/user.controller';
import * as jobs from '../controllers/job.controller';
import * as apps from '../controllers/application.controller';
import * as saved from '../controllers/savedJob.controller';
import * as companies from '../controllers/company.controller';
import * as admin from '../controllers/admin.controller';
import * as dashboard from '../controllers/dashboard.controller';
import { submitContact } from '../controllers/contact.controller';

const noop = (_req: unknown, _res: unknown, next: () => void) => next();
const limiter = (windowMs: number, max: number, message: string) =>
  env.isTest
    ? noop
    : rateLimit({
        windowMs,
        limit: max,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        message: { success: false, message },
      });

const authLimiter = limiter(
  15 * 60 * 1000,
  30,
  'Too many attempts. Please try again in 15 minutes.',
);
const contactLimiter = limiter(
  60 * 60 * 1000,
  10,
  'Too many messages sent. Please try again later.',
);

const router = Router();

// ---------- Auth ----------
router.post('/auth/register', authLimiter, validateBody(registerSchema), auth.register);
router.post('/auth/login', authLimiter, validateBody(loginSchema), auth.login);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', authenticate, auth.me);

// ---------- Public ----------
router.get('/stats', jobs.publicStats);
router.post('/contact', contactLimiter, validateBody(contactSchema), submitContact);
router.get('/companies', companies.listCompanies);

// Public images (avatars / logos) stored locally in dev. Resumes are never served here.
router.get('/files/:name', (req, res) => {
  const name = String(req.params.name);
  if (!/^image-[\w-]+\.(png|jpe?g|webp)$/i.test(name)) throw AppError.notFound('File not found');
  const file = localFilePath(name);
  if (!fs.existsSync(file)) throw AppError.notFound('File not found');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.sendFile(file);
});

// ---------- Companies ----------
router.get('/companies/me', authenticate, authorize('recruiter'), companies.getMyCompany);
router.put(
  '/companies/me',
  authenticate,
  authorize('recruiter'),
  validateBody(companySchema),
  companies.updateMyCompany,
);
router.post(
  '/companies/me/logo',
  authenticate,
  authorize('recruiter'),
  imageUpload,
  verifyMagicBytes('image'),
  companies.uploadLogo,
);
router.get('/companies/:id', companies.getCompany);

// ---------- Jobs ----------
router.get('/jobs', jobs.listJobs);
router.get('/jobs/mine', authenticate, authorize('recruiter'), jobs.myJobs);
router.post(
  '/jobs',
  authenticate,
  authorize('recruiter'),
  validateBody(createJobSchema),
  jobs.createJob,
);
router.get('/jobs/:id', optionalAuth, jobs.getJob);
router.get('/jobs/:id/similar', jobs.similarJobs);
router.put(
  '/jobs/:id',
  authenticate,
  authorize('recruiter'),
  validateBody(updateJobSchema),
  jobs.updateJob,
);
router.patch(
  '/jobs/:id/status',
  authenticate,
  authorize('recruiter'),
  validateBody(jobStatusSchema),
  jobs.setJobActive,
);
router.delete('/jobs/:id', authenticate, authorize('recruiter'), jobs.deleteJob);
router.get(
  '/jobs/:id/applications',
  authenticate,
  authorize('recruiter', 'admin'),
  jobs.jobApplications,
);

// ---------- Applications ----------
router.post(
  '/applications',
  authenticate,
  authorize('jobseeker'),
  resumeUpload,
  verifyMagicBytes('resume'),
  validateBody(applySchema),
  apps.apply,
);
router.get('/applications/my', authenticate, authorize('jobseeker'), apps.myApplications);
router.get(
  '/applications/recruiter',
  authenticate,
  authorize('recruiter'),
  apps.recruiterApplications,
);
router.get('/applications/:id', authenticate, apps.getApplication);
router.get('/applications/:id/resume', authenticate, apps.downloadResume);
router.patch(
  '/applications/:id/status',
  authenticate,
  authorize('recruiter'),
  validateBody(statusSchema),
  apps.updateStatus,
);

// ---------- Users ----------
router.get('/users/profile', authenticate, users.getProfile);
router.put('/users/profile', authenticate, validateBody(profileSchema), users.updateProfile);
router.post(
  '/users/profile/resume',
  authenticate,
  authorize('jobseeker'),
  resumeUpload,
  verifyMagicBytes('resume'),
  users.uploadResume,
);
router.get('/users/profile/resume', authenticate, authorize('jobseeker'), users.downloadOwnResume);
router.post(
  '/users/profile/photo',
  authenticate,
  imageUpload,
  verifyMagicBytes('image'),
  users.uploadPhoto,
);
router.get('/users', authenticate, authorize('admin'), admin.listUsers);

// ---------- Saved jobs ----------
router.get('/saved-jobs', authenticate, authorize('jobseeker'), saved.listSaved);
router.post('/saved-jobs/:jobId', authenticate, authorize('jobseeker'), saved.saveJob);
router.delete('/saved-jobs/:jobId', authenticate, authorize('jobseeker'), saved.unsaveJob);

// ---------- Dashboards ----------
router.get('/dashboard/seeker', authenticate, authorize('jobseeker'), dashboard.seekerDashboard);
router.get(
  '/dashboard/recruiter',
  authenticate,
  authorize('recruiter'),
  dashboard.recruiterDashboard,
);

// ---------- Admin ----------
const adminRouter = Router();
adminRouter.use(authenticate, authorize('admin'));
adminRouter.get('/dashboard', dashboard.adminDashboard);
adminRouter.get('/users', admin.listUsers);
adminRouter.patch('/users/:id/status', validateBody(userStatusSchema), admin.setUserStatus);
adminRouter.get('/jobs', admin.listJobs);
adminRouter.patch('/jobs/:id/approval', validateBody(approvalSchema), admin.setApproval);
adminRouter.delete('/jobs/:id', admin.removeJob);
adminRouter.get('/applications', admin.listApplications);
adminRouter.get('/messages', admin.listMessages);
adminRouter.patch('/messages/:id/read', admin.markMessageRead);
router.use('/admin', adminRouter);

export default router;
