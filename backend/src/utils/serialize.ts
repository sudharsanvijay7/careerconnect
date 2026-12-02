import { publicImageUrl } from '../services/storage';

/* eslint-disable @typescript-eslint/no-explicit-any */

export function serializeFileMeta(f: any) {
  if (!f || !f.publicId) return null;
  return { originalName: f.originalName, mimeType: f.mimeType, size: f.size };
}

export function serializeCompany(c: any) {
  if (!c) return null;
  const o = typeof c.toObject === 'function' ? c.toObject() : c;
  return {
    id: String(o._id),
    name: o.name,
    logo: publicImageUrl(o.logo ?? {}),
    description: o.description ?? '',
    website: o.website ?? '',
    industry: o.industry ?? '',
    location: o.location ?? '',
    size: o.size ?? '',
    createdAt: o.createdAt,
  };
}

/** Public-safe user shape. Never includes password or direct resume URLs. */
export function serializeUser(u: any) {
  const o = typeof u.toObject === 'function' ? u.toObject() : u;
  return {
    id: String(o._id),
    name: o.name,
    email: o.email,
    role: o.role,
    isActive: o.isActive,
    phone: o.phone ?? '',
    location: o.location ?? '',
    headline: o.headline ?? '',
    summary: o.summary ?? '',
    skills: o.skills ?? [],
    education: (o.education ?? []).map((e: any) => ({ ...e, id: String(e._id), _id: undefined })),
    experience: (o.experience ?? []).map((e: any) => ({ ...e, id: String(e._id), _id: undefined })),
    photo: publicImageUrl(o.photo ?? {}),
    resume: serializeFileMeta(o.resume),
    company:
      o.company && typeof o.company === 'object' && o.company.name
        ? serializeCompany(o.company)
        : o.company
          ? String(o.company)
          : null,
    lastLoginAt: o.lastLoginAt,
    createdAt: o.createdAt,
  };
}

/** Candidate info that a recruiter is allowed to see for an application. */
export function serializeCandidate(u: any) {
  const full = serializeUser(u);
  return {
    id: full.id,
    name: full.name,
    email: full.email,
    phone: full.phone,
    location: full.location,
    headline: full.headline,
    summary: full.summary,
    skills: full.skills,
    education: full.education,
    experience: full.experience,
    photo: full.photo,
  };
}

export function serializeJob(j: any, extra: Record<string, unknown> = {}) {
  const o = typeof j.toObject === 'function' ? j.toObject() : j;
  const company =
    o.company && typeof o.company === 'object' && o.company.name
      ? serializeCompany(o.company)
      : o.company
        ? { id: String(o.company) }
        : null;
  return {
    id: String(o._id),
    title: o.title,
    company,
    postedBy:
      o.postedBy && typeof o.postedBy === 'object' && o.postedBy.name
        ? { id: String(o.postedBy._id), name: o.postedBy.name, email: o.postedBy.email }
        : String(o.postedBy),
    description: o.description,
    responsibilities: o.responsibilities ?? [],
    requirements: o.requirements ?? [],
    skills: o.skills ?? [],
    benefits: o.benefits ?? [],
    category: o.category,
    location: o.location,
    employmentType: o.employmentType,
    experienceLevel: o.experienceLevel,
    salaryMin: o.salaryMin ?? 0,
    salaryMax: o.salaryMax ?? 0,
    currency: o.currency ?? 'USD',
    deadline: o.deadline ?? null,
    isActive: o.isActive,
    approvalStatus: o.approvalStatus,
    adminNote: o.adminNote ?? '',
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    ...extra,
  };
}

export function serializeApplication(a: any) {
  const o = typeof a.toObject === 'function' ? a.toObject() : a;
  const isObj = (v: any) => v && typeof v === 'object' && v.title !== undefined;
  return {
    id: String(o._id),
    job: isObj(o.job) ? serializeJob(o.job) : String(o.job?._id ?? o.job),
    applicant:
      o.applicant && typeof o.applicant === 'object' && o.applicant.name
        ? serializeCandidate(o.applicant)
        : String(o.applicant),
    coverLetter: o.coverLetter ?? '',
    resume: serializeFileMeta(o.resume),
    status: o.status,
    statusHistory: o.statusHistory ?? [],
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}
