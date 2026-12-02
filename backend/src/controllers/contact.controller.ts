import type { Request, Response } from 'express';
import { ContactMessage } from '../models/ContactMessage';

export async function submitContact(req: Request, res: Response) {
  const { name, email, subject, message } = req.body;
  await ContactMessage.create({ name, email, subject, message });
  res
    .status(201)
    .json({ success: true, message: "Thanks for reaching out. We'll get back to you soon." });
}
