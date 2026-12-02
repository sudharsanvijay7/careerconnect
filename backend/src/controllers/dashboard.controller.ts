import type { Request, Response } from 'express';
import { Application } from '../models/Application';
import { Job } from '../models/Job';
import { SavedJob } from '../models/SavedJob';
import { User } from '../models/User';
import { Company } from '../models/Company';
import { ContactMessage } from '../models/ContactMessage';
import { AppError } from '../utils/AppError';
import { serializeApplication, serializeJob, serializeUser } from '../utils/serialize';
import { publicJobFilter } from './job.controller';
import { APPLICATION_STATUSES } from '../types';
import mongoose from 'mongoose';

function statusCounts(rows: { _id: string; count: number }[]) {
  const out: Record<string, number> = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, 0]));
  for (const r of rows) out[r._id] = r.count;
  return out;
}

export function profileCompletion(u: {
  name?: string;
  phone?: string | null;
  location?: string | null;
  headline?: string | null;
  summary?: string | null;
  skills?: unknown[];
  education?: unknown[];
  experience?: unknown[];
  photo?: { publicId?: string | null } | null;
  resume?: { publicId?: string | null } | null;
}) {
  const checks: [string, boolean][] = [
    ['Name', Boolean(u.name)],
    ['Phone', Boolean(u.phone)],
    ['Location', Boolean(u.location)],
    ['Headline', Boolean(u.headline)],
    ['Professional summary', Boolean(u.summary)],
    ['Skills', (u.skills?.length ?? 0) > 0],
    ['Education', (u.education?.length ?? 0) > 0],
    ['Experience', (u.experience?.length ?? 0) > 0],
    ['Profile photo', Boolean(u.photo?.publicId)],
    ['Resume', Boolean(u.resume?.publicId)],
  ];
  const done = checks.filter(([, ok]) => ok).length;
  return {
    percentage: Math.round((done / checks.length) * 100),
    missing: checks.filter(([, ok]) => !ok).map(([label]) => label),
  };
}

export async function seekerDashboard(req: Request, res: Response) {
  const userId = req.user!.id;
  const user = await User.findById(userId);
  if (!user) throw AppError.unauthorized();

  const [total, byStatus, recent, savedCount, applied] = await Promise.all([
    Application.countDocuments({ applicant: userId }),
    Application.aggregate([
      { $match: { applicant: new mongoose.Types.ObjectId(userId) } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.find({ applicant: userId })
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate({ path: 'job', populate: { path: 'company' } }),
    SavedJob.countDocuments({ user: userId }),
    Application.find({ applicant: userId }).select('job'),
  ]);

  const appliedIds = applied.map((a) => a.job);
  const skillRx = (user.skills ?? []).map(
    (s) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
  );
  const base = { ...publicJobFilter(), _id: { $nin: appliedIds } };
  let recommended = skillRx.length
    ? await Job.find({ ...base, skills: { $in: skillRx } })
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('company')
    : [];
  if (recommended.length < 6) {
    const have = recommended.map((j) => j._id);
    const more = await Job.find({ ...base, _id: { $nin: [...appliedIds, ...have] } })
      .sort({ createdAt: -1 })
      .limit(6 - recommended.length)
      .populate('company');
    recommended = [...recommended, ...more];
  }

  res.json({
    success: true,
    stats: { totalApplications: total, savedJobs: savedCount, byStatus: statusCounts(byStatus) },
    profileCompletion: profileCompletion(user),
    recentApplications: recent.map(serializeApplication),
    recommendedJobs: recommended.map((j) => serializeJob(j)),
  });
}

export async function recruiterDashboard(req: Request, res: Response) {
  const userId = req.user!.id;
  const oid = new mongoose.Types.ObjectId(userId);
  const [totalJobs, activeJobs, pendingApproval, totalApplicants, byStatus, recent, topJobs] =
    await Promise.all([
      Job.countDocuments({ postedBy: userId }),
      Job.countDocuments({ postedBy: userId, isActive: true, approvalStatus: 'approved' }),
      Job.countDocuments({ postedBy: userId, approvalStatus: { $ne: 'approved' } }),
      Application.countDocuments({ recruiter: userId }),
      Application.aggregate([
        { $match: { recruiter: oid } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Application.find({ recruiter: userId })
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('applicant')
        .populate({ path: 'job', populate: { path: 'company' } }),
      Application.aggregate([
        { $match: { recruiter: oid } },
        { $group: { _id: '$job', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
    ]);
  const counts = statusCounts(byStatus);
  const jobs = await Job.find({ _id: { $in: topJobs.map((t) => t._id) } }).select('title');
  const titleMap = new Map(jobs.map((j) => [String(j._id), j.title]));

  res.json({
    success: true,
    stats: {
      totalJobs,
      activeJobs,
      pendingApproval,
      totalApplicants,
      pendingApplications: counts['Applied'] + counts['Under Review'],
      byStatus: counts,
    },
    topJobs: topJobs.map((t) => ({
      id: String(t._id),
      title: titleMap.get(String(t._id)) ?? 'Removed job',
      applicants: t.count,
    })),
    recentApplications: recent.map(serializeApplication),
  });
}

export async function adminDashboard(_req: Request, res: Response) {
  const [
    users,
    seekers,
    recruiters,
    admins,
    inactiveUsers,
    jobs,
    activeJobs,
    pendingJobs,
    companies,
    applications,
    byStatus,
    byCategory,
    recentUsers,
    recentJobs,
    unreadMessages,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'jobseeker' }),
    User.countDocuments({ role: 'recruiter' }),
    User.countDocuments({ role: 'admin' }),
    User.countDocuments({ isActive: false }),
    Job.countDocuments(),
    Job.countDocuments(publicJobFilter()),
    Job.countDocuments({ approvalStatus: 'pending' }),
    Company.countDocuments(),
    Application.countDocuments(),
    Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Job.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    User.find().sort({ createdAt: -1 }).limit(5),
    Job.find().sort({ createdAt: -1 }).limit(5).populate('company'),
    ContactMessage.countDocuments({ isRead: false }),
  ]);

  res.json({
    success: true,
    stats: {
      totalUsers: users,
      totalJobSeekers: seekers,
      totalRecruiters: recruiters,
      totalAdmins: admins,
      inactiveUsers,
      totalJobs: jobs,
      activeJobs,
      pendingJobs,
      totalCompanies: companies,
      totalApplications: applications,
      unreadMessages,
    },
    applicationsByStatus: statusCounts(byStatus),
    jobsByCategory: byCategory.map((c) => ({ name: c._id as string, count: c.count as number })),
    recentUsers: recentUsers.map(serializeUser),
    recentJobs: recentJobs.map((j) => serializeJob(j)),
  });
}
