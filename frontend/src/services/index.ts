import { api, tokenStore } from './api';
import type {
  AdminDashboard,
  Application,
  ApplicationStatus,
  ApprovalStatus,
  Company,
  ContactMessage,
  Job,
  JobFilters,
  Paginated,
  PublicStats,
  RecruiterDashboard,
  Role,
  SeekerDashboard,
  User,
} from '../types';

type Params = Record<string, string | number | boolean | undefined>;
const clean = (p: Params = {}) =>
  Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== ''));

// ---------- Auth ----------
export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: Exclude<Role, 'admin'>;
  companyName?: string;
}

export const authService = {
  async register(input: RegisterInput) {
    const { data } = await api.post<{ token: string; user: User }>('/auth/register', input);
    tokenStore.set(data.token);
    return data.user;
  },
  async login(email: string, password: string) {
    const { data } = await api.post<{ token: string; user: User }>('/auth/login', { email, password });
    tokenStore.set(data.token);
    return data.user;
  },
  async logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      tokenStore.clear();
    }
  },
  async me() {
    const { data } = await api.get<{ user: User }>('/auth/me');
    return data.user;
  },
};

// ---------- Jobs ----------
export interface JobInput {
  title: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  skills: string[];
  benefits: string[];
  category: string;
  location: string;
  employmentType: string;
  experienceLevel: string;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  deadline: string | null;
}

export const jobService = {
  async list(filters: JobFilters & { limit?: number }) {
    const { data } = await api.get<Paginated<Job>>('/jobs', { params: clean({ ...filters }) });
    return data;
  },
  async get(id: string) {
    const { data } = await api.get<{ job: Job }>(`/jobs/${id}`);
    return data.job;
  },
  async similar(id: string) {
    const { data } = await api.get<{ data: Job[] }>(`/jobs/${id}/similar`);
    return data.data;
  },
  async mine(params: Params = {}) {
    const { data } = await api.get<Paginated<Job>>('/jobs/mine', { params: clean(params) });
    return data;
  },
  async create(input: JobInput) {
    const { data } = await api.post<{ job: Job }>('/jobs', input);
    return data.job;
  },
  async update(id: string, input: JobInput) {
    const { data } = await api.put<{ job: Job }>(`/jobs/${id}`, input);
    return data.job;
  },
  async setActive(id: string, isActive: boolean) {
    const { data } = await api.patch<{ job: Job }>(`/jobs/${id}/status`, { isActive });
    return data.job;
  },
  async remove(id: string) {
    await api.delete(`/jobs/${id}`);
  },
  async applicants(id: string, params: Params = {}) {
    const { data } = await api.get<Paginated<Application>>(`/jobs/${id}/applications`, { params: clean(params) });
    return data;
  },
  async stats() {
    const { data } = await api.get<PublicStats>('/stats');
    return data;
  },
};

// ---------- Applications ----------
export const applicationService = {
  async apply(input: { jobId: string; coverLetter: string; resume?: File | null; useProfileResume?: boolean }) {
    const form = new FormData();
    form.append('jobId', input.jobId);
    form.append('coverLetter', input.coverLetter);
    if (input.resume) form.append('resume', input.resume);
    else if (input.useProfileResume) form.append('useProfileResume', 'true');
    const { data } = await api.post<{ application: Application; message: string }>('/applications', form);
    return data;
  },
  async mine(params: Params = {}) {
    const { data } = await api.get<Paginated<Application>>('/applications/my', { params: clean(params) });
    return data;
  },
  async forRecruiter(params: Params = {}) {
    const { data } = await api.get<Paginated<Application>>('/applications/recruiter', { params: clean(params) });
    return data;
  },
  async get(id: string) {
    const { data } = await api.get<{ application: Application }>(`/applications/${id}`);
    return data.application;
  },
  async updateStatus(id: string, status: ApplicationStatus) {
    const { data } = await api.patch<{ application: Application }>(`/applications/${id}/status`, { status });
    return data.application;
  },
  /** Downloads/opens a resume. Handles both streamed (local) and signed-URL (Cloudinary) delivery. */
  async downloadResume(id: string, fallbackName = 'resume') {
    await fetchAndSave(`/applications/${id}/resume`, fallbackName);
  },
};

async function fetchAndSave(path: string, fallbackName: string) {
  const res = await api.get<Blob>(path, { responseType: 'blob' });
  const type = String(res.headers['content-type'] ?? '');
  if (type.includes('application/json')) {
    const payload = JSON.parse(await res.data.text()) as { url: string };
    // Popup blockers may block window.open after an async call; fall back to same-tab navigation.
    const w = window.open(payload.url, '_blank', 'noopener,noreferrer');
    if (!w) window.location.assign(payload.url);
    return;
  }
  const disposition = String(res.headers['content-disposition'] ?? '');
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = match?.[1] ?? fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------- Users / profile ----------
export interface ProfileInput {
  name?: string;
  phone?: string;
  location?: string;
  headline?: string;
  summary?: string;
  skills?: string[];
  education?: User['education'];
  experience?: User['experience'];
}

export const userService = {
  async profile() {
    const { data } = await api.get<{ user: User }>('/users/profile');
    return data.user;
  },
  async update(input: ProfileInput) {
    const { data } = await api.put<{ user: User }>('/users/profile', input);
    return data.user;
  },
  async uploadResume(file: File) {
    const form = new FormData();
    form.append('resume', file);
    const { data } = await api.post<{ user: User }>('/users/profile/resume', form);
    return data.user;
  },
  async uploadPhoto(file: File) {
    const form = new FormData();
    form.append('image', file);
    const { data } = await api.post<{ user: User }>('/users/profile/photo', form);
    return data.user;
  },
  async downloadOwnResume(name = 'resume') {
    await fetchAndSave('/users/profile/resume', name);
  },
};

// ---------- Saved jobs ----------
export interface SavedJobItem {
  id: string;
  savedAt: string;
  job: Job;
}

export const savedJobService = {
  async list(params: Params = {}) {
    const { data } = await api.get<Paginated<SavedJobItem>>('/saved-jobs', { params: clean(params) });
    return data;
  },
  async save(jobId: string) {
    await api.post(`/saved-jobs/${jobId}`);
  },
  async remove(jobId: string) {
    await api.delete(`/saved-jobs/${jobId}`);
  },
};

// ---------- Companies ----------
export interface CompanyInput {
  name: string;
  description?: string;
  website?: string;
  industry?: string;
  location?: string;
  size?: string;
}

export const companyService = {
  async list(params: Params = {}) {
    const { data } = await api.get<Paginated<Company>>('/companies', { params: clean(params) });
    return data;
  },
  async get(id: string) {
    const { data } = await api.get<{ company: Company; jobs: Job[] }>(`/companies/${id}`);
    return data;
  },
  async mine() {
    const { data } = await api.get<{ company: Company }>('/companies/me');
    return data.company;
  },
  async updateMine(input: CompanyInput) {
    const { data } = await api.put<{ company: Company }>('/companies/me', input);
    return data.company;
  },
  async uploadLogo(file: File) {
    const form = new FormData();
    form.append('image', file);
    const { data } = await api.post<{ company: Company }>('/companies/me/logo', form);
    return data.company;
  },
};

// ---------- Dashboards ----------
export const dashboardService = {
  async seeker() {
    const { data } = await api.get<SeekerDashboard>('/dashboard/seeker');
    return data;
  },
  async recruiter() {
    const { data } = await api.get<RecruiterDashboard>('/dashboard/recruiter');
    return data;
  },
  async admin() {
    const { data } = await api.get<AdminDashboard>('/admin/dashboard');
    return data;
  },
};

// ---------- Admin ----------
export const adminService = {
  async users(params: Params = {}) {
    const { data } = await api.get<Paginated<User>>('/admin/users', { params: clean(params) });
    return data;
  },
  async setUserActive(id: string, isActive: boolean) {
    const { data } = await api.patch<{ user: User }>(`/admin/users/${id}/status`, { isActive });
    return data.user;
  },
  async jobs(params: Params = {}) {
    const { data } = await api.get<Paginated<Job>>('/admin/jobs', { params: clean(params) });
    return data;
  },
  async setApproval(id: string, approvalStatus: ApprovalStatus, adminNote?: string) {
    const { data } = await api.patch<{ job: Job }>(`/admin/jobs/${id}/approval`, { approvalStatus, adminNote });
    return data.job;
  },
  async removeJob(id: string) {
    await api.delete(`/admin/jobs/${id}`);
  },
  async applications(params: Params = {}) {
    const { data } = await api.get<Paginated<Application>>('/admin/applications', { params: clean(params) });
    return data;
  },
  async messages(params: Params = {}) {
    const { data } = await api.get<Paginated<ContactMessage>>('/admin/messages', { params: clean(params) });
    return data;
  },
  async markMessageRead(id: string) {
    await api.patch(`/admin/messages/${id}/read`);
  },
};

// ---------- Contact ----------
export const contactService = {
  async send(input: { name: string; email: string; subject: string; message: string }) {
    const { data } = await api.post<{ message: string }>('/contact', input);
    return data.message;
  },
};
