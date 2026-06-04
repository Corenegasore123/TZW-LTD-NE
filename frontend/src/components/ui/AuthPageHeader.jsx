/**
 * @file AuthPageHeader.jsx
 * Title block for auth forms — a small icon, heading, and supporting copy.
 */
export default function AuthPageHeader({ icon: Icon, title, subtitle }) {
  return (
    <header className="auth-page-header">
      {Icon && (
        <span className="auth-icon-ring" aria-hidden>
          <Icon className="h-5 w-5" strokeWidth={1.75} />
        </span>
      )}
      <h1 className="auth-title">{title}</h1>
      {subtitle && <div className="auth-subtitle">{subtitle}</div>}
    </header>
  );
}
