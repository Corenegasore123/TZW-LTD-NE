/**
 * @file AuthFooter.jsx
 * Secondary link row below auth forms (sign up / sign in toggles).
 */
import { Link } from 'react-router-dom';

export default function AuthFooter({ children, linkTo, linkLabel }) {
  return (
    <footer className="auth-footer">
      <p>
        {children}{' '}
        {linkTo && linkLabel && (
          <Link to={linkTo} className="auth-footer-link-action">
            {linkLabel}
          </Link>
        )}
      </p>
    </footer>
  );
}
