export type Role = 'jobseeker' | 'recruiter' | 'admin';

export const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'] as const;
export const EXPERIENCE_LEVELS = ['Entry', 'Junior', 'Mid', 'Senior', 'Lead'] as const;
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
export const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview',
  'Rejected',
  'Hired',
] as const;

export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];
export type JobCategory = (typeof JOB_CATEGORIES)[number];
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface FileMeta {
  originalName: string;
  mimeType: string;
  size: number;
}

export interface Company {
  id: string;
  name: string;
  logo: string;
  description: string;
  website: string;
  industry: string;
  location: string;
  size: string;
  createdAt?: string;
  openJobs?: number;
}

export interface Education {
  id?: string;
  institution: string;
  degree: string;
  field?: string;
  startYear?: number;
  endYear?: number;
}

export interface Experience {
  id?: string;
  company: string;
  title: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  current?: boolean;
  description?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  phone: string;
  location: string;
  headline: string;
  summary: string;
  skills: string[];
  education: Education[];
  experience: Experience[];
  photo: string;
  resume: FileMeta | null;
  company: Company | string | null;
  lastLoginAt?: string;
  createdAt: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  headline: string;
  summary: string;
  skills: string[];
  education: Education[];
  experience: Experience[];
  photo: string;
}

export interface Job {
  id: string;
  title: string;
  company: Company | null;
  postedBy: string | { id: string; name: string; email: string };
  description: string;
  responsibilities: string[];
  requirements: string[];
  skills: string[];
  benefits: string[];
  category: JobCategory;
  location: string;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  deadline: string | null;
  isActive: boolean;
  approvalStatus: ApprovalStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
  hasApplied?: boolean;
  isSaved?: boolean;
  applicationsCount?: number;
}

export interface Application {
  id: string;
  job: Job | string;
  applicant: Candidate | string;
  coverLetter: string;
  resume: FileMeta | null;
  status: ApplicationStatus;
  statusHistory: { status: ApplicationStatus; changedAt: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface PageMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  pagination: PageMeta;
}

export interface JobFilters {
  q?: string;
  location?: string;
  category?: string;
  employmentType?: string;
  experienceLevel?: string;
  minSalary?: string;
  company?: string;
  sort?: 'latest' | 'relevance' | 'salary';
  page?: number;
}

export interface SeekerDashboard {
  stats: { totalApplications: number; savedJobs: number; byStatus: Record<ApplicationStatus, number> };
  profileCompletion: { percentage: number; missing: string[] };
  recentApplications: Application[];
  recommendedJobs: Job[];
}

export interface RecruiterDashboard {
  stats: {
    totalJobs: number;
    activeJobs: number;
    pendingApproval: number;
    totalApplicants: number;
    pendingApplications: number;
    byStatus: Record<ApplicationStatus, number>;
  };
  topJobs: { id: string; title: string; applicants: number }[];
  recentApplications: Application[];
}

export interface AdminDashboard {
  stats: {
    totalUsers: number;
    totalJobSeekers: number;
    totalRecruiters: number;
    totalAdmins: number;
    inactiveUsers: number;
    totalJobs: number;
    activeJobs: number;
    pendingJobs: number;
    totalCompanies: number;
    totalApplications: number;
    unreadMessages: number;
  };
  applicationsByStatus: Record<ApplicationStatus, number>;
  jobsByCategory: { name: string; count: number }[];
  recentUsers: User[];
  recentJobs: Job[];
}

export interface PublicStats {
  stats: { jobs: number; companies: number; jobSeekers: number; applications: number };
  categories: { name: JobCategory; count: number }[];
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}
