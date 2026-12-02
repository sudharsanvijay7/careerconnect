import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Briefcase, Building2, ClipboardCheck, Search, Send, UserPlus, Users } from 'lucide-react';
import { useAsync, useDocumentTitle } from '../../hooks';
import { useSavedJobs } from '../../hooks/useSavedJobs';
import { companyService, jobService } from '../../services';
import SearchBar from '../../components/jobs/SearchBar';
import JobCard from '../../components/jobs/JobCard';
import { ButtonLink } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Display';
import { EmptyState, ErrorState, JobCardSkeleton } from '../../components/ui/Feedback';

const STEPS = [
  { icon: UserPlus, title: 'Create your profile', text: 'Sign up in a minute, add your skills and upload your resume once.' },
  { icon: Search, title: 'Find the right role', text: 'Search and filter by skill, location, salary and experience level.' },
  { icon: Send, title: 'Apply with confidence', text: 'Send your application and track every status change in one place.' },
];

export default function Home() {
  useDocumentTitle('Find your next opportunity');
  const navigate = useNavigate();
  const saved = useSavedJobs();
  const stats = useAsync(() => jobService.stats(), []);
  const featured = useAsync(() => jobService.list({ limit: 6, sort: 'latest' }), []);
  const companies = useAsync(() => companyService.list({ limit: 6 }), []);

  const search = (q: string, location: string) => {
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (location) p.set('location', location);
    navigate(`/jobs?${p.toString()}`);
  };

  const counters = [
    { label: 'Open jobs', value: stats.data?.stats.jobs, icon: Briefcase },
    { label: 'Companies', value: stats.data?.stats.companies, icon: Building2 },
    { label: 'Job seekers', value: stats.data?.stats.jobSeekers, icon: Users },
    { label: 'Applications sent', value: stats.data?.stats.applications, icon: ClipboardCheck },
  ];

  return (
    <>
      <section className="bg-navy-900 text-white">
        <div className="container-page py-16 sm:py-24">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-brand-100">Hiring made human</p>
            <h1 className="mt-3 text-4xl font-bold leading-tight text-white sm:text-5xl">
              Find work you&apos;re proud of, with teams who are hiring now.
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-slate-300">
              CareerConnect connects skilled professionals with growing companies. Search real openings, apply in
              minutes and follow your application from first click to offer.
            </p>
          </div>
          <SearchBar onSearch={search} className="mt-8 max-w-4xl" />
          <p className="mt-4 text-sm text-slate-400">
            Popular:{' '}
            {['React', 'Node.js', 'Data Science', 'Cloud'].map((t, i) => (
              <span key={t}>
                {i > 0 && ', '}
                <Link to={`/jobs?q=${encodeURIComponent(t)}`} className="text-slate-200 underline-offset-2 hover:underline">
                  {t}
                </Link>
              </span>
            ))}
          </p>
        </div>
      </section>

      <section aria-label="Platform statistics" className="border-b border-slate-200 bg-white">
        <div className="container-page grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
          {counters.map(({ label, value, icon: Icon }) => (
            <div key={label} className="flex items-center gap-3">
              <div className="rounded-lg bg-brand-50 p-2.5 text-brand-600">
                <Icon className="h-5 w-5" aria-hidden />
              </div>
              <div>
                <p className="text-2xl font-semibold text-navy-900">{value === undefined ? '–' : value.toLocaleString()}</p>
                <p className="text-sm text-slate-500">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page mt-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">Featured jobs</h2>
            <p className="mt-1 text-sm text-slate-500">The latest approved openings from verified companies.</p>
          </div>
          <Link to="/jobs" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
            View all <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        {featured.error ? (
          <ErrorState message={featured.error} onRetry={featured.reload} />
        ) : featured.loading ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <JobCardSkeleton key={i} />
            ))}
          </div>
        ) : featured.data && featured.data.data.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {featured.data.data.map((job) => (
              <JobCard key={job.id} job={job} saved={saved.isSaved(job.id)} onToggleSave={saved.toggle} />
            ))}
          </div>
        ) : (
          <EmptyState title="No jobs posted yet" description="Check back soon, new roles are added every day." />
        )}
      </section>

      <section className="container-page mt-16">
        <h2 className="text-2xl font-semibold">Popular categories</h2>
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(stats.data?.categories ?? []).map((c) => (
            <Link
              key={c.name}
              to={`/jobs?category=${encodeURIComponent(c.name)}`}
              className="card flex items-center justify-between p-4 transition hover:border-brand-500/50 hover:shadow-pop"
            >
              <span className="text-sm font-medium text-navy-900">{c.name}</span>
              <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                {c.count} {c.count === 1 ? 'job' : 'jobs'}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-16 bg-white py-14">
        <div className="container-page">
          <h2 className="text-center text-2xl font-semibold">How CareerConnect works</h2>
          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <div key={title} className="text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-white">
                  <Icon className="h-5 w-5" aria-hidden />
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-brand-600">Step {i + 1}</p>
                <h3 className="mt-1 text-lg font-semibold">{title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm text-slate-500">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page mt-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-semibold">Featured companies</h2>
          <Link to="/companies" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
            All companies <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(companies.data?.data ?? []).map((c) => (
            <Link key={c.id} to={`/companies/${c.id}`} className="card flex items-center gap-4 p-4 transition hover:shadow-pop">
              <Avatar name={c.name} src={c.logo} size="lg" square />
              <div className="min-w-0">
                <p className="truncate font-semibold text-navy-900">{c.name}</p>
                <p className="truncate text-sm text-slate-500">{c.industry || 'Company'} · {c.location || 'Remote'}</p>
                <p className="text-xs font-medium text-brand-700">{c.openJobs ?? 0} open jobs</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-page mt-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-navy-900 p-8 text-white sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-2xl font-semibold text-white">Hiring? Reach qualified candidates today.</h2>
            <p className="mt-2 text-slate-300">Post a job, review applicants and move them through your pipeline.</p>
          </div>
          <ButtonLink to="/register?role=recruiter" size="lg" className="bg-white !text-navy-900 hover:!bg-slate-100">
            Start hiring
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
