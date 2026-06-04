/**
 * @file RegisterPage.jsx
 * End-user registration (role USER) — staff accounts are created by admins.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, User, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import PasswordInput from '../../components/PasswordInput';
import PasswordStrengthChecker from '../../components/PasswordStrengthChecker';
import AuthCard from '../../components/ui/AuthCard';
import AuthPageHeader from '../../components/ui/AuthPageHeader';
import AuthFormField from '../../components/ui/AuthFormField';
import AuthFormAlert from '../../components/ui/AuthFormAlert';
import AuthFooter from '../../components/ui/AuthFooter';
import { parseApiError } from '../../utils/apiError';
import { validateRegisterForm, normalizeEmail } from '../../utils/formValidation';
import { checkPasswordStrength } from '../../utils/passwordStrength';
import { setAccountVerifyPending } from '../../utils/accountVerifyPending';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const { allPassed: passwordStrong } = checkPasswordStrength(form.password);
  const passwordsMatch = form.password === form.confirmPassword && form.confirmPassword.length > 0;
  const canSubmit =
    !loading &&
    passwordStrong &&
    passwordsMatch &&
    form.fullName.trim() &&
    form.email.trim() &&
    form.password;

  const clearErrors = () => {
    setFormError('');
    setFieldErrors({});
  };

  const set = (key) => (e) => {
    clearErrors();
    setForm({ ...form, [key]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !canSubmit) return;
    clearErrors();
    const { valid, fieldErrors: fe } = validateRegisterForm(form);
    if (!valid || !passwordStrong || !passwordsMatch) {
      setFieldErrors(fe);
      if (!passwordStrong) setFormError('Please meet all password requirements');
      else if (!passwordsMatch) setFormError('Passwords do not match');
      else setFormError(Object.values(fe)[0] || 'Please fix the errors below');
      return;
    }
    setLoading(true);
    try {
      const parts = form.fullName.trim().split(/\s+/);
      const firstName = parts[0];
      const lastName = parts.slice(1).join(' ') || parts[0];
      const res = await register({
        firstName,
        lastName,
        fullName: form.fullName.trim(),
        email: normalizeEmail(form.email),
        password: form.password,
      });
      const data = res.data || {};
      const email = data.email || normalizeEmail(form.email);
      setAccountVerifyPending(email, {
        emailSent: data.emailSent,
        devOtpCode: data.devOtpCode,
      });
      toast.success(
        data.emailSent
          ? 'Verification code sent — check your email'
          : 'Account created — use the code on the next screen',
      );
      navigate('/verify-account');
    } catch (err) {
      const { message, fieldErrors: fe } = parseApiError(err, 'Registration failed');
      setFormError(message);
      setFieldErrors(fe);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard className="auth-card-register" wide>
      <AuthPageHeader
        icon={UserPlus}
        title="Create your account"
        subtitle="For building owners and facility managers. Inspector and admin access is provisioned by your organization."
      />

      <form onSubmit={handleSubmit} className="auth-form-dense">
        <AuthFormAlert message={formError} />
        <AuthFormField
          id="fullName"
          label="Full name"
          icon={User}
          required
          autoComplete="name"
          value={form.fullName}
          onChange={set('fullName')}
          placeholder="Jane Doe"
          error={fieldErrors.fullName}
        />
        <AuthFormField
          id="email"
          label="Email address"
          icon={Mail}
          type="email"
          required
          autoComplete="email"
          value={form.email}
          onChange={set('email')}
          placeholder="you@company.com"
          error={fieldErrors.email}
        />
        <PasswordInput
          id="password"
          label="Password"
          minLength={8}
          value={form.password}
          onChange={set('password')}
          autoComplete="new-password"
          placeholder="Min. 8 characters"
          error={fieldErrors.password}
        />
        <PasswordStrengthChecker password={form.password} confirmPassword={form.confirmPassword} />
        <PasswordInput
          id="confirmPassword"
          label="Confirm password"
          value={form.confirmPassword}
          onChange={set('confirmPassword')}
          autoComplete="new-password"
          placeholder="Re-enter password"
        />
        <div className="auth-form-actions pt-2">
          <button type="submit" disabled={!canSubmit} className="btn-auth">
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </div>
      </form>

      <AuthFooter linkTo="/login" linkLabel="Sign in">
        Already registered?
      </AuthFooter>
    </AuthCard>
  );
}
