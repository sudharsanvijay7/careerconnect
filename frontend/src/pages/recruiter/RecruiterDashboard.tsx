import { Link } from 'react-router-dom';
import { AlertCircle, Briefcase, CheckCircle2, Clock, Users } from 'lucide-react';
import { dashboardService } from '../../services';
import { useAsync, useDocumentTitle } from '../../hooks';
import { useAuth } from '../../context/AuthContext';
import { ApplicationStatusBadge, Avatar, PageHeader, StatCard } from '../../components/ui/Display';
import { ButtonLink } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { APPLICATION_STATUSES, type Application, type Candidate, type Job } from '../../types';
import { timeAgo } from '../../utils/format';

export default function RecruiterDashboard() {
  useDocumentTitle('Recruiter dashboard');
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => dashboardService.recruiter(), []);
  const hasCompany = !!user?.company;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name.split(' ')[0] ?? ''}`}
        description="Track your listings and keep your hiring pipeline moving."
        action={
          hasCompany ? (
            <ButtonLink to="/recruiter/jobs/new">Post a job</ButtonLink>
          ) : undefined
        }
      />

      {!hasCompany && (
        <div className="card flex flex-col gap-3 border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
            <div>
              <p className="font-semibold text-navy-900">Set up your company profile</p>
              <p className="text-sm text-slate-600">You need a company profile before you can post jobs.</p>
            </div>
          </div>
          <ButtonLink to="/recruiter/company">Create company profile</ButtonLink>
        </div>
      )}

      {error ? (
        <div className="card">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : loading || !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total jobs" value={data.stats.totalJobs} icon={Briefcase} />
            <StatCard label="Active jobs" value={data.stats.activeJobs} icon={CheckCircle2} tone="green" hint={data.stats.pendingApproval ? `${data.stats.pendingApproval} awaiting approval` : undefined} />
            <StatCard label="Total applicants" value={data.stats.totalApplicants} icon={Users} tone="violet" />
            <StatCard label="Pending applications" value={data.stats.pendingApplications} icon={Clock} tone="amber" />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <section className="card p-5">
              <h2 className="text-base font-semibold">Pipeline</h2>
              <ul className="mt-4 space-y-3">
                {APPLICATION_STATUSES.map((s) => {
                  const n = data.stats.byStatus[s] ?? 0;
                  const pct = data.stats.totalApplicants ? (n / data.stats.totalApplicants) * 100 : 0;
                  return (
                    <li key={s}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span className="text-slate-600">{s}</span>
                        <span className="font-medium text-navy-900">{n}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100">
                        <div className="h-1.5 rounded-full bg-brand-600" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="card p-5">
              <h2 className="text-base font-semibold">Top jobs by applicants</h2>
              {data.topJobs.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">No applicants yet.</p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-100">
                  {data.topJobs.map((j) => (
                    <li key={j.id} className="flex items-center justify-between gap-3 py-2.5">
                      <Link to={`/recruiter/jobs/${j.id}/applicants`} className="truncate text-sm font-medium hover:text-brand-700">
                        {j.title}
                      </Link>
                      <span className="shrink-0 text-sm text-slate-500">{j.applicants}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Recent activity</h2>
                <Link to="/recruiter/applicants" className="text-sm font-medium text-brand-700 hover:underline">
                  View all
                </Link>
              </div>
              {data.recentApplications.length === 0 ? (
                <EmptyState title="No applications yet" description="New applications will show up here." />
              ) : (
                <ul className="mt-4 space-y-3">
                  {data.recentApplications.map((a: Application) => {
                    const c = a.applicant as Candidate;
                    const j = a.job as Job;
                    return (
                      <li key={a.id} className="flex items-center gap-3">
                        <Avatar name={c.name} src={c.photo} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-navy-900">{c.name}</p>
                          <p className="truncate text-xs text-slate-500">
                            {j.title} · {timeAgo(a.createdAt)}
                          </p>
                        </div>
                        <ApplicationStatusBadge status={a.status} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
