import type { Request, Response } from 'express';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { deleteFile, saveFile } from '../services/storage';
import { sendResume } from '../services/resumeDelivery';
import { deleteResumeIfUnreferenced } from '../services/fileCleanup';
import { serializeUser } from '../utils/serialize';

export async function getProfile(req: Request, res: Response) {
  const user = await User.findById(req.user!.id).populate('company');
  if (!user) throw AppError.notFound('User not found');
  res.json({ success: true, user: serializeUser(user) });
}

export async function updateProfile(req: Request, res: Response) {
  const user = await User.findById(req.user!.id);
  if (!user) throw AppError.notFound('User not found');
  // email, role and isActive can never be changed through this endpoint
  const allowed = [
    'name',
    'phone',
    'location',
    'headline',
    'summary',
    'skills',
    'education',
    'experience',
  ] as const;
  for (const key of allowed) {
    if (req.body[key] !== undefined)
      (user as unknown as Record<string, unknown>)[key] = req.body[key];
  }
  await user.save();
  await user.populate('company');
  res.json({ success: true, user: serializeUser(user) });
}

export async function uploadResume(req: Request, res: Response) {
  if (!req.file) throw AppError.badRequest('Please attach a resume file (field name: resume)');
  const user = await User.findById(req.user!.id);
  if (!user) throw AppError.notFound('User not found');
  const old = user.resume;
  user.resume = await saveFile(req.file, 'resume');
  await user.save();
  await deleteResumeIfUnreferenced(old);
  res.json({ success: true, user: serializeUser(user) });
}

export async function uploadPhoto(req: Request, res: Response) {
  if (!req.file) throw AppError.badRequest('Please attach an image (field name: image)');
  const user = await User.findById(req.user!.id);
  if (!user) throw AppError.notFound('User not found');
  const old = user.photo;
  user.photo = await saveFile(req.file, 'image');
  await user.save();
  if (old?.publicId) await deleteFile(old, 'image');
  res.json({ success: true, user: serializeUser(user) });
}

/** Own-resume download (job seeker). */
export async function downloadOwnResume(req: Request, res: Response) {
  const user = await User.findById(req.user!.id);
  if (!user?.resume?.publicId) throw AppError.notFound('No resume uploaded');
  await sendResume(res, user.resume);
}
