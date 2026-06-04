/**
 * Email verification after self-service registration.
 */
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import * as authApi from '../../api/authApi';
import AuthCard from '../../components/ui/AuthCard';
import AuthPageHeader from '../../components/ui/AuthPageHeader';
import AuthFormAlert from '../../components/ui/AuthFormAlert';
import AuthOtpInput from '../../components/ui/AuthOtpInput';
import AuthBackLink from '../../components/ui/AuthBackLink';
import AuthFooter from '../../components/ui/AuthFooter';
import { parseApiError } from '../../utils/apiError';
import {
  getAccountVerifyEmail,
  getAccountVerifyMeta,
  clearAccountVerifyPending,
} from '../../utils/accountVerifyPending';

export default function VerifyAccountPage() {
  const navigate = useNavigate();
  const email = getAccountVerifyEmail();
  const { emailSent, devOtpCode } = getAccountVerifyMeta();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');

  if (!email) {
    return <Navigate to="/register" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || code.length !== 6) return;
    setFormError('');
    setLoading(true);
    try {
      await authApi.verifyAccountOtp({ email, code: code.trim() });
      clearAccountVerifyPending();
      toast.success('Account verified — you can sign in now');
      navigate('/login');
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
      <AuthBackLink to="/register" label="Back to registration" />
      <AuthPageHeader
        icon={MailCheck}
        title="Verify your email"
        subtitle={
          emailSent
            ? `Enter the 6-digit code we sent to ${email}.`
            : 'Email could not be delivered — use the development code below if shown.'
        }
      />
      {!emailSent && devOtpCode && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center font-mono text-sm text-amber-900">
          Dev code: <strong>{devOtpCode}</strong>
        </p>
      )}
      <form onSubmit={handleSubmit} className="auth-form-stack">
        <AuthFormAlert message={formError} />
        <AuthOtpInput value={code} onChange={setCode} />
        <div className="auth-form-actions">
          <button type="submit" disabled={loading || code.length !== 6} className="btn-auth">
            {loading ? 'Verifying…' : 'Verify account'}
          </button>
        </div>
      </form>
      <AuthFooter linkTo="/login" linkLabel="Sign in">
        Already verified?
      </AuthFooter>
    </AuthCard>
  );
}
