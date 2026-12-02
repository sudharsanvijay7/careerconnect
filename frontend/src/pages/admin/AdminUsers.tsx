import { useState } from 'react';
import { Search, Users } from 'lucide-react';
import { adminService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync, useDebounce, useDocumentTitle } from '../../hooks';
import { Avatar, Badge, PageHeader, Pagination } from '../../components/ui/Display';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import { FormInput, FormSelect } from '../../components/ui/FormInput';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/Modal';
import { formatDate } from '../../utils/format';
import type { User } from '../../types';

const roleTone = { jobseeker: 'blue', recruiter: 'violet', admin: 'amber' } as const;
const roleLabel = { jobseeker: 'Job Seeker', recruiter: 'Recruiter', admin: 'Admin' } as const;

export default function AdminUsers() {
  useDocumentTitle('Manage Users');
  const { user: me } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [pageState, setPageState] = useState({ key: '', page: 1 });
  const [target, setTarget] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const q = useDebounce(search);

  const filterKey = JSON.stringify([q, role, status]);
  const page = pageState.key === filterKey ? pageState.page : 1;
  const setPage = (p: number) => setPageState({ key: filterKey, page: p });

  const { data, loading, error, reload } = useAsync(
    () => adminService.users({ q, role, status, page, limit: 10 }),
    [q, role, status, page],
  );

  const confirm = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await adminService.setUserActive(target.id, !target.isActive);
      toast.success(`${target.name} has been ${target.isActive ? 'deactivated' : 'activated'}.`);
      setTarget(null);
      reload();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const action = (u: User) =>
    u.id === me?.id || u.role === 'admin' ? (
      <span className="text-xs text-slate-400">—</span>
    ) : (
      <Button size="sm" variant={u.isActive ? 'outline' : 'primary'} onClick={() => setTarget(u)}>
        {u.isActive ? 'Deactivate' : 'Activate'}
      </Button>
    );

  const statusBadge = (u: User) => <Badge tone={u.isActive ? 'green' : 'red'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>;

  return (
    <div className="space-y-6">
      <PageHeader title="Manage users" description="Search accounts, filter by role and control access." />

      <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_180px_180px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-[34px] h-4 w-4 text-slate-400" aria-hidden />
          <FormInput
            label="Search"
            placeholder="Name or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <FormSelect label="Role" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All roles</option>
          <option value="jobseeker">Job seekers</option>
          <option value="recruiter">Recruiters</option>
          <option value="admin">Admins</option>
        </FormSelect>
        <FormSelect label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </FormSelect>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <TableSkeleton />
      ) : !data?.data.length ? (
        <EmptyState icon={Users} title="No users found" description="Try changing your search or filters." />
      ) : (
        <>
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} src={u.photo} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-navy-900">{u.name}</p>
                          <p className="truncate text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><Badge tone={roleTone[u.role]}>{roleLabel[u.role]}</Badge></td>
                    <td className="px-4 py-3">{statusBadge(u)}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3 text-right">{action(u)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 md:hidden">
            {data.data.map((u) => (
              <li key={u.id} className="card p-4">
                <div className="flex items-center gap-3">
                  <Avatar name={u.name} src={u.photo} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-navy-900">{u.name}</p>
                    <p className="truncate text-xs text-slate-500">{u.email}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-2">
                    <Badge tone={roleTone[u.role]}>{roleLabel[u.role]}</Badge>
                    {statusBadge(u)}
                  </div>
                  {action(u)}
                </div>
              </li>
            ))}
          </ul>
          <Pagination meta={data.pagination} onPage={setPage} />
        </>
      )}

      <ConfirmDialog
        open={!!target}
        title={target?.isActive ? 'Deactivate account?' : 'Activate account?'}
        message={
          target?.isActive
            ? `${target.name} will no longer be able to sign in${target.role === 'recruiter' ? ', and their job listings will be hidden' : ''}.`
            : `${target?.name} will regain access to their account.`
        }
        confirmLabel={target?.isActive ? 'Deactivate' : 'Activate'}
        danger={target?.isActive}
        loading={busy}
        onConfirm={confirm}
        onCancel={() => setTarget(null)}
      />
    </div>
  );
}
