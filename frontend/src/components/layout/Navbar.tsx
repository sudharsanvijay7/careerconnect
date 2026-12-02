import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Briefcase, ChevronDown, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { dashboardPath, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../utils/format';
import { Avatar } from '../ui/Display';
import { ButtonLink } from '../ui/Button';

const links = [
  { to: '/jobs', label: 'Find Jobs' },
  { to: '/companies', label: 'Companies' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2 font-bold" aria-label="CareerConnect home">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
        <Briefcase className="h-4 w-4" aria-hidden />
      </span>
      <span className={cn('text-lg tracking-tight', light ? 'text-white' : 'text-navy-900')}>CareerConnect</span>
    </Link>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // Menus close automatically on navigation because they are keyed to the path they were opened on
  const [openAt, setOpenAt] = useState<string | null>(null);
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const menu = menuAt === pathname;
  const setOpen = (fn: (o: boolean) => boolean) => setOpenAt(fn(open) ? pathname : null);
  const setMenu = (fn: boolean | ((o: boolean) => boolean)) =>
    setMenuAt((typeof fn === 'function' ? fn(menu) : fn) ? pathname : null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuAt(null);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const onLogout = async () => {
    await logout();
    toast.info('You have been signed out.');
    navigate('/');
  };

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    cn(
      'rounded-md px-3 py-2 text-sm font-medium transition-colors',
      isActive ? 'text-brand-700' : 'text-slate-600 hover:text-navy-900',
    );

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={linkCls}>
                {l.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenu((m) => !m)}
                aria-haspopup="menu"
                aria-expanded={menu}
                className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 hover:bg-slate-100"
              >
                <Avatar name={user.name} src={user.photo} size="sm" />
                <span className="max-w-32 truncate text-sm font-medium text-slate-700">{user.name}</span>
                <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden />
              </button>
              {menu && (
                <div role="menu" className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-pop">
                  <Link
                    role="menuitem"
                    to={dashboardPath(user.role)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden /> Dashboard
                  </Link>
                  <button
                    role="menuitem"
                    onClick={onLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <ButtonLink to="/login" variant="ghost">
                Sign in
              </ButtonLink>
              <ButtonLink to="/register">Get started</ButtonLink>
            </>
          )}
        </div>

        <button
          className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white md:hidden">
          <nav className="container-page flex flex-col gap-1 py-3" aria-label="Mobile">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => cn(linkCls({ isActive }), 'py-2.5')}>
                {l.label}
              </NavLink>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-3">
              {user ? (
                <>
                  <ButtonLink to={dashboardPath(user.role)} variant="outline">
                    Dashboard
                  </ButtonLink>
                  <button
                    onClick={onLogout}
                    className="h-10 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <ButtonLink to="/login" variant="outline">
                    Sign in
                  </ButtonLink>
                  <ButtonLink to="/register">Get started</ButtonLink>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
