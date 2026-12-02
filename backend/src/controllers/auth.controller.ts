import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { Company } from '../models/Company';
import { AppError } from '../utils/AppError';
import { env } from '../config/env';
import { clearAuthCookie, setAuthCookie, signToken } from '../services/token';
import { serializeUser } from '../utils/serialize';

const ROUNDS = env.isTest ? 4 : 12;
// Used to keep login timing similar whether or not the email exists
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', ROUNDS);

export async function register(req: Request, res: Response) {
  const { name, email, password, role, companyName } = req.body;

  if (await User.exists({ email })) {
    throw AppError.conflict('An account with this email already exists');
  }

  const hashed = await bcrypt.hash(password, ROUNDS);
  const user = new User({ name, email, password: hashed, role });

  if (role === 'recruiter') {
    if (
      await Company.exists({
        name: { $regex: `^${companyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
      })
    ) {
      throw AppError.conflict('A company with this name is already registered');
    }
    const company = await Company.create({ name: companyName, owner: user._id });
    user.company = company._id;
    try {
      await user.save();
    } catch (err) {
      await Company.deleteOne({ _id: company._id });
      throw err;
    }
  } else {
    await user.save();
  }

  const token = signToken(user._id.toString(), user.role);
  setAuthCookie(res, token);
  const populated = await User.findById(user._id).populate('company');
  res.status(201).json({ success: true, token, user: serializeUser(populated) });
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password').populate('company');

  const valid = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
  if (!user || !valid) throw AppError.unauthorized('Invalid email or password');
  if (!user.isActive)
    throw AppError.forbidden('Your account has been deactivated. Contact support.');

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user._id.toString(), user.role);
  setAuthCookie(res, token);
  res.json({ success: true, token, user: serializeUser(user) });
}

export async function logout(_req: Request, res: Response) {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Logged out' });
}

export async function me(req: Request, res: Response) {
  const user = await User.findById(req.user!.id).populate('company');
  if (!user) throw AppError.unauthorized();
  res.json({ success: true, user: serializeUser(user) });
}
