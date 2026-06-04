/**
 * @file AdminProfilePage.jsx
 * Staff profile view/edit and password change via auth + user services.
 */
import { useEffect, useState } from 'react';
import { Mail, User, Lock } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/ui/PageHeader';
import PasswordInput from '../../components/PasswordInput';
import { useAdminNav } from '../../hooks/useAdminNav';
import { useAuth } from '../../contexts/AuthContext';
import { useFormNotify } from '../../hooks/useFormNotify';

export default function AdminProfilePage() {
  const navItems = useAdminNav();
  const { user, updateProfile, changePassword } = useAuth();
  const [form, setForm] = useState({ fullName: '', phone: '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const { notifySuccess, notifyError } = useFormNotify();

  useEffect(() => {
    if (user) setForm({ fullName: user.fullName || '', phone: user.phone || '' });
  }, [user]);

  const handleProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateProfile(form);
      notifySuccess('Profile updated');
    } catch (err) {
      notifyError(err, 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) {
      notifyError(new Error('Passwords do not match'));
      return;
    }
    setPwLoading(true);
    try {
      await changePassword(pw.currentPassword, pw.newPassword);
      notifySuccess('Password changed');
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      notifyError(err, 'Password change failed');
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <DashboardLayout navItems={navItems}>
      <PageHeader badge="Account" title="Your profile" subtitle="Update contact details and credentials." />

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleProfile} className="card space-y-4">
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
            <User className="h-5 w-5" /> Profile
          </h3>
          <p className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Mail className="h-4 w-4" /> {user?.email}
          </p>
          <label className="block text-sm">
            <span className="auth-label">Full name</span>
            <input className="input-field mt-1" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          </label>
          <label className="block text-sm">
            <span className="auth-label">Phone</span>
            <input className="input-field mt-1" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </label>
          <button type="submit" className="btn-primary" disabled={loading}>{loading ? 'Saving…' : 'Save profile'}</button>
        </form>

        <form onSubmit={handlePassword} className="card space-y-4">
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
            <Lock className="h-5 w-5" /> Change password
          </h3>
          <PasswordInput label="Current password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
          <PasswordInput label="New password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required />
          <PasswordInput label="Confirm new password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required />
          <button type="submit" className="btn-primary" disabled={pwLoading}>{pwLoading ? 'Updating…' : 'Update password'}</button>
        </form>
      </div>
    </DashboardLayout>
  );
}
