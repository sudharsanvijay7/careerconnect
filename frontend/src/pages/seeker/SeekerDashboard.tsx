import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, CheckCircle2, FileText, Sparkles, Users } from 'lucide-react';
import { dashboardService } from '../../services';
import { useAsync, useDocumentTitle } from '../../hooks';
import { useAuth } from '../../context/AuthContext';
import { ApplicationStatusBadge, StatCard } from '../../components/ui/Display';
import { EmptyState, ErrorState, ListSkeleton, Skeleton } from '../../components/ui/Feedback';
import { ButtonLink } from '../../components/ui/Button';
import JobCard from '../../components/jobs/JobCard';
import { formatDate } from '../../utils/format';
import type { Job } from '../../types';

export default function SeekerDashboard() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => dashboardService.seeker(), []);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <ListSkeleton count={3} />
      </div>
    );
  }

  const { stats, profileCompletion, recentApplications, recommendedJobs } = data;
  const pct = profileCompletion.percentage;
  const interviews = stats.byStatus['Interview'] + stats.byStatus['Shortlisted'];

  return (
    <div className="space-y-8">
      <section className="card flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Welcome back, {user?.name.split(' ')[0]} 👋</h1>
          <p className="mt-1 text-sm text-slate-500">Here is what is happening with your job search.</p>
        </div>
        <div className="w-full md:w-72">
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700">Profile completion</span>
            <span className="font-semibold text-navy-900">{pct}%</span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${pct}%` }} />
          </div>
          {profileCompletion.missing.length > 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              Add:{' '}
              {profileCompletion.missing.map((m, i) => (
                <span key={m}>
                  <Link to="/profile" className="font-medium text-brand-700 hover:underline">
                    {m}
                  </Link>
                  {i < profileCompletion.missing.length - 1 ? ', ' : ''}
                </span>
              ))}
            </p>
          ) : (
            <p className="mt-2 inline-flex items-center gap-1 text-xs text-emerald-600">
              <CheckCircle2 className="h-3.5 w-3.5" /> Your profile is complete
            </p>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total applications" value={stats.totalApplications} icon={FileText} tone="blue" />
        <StatCard label="Saved jobs" value={stats.savedJobs} icon={Bookmark} tone="violet" />
        <StatCard label="In progress" value={stats.byStatus['Under Review']} icon={Users} tone="amber" hint="Under review" />
        <StatCard label="Shortlisted / Interview" value={interviews} icon={Sparkles} tone="green" />
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent applications</h2>
          <Link to="/applications" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {recentApplications.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={FileText}
              title="No applications yet"
              description="Find a role that fits and apply in a couple of minutes."
              action={<ButtonLink to="/jobs">Browse jobs</ButtonLink>}
            />
          </div>
        ) : (
          <div className="card divide-y divide-slate-100">
            {recentApplications.map((a) => {
              const job = typeof a.job === 'string' ? null : a.job;
              return (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-900">{job?.title ?? 'Job'}</p>
                    <p className="text-xs text-slate-500">
                      {job?.company?.name} · Applied {formatDate(a.createdAt)}
                    </p>
                  </div>
                  <ApplicationStatusBadge status={a.status} />
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recommended for you</h2>
          <Link to="/jobs" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
            Browse all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {recommendedJobs.length === 0 ? (
          <div className="card">
            <EmptyState title="No recommendations yet" description="Add skills to your profile to get matched jobs." />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {recommendedJobs.map((j: Job) => (
              <JobCard key={j.id} job={j} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
