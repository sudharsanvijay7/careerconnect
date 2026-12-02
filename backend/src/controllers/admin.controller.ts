import type { Request, Response } from 'express';
import { Application } from '../models/Application';
import { ContactMessage } from '../models/ContactMessage';
import { Job } from '../models/Job';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { assertObjectId, escapeRegex, pageMeta, pagination } from '../utils/helpers';
import { serializeApplication, serializeJob, serializeUser } from '../utils/serialize';
import { adminJobsQuery, adminUsersQuery, applicationsQuery, paginationQuery } from '../validators';
import { removeJobCascade } from './job.controller';
import { Company } from '../models/Company';

export async function listUsers(req: Request, res: Response) {
  const q = adminUsersQuery.parse(req.query);
  const filter: Record<string, unknown> = {};
  if (q.role) filter.role = q.role;
  if (q.status) filter.isActive = q.status === 'active';
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const { skip, limit } = pagination(q.page, q.limit);
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('company'),
    User.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: users.map(serializeUser),
    pagination: pageMeta(total, q.page, q.limit),
  });
}

export async function setUserStatus(req: Request, res: Response) {
  const id = assertObjectId(req.params.id, 'user id');
  if (id === req.user!.id)
    throw AppError.badRequest('You cannot change the status of your own account');
  const user = await User.findById(id);
  if (!user) throw AppError.notFound('User not found');
  if (user.role === 'admin')
    throw AppError.forbidden('Administrator accounts cannot be deactivated here');
  user.isActive = req.body.isActive;
  await user.save();
  // Deactivating a recruiter also hides their listings from the public
  if (user.role === 'recruiter' && !user.isActive) {
    await Job.updateMany({ postedBy: user._id }, { isActive: false });
  }
  res.json({ success: true, user: serializeUser(user) });
}

export async function listJobs(req: Request, res: Response) {
  const q = adminJobsQuery.parse(req.query);
  const filter: Record<string, unknown> = {};
  if (q.approvalStatus) filter.approvalStatus = q.approvalStatus;
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i');
    const companies = await Company.find({ name: rx }).select('_id');
    filter.$or = [{ title: rx }, { company: { $in: companies.map((c) => c._id) } }];
  }
  const { skip, limit } = pagination(q.page, q.limit);
  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('company')
      .populate('postedBy', 'name email'),
    Job.countDocuments(filter),
  ]);
  const counts = await Application.aggregate([
    { $match: { job: { $in: jobs.map((j) => j._id) } } },
    { $group: { _id: '$job', count: { $sum: 1 } } },
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.count as number]));
  res.json({
    success: true,
    data: jobs.map((j) => serializeJob(j, { applicationsCount: map.get(String(j._id)) ?? 0 })),
    pagination: pageMeta(total, q.page, q.limit),
  });
}

export async function setApproval(req: Request, res: Response) {
  const id = assertObjectId(req.params.id, 'job id');
  const job = await Job.findById(id);
  if (!job) throw AppError.notFound('Job not found');
  job.approvalStatus = req.body.approvalStatus;
  job.adminNote = req.body.adminNote ?? '';
  await job.save();
  await job.populate('company');
  res.json({ success: true, job: serializeJob(job) });
}

export async function removeJob(req: Request, res: Response) {
  const id = assertObjectId(req.params.id, 'job id');
  if (!(await Job.exists({ _id: id }))) throw AppError.notFound('Job not found');
  await removeJobCascade(id);
  res.json({ success: true, message: 'Job removed' });
}

export async function listApplications(req: Request, res: Response) {
  const q = applicationsQuery.parse(req.query);
  const filter: Record<string, unknown> = {};
  if (q.status) filter.status = q.status;
  if (q.jobId) filter.job = assertObjectId(q.jobId, 'job id');
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i');
    const [users, jobs] = await Promise.all([
      User.find({ $or: [{ name: rx }, { email: rx }] }).select('_id'),
      Job.find({ title: rx }).select('_id'),
    ]);
    filter.$or = [
      { applicant: { $in: users.map((u) => u._id) } },
      { job: { $in: jobs.map((j) => j._id) } },
    ];
  }
  const { skip, limit } = pagination(q.page, q.limit);
  const [apps, total] = await Promise.all([
    Application.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('applicant')
      .populate({ path: 'job', populate: { path: 'company' } }),
    Application.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: apps.map(serializeApplication),
    pagination: pageMeta(total, q.page, q.limit),
  });
}

export async function listMessages(req: Request, res: Response) {
  const q = paginationQuery.parse(req.query);
  const { skip, limit } = pagination(q.page, q.limit);
  const [messages, total] = await Promise.all([
    ContactMessage.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
    ContactMessage.countDocuments(),
  ]);
  res.json({
    success: true,
    data: messages.map((m) => ({
      id: String(m._id),
      name: m.name,
      email: m.email,
      subject: m.subject,
      message: m.message,
      isRead: m.isRead,
      createdAt: m.createdAt,
    })),
    pagination: pageMeta(total, q.page, q.limit),
  });
}

export async function markMessageRead(req: Request, res: Response) {
  const id = assertObjectId(req.params.id, 'message id');
  const msg = await ContactMessage.findByIdAndUpdate(id, { isRead: true }, { new: true });
  if (!msg) throw AppError.notFound('Message not found');
  res.json({ success: true });
}
