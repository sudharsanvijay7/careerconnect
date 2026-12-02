import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, Clock, MapPin, Wallet } from 'lucide-react';
import type { Job } from '../../types';
import { cn, formatSalary, timeAgo } from '../../utils/format';
import { Avatar, Badge } from '../ui/Display';

interface Props {
  job: Job;
  /** When provided a bookmark toggle is shown. */
  onToggleSave?: (job: Job) => void;
  saved?: boolean;
  className?: string;
}

export default function JobCard({ job, onToggleSave, saved, className }: Props) {
  const companyName = job.company?.name ?? 'Company';
  return (
    <article className={cn('card p-5 transition hover:border-brand-500/40 hover:shadow-pop', className)}>
      <div className="flex items-start gap-4">
        <Avatar name={companyName} src={job.company?.logo} size="lg" square />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold">
                <Link to={`/jobs/${job.id}`} className="hover:text-brand-700 focus-visible:underline">
                  {job.title}
                </Link>
              </h3>
              <p className="truncate text-sm text-slate-500">
                {job.company ? (
                  <Link to={`/companies/${job.company.id}`} className="hover:underline">
                    {companyName}
                  </Link>
                ) : (
                  companyName
                )}
              </p>
            </div>
            {onToggleSave && (
              <button
                onClick={() => onToggleSave(job)}
                aria-label={saved ? 'Remove from saved jobs' : 'Save job'}
                aria-pressed={saved}
                className={cn(
                  'rounded-lg p-2 transition-colors',
                  saved ? 'text-brand-600 hover:bg-brand-50' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700',
                )}
              >
                {saved ? <BookmarkCheck className="h-5 w-5" /> : <Bookmark className="h-5 w-5" />}
              </button>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-slate-400" aria-hidden /> {job.location}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Wallet className="h-4 w-4 text-slate-400" aria-hidden /> {formatSalary(job)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-slate-400" aria-hidden /> {timeAgo(job.createdAt)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge tone="blue">{job.employmentType}</Badge>
            <Badge>{job.experienceLevel}</Badge>
            {job.skills.slice(0, 3).map((s) => (
              <Badge key={s}>{s}</Badge>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
