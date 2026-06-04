/**
 * @file AuthLayout.jsx
 * 50/50 split auth shell — TZW red brand panel with fire gradient, form on the right.
 */
import { Link, Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Flame, Shield, Bell, ClipboardCheck } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';

const highlights = [
  { icon: Shield, text: 'Secure role-based access' },
  { icon: Bell, text: 'Expiry alerts and reminders' },
  { icon: ClipboardCheck, text: 'Inspection and compliance tracking' },
];

const HERO_COPY = {
  '/login': {
    title: 'Sign in to TZW LTD',
    body: 'Manage extinguishers, inspections, and compliance from one workspace.',
  },
  '/verify-otp': {
    title: 'Verify your sign-in',
    body: 'Enter the code we sent to your email to complete authentication.',
  },
  '/register': {
    title: 'Create your account',
    body: 'For building owners and facility managers. Staff roles are assigned by an administrator.',
  },
  '/forgot-password': {
    title: 'Reset your password',
    body: 'We will email a verification code when the account exists.',
  },
  '/reset-password': {
    title: 'Choose a new password',
    body: 'Use a strong password to protect your fire safety records.',
  },
};

export default function AuthLayout() {
  const { pathname } = useLocation();
  const hero = HERO_COPY[pathname] || HERO_COPY['/login'];
  const isTallForm = pathname === '/register' || pathname === '/reset-password';

  return (
    <div className="flex min-h-screen w-full">
      {/* Left half — TZW red + fire gradient */}
      <aside className="auth-hero-panel relative hidden min-h-screen w-1/2 shrink-0 flex-col justify-between overflow-hidden p-10 xl:p-14 lg:flex">
        <div className="auth-hero-grid absolute inset-0 opacity-30" aria-hidden />

        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
            <Flame className="h-6 w-6 text-fire-300" strokeWidth={1.75} />
          </span>
          <div>
            <p className="font-display text-lg font-bold text-white">TZW LTD</p>
            <p className="text-xs text-white/75">Fire Extinguisher Management</p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-8">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-fire-200">
              TZW LTD PLATFORM            </p>
            <h1 className="font-display text-2xl font-bold leading-snug text-white xl:text-[1.75rem]">
              {hero.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-white/80">{hero.body}</p>
          </div>
          <ul className="space-y-3">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-white/95">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20 backdrop-blur-sm">
                  <Icon className="h-4 w-4 text-fire-200" strokeWidth={1.75} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-white/50">
          © {new Date().getFullYear()} TZW LTD
        </p>
      </aside>

      {/* Right half — form */}
      <div className="flex min-h-screen w-full min-w-0 flex-col bg-slate-50 dark:bg-slate-950 lg:w-1/2">
        <header className="flex shrink-0 items-center justify-between border-b border-slate-200/80 px-6 py-4 dark:border-slate-800 lg:border-b-0 lg:px-10 lg:pt-6">
          <Link to="/login" className="flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm ring-2 ring-brand-500/30">
              <Flame className="h-5 w-5 text-fire-200" strokeWidth={1.75} />
            </span>
            <span className="font-display text-base font-bold text-slate-900 dark:text-white">TZW LTD</span>
          </Link>
          <span className="hidden text-xs font-medium uppercase tracking-wider text-brand-600 dark:text-brand-400 lg:inline">
            Secure access
          </span>
          <ThemeToggle />
        </header>

        <main
          className={`flex flex-1 justify-center px-6 pb-10 lg:px-12 xl:px-16 ${
            isTallForm ? 'items-start overflow-y-auto pt-4' : 'items-center py-8'
          }`}
        >
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`w-full max-w-md ${isTallForm ? 'pb-6' : ''}`}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
