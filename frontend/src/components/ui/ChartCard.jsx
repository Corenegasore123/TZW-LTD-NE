export default function ChartCard({ title, description, children, action }) {
  return (
    <div className="card flex flex-col">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
          {description && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
        </div>
        {action}
      </div>
      <div className="min-h-[260px] flex-1">{children}</div>
    </div>
  );
}
