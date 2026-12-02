import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Search } from 'lucide-react';
import { adminService, dashboardService } from '../../services';
import { useAsync, useDebounce, useDocumentTitle } from '../../hooks';
import { ApplicationStatusBadge, Avatar, PageHeader, Pagination } from '../../components/ui/Display';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import { FormInput, FormSelect } from '../../components/ui/FormInput';
import { formatDate } from '../../utils/format';
import { APPLICATION_STATUSES, type Application, type Candidate, type Job } from '../../types';

const asJob = (a: Application) => (typeof a.job === 'object' ? (a.job as Job) : null);
const asCandidate = (a: Application) => (typeof a.applicant === 'object' ? (a.applicant as Candidate) : null);

export default function AdminApplications() {
  useDocumentTitle('Platform Applications');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [pageState, setPageState] = useState({ key: '', page: 1 });
  const q = useDebounce(search);

  const filterKey = JSON.stringify([q, status]);
  const page = pageState.key === filterKey ? pageState.page : 1;
  const setPage = (p: number) => setPageState({ key: filterKey, page: p });

  const { data, loading, error, reload } = useAsync(
    () => adminService.applications({ q, status, page, limit: 10 }),
    [q, status, page],
  );
  const summary = useAsync(() => dashboardService.admin(), []);

  return (
    <div className="space-y-6">
      <PageHeader title="Applications" description="Monitor application activity across the platform." />

      {summary.data && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {APPLICATION_STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatus(status === s ? '' : s)}
              className={`card p-3 text-left transition hover:border-brand-500/50 ${status === s ? 'ring-2 ring-brand-500' : ''}`}
            >
              <p className="text-xs text-slate-500">{s}</p>
              <p className="text-xl font-semibold text-navy-900">{summary.data!.applicationsByStatus[s] ?? 0}</p>
            </button>
          ))}
        </div>
      )}

      <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_200px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-[34px] h-4 w-4 text-slate-400" aria-hidden />
          <FormInput
            label="Search"
            placeholder="Applicant, job or company"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <FormSelect label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </FormSelect>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <TableSkeleton />
      ) : !data?.data.length ? (
        <EmptyState icon={FileText} title="No applications found" description="No applications match the current filters." />
      ) : (
        <>
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">Job</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Applied</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((a) => {
                  const j = asJob(a);
                  const c = asCandidate(a);
                  return (
                    <tr key={a.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={c?.name ?? 'Applicant'} src={c?.photo} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-navy-900">{c?.name ?? 'Unknown'}</p>
                            <p className="truncate text-xs text-slate-500">{c?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {j ? <Link to={`/jobs/${j.id}`} className="hover:text-brand-700">{j.title}</Link> : '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{j?.company?.name ?? '—'}</td>
                      <td className="px-4 py-3"><ApplicationStatusBadge status={a.status} /></td>
                      <td className="px-4 py-3 text-slate-600">{formatDate(a.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 md:hidden">
            {data.data.map((a) => {
              const j = asJob(a);
              const c = asCandidate(a);
              return (
                <li key={a.id} className="card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-navy-900">{c?.name ?? 'Unknown'}</p>
                      <p className="truncate text-sm text-slate-600">{j?.title ?? '—'}</p>
                      <p className="truncate text-xs text-slate-500">{j?.company?.name} · {formatDate(a.createdAt)}</p>
                    </div>
                    <ApplicationStatusBadge status={a.status} />
                  </div>
                </li>
              );
            })}
          </ul>
          <Pagination meta={data.pagination} onPage={setPage} />
        </>
      )}
    </div>
  );
}
