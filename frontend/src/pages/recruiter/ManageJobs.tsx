import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { jobService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useAsync, useDebounce, useDocumentTitle } from '../../hooks';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, PageHeader, Pagination } from '../../components/ui/Display';
import { ApprovalBadge } from '../../components/ui/Display';
import { Button, ButtonLink } from '../../components/ui/Button';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import { ConfirmDialog } from '../../components/ui/Modal';
import type { Job } from '../../types';
import { formatDate } from '../../utils/format';

export default function ManageJobs() {
  useDocumentTitle('Manage jobs');
  const toast = useToast();
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const q = useDebounce(search);
  const [toDelete, setToDelete] = useState<Job | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, loading, error, reload, setData } = useAsync(
    () => jobService.mine({ page, q: q || undefined, limit: 10 }),
    [page, q],
  );

  const toggle = async (job: Job) => {
    setBusyId(job.id);
    try {
      const updated = await jobService.setActive(job.id, !job.isActive);
      setData((prev) =>
        prev ? { ...prev, data: prev.data.map((j) => (j.id === job.id ? { ...j, isActive: updated.isActive } : j)) } : prev,
      );
      toast.success(updated.isActive ? 'Job activated' : 'Job deactivated');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await jobService.remove(toDelete.id);
      toast.success('Job deleted');
      setToDelete(null);
      if (data && data.data.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setDeleting(false);
    }
  };

  const Toggle = ({ job }: { job: Job }) => (
    <button
      role="switch"
      aria-checked={job.isActive}
      aria-label={job.isActive ? `Deactivate ${job.title}` : `Activate ${job.title}`}
      disabled={busyId === job.id}
      onClick={() => toggle(job)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${job.isActive ? 'bg-brand-600' : 'bg-slate-300'}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${job.isActive ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  );

  const actions = (job: Job) => (
    <div className="flex items-center gap-1">
      <ButtonLink to={`/recruiter/jobs/${job.id}/applicants`} variant="ghost" size="sm" aria-label={`View applicants for ${job.title}`}>
        <Eye className="h-4 w-4" aria-hidden /> Applicants
      </ButtonLink>
      <ButtonLink to={`/recruiter/jobs/${job.id}/edit`} variant="ghost" size="sm" aria-label={`Edit ${job.title}`}>
        <Pencil className="h-4 w-4" aria-hidden />
      </ButtonLink>
      <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" aria-label={`Delete ${job.title}`} onClick={() => setToDelete(job)}>
        <Trash2 className="h-4 w-4" aria-hidden />
      </Button>
    </div>
  );

  const noCompany = !user?.company;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage jobs"
        description="Create, edit, pause or remove your job listings."
        action={
          <ButtonLink to="/recruiter/jobs/new">
            <Plus className="h-4 w-4" aria-hidden /> Post a job
          </ButtonLink>
        }
      />

      {noCompany && (
        <div className="card border-amber-200 bg-amber-50 p-4 text-sm text-slate-700">
          You haven't created a company profile yet.{' '}
          <Link to="/recruiter/company" className="font-semibold text-brand-700 hover:underline">
            Create it now
          </Link>{' '}
          to start posting jobs.
        </div>
      )}

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search your jobs by title"
          aria-label="Search your jobs"
          className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
        />
      </div>

      <div className="card overflow-hidden">
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <TableSkeleton rows={5} />
        ) : !data || data.data.length === 0 ? (
          <EmptyState
            title={q ? 'No jobs match your search' : 'You have not posted any jobs yet'}
            description={q ? 'Try a different title.' : 'Post your first job to start receiving applications.'}
            action={!q && !noCompany ? <ButtonLink to="/recruiter/jobs/new">Post a job</ButtonLink> : undefined}
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Job</th>
                    <th className="px-3 py-3">Applicants</th>
                    <th className="px-3 py-3">Approval</th>
                    <th className="px-3 py-3">Active</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.data.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <Link to={`/jobs/${job.id}`} className="font-medium text-navy-900 hover:text-brand-700">
                          {job.title}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {job.category} · Posted {formatDate(job.createdAt)}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">{job.applicationsCount ?? 0}</td>
                      <td className="px-3 py-3.5">
                        <ApprovalBadge status={job.approvalStatus} />
                      </td>
                      <td className="px-3 py-3.5">
                        <Toggle job={job} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end">{actions(job)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-slate-100 md:hidden">
              {data.data.map((job) => (
                <li key={job.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/jobs/${job.id}`} className="font-medium text-navy-900">
                        {job.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {job.category} · {formatDate(job.createdAt)}
                      </p>
                    </div>
                    <Toggle job={job} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <ApprovalBadge status={job.approvalStatus} />
                    <Badge>{job.applicationsCount ?? 0} applicants</Badge>
                    {!job.isActive && <Badge tone="amber">Inactive</Badge>}
                  </div>
                  {actions(job)}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {data && data.pagination.totalPages > 1 && <Pagination meta={data.pagination} onPage={setPage} />}

      <ConfirmDialog
        open={!!toDelete}
        danger
        loading={deleting}
        title="Delete job?"
        confirmLabel="Delete"
        message={
          <>
            This permanently deletes <strong>{toDelete?.title}</strong> and its applications. This cannot be undone.
          </>
        }
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
