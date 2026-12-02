import type { Request, Response } from 'express';
import { SavedJob } from '../models/SavedJob';
import { Job } from '../models/Job';
import { AppError } from '../utils/AppError';
import { assertObjectId, pageMeta, pagination } from '../utils/helpers';
import { serializeJob } from '../utils/serialize';
import { paginationQuery } from '../validators';

export async function saveJob(req: Request, res: Response) {
  const jobId = assertObjectId(req.params.jobId, 'job id');
  const job = await Job.findById(jobId);
  if (!job || !job.isActive || job.approvalStatus !== 'approved') {
    throw AppError.notFound('Job not found');
  }
  const result = await SavedJob.updateOne(
    { user: req.user!.id, job: jobId },
    { $setOnInsert: { user: req.user!.id, job: jobId } },
    { upsert: true },
  );
  res
    .status(result.upsertedCount ? 201 : 200)
    .json({ success: true, message: result.upsertedCount ? 'Job saved' : 'Job already saved' });
}

export async function unsaveJob(req: Request, res: Response) {
  const jobId = assertObjectId(req.params.jobId, 'job id');
  const result = await SavedJob.deleteOne({ user: req.user!.id, job: jobId });
  if (!result.deletedCount) throw AppError.notFound('This job is not in your saved list');
  res.json({ success: true, message: 'Removed from saved jobs' });
}

export async function listSaved(req: Request, res: Response) {
  const q = paginationQuery.parse(req.query);
  const { skip, limit } = pagination(q.page, q.limit);
  const filter = { user: req.user!.id };
  const [saved, total] = await Promise.all([
    SavedJob.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({ path: 'job', populate: { path: 'company' } }),
    SavedJob.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: saved
      .filter((s) => s.job)
      .map((s) => ({ id: String(s._id), savedAt: s.createdAt, job: serializeJob(s.job) })),
    pagination: pageMeta(total, q.page, q.limit),
  });
}
