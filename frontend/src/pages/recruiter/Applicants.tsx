import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Mail, MapPin, Phone, Search } from 'lucide-react';
import { applicationService, jobService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useAsync, useDebounce, useDocumentTitle } from '../../hooks';
import { useToast } from '../../context/ToastContext';
import { ApplicationStatusBadge, Avatar, Badge, PageHeader, Pagination } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { APPLICATION_STATUSES, type Application, type ApplicationStatus, type Candidate, type Job } from '../../types';
import { formatDate, timeAgo } from '../../utils/format';

const selectCls =
  'h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20';

export default function Applicants() {
  const { id: jobId } = useParams<{ id: string }>();
  useDocumentTitle('Applicants');
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const q = useDebounce(search);
  const [selected, setSelected] = useState<Application | null>(null);
  const [downloading, setDownloading] = useState(false);

  const { data: job } = useAsync<Job | null>(async () => (jobId ? jobService.get(jobId) : null), [jobId]);

  const { data, loading, error, reload, setData } = useAsync(
    () => {
      const params = { page, limit: 10, status: status || undefined, q: q || undefined };
      return jobId ? jobService.applicants(jobId, params) : applicationService.forRecruiter(params);
    },
    [jobId, page, status, q],
  );

  const patchLocal = (updated: Application) => {
    setData((prev) =>
      prev ? { ...prev, data: prev.data.map((a) => (a.id === updated.id ? { ...a, ...updated, job: a.job, applicant: a.applicant } : a)) } : prev,
    );
    setSelected((s) => (s && s.id === updated.id ? { ...s, status: updated.status, statusHistory: updated.statusHistory } : s));
  };

  const changeStatus = async (a: Application, next: ApplicationStatus) => {
    if (next === a.status) return;
    try {
      patchLocal(await applicationService.updateStatus(a.id, next));
      toast.success(`Status updated to ${next}`);
    } catch (e) {
      toast.error(getErrorMessage(e));
      reload();
    }
  };

  const download = async (a: Application) => {
    setDownloading(true);
    try {
      await applicationService.downloadResume(a.id, a.resume?.originalName ?? 'resume');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setDownloading(false);
    }
  };

  const statusSelect = (a: Application) => (
    <select
      aria-label="Update application status"
      className={selectCls}
      value={a.status}
      onChange={(e) => changeStatus(a, e.target.value as ApplicationStatus)}
    >
      {APPLICATION_STATUSES.map((s) => (
        <option key={s}>{s}</option>
      ))}
    </select>
  );

  const cand = selected ? (selected.applicant as Candidate) : null;
  const selJob = selected && typeof selected.job !== 'string' ? selected.job : null;

  return (
    <div className="space-y-6">
      {jobId && (
        <Link to="/recruiter/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-700">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to jobs
        </Link>
      )}
      <PageHeader
        title={jobId ? `Applicants${job ? ` · ${job.title}` : ''}` : 'All applicants'}
        description="Review candidates, read cover letters, download resumes and update their status."
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search candidates"
            aria-label="Search candidates"
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-500"
        >
          <option value="">All statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      {error ? (
        <div className="card">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : loading && !data ? (
        <ListSkeleton count={4} />
      ) : !data || data.data.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No applicants found"
            description={q || status ? 'Try changing your filters.' : 'Applications will appear here as candidates apply.'}
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {data.data.map((a) => {
            const c = a.applicant as Candidate;
            const j = typeof a.job === 'string' ? null : a.job;
            return (
              <li key={a.id} className="card flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-4">
                  <Avatar name={c.name} src={c.photo} size="lg" />
                  <div className="min-w-0">
                    <p className="font-semibold text-navy-900">{c.name}</p>
                    <p className="truncate text-sm text-slate-500">{c.headline || c.email}</p>
                    {!jobId && j && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        Applied for <span className="font-medium text-slate-700">{j.title}</span>
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {c.skills.slice(0, 4).map((s) => (
                        <Badge key={s}>{s}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 lg:justify-end">
                  <span className="text-xs text-slate-500">{timeAgo(a.createdAt)}</span>
                  {statusSelect(a)}
                  <Button variant="outline" size="sm" onClick={() => setSelected(a)}>
                    View
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {data && data.pagination.totalPages > 1 && <Pagination meta={data.pagination} onPage={setPage} />}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title="Candidate application"
        size="xl"
        footer={
          selected && (
            <>
              <Button variant="outline" onClick={() => setSelected(null)}>
                Close
              </Button>
              <Button onClick={() => download(selected)} loading={downloading} disabled={!selected.resume}>
                <Download className="h-4 w-4" aria-hidden /> {selected.resume ? 'Download resume' : 'No resume'}
              </Button>
            </>
          )
        }
      >
        {selected && cand && (
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <Avatar name={cand.name} src={cand.photo} size="lg" />
              <div className="min-w-0">
                <h3 className="text-lg font-semibold">{cand.name}</h3>
                <p className="text-sm text-slate-500">{cand.headline}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-4 w-4 text-slate-400" aria-hidden /> {cand.email}
                  </span>
                  {cand.phone && (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-4 w-4 text-slate-400" aria-hidden /> {cand.phone}
                    </span>
                  )}
                  {cand.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-slate-400" aria-hidden /> {cand.location}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 p-3">
              <span className="text-sm text-slate-600">
                {selJob ? `For ${selJob.title} · ` : ''}Applied {formatDate(selected.createdAt)}
              </span>
              <ApplicationStatusBadge status={selected.status} />
              <div className="ml-auto">
                {statusSelect(selected)}
              </div>
            </div>

            {cand.summary && (
              <section>
                <h4 className="text-sm font-semibold">Summary</h4>
                <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{cand.summary}</p>
              </section>
            )}

            <section>
              <h4 className="text-sm font-semibold">Cover letter</h4>
              <p className="mt-1 whitespace-pre-line rounded-lg border border-slate-200 p-3 text-sm text-slate-600">
                {selected.coverLetter || 'No cover letter provided.'}
              </p>
            </section>

            {cand.skills.length > 0 && (
              <section>
                <h4 className="text-sm font-semibold">Skills</h4>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {cand.skills.map((s) => (
                    <Badge key={s} tone="blue">
                      {s}
                    </Badge>
                  ))}
                </div>
              </section>
            )}

            {cand.experience.length > 0 && (
              <section>
                <h4 className="text-sm font-semibold">Experience</h4>
                <ul className="mt-2 space-y-3">
                  {cand.experience.map((x, i) => (
                    <li key={x.id ?? i} className="text-sm">
                      <p className="font-medium text-navy-900">
                        {x.title} · {x.company}
                      </p>
                      <p className="text-xs text-slate-500">
                        {x.startDate || ''} – {x.current ? 'Present' : x.endDate || ''}
                      </p>
                      {x.description && <p className="mt-1 text-slate-600">{x.description}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {cand.education.length > 0 && (
              <section>
                <h4 className="text-sm font-semibold">Education</h4>
                <ul className="mt-2 space-y-2">
                  {cand.education.map((x, i) => (
                    <li key={x.id ?? i} className="text-sm">
                      <p className="font-medium text-navy-900">{x.institution}</p>
                      <p className="text-slate-600">
                        {x.degree}
                        {x.field ? `, ${x.field}` : ''} {x.startYear || x.endYear ? `(${x.startYear ?? ''}–${x.endYear ?? ''})` : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section>
              <h4 className="text-sm font-semibold">Status history</h4>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
                {selected.statusHistory.map((h, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <ApplicationStatusBadge status={h.status} /> <span className="text-xs text-slate-500">{formatDate(h.changedAt)}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </Modal>
    </div>
  );
}
