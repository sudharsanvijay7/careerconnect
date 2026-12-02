import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Job } from '../models/Job';
import { Company } from '../models/Company';
import { Application } from '../models/Application';
import { SavedJob } from '../models/SavedJob';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { assertObjectId, escapeRegex, pageMeta, pagination } from '../utils/helpers';
import { serializeApplication, serializeJob } from '../utils/serialize';
import { applicationsQuery, jobQuerySchema, paginationQuery } from '../validators';
import { deleteResumeIfUnreferenced } from '../services/fileCleanup';
import { JOB_CATEGORIES } from '../types';

const notExpired = () => [
  { deadline: null },
  { deadline: { $exists: false } },
  { deadline: { $gte: new Date() } },
];

export function publicJobFilter(): Record<string, unknown> {
  return { isActive: true, approvalStatus: 'approved', $or: notExpired() };
}

export async function listJobs(req: Request, res: Response) {
  const q = jobQuerySchema.parse(req.query);
  const and: Record<string, unknown>[] = [publicJobFilter()];

  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i');
    const companies = await Company.find({ name: rx }).select('_id').limit(100);
    and.push({
      $or: [
        { title: rx },
        { skills: rx },
        { category: rx },
        { location: rx },
        { company: { $in: companies.map((c) => c._id) } },
      ],
    });
  }
  if (q.location) and.push({ location: new RegExp(escapeRegex(q.location), 'i') });
  if (q.category) and.push({ category: q.category });
  if (q.employmentType) and.push({ employmentType: q.employmentType });
  if (q.experienceLevel) and.push({ experienceLevel: q.experienceLevel });
  if (q.company) {
    and.push({ company: new mongoose.Types.ObjectId(assertObjectId(q.company, 'company id')) });
  }
  if (q.minSalary !== undefined) and.push({ salaryMax: { $gte: q.minSalary } });
  if (q.maxSalary !== undefined) and.push({ salaryMin: { $lte: q.maxSalary } });

  const filter = { $and: and };
  const { skip, limit } = pagination(q.page, q.limit);

  let jobs;
  if (q.sort === 'relevance' && q.q) {
    // Rank in application code over a light projection: portable across MongoDB-compatible servers
    const needle = q.q.toLowerCase();
    const candidates = await Job.find(filter)
      .select('title skills category createdAt')
      .sort({ createdAt: -1 })
      .limit(2000)
      .lean();
    const score = (j: (typeof candidates)[number]) =>
      (j.title.toLowerCase().includes(needle) ? 5 : 0) +
      (j.skills.some((s) => s.toLowerCase().includes(needle)) ? 3 : 0) +
      (j.category.toLowerCase().includes(needle) ? 2 : 0);
    const ranked = candidates
      .map((j) => ({ id: j._id, score: score(j) }))
      .sort((a, b) => b.score - a.score) // stable: ties keep newest-first order
      .slice(skip, skip + limit);
    const docs = await Job.find({ _id: { $in: ranked.map((r) => r.id) } }).populate('company');
    const byId = new Map(docs.map((d) => [String(d._id), d]));
    jobs = ranked
      .map((r) => byId.get(String(r.id)))
      .filter((d): d is NonNullable<typeof d> => Boolean(d));
  } else {
    const sort: Record<string, 1 | -1> =
      q.sort === 'salary' ? { salaryMax: -1, createdAt: -1 } : { createdAt: -1 };
    jobs = await Job.find(filter).sort(sort).skip(skip).limit(limit).populate('company');
  }
  const total = await Job.countDocuments(filter);

  res.json({
    success: true,
    data: jobs.map((j) => serializeJob(j)),
    pagination: pageMeta(total, q.page, q.limit),
  });
}

export async function getJob(req: Request, res: Response) {
  const id = assertObjectId(req.params.id, 'job id');
  const job = await Job.findById(id).populate('company').populate('postedBy', 'name email');
  if (!job) throw AppError.notFound('Job not found');

  const user = req.user;
  const isOwner =
    user?.role === 'recruiter' && String((job.postedBy as { _id: unknown })._id) === user.id;
  const isAdmin = user?.role === 'admin';
  const isPublic =
    job.isActive &&
    job.approvalStatus === 'approved' &&
    (!job.deadline || job.deadline.getTime() >= Date.now());
  if (!isPublic && !isOwner && !isAdmin) throw AppError.notFound('Job not found');

  const extra: Record<string, unknown> = { isPublic };
  if (user?.role === 'jobseeker') {
    const [applied, saved] = await Promise.all([
      Application.exists({ job: id, applicant: user.id }),
      SavedJob.exists({ job: id, user: user.id }),
    ]);
    extra.hasApplied = Boolean(applied);
    extra.isSaved = Boolean(saved);
  }
  if (isOwner || isAdmin) extra.applicationsCount = await Application.countDocuments({ job: id });

  res.json({ success: true, job: serializeJob(job, extra) });
}

export async function similarJobs(req: Request, res: Response) {
  const id = assertObjectId(req.params.id, 'job id');
  const job = await Job.findById(id);
  if (!job) throw AppError.notFound('Job not found');
  const similar = await Job.find({
    ...publicJobFilter(),
    _id: { $ne: job._id },
    $and: [{ $or: [{ category: job.category }, { skills: { $in: job.skills } }] }],
  })
    .sort({ createdAt: -1 })
    .limit(4)
    .populate('company');
  res.json({ success: true, data: similar.map((j) => serializeJob(j)) });
}

export async function createJob(req: Request, res: Response) {
  const user = await User.findById(req.user!.id);
  if (!user?.company) {
    throw AppError.badRequest('Create your company profile before posting a job');
  }
  const job = await Job.create({ ...req.body, company: user.company, postedBy: user._id });
  await job.populate('company');
  res.status(201).json({ success: true, job: serializeJob(job) });
}

async function ownedJob(req: Request) {
  const id = assertObjectId(req.params.id, 'job id');
  const job = await Job.findById(id);
  if (!job) throw AppError.notFound('Job not found');
  if (String(job.postedBy) !== req.user!.id) {
    throw AppError.forbidden('You can only manage your own job listings');
  }
  return job;
}

export async function updateJob(req: Request, res: Response) {
  const job = await ownedJob(req);
  job.set(req.body);
  if (req.body.deadline === undefined) job.set('deadline', undefined);
  // Editing a previously rejected listing sends it back for review
  if (job.approvalStatus === 'rejected') job.approvalStatus = 'pending';
  await job.save();
  await job.populate('company');
  res.json({ success: true, job: serializeJob(job) });
}

export async function setJobActive(req: Request, res: Response) {
  const job = await ownedJob(req);
  job.isActive = req.body.isActive;
  await job.save();
  await job.populate('company');
  res.json({ success: true, job: serializeJob(job) });
}

export async function removeJobCascade(jobId: string) {
  const apps = await Application.find({ job: jobId }).select('resume');
  await Promise.all([
    Application.deleteMany({ job: jobId }),
    SavedJob.deleteMany({ job: jobId }),
    Job.deleteOne({ _id: jobId }),
  ]);
  for (const a of apps) await deleteResumeIfUnreferenced(a.resume);
}

export async function deleteJob(req: Request, res: Response) {
  const job = await ownedJob(req);
  await removeJobCascade(String(job._id));
  res.json({ success: true, message: 'Job deleted' });
}

/** Recruiter: own jobs with applicant counts */
export async function myJobs(req: Request, res: Response) {
  const q = paginationQuery.parse(req.query);
  const filter: Record<string, unknown> = { postedBy: req.user!.id };
  if (q.q) filter.title = new RegExp(escapeRegex(q.q), 'i');
  const { skip, limit } = pagination(q.page, q.limit);
  const [jobs, total] = await Promise.all([
    Job.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('company'),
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

export async function jobApplications(req: Request, res: Response) {
  const id = assertObjectId(req.params.id, 'job id');
  const job = await Job.findById(id);
  if (!job) throw AppError.notFound('Job not found');
  if (req.user!.role !== 'admin' && String(job.postedBy) !== req.user!.id) {
    throw AppError.forbidden('You can only view applicants for your own jobs');
  }
  const q = applicationsQuery.parse(req.query);
  const filter: Record<string, unknown> = { job: id };
  if (q.status) filter.status = q.status;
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

export async function publicStats(_req: Request, res: Response) {
  const filter = publicJobFilter();
  const [jobs, companies, seekers, applications, byCategory] = await Promise.all([
    Job.countDocuments(filter),
    Company.countDocuments(),
    User.countDocuments({ role: 'jobseeker', isActive: true }),
    Application.countDocuments(),
    Job.aggregate([{ $match: filter }, { $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);
  const map = new Map(byCategory.map((c) => [c._id as string, c.count as number]));
  res.json({
    success: true,
    stats: { jobs, companies, jobSeekers: seekers, applications },
    categories: JOB_CATEGORIES.map((name) => ({ name, count: map.get(name) ?? 0 })),
  });
}
