import type { Request, Response } from 'express';
import { Application } from '../models/Application';
import { Job } from '../models/Job';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { assertObjectId, escapeRegex, pageMeta, pagination } from '../utils/helpers';
import { serializeApplication } from '../utils/serialize';
import { saveFile } from '../services/storage';
import { sendResume } from '../services/resumeDelivery';
import { deleteResumeIfUnreferenced } from '../services/fileCleanup';
import { applicationsQuery } from '../validators';

const populateFull = [{ path: 'applicant' }, { path: 'job', populate: { path: 'company' } }];

export async function apply(req: Request, res: Response) {
  const { jobId, coverLetter, useProfileResume } = req.body;
  assertObjectId(jobId, 'job id');
  const userId = req.user!.id;

  const job = await Job.findById(jobId);
  if (!job || !job.isActive || job.approvalStatus !== 'approved') {
    throw AppError.notFound('This job is not available');
  }
  if (job.deadline && job.deadline.getTime() < Date.now()) {
    throw AppError.badRequest('The application deadline for this job has passed');
  }
  if (await Application.exists({ job: jobId, applicant: userId })) {
    throw AppError.conflict('You have already applied to this job');
  }

  const user = await User.findById(userId);
  if (!user) throw AppError.unauthorized();

  let resume;
  let uploaded = false;
  if (req.file) {
    resume = await saveFile(req.file, 'resume');
    uploaded = true;
  } else if (useProfileResume || user.resume?.publicId) {
    if (!user.resume?.publicId)
      throw AppError.badRequest('You have no resume saved on your profile');
    const r = user.resume;
    resume = {
      url: r.url,
      publicId: r.publicId,
      originalName: r.originalName,
      mimeType: r.mimeType,
      size: r.size,
      storage: r.storage,
    };
  } else {
    throw AppError.badRequest('Please upload a resume to apply');
  }

  try {
    const application = await Application.create({
      job: job._id,
      applicant: user._id,
      recruiter: job.postedBy,
      coverLetter,
      resume,
      status: 'Applied',
      statusHistory: [{ status: 'Applied', changedAt: new Date() }],
    });
    await application.populate(populateFull);
    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      application: serializeApplication(application),
    });
  } catch (err) {
    if (uploaded) await deleteResumeIfUnreferenced(resume);
    // Unique index protects against two simultaneous submissions
    if ((err as { code?: number }).code === 11000) {
      throw AppError.conflict('You have already applied to this job');
    }
    throw err;
  }
}

export async function myApplications(req: Request, res: Response) {
  const q = applicationsQuery.parse(req.query);
  const filter: Record<string, unknown> = { applicant: req.user!.id };
  if (q.status) filter.status = q.status;
  const { skip, limit } = pagination(q.page, q.limit);
  const [apps, total] = await Promise.all([
    Application.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({ path: 'job', populate: { path: 'company' } }),
    Application.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: apps.map(serializeApplication),
    pagination: pageMeta(total, q.page, q.limit),
  });
}

/** Recruiter: every application across all of their jobs */
export async function recruiterApplications(req: Request, res: Response) {
  const q = applicationsQuery.parse(req.query);
  const filter: Record<string, unknown> = { recruiter: req.user!.id };
  if (q.status) filter.status = q.status;
  if (q.jobId) filter.job = assertObjectId(q.jobId, 'job id');
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i');
    const users = await User.find({ role: 'jobseeker', $or: [{ name: rx }, { email: rx }] }).select(
      '_id',
    );
    filter.applicant = { $in: users.map((u) => u._id) };
  }
  const { skip, limit } = pagination(q.page, q.limit);
  const [apps, total] = await Promise.all([
    Application.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate(populateFull),
    Application.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: apps.map(serializeApplication),
    pagination: pageMeta(total, q.page, q.limit),
  });
}

async function loadAuthorized(req: Request) {
  const id = assertObjectId(req.params.id, 'application id');
  const app = await Application.findById(id).populate(populateFull);
  if (!app) throw AppError.notFound('Application not found');
  const u = req.user!;
  const applicantId = String((app.applicant as unknown as { _id: unknown })._id);
  const allowed =
    u.role === 'admin' ||
    (u.role === 'recruiter' && String(app.recruiter) === u.id) ||
    (u.role === 'jobseeker' && applicantId === u.id);
  // Respond 404 (not 403) so IDs of other users' applications cannot be probed
  if (!allowed) throw AppError.notFound('Application not found');
  return app;
}

export async function getApplication(req: Request, res: Response) {
  const app = await loadAuthorized(req);
  res.json({ success: true, application: serializeApplication(app) });
}

export async function downloadResume(req: Request, res: Response) {
  const app = await loadAuthorized(req);
  await sendResume(res, app.resume ?? {});
}

export async function updateStatus(req: Request, res: Response) {
  const id = assertObjectId(req.params.id, 'application id');
  const app = await Application.findById(id);
  if (!app) throw AppError.notFound('Application not found');
  if (String(app.recruiter) !== req.user!.id) {
    throw AppError.forbidden('You can only update applications for your own jobs');
  }
  app.status = req.body.status;
  app.statusHistory.push({ status: req.body.status, changedAt: new Date() });
  await app.save();
  await app.populate(populateFull);
  res.json({ success: true, application: serializeApplication(app) });
}
