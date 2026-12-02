import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { useAsync, useDocumentTitle } from '../../hooks';
import { useSavedJobs } from '../../hooks/useSavedJobs';
import { jobService } from '../../services';
import type { JobFilters } from '../../types';
import SearchBar from '../../components/jobs/SearchBar';
import FilterSidebar from '../../components/jobs/FilterSidebar';
import JobCard from '../../components/jobs/JobCard';
import { Button } from '../../components/ui/Button';
import { Pagination } from '../../components/ui/Display';
import { EmptyState, ErrorState, JobCardSkeleton } from '../../components/ui/Feedback';
import { FormSelect } from '../../components/ui/FormInput';

const KEYS = ['q', 'location', 'category', 'employmentType', 'experienceLevel', 'minSalary', 'company'] as const;

export default function Jobs() {
  useDocumentTitle('Find jobs');
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const saved = useSavedJobs();

  const filters: JobFilters = useMemo(() => {
    const f: JobFilters = {
      sort: (params.get('sort') as JobFilters['sort']) ?? undefined,
      page: Number(params.get('page')) || 1,
    };
    for (const k of KEYS) {
      const v = params.get(k);
      if (v) f[k] = v;
    }
    return f;
  }, [params]);

  const update = (patch: Partial<JobFilters>, keepPage = false) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === '' || v === null) next.delete(k);
      else next.set(k, String(v));
    }
    if (!keepPage) next.delete('page');
    setParams(next);
  };

  const result = useAsync(
    () => jobService.list({ ...filters, limit: 10 }),
    [params.toString()],
  );

  const activeCount = KEYS.filter((k) => k !== 'q' && k !== 'location' && filters[k]).length;
  const effectiveSort = filters.sort ?? (filters.q ? 'relevance' : 'latest');

  return (
    <div>
      <div className="bg-navy-900 py-8">
        <div className="container-page">
          <h1 className="mb-4 text-2xl font-semibold text-white">Find jobs</h1>
          <SearchBar
            key={`${filters.q}|${filters.location}`}
            initialQuery={filters.q}
            initialLocation={filters.location}
            onSearch={(q, location) => update({ q, location })}
          />
        </div>
      </div>

      <div className="container-page mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="lg:hidden">
          <Button variant="outline" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
            <SlidersHorizontal className="h-4 w-4" aria-hidden /> Filters{activeCount ? ` (${activeCount})` : ''}
          </Button>
        </div>
        <div className={showFilters ? 'block' : 'hidden lg:block'}>
          <FilterSidebar
            filters={filters}
            onChange={(patch) => update(patch)}
            onReset={() => setParams(new URLSearchParams(filters.q ? { q: filters.q } : {}))}
          />
        </div>

        <section aria-live="polite">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              {result.data ? (
                <>
                  <span className="font-semibold text-navy-900">{result.data.pagination.total}</span> jobs found
                </>
              ) : (
                'Searching…'
              )}
            </p>
            <FormSelect
              aria-label="Sort jobs"
              wrapperClassName="w-44"
              value={effectiveSort}
              onChange={(e) => update({ sort: e.target.value as JobFilters['sort'] })}
            >
              <option value="latest">Latest</option>
              <option value="relevance">Relevance</option>
              <option value="salary">Highest salary</option>
            </FormSelect>
          </div>

          {result.error ? (
            <ErrorState message={result.error} onRetry={result.reload} />
          ) : result.loading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <JobCardSkeleton key={i} />
              ))}
            </div>
          ) : result.data && result.data.data.length ? (
            <>
              <div className="space-y-4">
                {result.data.data.map((job) => (
                  <JobCard key={job.id} job={job} saved={saved.isSaved(job.id)} onToggleSave={saved.toggle} />
                ))}
              </div>
              <Pagination className="mt-8" meta={result.data.pagination} onPage={(p) => update({ page: p }, true)} />
            </>
          ) : (
            <EmptyState
              title="No jobs match your search"
              description="Try different keywords or remove some filters."
              action={
                <Button variant="outline" onClick={() => setParams(new URLSearchParams())}>
                  Clear all filters
                </Button>
              }
            />
          )}
        </section>
      </div>
    </div>
  );
}
