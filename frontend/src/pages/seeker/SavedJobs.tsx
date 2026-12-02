import { useState } from 'react';
import { Bookmark } from 'lucide-react';
import { savedJobService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useAsync, useDocumentTitle } from '../../hooks';
import { useToast } from '../../context/ToastContext';
import { PageHeader, Pagination } from '../../components/ui/Display';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/Feedback';
import { ButtonLink } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/Modal';
import JobCard from '../../components/jobs/JobCard';
import type { Job } from '../../types';

export default function SavedJobs() {
  useDocumentTitle('Saved Jobs');
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<Job | null>(null);
  const [removing, setRemoving] = useState(false);
  const { data, loading, error, reload } = useAsync(() => savedJobService.list({ page, limit: 8 }), [page]);

  const remove = async () => {
    if (!target) return;
    setRemoving(true);
    try {
      await savedJobService.remove(target.id);
      toast.success('Job removed from saved list');
      setTarget(null);
      if (data && data.data.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div>
      <PageHeader title="Saved jobs" description="Roles you bookmarked to come back to." />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <ListSkeleton count={3} />
      ) : !data || data.data.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Bookmark}
            title="No saved jobs"
            description="Tap the bookmark on any job to save it here."
            action={<ButtonLink to="/jobs">Find jobs</ButtonLink>}
          />
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {data.data.map((s) => (
              <JobCard key={s.id} job={s.job} saved onToggleSave={setTarget} />
            ))}
          </div>
          <Pagination meta={data.pagination} onPage={setPage} className="mt-6" />
        </>
      )}
      <ConfirmDialog
        open={!!target}
        title="Remove saved job"
        message={`Remove "${target?.title ?? ''}" from your saved jobs?`}
        confirmLabel="Remove"
        danger
        loading={removing}
        onConfirm={remove}
        onCancel={() => setTarget(null)}
      />
    </div>
  );
}
