import { useEffect, useState } from 'react';
import { Mail, Phone, User, Lock } from 'lucide-react';
import PasswordInput from '../../components/PasswordInput';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/ui/PageHeader';
import DashboardAlert from '../../components/ui/DashboardAlert';
import { useUserNav } from '../../hooks/useUserNav';
import { useAuth } from '../../contexts/AuthContext';
import { useFormNotify } from '../../hooks/useFormNotify';

function PasswordChangeSection({ changePassword }) {
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const { notifySuccess, notifyError } = useFormNotify();

  const handlePw = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) {
      notifyError(new Error('Passwords do not match'));
      return;
    }
    setLoading(true);
    try {
      await changePassword(pw.currentPassword, pw.newPassword);
      notifySuccess('Password updated');
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      notifyError(err, 'Password change failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handlePw} className="card lg:col-span-3 space-y-4">
      <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
        <Lock className="h-5 w-5" /> Change password
      </h3>
      <PasswordInput label="Current password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
      <PasswordInput label="New password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required />
      <PasswordInput label="Confirm" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required />
      <button type="submit" className="btn-primary" disabled={loading}>{loading ? 'Updating…' : 'Update password'}</button>
    </form>
  );
}

export default function ProfilePage() {
  const userNav = useUserNav();
  const { user, updateProfile, changePassword } = useAuth();
  const [form, setForm] = useState({ fullName: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const { alert, clearAlert, notifySuccess, notifyError } = useFormNotify();

  useEffect(() => {
    if (user) setForm({ fullName: user.fullName || '', phone: user.phone || '' });
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearAlert();
    setLoading(true);
    try {
      await updateProfile(form);
      notifySuccess('Profile updated successfully');
    } catch (err) {
      notifyError(err, 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout title="Profile" subtitle="Your account and contact details" navItems={userNav}>
      <PageHeader
        badge="Account"
        title="Profile settings"
        subtitle="Update your name and phone. Email is used for expiry reminders and cannot be changed here."
      />

      <DashboardAlert variant={alert?.variant} message={alert?.message} onDismiss={clearAlert} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-100 text-2xl font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
              {(user?.fullName || 'U').split(' ').filter(Boolean).map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
            </span>
            <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">{user?.fullName || 'User'}</h3>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
              <Mail className="h-3.5 w-3.5" />
              {user?.email}
            </p>
            {user?.phone && (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                <Phone className="h-3.5 w-3.5" />
                {user.phone}
              </p>
            )}
          </div>
          <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50/80 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
            <p className="font-semibold text-slate-800 dark:text-slate-200">Notifications</p>
            <p className="mt-1">
              Expiry reminders are sent to your email and appear as in-app alerts in the portal.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card lg:col-span-2">
          <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
              <User className="h-5 w-5 text-slate-600 dark:text-slate-300" />
            </span>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">Edit details</h3>
              <p className="text-xs text-slate-500">Keep your contact information up to date</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Email</label>
              <input disabled className="input-field cursor-not-allowed opacity-60" value={user?.email || ''} />
              <p className="mt-1 text-xs text-slate-400">Contact support to change your login email.</p>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Full name</label>
              <input
                required
                className="input-field"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Phone (optional)</label>
              <input
                type="tel"
                className="input-field"
                placeholder="+250 700 000 000"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
            <button type="submit" disabled={loading} className="btn-primary min-w-[140px]">
              {loading ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>

        <PasswordChangeSection changePassword={changePassword} />
      </div>
    </DashboardLayout>
  );
}
