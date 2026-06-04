import { Flame, ArrowLeft } from 'lucide-react';
import ThemeToggle from '../../components/ThemeToggle';

export default function NotFoundPage() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,_rgba(220,38,38,0.08)_0%,_transparent_55%)] dark:bg-[radial-gradient(ellipse_at_50%_0%,_rgba(220,38,38,0.12)_0%,_transparent_55%)]" />
      <div className="pointer-events-none absolute -right-20 top-1/4 h-64 w-64 rounded-full bg-brand-500/5 blur-3xl" />
      <div className="pointer-events-none absolute -left-16 bottom-1/4 h-48 w-48 rounded-full bg-brand-600/5 blur-3xl" />

      <header className="relative z-10 flex items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <Flame className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold text-slate-900 dark:text-white">TZW LTD</span>
        </div>
        <ThemeToggle />
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-20">
        <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-10 text-center shadow-[0_8px_40px_-12px_rgba(15,23,42,0.12)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
          <p className="text-7xl font-black leading-none tracking-tighter text-brand-600 dark:text-brand-500">404</p>
          <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">Page not found</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            This page doesn&apos;t exist or may have been moved. Use the button below to return to where you were.
          </p>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="btn-primary mx-auto mt-8 min-w-[200px] py-3"
          >
            <ArrowLeft className="h-4 w-4" />
            Go back
          </button>
        </div>
      </main>
    </div>
  );
}
