/**
 * @file LoginPage.jsx
 * Sign in with email and password — refresh token stored in httpOnly cookie.
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, LogIn } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import PasswordInput from '../../components/PasswordInput';
import AuthCard from '../../components/ui/AuthCard';
import AuthPageHeader from '../../components/ui/AuthPageHeader';
import AuthFormField from '../../components/ui/AuthFormField';
import AuthFormAlert from '../../components/ui/AuthFormAlert';
import AuthFooter from '../../components/ui/AuthFooter';
import { validateLoginForm, normalizeEmail } from '../../utils/formValidation';
import { parseApiError } from '../../utils/apiError';
import { setLoginOtpPending } from '../../utils/loginOtpPending';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const clearErrors = () => {
    setFormError('');
    setFieldErrors({});
  };

  const updateField = (key) => (e) => {
    clearErrors();
    setForm({ ...form, [key]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    clearErrors();
    const { valid, fieldErrors: fe } = validateLoginForm(form);
    if (!valid) {
      setFieldErrors(fe);
      setFormError(Object.values(fe)[0] || 'Please fix the errors below');
      return;
    }
    setLoading(true);
    try {
      const email = normalizeEmail(form.email);
      const { otpRequired, email: pendingEmail, emailSent, devOtpCode } = await login(
        email,
        form.password,
      );
      if (otpRequired) {
        setLoginOtpPending(pendingEmail || email, { emailSent, devOtpCode });
        if (emailSent) {
          toast.success('We emailed you a verification code — check inbox and spam');
        } else if (devOtpCode) {
          toast.success('Email not sent — your dev verification code is on the next screen');
        } else {
          toast.success('Continue to enter your verification code');
        }
        navigate('/verify-otp');
        return;
      }
      // Fallback (OTP disabled server-side) — go straight in.
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      const { message, fieldErrors: fe } = parseApiError(err, 'Login failed');
      setFormError(message);
      setFieldErrors(fe);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard>
      <AuthPageHeader
        icon={LogIn}
        title="Welcome back"
        subtitle="Enter your credentials to access your TZW LTD workspace."
      />

      <form onSubmit={handleSubmit} className="auth-form-stack">
        <AuthFormAlert message={formError} />
        <AuthFormField
          id="email"
          label="Email address"
          icon={Mail}
          type="email"
          required
          autoComplete="email"
          value={form.email}
          onChange={updateField('email')}
          placeholder="you@company.com"
          error={fieldErrors.email}
        />
        <PasswordInput
          id="password"
          label="Password"
          value={form.password}
          onChange={updateField('password')}
          autoComplete="current-password"
          placeholder="Your password"
          error={fieldErrors.password}
        />
        <div className="auth-form-row">
          <span className="text-slate-500 dark:text-slate-500" />
          <Link to="/forgot-password" className="auth-link-muted font-semibold text-brand-600 dark:text-brand-400">
            Forgot password?
          </Link>
        </div>
        <div className="auth-form-actions">
          <button type="submit" disabled={loading} className="btn-auth">
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </div>
      </form>

      <AuthFooter linkTo="/register" linkLabel="Create an account">
        New to TZW LTD?
      </AuthFooter>
    </AuthCard>
  );
}
