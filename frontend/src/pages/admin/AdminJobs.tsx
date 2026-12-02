import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Briefcase, Check, ExternalLink, Search, Trash2, X } from 'lucide-react';
import { adminService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAsync, useDebounce, useDocumentTitle } from '../../hooks';
import { ApprovalBadge, Badge, PageHeader, Pagination } from '../../components/ui/Display';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import { FormInput, FormSelect, FormTextarea } from '../../components/ui/FormInput';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { formatDate } from '../../utils/format';
import type { Job } from '../../types';

export default function AdminJobs() {
  useDocumentTitle('Manage Jobs');
  const toast = useToast();
  const [params] = useSearchParams();
  const [search, setSearch] = useState('');
  const [approval, setApproval] = useState(params.get('approval') ?? '');
  const [pageState, setPageState] = useState({ key: '', page: 1 });
  const [removing, setRemoving] = useState<Job | null>(null);
  const [rejecting, setRejecting] = useState<Job | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const q = useDebounce(search);

  const filterKey = JSON.stringify([q, approval]);
  const page = pageState.key === filterKey ? pageState.page : 1;
  const setPage = (p: number) => setPageState({ key: filterKey, page: p });

  const { data, loading, error, reload } = useAsync(
    () => adminService.jobs({ q, approvalStatus: approval, page, limit: 10 }),
    [q, approval, page],
  );

  const run = async (fn: () => Promise<unknown>, success: string, done?: () => void) => {
    setBusy(true);
    try {
      await fn();
      toast.success(success);
      done?.();
      reload();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const actions = (j: Job) => (
    <div className="flex flex-wrap justify-end gap-2">
      {j.approvalStatus !== 'approved' && (
        <Button size="sm" disabled={busy} onClick={() => run(() => adminService.setApproval(j.id, 'approved'), 'Job approved.')}>
          <Check className="h-3.5 w-3.5" aria-hidden /> Approve
        </Button>
      )}
      {j.approvalStatus !== 'rejected' && (
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => {
            setNote('');
            setRejecting(j);
          }}
        >
          <X className="h-3.5 w-3.5" aria-hidden /> Reject
        </Button>
      )}
      <Button size="sm" variant="ghost" aria-label={`Remove ${j.title}`} onClick={() => setRemoving(j)}>
        <Trash2 className="h-4 w-4 text-red-600" aria-hidden />
      </Button>
    </div>
  );

  const title = (j: Job) => (
    <Link to={`/jobs/${j.id}`} className="inline-flex items-center gap-1 font-medium text-navy-900 hover:text-brand-700">
      {j.title} <ExternalLink className="h-3 w-3 text-slate-400" aria-hidden />
    </Link>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Manage jobs" description="Review listings, approve or reject them, and remove inappropriate content." />

      <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_220px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-[34px] h-4 w-4 text-slate-400" aria-hidden />
          <FormInput
            label="Search"
            placeholder="Title or company"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <FormSelect label="Approval" value={approval} onChange={(e) => setApproval(e.target.value)}>
          <option value="">All</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </FormSelect>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <TableSkeleton />
      ) : !data?.data.length ? (
        <EmptyState icon={Briefcase} title="No jobs found" description="No listings match the current filters." />
      ) : (
        <>
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Job</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Posted</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((j) => (
                  <tr key={j.id}>
                    <td className="px-4 py-3">
                      {title(j)}
                      <p className="text-xs text-slate-500">{j.category} · {j.location}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{j.company?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(j.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <ApprovalBadge status={j.approvalStatus} />
                        {!j.isActive && <Badge>Inactive</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3">{actions(j)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 md:hidden">
            {data.data.map((j) => (
              <li key={j.id} className="card space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    {title(j)}
                    <p className="text-xs text-slate-500">{j.company?.name ?? '—'} · {formatDate(j.createdAt)}</p>
                  </div>
                  <ApprovalBadge status={j.approvalStatus} />
                </div>
                {actions(j)}
              </li>
            ))}
          </ul>
          <Pagination meta={data.pagination} onPage={setPage} />
        </>
      )}

      <Modal
        open={!!rejecting}
        onClose={() => setRejecting(null)}
        title="Reject job listing"
        footer={
          <>
            <Button variant="outline" onClick={() => setRejecting(null)} disabled={busy}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={busy}
              onClick={() =>
                rejecting &&
                run(() => adminService.setApproval(rejecting.id, 'rejected', note.trim() || undefined), 'Job rejected.', () =>
                  setRejecting(null),
                )
              }
            >
              Reject listing
            </Button>
          </>
        }
      >
        <p className="mb-3 text-sm text-slate-600">
          “{rejecting?.title}” will be hidden from the public. Optionally tell the recruiter why.
        </p>
        <FormTextarea label="Note to recruiter (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
      </Modal>

      <ConfirmDialog
        open={!!removing}
        title="Remove listing?"
        message={`“${removing?.title}” and its applications will be permanently deleted. This cannot be undone.`}
        confirmLabel="Remove"
        danger
        loading={busy}
        onConfirm={() => removing && run(() => adminService.removeJob(removing.id), 'Listing removed.', () => setRemoving(null))}
        onCancel={() => setRemoving(null)}
      />
    </div>
  );
}
