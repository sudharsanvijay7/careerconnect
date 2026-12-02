import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { savedJobService } from '../services';
import { getErrorMessage } from '../services/api';
import type { Job } from '../types';

/**
 * Tracks which jobs the signed-in job seeker has saved and offers an optimistic toggle.
 * For guests / other roles `toggle` nudges the user towards signing in as a job seeker.
 */
export function useSavedJobs() {
  const { user } = useAuth();
  const toast = useToast();
  const [ids, setIds] = useState<Set<string>>(new Set());
  const isSeeker = user?.role === 'jobseeker';

  useEffect(() => {
    if (!isSeeker) return;
    let cancelled = false;
    savedJobService
      .list({ limit: 100 })
      .then((res) => !cancelled && setIds(new Set(res.data.map((s) => s.job.id))))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [isSeeker]);

  const toggle = useCallback(
    async (job: Job) => {
      if (!user) {
        toast.info('Sign in as a job seeker to save jobs.');
        return;
      }
      if (!isSeeker) {
        toast.info('Only job seekers can save jobs.');
        return;
      }
      const wasSaved = ids.has(job.id);
      const apply = (saved: boolean) =>
        setIds((prev) => {
          const next = new Set(prev);
          if (saved) next.add(job.id);
          else next.delete(job.id);
          return next;
        });
      apply(!wasSaved);
      try {
        if (wasSaved) await savedJobService.remove(job.id);
        else await savedJobService.save(job.id);
        toast.success(wasSaved ? 'Removed from saved jobs' : 'Job saved');
      } catch (e) {
        apply(wasSaved);
        toast.error(getErrorMessage(e));
      }
    },
    [ids, isSeeker, toast, user],
  );

  return { isSaved: (id: string) => isSeeker && ids.has(id), toggle, setIds };
}
