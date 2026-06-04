/**
 * @file LoginOtpPage.jsx
 * Step 2 of login — the user enters the 6-digit code we emailed after their
 * password checked out, and we exchange it for a session.
 */
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import AuthCard from '../../components/ui/AuthCard';
import AuthPageHeader from '../../components/ui/AuthPageHeader';
import AuthFormAlert from '../../components/ui/AuthFormAlert';
import AuthOtpInput from '../../components/ui/AuthOtpInput';
import AuthBackLink from '../../components/ui/AuthBackLink';
import { useLoginOtpCountdown } from '../../hooks/useLoginOtpCountdown';
import { parseApiError } from '../../utils/apiError';
import {
  getLoginOtpEmail,
  getLoginOtpMeta,
  clearLoginOtpPending,
} from '../../utils/loginOtpPending';

export default function LoginOtpPage() {
  const navigate = useNavigate();
  const { verifyLoginOtp } = useAuth();
  const email = getLoginOtpEmail();
  const { emailSent, devOtpCode } = getLoginOtpMeta();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const countdown = useLoginOtpCountdown();

  // No pending login (page refreshed / opened directly) — start over.
  if (!email) {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || code.length !== 6 || countdown.expired) return;
    setFormError('');
    setLoading(true);
    try {
      const { redirectTo } = await verifyLoginOtp(email, code.trim());
      clearLoginOtpPending();
      toast.success('Welcome back!');
      navigate(redirectTo);
    } catch (err) {
      const { message } = parseApiError(err, 'Verification failed');
      setFormError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard>
      <AuthBackLink to="/login" label="Back to sign in" />
      <AuthPageHeader
        icon={ShieldCheck}
        title="Verify it's you"
        subtitle={
          emailSent ? (
            <>
              We sent a 6-digit code to{' '}
              <span className="font-medium text-slate-700 dark:text-slate-200">{email}</span>
              . Check spam if you do not see it within a minute.
            </>
          ) : (
            <>
              Enter the verification code for{' '}
              <span className="font-medium text-slate-700 dark:text-slate-200">{email}</span>
              {devOtpCode ? ' (development — email was not delivered)' : ''}.
            </>
          )
        }
      />
      <form onSubmit={handleSubmit} className="auth-form-stack">
        {devOtpCode ? (
          <div
            className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center dark:border-amber-800 dark:bg-amber-950/40"
            role="status"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200">
              Development code (email failed)
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-[0.35em] text-amber-900 dark:text-amber-100">
              {devOtpCode}
            </p>
          </div>
        ) : null}
        <AuthFormAlert message={formError} />
        <AuthOtpInput value={code} onChange={setCode} countdown={countdown} />
        <div className="auth-form-actions">
          <button
            type="submit"
            className="btn-auth"
            disabled={loading || code.length !== 6 || countdown.expired}
          >
            {loading ? 'Verifying…' : 'Verify and continue'}
          </button>
        </div>
      </form>
    </AuthCard>
  );
}
