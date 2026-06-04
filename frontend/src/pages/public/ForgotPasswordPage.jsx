/**
 * @file ForgotPasswordPage.jsx
 * Request password reset OTP via email.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import * as authApi from '../../api/authApi';
import AuthCard from '../../components/ui/AuthCard';
import AuthPageHeader from '../../components/ui/AuthPageHeader';
import AuthFormField from '../../components/ui/AuthFormField';
import AuthFormAlert from '../../components/ui/AuthFormAlert';
import AuthBackLink from '../../components/ui/AuthBackLink';
import AuthFooter from '../../components/ui/AuthFooter';
import { parseApiError } from '../../utils/apiError';
import { setPasswordResetPending } from '../../utils/passwordResetPending';
import { validateForgotPasswordForm, normalizeEmail } from '../../utils/formValidation';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setFormError('');
    setFieldErrors({});
    const { valid, fieldErrors: fe } = validateForgotPasswordForm({ email });
    if (!valid) {
      setFieldErrors(fe);
      setFormError(fe.email || 'Please enter a valid email');
      return;
    }
    setLoading(true);
    try {
      const normalized = normalizeEmail(email);
      const res = await authApi.forgotPassword(normalized);
      const data = res.data || {};
      setPasswordResetPending(normalized, {
        emailSent: data.emailSent !== false,
        devOtpCode: data.devOtpCode,
      });
      toast.success(
        data.emailSent !== false
          ? 'If that email is registered, a reset code was sent'
          : 'Check the next screen for your reset code',
      );
      navigate('/reset-password');
    } catch (err) {
      const { message, fieldErrors: fe } = parseApiError(err, 'Request failed');
      setFormError(message);
      setFieldErrors(fe);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard>
      <AuthBackLink to="/login" />
      <AuthPageHeader
        icon={KeyRound}
        title="Forgot password?"
        subtitle="Enter the email linked to your account. We will send a 6-digit code if it exists."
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
          value={email}
          onChange={(e) => {
            setFormError('');
            setFieldErrors({});
            setEmail(e.target.value);
          }}
          placeholder="you@company.com"
          error={fieldErrors.email}
        />
        <div className="auth-form-actions">
          <button type="submit" disabled={loading} className="btn-auth">
            {loading ? 'Sending code…' : 'Send verification code'}
          </button>
        </div>
      </form>
      <AuthFooter linkTo="/login" linkLabel="Sign in">
        Remember your password?
      </AuthFooter>
    </AuthCard>
  );
}
