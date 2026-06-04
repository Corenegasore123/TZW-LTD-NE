/**
 * @file ResetPasswordPage.jsx
 * Reset password with 6-digit OTP — POST /api/auth/reset-password
 */
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import * as authApi from '../../api/authApi';
import PasswordInput from '../../components/PasswordInput';
import PasswordStrengthChecker from '../../components/PasswordStrengthChecker';
import AuthCard from '../../components/ui/AuthCard';
import AuthPageHeader from '../../components/ui/AuthPageHeader';
import AuthFormAlert from '../../components/ui/AuthFormAlert';
import AuthOtpInput from '../../components/ui/AuthOtpInput';
import AuthBackLink from '../../components/ui/AuthBackLink';
import AuthFooter from '../../components/ui/AuthFooter';
import { parseApiError } from '../../utils/apiError';
import { checkPasswordStrength } from '../../utils/passwordStrength';
import { usePasswordResetCountdown } from '../../hooks/usePasswordResetCountdown';
import {
  getPasswordResetEmail,
  getPasswordResetMeta,
  clearPasswordResetPending,
} from '../../utils/passwordResetPending';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const email = getPasswordResetEmail();
  const { emailSent, devOtpCode } = getPasswordResetMeta();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const countdown = usePasswordResetCountdown();

  const { allPassed: passwordStrong } = checkPasswordStrength(password);
  const passwordsMatch = password === confirmPassword && confirmPassword.length > 0;

  if (!email) {
    return <Navigate to="/forgot-password" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !passwordStrong || !passwordsMatch || code.length !== 6 || countdown.expired) return;
    setFormError('');
    setLoading(true);
    try {
      await authApi.resetPassword({
        email,
        code: code.trim(),
        newPassword: password,
      });
      clearPasswordResetPending();
      toast.success('Password updated — sign in with your new password');
      navigate('/login');
    } catch (err) {
      const { message } = parseApiError(err, 'Reset failed');
      setFormError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const canSubmit = passwordStrong && passwordsMatch && code.length === 6 && !loading && !countdown.expired;

  return (
    <AuthCard wide className="auth-card-register">
      <AuthBackLink to="/forgot-password" label="Request a new code" />
      <AuthPageHeader
        icon={ShieldCheck}
        title="Set new password"
        subtitle={
          <>
            Code sent to{' '}
            <span className="font-medium text-slate-700 dark:text-slate-200">{email}</span>
          </>
        }
      />
      {!emailSent && devOtpCode && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center font-mono text-sm text-amber-900">
          Dev reset code: <strong>{devOtpCode}</strong>
        </p>
      )}
      <form onSubmit={handleSubmit} className="auth-form-dense">
        <AuthFormAlert message={formError} />
        <AuthOtpInput value={code} onChange={setCode} countdown={countdown} />
        <PasswordInput
          id="newPassword"
          label="New password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          placeholder="Min. 8 characters"
          required
        />
        <PasswordStrengthChecker password={password} confirmPassword={confirmPassword} />
        <PasswordInput
          id="confirmNewPassword"
          label="Confirm password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          placeholder="Re-enter password"
          required
        />
        <div className="auth-form-actions pt-2">
          <button type="submit" className="btn-auth" disabled={!canSubmit}>
            {loading ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </form>
      <AuthFooter linkTo="/login" linkLabel="Sign in">
        Done here?
      </AuthFooter>
    </AuthCard>
  );
}
