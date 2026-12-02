import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDocumentTitle } from '../../hooks';
import { Avatar, Badge, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { formatDate } from '../../utils/format';

export default function AdminProfile() {
  useDocumentTitle('Admin Profile');
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  if (!user) return null;

  const onLogout = async () => {
    await logout();
    toast.info('You have been signed out.');
    navigate('/');
  };

  const rows: [string, string][] = [
    ['Email', user.email],
    ['Role', 'Administrator'],
    ['Member since', formatDate(user.createdAt)],
    ['Last sign-in', user.lastLoginAt ? formatDate(user.lastLoginAt) : '—'],
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Admin profile" description="Your administrator account." />
      <section className="card p-6">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} src={user.photo} size="xl" />
          <div>
            <h2 className="text-xl font-semibold">{user.name}</h2>
            <Badge tone="amber" className="mt-1">Administrator</Badge>
          </div>
        </div>
        <dl className="mt-6 divide-y divide-slate-100 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-3">
              <dt className="text-slate-500">{k}</dt>
              <dd className="break-all text-right font-medium text-navy-900">{v}</dd>
            </div>
          ))}
        </dl>
        <Button variant="danger" className="mt-6" onClick={onLogout}>
          <LogOut className="h-4 w-4" aria-hidden /> Sign out
        </Button>
      </section>
    </div>
  );
}
