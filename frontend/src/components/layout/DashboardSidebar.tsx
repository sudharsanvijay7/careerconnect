import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Bookmark,
  Briefcase,
  Building2,
  FileText,
  LayoutDashboard,
  Mail,
  PlusCircle,
  ShieldCheck,
  User as UserIcon,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils/format';
import { Avatar } from '../ui/Display';
import type { Role } from '../../types';

interface Item {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const NAV: Record<Role, Item[]> = {
  jobseeker: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/applications', label: 'My Applications', icon: FileText },
    { to: '/saved-jobs', label: 'Saved Jobs', icon: Bookmark },
    { to: '/profile', label: 'My Profile', icon: UserIcon },
    { to: '/jobs', label: 'Browse Jobs', icon: Briefcase },
  ],
  recruiter: [
    { to: '/recruiter', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/recruiter/jobs', label: 'Manage Jobs', icon: Briefcase, end: true },
    { to: '/recruiter/jobs/new', label: 'Post a Job', icon: PlusCircle },
    { to: '/recruiter/applicants', label: 'Applicants', icon: Users },
    { to: '/recruiter/company', label: 'Company Profile', icon: Building2 },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: BarChart3, end: true },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/jobs', label: 'Jobs', icon: Briefcase },
    { to: '/admin/applications', label: 'Applications', icon: FileText },
    { to: '/admin/messages', label: 'Messages', icon: Mail },
    { to: '/admin/profile', label: 'Profile', icon: ShieldCheck },
  ],
};

const ROLE_LABEL: Record<Role, string> = { jobseeker: 'Job Seeker', recruiter: 'Recruiter', admin: 'Administrator' };

export default function DashboardSidebar() {
  const { user } = useAuth();
  if (!user) return null;
  const items = NAV[user.role];

  return (
    <aside className="lg:w-60 lg:shrink-0">
      <div className="card hidden items-center gap-3 p-4 lg:flex">
        <Avatar name={user.name} src={user.photo} size="md" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-navy-900">{user.name}</p>
          <p className="text-xs text-slate-500">{ROLE_LABEL[user.role]}</p>
        </div>
      </div>
      <nav
        aria-label="Dashboard"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:mt-4 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0 lg:pb-0"
      >
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 lg:bg-transparent lg:ring-0',
              )
            }
          >
            <Icon className="h-4 w-4" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
