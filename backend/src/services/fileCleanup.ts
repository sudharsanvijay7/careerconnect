import { Application } from '../models/Application';
import { User } from '../models/User';
import { deleteFile } from './storage';

interface FileRef {
  publicId?: string | null;
  storage?: string | null;
}

/**
 * A resume file can be shared between a user's profile and several applications,
 * so it may only be removed from storage once nothing references it anymore.
 */
export async function deleteResumeIfUnreferenced(file: FileRef | undefined | null): Promise<void> {
  if (!file?.publicId) return;
  const [inApp, inProfile] = await Promise.all([
    Application.exists({ 'resume.publicId': file.publicId }),
    User.exists({ 'resume.publicId': file.publicId }),
  ]);
  if (!inApp && !inProfile) await deleteFile(file, 'resume');
}
