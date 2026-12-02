import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { applicationService } from '../../services';
import { useAsync, useDocumentTitle } from '../../hooks';
import { ApplicationStatusBadge, Avatar, PageHeader, Pagination } from '../../components/ui/Display';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import { Button, ButtonLink } from '../../components/ui/Button';
import { FormSelect } from '../../components/ui/FormInput';
import { Modal } from '../../components/ui/Modal';
import { APPLICATION_STATUSES, type Application } from '../../types';
import { formatBytes, formatDate } from '../../utils/format';

export default function MyApplications() {
  useDocumentTitle('My Applications');
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<Application | null>(null);
  const { data, loading, error, reload } = useAsync(
    () => applicationService.mine({ page, limit: 10, status }),
    [page, status],
  );

  const jobOf = (a: Application) => (typeof a.job === 'string' ? null : a.job);
  const sel = selected ? jobOf(selected) : null;

  return (
    <div>
      <PageHeader
        title="My applications"
        description="Track every application and its current status."
        action={
          <FormSelect
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            wrapperClassName="w-48"
          >
            <option value="">All statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </FormSelect>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <div className="card p-5">
          <TableSkeleton rows={5} />
        </div>
      ) : !data || data.data.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={FileText}
            title={status ? `No "${status}" applications` : 'No applications yet'}
            description="Applications you submit will appear here."
            action={<ButtonLink to="/jobs">Browse jobs</ButtonLink>}
          />
        </div>
      ) : (
        <>
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Job</th>
                  <th className="px-5 py-3 font-medium">Applied</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((a) => {
                  const j = jobOf(a);
                  return (
                    <tr key={a.id}>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={j?.company?.name ?? 'Company'} src={j?.company?.logo} size="sm" square />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-navy-900">{j?.title ?? 'Job removed'}</p>
                            <p className="truncate text-xs text-slate-500">{j?.company?.name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{formatDate(a.createdAt)}</td>
                      <td className="px-5 py-3.5">
                        <ApplicationStatusBadge status={a.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button size="sm" variant="outline" onClick={() => setSelected(a)}>
                          View details
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {data.data.map((a) => {
              const j = jobOf(a);
              return (
                <div key={a.id} className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-navy-900">{j?.title ?? 'Job removed'}</p>
                      <p className="text-xs text-slate-500">
                        {j?.company?.name} · {formatDate(a.createdAt)}
                      </p>
                    </div>
                    <ApplicationStatusBadge status={a.status} />
                  </div>
                  <Button size="sm" variant="outline" className="mt-3" onClick={() => setSelected(a)}>
                    View details
                  </Button>
                </div>
              );
            })}
          </div>
          <Pagination meta={data.pagination} onPage={setPage} className="mt-6" />
        </>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Application details" size="lg">
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-base font-semibold text-navy-900">{sel?.title ?? 'Job removed'}</p>
                <p className="text-slate-500">{sel?.company?.name}</p>
                {sel && (
                  <Link to={`/jobs/${sel.id}`} className="mt-1 inline-block text-brand-700 hover:underline">
                    View job posting
                  </Link>
                )}
              </div>
              <ApplicationStatusBadge status={selected.status} />
            </div>
            <div>
              <h3 className="mb-1 font-semibold text-slate-700">Resume</h3>
              <p className="text-slate-600">
                {selected.resume ? `${selected.resume.originalName} (${formatBytes(selected.resume.size)})` : 'None'}
              </p>
            </div>
            <div>
              <h3 className="mb-1 font-semibold text-slate-700">Cover letter</h3>
              <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-slate-600">
                {selected.coverLetter || 'No cover letter provided.'}
              </p>
            </div>
            <div>
              <h3 className="mb-2 font-semibold text-slate-700">Status history</h3>
              <ol className="space-y-2 border-l-2 border-slate-200 pl-4">
                {selected.statusHistory.map((h, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand-600" />
                    <span className="font-medium text-slate-700">{h.status}</span>
                    <span className="ml-2 text-xs text-slate-500">{formatDate(h.changedAt)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
