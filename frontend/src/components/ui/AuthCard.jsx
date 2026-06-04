/**
 * @file AuthCard.jsx
 * Elevated form container for all public auth screens.
 */
export default function AuthCard({ children, className = '', wide = false }) {
  return (
    <div
      className={[
        'auth-card',
        wide ? 'auth-card-wide' : '',
        className,
      ].filter(Boolean).join(' ')}
    >
      {children}
    </div>
  );
}
