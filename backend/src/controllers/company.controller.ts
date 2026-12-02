import type { Request, Response } from 'express';
import { Company } from '../models/Company';
import { Job } from '../models/Job';
import { AppError } from '../utils/AppError';
import { assertObjectId, escapeRegex, pageMeta, pagination } from '../utils/helpers';
import { deleteFile, saveFile } from '../services/storage';
import { serializeCompany, serializeJob } from '../utils/serialize';
import { paginationQuery } from '../validators';
import { publicJobFilter } from './job.controller';

export async function listCompanies(req: Request, res: Response) {
  const q = paginationQuery.parse(req.query);
  const filter: Record<string, unknown> = {};
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i');
    filter.$or = [{ name: rx }, { industry: rx }, { location: rx }];
  }
  const { skip, limit } = pagination(q.page, q.limit);
  const [companies, total] = await Promise.all([
    Company.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    Company.countDocuments(filter),
  ]);

  const counts = await Job.aggregate([
    { $match: { ...publicJobFilter(), company: { $in: companies.map((c) => c._id) } } },
    { $group: { _id: '$company', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count as number]));

  res.json({
    success: true,
    data: companies.map((c) => ({
      ...serializeCompany(c),
      openJobs: countMap.get(String(c._id)) ?? 0,
    })),
    pagination: pageMeta(total, q.page, q.limit),
  });
}

export async function getCompany(req: Request, res: Response) {
  const id = assertObjectId(req.params.id, 'company id');
  const company = await Company.findById(id);
  if (!company) throw AppError.notFound('Company not found');
  const jobs = await Job.find({ company: id, ...publicJobFilter() })
    .sort({ createdAt: -1 })
    .populate('company');
  res.json({
    success: true,
    company: serializeCompany(company),
    jobs: jobs.map((j) => serializeJob(j)),
  });
}

async function myCompany(userId: string) {
  const company = await Company.findOne({ owner: userId });
  if (!company) throw AppError.notFound('No company profile found for this account');
  return company;
}

export async function getMyCompany(req: Request, res: Response) {
  res.json({ success: true, company: serializeCompany(await myCompany(req.user!.id)) });
}

export async function updateMyCompany(req: Request, res: Response) {
  const company = await myCompany(req.user!.id);
  const clash = await Company.findOne({
    _id: { $ne: company._id },
    name: { $regex: `^${escapeRegex(req.body.name)}$`, $options: 'i' },
  });
  if (clash) throw AppError.conflict('A company with this name already exists');
  for (const key of ['name', 'description', 'website', 'industry', 'location', 'size'] as const) {
    if (req.body[key] !== undefined) company.set(key, req.body[key]);
  }
  await company.save();
  res.json({ success: true, company: serializeCompany(company) });
}

export async function uploadLogo(req: Request, res: Response) {
  if (!req.file) throw AppError.badRequest('Please attach an image (field name: image)');
  const company = await myCompany(req.user!.id);
  const old = company.logo;
  const stored = await saveFile(req.file, 'image');
  company.set('logo', { url: stored.url, publicId: stored.publicId, storage: stored.storage });
  await company.save();
  if (old?.publicId) await deleteFile(old, 'image');
  res.json({ success: true, company: serializeCompany(company) });
}
