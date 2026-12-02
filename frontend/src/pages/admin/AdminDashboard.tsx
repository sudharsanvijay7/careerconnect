import { Link } from 'react-router-dom';
import { AlertCircle, Briefcase, Building2, CheckCircle2, FileText, Mail, UserCheck, Users, UserSquare2 } from 'lucide-react';
import { dashboardService } from '../../services';
import { useAsync, useDocumentTitle } from '../../hooks';
import { ApprovalBadge, Avatar, StatCard, PageHeader } from '../../components/ui/Display';
import { ErrorState, ListSkeleton, Skeleton } from '../../components/ui/Feedback';
import { ButtonLink } from '../../components/ui/Button';
import { formatDate, timeAgo } from '../../utils/format';

function BarList({ items }: { items: { label: string; value: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-slate-600">{i.label}</span>
            <span className="font-medium text-navy-900">{i.value}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-brand-600" style={{ width: `${(i.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function AdminDashboard() {
  useDocumentTitle('Admin Dashboard');
  const { data, loading, error, reload } = useAsync(() => dashboardService.admin(), []);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <ListSkeleton count={3} />
      </div>
    );
  }
  const { stats } = data;

  return (
    <div className="space-y-6">
      <PageHeader title="Admin dashboard" description="Live platform statistics from the database." />

      {stats.pendingJobs > 0 && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <p className="flex items-center gap-2 text-sm text-amber-900">
            <AlertCircle className="h-5 w-5" aria-hidden />
            {stats.pendingJobs} job listing{stats.pendingJobs > 1 ? 's' : ''} awaiting your review.
          </p>
          <ButtonLink to="/admin/jobs?approval=pending" size="sm">
            Review listings
          </ButtonLink>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total users" value={stats.totalUsers} icon={Users} />
        <StatCard label="Job seekers" value={stats.totalJobSeekers} icon={UserCheck} tone="green" />
        <StatCard label="Recruiters" value={stats.totalRecruiters} icon={UserSquare2} tone="violet" />
        <StatCard label="Total jobs" value={stats.totalJobs} icon={Briefcase} />
        <StatCard label="Active jobs" value={stats.activeJobs} icon={CheckCircle2} tone="green" />
        <StatCard label="Pending approval" value={stats.pendingJobs} icon={AlertCircle} tone="amber" />
        <StatCard label="Applications" value={stats.totalApplications} icon={FileText} tone="violet" />
        <StatCard label="Companies" value={stats.totalCompanies} icon={Building2} tone="slate" />
        <StatCard label="Unread messages" value={stats.unreadMessages} icon={Mail} tone="amber" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 text-base font-semibold">Applications by status</h2>
          <BarList items={Object.entries(data.applicationsByStatus).map(([label, value]) => ({ label, value }))} />
        </section>
        <section className="card p-5">
          <h2 className="mb-4 text-base font-semibold">Jobs by category</h2>
          {data.jobsByCategory.length ? (
            <BarList items={data.jobsByCategory.map((c) => ({ label: c.name, value: c.count }))} />
          ) : (
            <p className="text-sm text-slate-500">No jobs yet.</p>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent users</h2>
            <Link to="/admin/users" className="text-sm font-medium text-brand-600 hover:underline">
              Manage users
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {data.recentUsers.map((u) => (
              <li key={u.id} className="flex items-center gap-3 py-3">
                <Avatar name={u.name} src={u.photo} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-navy-900">{u.name}</p>
                  <p className="truncate text-xs text-slate-500">{u.email}</p>
                </div>
                <span className="text-xs capitalize text-slate-500">{u.role}</span>
              </li>
            ))}
            {!data.recentUsers.length && <li className="py-3 text-sm text-slate-500">No users yet.</li>}
          </ul>
        </section>
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent jobs</h2>
            <Link to="/admin/jobs" className="text-sm font-medium text-brand-600 hover:underline">
              Manage jobs
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {data.recentJobs.map((j) => (
              <li key={j.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <Link to={`/jobs/${j.id}`} className="block truncate text-sm font-medium text-navy-900 hover:text-brand-700">
                    {j.title}
                  </Link>
                  <p className="truncate text-xs text-slate-500">
                    {j.company?.name ?? 'Company'} · {timeAgo(j.createdAt)} · {formatDate(j.createdAt)}
                  </p>
                </div>
                <ApprovalBadge status={j.approvalStatus} />
              </li>
            ))}
            {!data.recentJobs.length && <li className="py-3 text-sm text-slate-500">No jobs yet.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
