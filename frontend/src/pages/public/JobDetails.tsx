import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bookmark, BookmarkCheck, CalendarClock, CheckCircle2, Clock, ExternalLink, MapPin, Wallet } from 'lucide-react';
import { useAsync, useDocumentTitle } from '../../hooks';
import { useSavedJobs } from '../../hooks/useSavedJobs';
import { useAuth } from '../../context/AuthContext';
import { jobService } from '../../services';
import { daysUntil, formatDate, formatSalary, timeAgo } from '../../utils/format';
import JobCard from '../../components/jobs/JobCard';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Avatar, Badge } from '../../components/ui/Display';
import { ErrorState, LoadingSpinner } from '../../components/ui/Feedback';

function Section({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="mt-3 space-y-2">
        {items.map((t, i) => (
          <li key={i} className="flex gap-2.5 text-sm text-slate-700">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden />
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function JobDetails() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const saved = useSavedJobs();
  const [, force] = useState(0);
  const job = useAsync(() => jobService.get(id), [id, user?.id]);
  const similar = useAsync(() => jobService.similar(id), [id]);
  useDocumentTitle(job.data?.title ?? 'Job details');

  if (job.loading) return <LoadingSpinner className="min-h-[50vh]" />;
  if (job.error || !job.data) {
    return (
      <div className="container-page py-16">
        <ErrorState message={job.error ?? 'This job could not be found.'} onRetry={job.reload} />
        <p className="text-center">
          <Link to="/jobs" className="text-sm font-medium text-brand-700 hover:underline">
            Browse all jobs
          </Link>
        </p>
      </div>
    );
  }

  const j = job.data;
  const isSeeker = user?.role === 'jobseeker';
  const isSaved = saved.isSaved(j.id) || (j.isSaved === true && !isSeeker);
  const remaining = daysUntil(j.deadline);
  const expired = remaining !== null && remaining < 0;
  const unavailable = !j.isActive || j.approvalStatus !== 'approved' || expired;

  const onApply = () => {
    if (!user) navigate('/login', { state: { from: `/jobs/${j.id}/apply` } });
    else navigate(`/jobs/${j.id}/apply`);
  };

  return (
    <div className="container-page py-8">
      <Link to="/jobs" className="text-sm font-medium text-slate-500 hover:text-brand-700">
        ← Back to jobs
      </Link>

      {unavailable && (
        <div role="status" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This listing is not currently accepting applications
          {j.approvalStatus !== 'approved' ? ` (status: ${j.approvalStatus})` : expired ? ' (deadline passed)' : ''}.
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <article className="card p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <Avatar name={j.company?.name ?? 'Company'} src={j.company?.logo} size="xl" square />
            <div className="min-w-0">
              <h1 className="text-2xl font-bold sm:text-3xl">{j.title}</h1>
              <p className="mt-1 text-slate-600">
                {j.company ? (
                  <Link to={`/companies/${j.company.id}`} className="font-medium text-brand-700 hover:underline">
                    {j.company.name}
                  </Link>
                ) : (
                  'Company'
                )}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-slate-400" aria-hidden />{j.location}</span>
            <span className="inline-flex items-center gap-1.5"><Wallet className="h-4 w-4 text-slate-400" aria-hidden />{formatSalary(j)}</span>
            <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-slate-400" aria-hidden />Posted {timeAgo(j.createdAt)}</span>
            {j.deadline && (
              <span className="inline-flex items-center gap-1.5"><CalendarClock className="h-4 w-4 text-slate-400" aria-hidden />Apply by {formatDate(j.deadline)}</span>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge tone="blue">{j.employmentType}</Badge>
            <Badge>{j.experienceLevel}</Badge>
            <Badge>{j.category}</Badge>
          </div>

          <section className="mt-8">
            <h2 className="text-lg font-semibold">About the role</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">{j.description}</p>
          </section>
          <Section title="Responsibilities" items={j.responsibilities} />
          <Section title="Requirements" items={j.requirements} />
          {j.skills.length > 0 && (
            <section className="mt-8">
              <h2 className="text-lg font-semibold">Skills</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {j.skills.map((s) => (
                  <Badge key={s} tone="blue">{s}</Badge>
                ))}
              </div>
            </section>
          )}
          <Section title="Benefits" items={j.benefits} />
        </article>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card space-y-3 p-5">
            {j.hasApplied ? (
              <div className="rounded-lg bg-emerald-50 p-3 text-center text-sm font-medium text-emerald-700">
                You&apos;ve already applied to this job
              </div>
            ) : user && !isSeeker ? (
              <p className="rounded-lg bg-slate-50 p-3 text-center text-sm text-slate-600">
                Sign in with a job seeker account to apply.
              </p>
            ) : (
              <Button size="lg" className="w-full" onClick={onApply} disabled={unavailable}>
                Apply now
              </Button>
            )}
            {j.hasApplied && (
              <ButtonLink to="/applications" variant="outline" className="w-full">
                Track application
              </ButtonLink>
            )}
            <Button
              variant="outline"
              className="w-full"
              onClick={async () => {
                await saved.toggle(j);
                force((n) => n + 1);
              }}
            >
              {isSaved ? <BookmarkCheck className="h-4 w-4 text-brand-600" /> : <Bookmark className="h-4 w-4" />}
              {isSaved ? 'Saved' : 'Save job'}
            </Button>
          </div>

          {j.company && (
            <div className="card p-5">
              <h2 className="text-sm font-semibold">About {j.company.name}</h2>
              <p className="mt-2 line-clamp-5 text-sm text-slate-600">{j.company.description || 'No description provided.'}</p>
              <dl className="mt-3 space-y-1 text-sm text-slate-600">
                {j.company.industry && <div><dt className="inline font-medium">Industry: </dt><dd className="inline">{j.company.industry}</dd></div>}
                {j.company.size && <div><dt className="inline font-medium">Size: </dt><dd className="inline">{j.company.size}</dd></div>}
              </dl>
              <div className="mt-3 flex flex-wrap gap-3 text-sm font-medium text-brand-700">
                <Link to={`/companies/${j.company.id}`} className="hover:underline">Company profile</Link>
                {j.company.website && (
                  <a href={j.company.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">
                    Website <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  </a>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      {similar.data && similar.data.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold">Similar jobs</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {similar.data.map((s) => (
              <JobCard key={s.id} job={s} saved={saved.isSaved(s.id)} onToggleSave={saved.toggle} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
