import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ApplicationStatus, ApprovalStatus, PageMeta } from '../../types';
import { resolveFileUrl } from '../../services/api';
import { cn, initials } from '../../utils/format';

export function Badge({
  children,
  tone = 'slate',
  className,
}: {
  children: ReactNode;
  tone?: 'slate' | 'blue' | 'green' | 'amber' | 'red' | 'violet';
  className?: string;
}) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700',
    blue: 'bg-brand-50 text-brand-700',
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
    violet: 'bg-violet-50 text-violet-700',
  };
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', tones[tone], className)}>
      {children}
    </span>
  );
}

const statusTone: Record<ApplicationStatus, 'slate' | 'blue' | 'green' | 'amber' | 'red' | 'violet'> = {
  Applied: 'blue',
  'Under Review': 'amber',
  Shortlisted: 'violet',
  Interview: 'violet',
  Rejected: 'red',
  Hired: 'green',
};

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return <Badge tone={statusTone[status]}>{status}</Badge>;
}

export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  const tone = status === 'approved' ? 'green' : status === 'pending' ? 'amber' : 'red';
  return <Badge tone={tone}>{status[0]!.toUpperCase() + status.slice(1)}</Badge>;
}

export function Avatar({
  name,
  src,
  size = 'md',
  square,
  className,
}: {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  square?: boolean;
  className?: string;
}) {
  const sizes = { sm: 'h-8 w-8 text-xs', md: 'h-11 w-11 text-sm', lg: 'h-14 w-14 text-base', xl: 'h-24 w-24 text-2xl' };
  const shape = square ? 'rounded-xl' : 'rounded-full';
  const url = resolveFileUrl(src);
  if (url) {
    return <img src={url} alt={name} loading="lazy" className={cn('shrink-0 border border-slate-200 bg-white object-cover', sizes[size], shape, className)} />;
  }
  return (
    <div
      aria-label={name}
      className={cn('flex shrink-0 items-center justify-center bg-brand-100 font-semibold text-brand-700', sizes[size], shape, className)}
    >
      {initials(name)}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = 'blue',
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  hint?: string;
  tone?: 'blue' | 'green' | 'amber' | 'violet' | 'slate';
}) {
  const tones = {
    blue: 'bg-brand-50 text-brand-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    violet: 'bg-violet-50 text-violet-600',
    slate: 'bg-slate-100 text-slate-600',
  };
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={cn('rounded-lg p-3', tones[tone])}>
        <Icon className="h-5 w-5" aria-hidden />
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-semibold text-navy-900">{value}</p>
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}

export function Pagination({
  meta,
  onPage,
  className,
}: {
  meta: PageMeta;
  onPage: (p: number) => void;
  className?: string;
}) {
  if (meta.totalPages <= 1) return null;
  const { page, totalPages } = meta;
  const pages = new Set<number>([1, totalPages, page - 1, page, page + 1]);
  const list = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  const btn =
    'inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-medium transition-colors disabled:opacity-40';
  return (
    <nav aria-label="Pagination" className={cn('flex items-center justify-center gap-1.5', className)}>
      <button className={cn(btn, 'border-slate-300 bg-white hover:bg-slate-50')} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
        <ChevronLeft className="h-4 w-4" />
      </button>
      {list.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - list[i - 1]! > 1 && <span className="px-1 text-slate-400">…</span>}
          <button
            onClick={() => onPage(p)}
            aria-current={p === page ? 'page' : undefined}
            className={cn(btn, p === page ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50')}
          >
            {p}
          </button>
        </span>
      ))}
      <button className={cn(btn, 'border-slate-300 bg-white hover:bg-slate-50')} disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page">
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}
