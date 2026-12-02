export const ROLES = ['jobseeker', 'recruiter', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export const EMPLOYMENT_TYPES = [
  'Full-time',
  'Part-time',
  'Contract',
  'Internship',
  'Remote',
] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const EXPERIENCE_LEVELS = ['Entry', 'Junior', 'Mid', 'Senior', 'Lead'] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const JOB_CATEGORIES = [
  'Software Development',
  'Data Science',
  'AI/ML',
  'Frontend Development',
  'Backend Development',
  'UI/UX Design',
  'Cybersecurity',
  'Cloud Engineering',
] as const;
export type JobCategory = (typeof JOB_CATEGORIES)[number];

export const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview',
  'Rejected',
  'Hired',
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPROVAL_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export interface AuthUser {
  id: string;
  role: Role;
  email: string;
  name: string;
}
