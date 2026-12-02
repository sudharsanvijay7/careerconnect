import { useState, type FormEvent } from 'react';
import { MapPin, Search } from 'lucide-react';
import { Button } from '../ui/Button';
import { cn } from '../../utils/format';

interface Props {
  initialQuery?: string;
  initialLocation?: string;
  onSearch: (q: string, location: string) => void;
  className?: string;
}

export default function SearchBar({ initialQuery = '', initialLocation = '', onSearch, className }: Props) {
  const [q, setQ] = useState(initialQuery);
  const [location, setLocation] = useState(initialLocation);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(q.trim(), location.trim());
  };

  return (
    <form
      onSubmit={submit}
      role="search"
      className={cn('flex flex-col gap-2 rounded-xl bg-white p-2 shadow-pop sm:flex-row sm:items-center', className)}
    >
      <label className="flex flex-1 items-center gap-2 rounded-lg px-3">
        <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden />
        <span className="sr-only">Job title, skill or company</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Job title, skill or company"
          className="h-11 w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
        />
      </label>
      <div className="hidden h-6 w-px bg-slate-200 sm:block" />
      <label className="flex flex-1 items-center gap-2 rounded-lg px-3">
        <MapPin className="h-5 w-5 shrink-0 text-slate-400" aria-hidden />
        <span className="sr-only">Location</span>
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="City or remote"
          className="h-11 w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
        />
      </label>
      <Button type="submit" size="lg" className="sm:px-8">
        Search
      </Button>
    </form>
  );
}
