import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Flame, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ROLE_LABELS } from '../constants/roles';
import ThemeToggle from '../components/ThemeToggle';
import ConfirmDialog from '../components/admin/ConfirmDialog';

/** Build two-letter initials from display name for the sidebar avatar. */
function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

/** Track desktop breakpoint so sidebar collapse only applies on large screens. */
function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches,
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

export default function DashboardLayout({ title, subtitle, navItems, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  /** Expanded (labels visible) on desktop by default; icon-only on smaller viewports. */
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== 'undefined' && !window.matchMedia('(min-width: 1024px)').matches,
  );
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const initials = useMemo(() => getInitials(user?.fullName), [user?.fullName]);
  const roleLabel = ROLE_LABELS[user?.role] || user?.role;

  useEffect(() => {
    if (!isDesktop) setCollapsed(true);
  }, [isDesktop]);

  const narrow = collapsed;
  const showLabels = !narrow;

  const performLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login');
    } finally {
      setLoggingOut(false);
      setLogoutConfirmOpen(false);
    }
  };

  const sidebarWidth = narrow ? 'w-[4.5rem]' : 'w-64';
  const mainPadding = narrow ? 'pl-[4.5rem]' : 'pl-64';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200/90 bg-white transition-[width] duration-200 ease-out dark:border-slate-800 dark:bg-slate-900 ${sidebarWidth}`}
        aria-label="Main navigation"
      >
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-200/90 px-2 dark:border-slate-800 sm:px-3 lg:h-16 lg:px-4">
          <span className="mx-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white lg:mx-0">
            <Flame className="h-5 w-5" strokeWidth={2.25} />
          </span>
          {showLabels && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white">TZW LTD</p>
              <p className="truncate text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {roleLabel}
              </p>
            </div>
          )}
        </div>

        <nav className="sidebar-nav-scroll flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={narrow ? item.label : undefined}
              className={({ isActive }) =>
                `dashboard-nav-link relative ${narrow ? 'justify-center px-2' : ''} ${isActive ? 'dashboard-nav-link--active' : 'dashboard-nav-link--idle'}`
              }
            >
              <item.icon className="h-[1.125rem] w-[1.125rem] shrink-0" strokeWidth={2} />
              {showLabels && <span className="flex-1 truncate">{item.label}</span>}
              {showLabels && item.badge > 0 && (
                <span className="rounded-md bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
              {narrow && item.badge > 0 && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-brand-600" aria-hidden />
              )}
            </NavLink>
          ))}
        </nav>

        <div className="shrink-0 border-t border-slate-200/90 p-2 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="mb-2 flex w-full items-center justify-center rounded-lg py-2 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
          </button>

          {showLabels && (
            <div className="mb-2 flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/80 px-2.5 py-2 dark:border-slate-700/80 dark:bg-slate-800/50">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{user?.fullName}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
              </div>
            </div>
          )}

          <div className={`flex gap-1.5 ${showLabels ? '' : 'flex-col items-center'}`}>
            <ThemeToggle className="shrink-0" />
            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(true)}
              className={`btn-secondary min-h-0 py-2 text-xs ${showLabels ? 'flex-1' : 'w-full justify-center p-2'}`}
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
              {showLabels && <span>Sign out</span>}
            </button>
          </div>
        </div>
      </aside>

      <div className={`flex min-h-screen min-w-0 flex-col transition-[padding] duration-200 ${mainPadding}`}>
        {(title || subtitle) && (
          <header className="sticky top-0 z-20 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
            <div className="px-4 py-4 sm:px-6 lg:px-8">
              {title && (
                <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="mt-0.5 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
              )}
            </div>
          </header>
        )}

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      <ConfirmDialog
        open={logoutConfirmOpen}
        variant="warning"
        title="Sign out?"
        message="You will leave your dashboard and need to sign in again to access your account."
        confirmLabel="Sign out"
        cancelLabel="Stay signed in"
        loading={loggingOut}
        onConfirm={performLogout}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
    </div>
  );
}
