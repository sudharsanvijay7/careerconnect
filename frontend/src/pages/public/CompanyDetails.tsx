import { Link, useParams } from 'react-router-dom';
import { ExternalLink, Factory, MapPin, Users } from 'lucide-react';
import { useAsync, useDocumentTitle } from '../../hooks';
import { useSavedJobs } from '../../hooks/useSavedJobs';
import { companyService } from '../../services';
import JobCard from '../../components/jobs/JobCard';
import { Avatar } from '../../components/ui/Display';
import { EmptyState, ErrorState, LoadingSpinner } from '../../components/ui/Feedback';

export default function CompanyDetails() {
  const { id = '' } = useParams();
  const saved = useSavedJobs();
  const result = useAsync(() => companyService.get(id), [id]);
  useDocumentTitle(result.data?.company.name ?? 'Company');

  if (result.loading) return <LoadingSpinner className="min-h-[50vh]" />;
  if (result.error || !result.data) {
    return (
      <div className="container-page py-16">
        <ErrorState message={result.error ?? 'Company not found.'} onRetry={result.reload} />
        <p className="text-center">
          <Link to="/companies" className="text-sm font-medium text-brand-700 hover:underline">All companies</Link>
        </p>
      </div>
    );
  }
  const { company: c, jobs } = result.data;

  return (
    <div className="container-page py-8">
      <Link to="/companies" className="text-sm font-medium text-slate-500 hover:text-brand-700">← All companies</Link>
      <div className="card mt-4 p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <Avatar name={c.name} src={c.logo} size="xl" square />
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">{c.name}</h1>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
              {c.industry && <span className="inline-flex items-center gap-1.5"><Factory className="h-4 w-4 text-slate-400" aria-hidden />{c.industry}</span>}
              {c.location && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-slate-400" aria-hidden />{c.location}</span>}
              {c.size && <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-slate-400" aria-hidden />{c.size} employees</span>}
              {c.website && (
                <a href={c.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline">
                  Website <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
              )}
            </div>
          </div>
        </div>
        {c.description && <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-slate-700">{c.description}</p>}
      </div>

      <h2 className="mb-4 mt-10 text-xl font-semibold">Open positions ({jobs.length})</h2>
      {jobs.length ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {jobs.map((j) => (
            <JobCard key={j.id} job={{ ...j, company: j.company ?? c }} saved={saved.isSaved(j.id)} onToggleSave={saved.toggle} />
          ))}
        </div>
      ) : (
        <EmptyState title="No open positions" description="This company has no active listings right now." />
      )}
    </div>
  );
}
