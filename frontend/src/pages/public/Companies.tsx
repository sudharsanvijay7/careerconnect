import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Search } from 'lucide-react';
import { useAsync, useDebounce, useDocumentTitle } from '../../hooks';
import { companyService } from '../../services';
import { Avatar } from '../../components/ui/Display';
import { Pagination } from '../../components/ui/Display';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/Feedback';

export default function Companies() {
  useDocumentTitle('Companies');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebounce(q, 350);
  const result = useAsync(() => companyService.list({ q: debounced, page, limit: 12 }), [debounced, page]);

  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-bold">Companies hiring on CareerConnect</h1>
      <p className="mt-2 text-slate-600">Explore employers and see the roles they have open right now.</p>

      <div className="relative mt-6 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
        <input
          type="search"
          aria-label="Search companies"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Search companies"
          className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
        />
      </div>

      <div className="mt-8">
        {result.error ? (
          <ErrorState message={result.error} onRetry={result.reload} />
        ) : result.loading ? (
          <ListSkeleton count={6} />
        ) : result.data && result.data.data.length ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {result.data.data.map((c) => (
                <Link key={c.id} to={`/companies/${c.id}`} className="card flex flex-col p-5 transition hover:border-brand-500/40 hover:shadow-pop">
                  <div className="flex items-center gap-4">
                    <Avatar name={c.name} src={c.logo} size="lg" square />
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold">{c.name}</h2>
                      <p className="truncate text-sm text-slate-500">{c.industry || 'Company'}</p>
                    </div>
                  </div>
                  <p className="mt-4 line-clamp-3 text-sm text-slate-600">{c.description || 'No description provided yet.'}</p>
                  <div className="mt-4 flex items-center justify-between text-sm">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <MapPin className="h-4 w-4" aria-hidden /> {c.location || 'Remote'}
                    </span>
                    <span className="font-medium text-brand-700">{c.openJobs ?? 0} open jobs</span>
                  </div>
                </Link>
              ))}
            </div>
            <Pagination className="mt-8" meta={result.data.pagination} onPage={setPage} />
          </>
        ) : (
          <EmptyState title="No companies found" description="Try a different search term." />
        )}
      </div>
    </div>
  );
}
