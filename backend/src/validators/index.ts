import { z } from 'zod';
import {
  APPLICATION_STATUSES,
  APPROVAL_STATUSES,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  JOB_CATEGORIES,
} from '../types';

const str = (max = 200) => z.string().trim().max(max);
const optionalStr = (max = 200) => str(max).optional().default('');
const stringList = z.array(z.string().trim().min(1).max(300)).max(50).default([]);

// ---------- Auth ----------
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    email: z.email('Enter a valid email address').trim().toLowerCase(),
    password,
    role: z.enum(['jobseeker', 'recruiter'], { error: 'Role must be jobseeker or recruiter' }),
    companyName: str(150).optional(),
  })
  .refine((d) => d.role !== 'recruiter' || (d.companyName && d.companyName.length >= 2), {
    path: ['companyName'],
    message: 'Company name is required for recruiters',
  });

export const loginSchema = z.object({
  email: z.email('Enter a valid email address').trim().toLowerCase(),
  password: z.string().min(1, 'Password is required').max(128),
});

// ---------- Users ----------
export const profileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: str(30).optional(),
  location: str(120).optional(),
  headline: str(150).optional(),
  summary: str(2000).optional(),
  skills: z.array(z.string().trim().min(1).max(50)).max(40).optional(),
  education: z
    .array(
      z.object({
        institution: z.string().trim().min(1).max(150),
        degree: z.string().trim().min(1).max(150),
        field: optionalStr(150),
        startYear: z.number().int().min(1950).max(2100).optional(),
        endYear: z.number().int().min(1950).max(2100).optional(),
      }),
    )
    .max(15)
    .optional(),
  experience: z
    .array(
      z.object({
        company: z.string().trim().min(1).max(150),
        title: z.string().trim().min(1).max(150),
        location: optionalStr(150),
        startDate: optionalStr(20),
        endDate: optionalStr(20),
        current: z.boolean().optional().default(false),
        description: optionalStr(2000),
      }),
    )
    .max(20)
    .optional(),
});

// ---------- Company ----------
const website = z
  .string()
  .trim()
  .max(300)
  .refine(
    (v) => v === '' || /^https?:\/\/[^\s]+\.[^\s]+$/i.test(v),
    'Website must start with http:// or https://',
  );

export const companySchema = z.object({
  name: z.string().trim().min(2, 'Company name is required').max(150),
  description: str(5000).optional(),
  website: website.optional(),
  industry: str(120).optional(),
  location: str(150).optional(),
  size: str(60).optional(),
});

// ---------- Jobs ----------
const baseJob = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(150),
  description: z.string().trim().min(20, 'Description must be at least 20 characters').max(10000),
  responsibilities: stringList,
  requirements: stringList,
  skills: stringList,
  benefits: stringList,
  category: z.enum(JOB_CATEGORIES),
  location: z.string().trim().min(2, 'Location is required').max(150),
  employmentType: z.enum(EMPLOYMENT_TYPES),
  experienceLevel: z.enum(EXPERIENCE_LEVELS),
  salaryMin: z.coerce.number().min(0).default(0),
  salaryMax: z.coerce.number().min(0).default(0),
  currency: z.string().trim().max(6).default('USD'),
  deadline: z
    .union([z.string(), z.null()])
    .optional()
    .transform((v) => (v ? new Date(v) : undefined))
    .refine((d) => d === undefined || !isNaN(d.getTime()), 'Invalid deadline date'),
});

const salaryRule = (d: { salaryMin: number; salaryMax: number }) =>
  d.salaryMax === 0 || d.salaryMax >= d.salaryMin;

export const createJobSchema = baseJob.refine(salaryRule, {
  path: ['salaryMax'],
  message: 'Maximum salary must be greater than or equal to minimum salary',
});

export const updateJobSchema = baseJob.refine(salaryRule, {
  path: ['salaryMax'],
  message: 'Maximum salary must be greater than or equal to minimum salary',
});

export const jobStatusSchema = z.object({ isActive: z.boolean() });

export const jobQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  location: z.string().trim().max(100).optional(),
  category: z.enum(JOB_CATEGORIES).optional(),
  employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
  experienceLevel: z.enum(EXPERIENCE_LEVELS).optional(),
  company: z.string().trim().max(30).optional(),
  minSalary: z.coerce.number().min(0).optional(),
  maxSalary: z.coerce.number().min(0).optional(),
  sort: z.enum(['latest', 'relevance', 'salary']).default('latest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

// ---------- Applications ----------
export const applySchema = z.object({
  jobId: z.string().min(1, 'jobId is required'),
  coverLetter: str(5000).optional().default(''),
  useProfileResume: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .optional()
    .transform((v) => v === true || v === 'true'),
});

export const statusSchema = z.object({ status: z.enum(APPLICATION_STATUSES) });

// ---------- Admin ----------
export const userStatusSchema = z.object({ isActive: z.boolean() });
export const approvalSchema = z.object({
  approvalStatus: z.enum(APPROVAL_STATUSES),
  adminNote: str(500).optional(),
});

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  q: z.string().trim().max(100).optional(),
});

export const adminUsersQuery = paginationQuery.extend({
  role: z.enum(['jobseeker', 'recruiter', 'admin']).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

export const adminJobsQuery = paginationQuery.extend({
  approvalStatus: z.enum(APPROVAL_STATUSES).optional(),
});

export const applicationsQuery = paginationQuery.extend({
  status: z.enum(APPLICATION_STATUSES).optional(),
  jobId: z.string().optional(),
});

// ---------- Contact ----------
export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.email('Enter a valid email address').trim().toLowerCase(),
  subject: z.string().trim().min(3, 'Subject is required').max(200),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(5000),
});
