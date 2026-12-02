import { useState } from 'react';
import { Mail, MailOpen } from 'lucide-react';
import { adminService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAsync, useDocumentTitle } from '../../hooks';
import { Badge, PageHeader, Pagination } from '../../components/ui/Display';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { cn, timeAgo } from '../../utils/format';

export default function AdminMessages() {
  useDocumentTitle('Contact Messages');
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const { data, loading, error, reload, setData } = useAsync(() => adminService.messages({ page, limit: 10 }), [page]);

  const markRead = async (id: string) => {
    try {
      await adminService.markMessageRead(id);
      setData((prev) => (prev ? { ...prev, data: prev.data.map((m) => (m.id === id ? { ...m, isRead: true } : m)) } : prev));
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  const toggle = (id: string, isRead: boolean) => {
    const opening = open !== id;
    setOpen(opening ? id : null);
    if (opening && !isRead) void markRead(id);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Contact messages" description="Messages submitted through the public contact form." />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <ListSkeleton count={4} />
      ) : !data?.data.length ? (
        <EmptyState icon={Mail} title="No messages yet" description="Contact form submissions will appear here." />
      ) : (
        <>
          <ul className="space-y-3">
            {data.data.map((m) => {
              const expanded = open === m.id;
              return (
                <li key={m.id} className={cn('card overflow-hidden', !m.isRead && 'border-l-4 border-l-brand-600')}>
                  <button
                    onClick={() => toggle(m.id, m.isRead)}
                    aria-expanded={expanded}
                    className="flex w-full items-start gap-3 p-4 text-left hover:bg-slate-50"
                  >
                    {m.isRead ? (
                      <MailOpen className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" aria-hidden />
                    ) : (
                      <Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={cn('truncate text-sm text-navy-900', !m.isRead && 'font-semibold')}>{m.subject}</p>
                        {!m.isRead && <Badge tone="blue">New</Badge>}
                      </div>
                      <p className="truncate text-xs text-slate-500">
                        {m.name} · {m.email} · {timeAgo(m.createdAt)}
                      </p>
                      {!expanded && <p className="mt-1 truncate text-sm text-slate-600">{m.message}</p>}
                    </div>
                  </button>
                  {expanded && (
                    <div className="border-t border-slate-100 bg-slate-50 p-4">
                      <p className="whitespace-pre-wrap text-sm text-slate-700">{m.message}</p>
                      <div className="mt-4 flex gap-2">
                        <a
                          href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                          className="inline-flex h-8 items-center rounded-lg bg-brand-600 px-3 text-xs font-medium text-white hover:bg-brand-700"
                        >
                          Reply by email
                        </a>
                        {!m.isRead && (
                          <Button size="sm" variant="outline" onClick={() => markRead(m.id)}>
                            Mark as read
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <Pagination meta={data.pagination} onPage={setPage} />
        </>
      )}
    </div>
  );
}
