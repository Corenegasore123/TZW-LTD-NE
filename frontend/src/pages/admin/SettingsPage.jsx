import { useCallback, useEffect, useState } from 'react';
import { Save, Settings } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardAlert from '../../components/ui/DashboardAlert';
import PageHeader from '../../components/ui/PageHeader';
import { useAdminNav } from '../../hooks/useAdminNav';
import { useFormNotify } from '../../hooks/useFormNotify';
import { useAuth } from '../../contexts/AuthContext';
import * as authApi from '../../api/authApi';

const DEFAULT_SETTINGS = [
  {
    key: 'reminder_days',
    description: 'Days before expiry to send reminders',
    value: [30, 14, 7],
  },
];

function parseSettingValue(raw) {
  if (raw == null) return raw;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }
  return raw;
}

function formatReminderDaysInput(value) {
  const arr = Array.isArray(value) ? value : [];
  return arr.join(', ');
}

function parseReminderDaysInput(text) {
  const parts = text
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    throw new Error('Enter at least one day (e.g. 30, 14, 7)');
  }
  const days = parts.map((p) => {
    const n = Number(p);
    if (!Number.isInteger(n) || n < 1 || n > 365) {
      throw new Error('Each reminder day must be a whole number between 1 and 365');
    }
    return n;
  });
  return [...new Set(days)].sort((a, b) => b - a);
}

function SettingEditor({ setting, onSave, saving }) {
  const key = setting.key;
  const parsed = parseSettingValue(setting.value);

  const [reminderText, setReminderText] = useState(formatReminderDaysInput(parsed));
  const [jsonText, setJsonText] = useState(JSON.stringify(parsed ?? '', null, 2));
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    const v = parseSettingValue(setting.value);
    if (key === 'reminder_days') setReminderText(formatReminderDaysInput(v));
    else setJsonText(JSON.stringify(v ?? '', null, 2));
    setLocalError('');
  }, [setting.id, setting.value, key]);

  const buildPayload = () => {
    if (key === 'reminder_days') {
      return parseReminderDaysInput(reminderText);
    }
    try {
      return JSON.parse(jsonText);
    } catch {
      throw new Error('Value must be valid JSON');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');
    try {
      onSave(key, buildPayload());
    } catch (err) {
      setLocalError(err.message || 'Invalid value');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border-t border-slate-200 p-6 dark:border-slate-800">
      {localError && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {localError}
        </p>
      )}

      {key === 'reminder_days' && (
        <div className="max-w-lg">
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Days before expiry
          </label>
          <input
            type="text"
            className="input-field font-mono"
            placeholder="30, 14, 7"
            value={reminderText}
            onChange={(e) => setReminderText(e.target.value)}
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Comma-separated days. Reminders are sent when expiry is within each window.
          </p>
        </div>
      )}

      {key !== 'reminder_days' && (
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Value (JSON)
          </label>
          <textarea
            rows={4}
            className="input-field font-mono text-sm"
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
          />
        </div>
      )}

      <div className="mt-4 flex justify-end">
        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" />
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const navItems = useAdminNav();
  const { isAdmin } = useAuth();
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState(null);
  const { alert, clearAlert, notifySuccess, notifyError } = useFormNotify();

  const load = useCallback(() => {
    setLoading(true);
    authApi
      .getSettings()
      .then((res) => {
        const rows = Array.isArray(res.data) ? res.data : [];
        setSettings(rows);
      })
      .catch((err) => notifyError(err, 'Failed to load settings'))
      .finally(() => setLoading(false));
  }, [notifyError]);

  useEffect(() => {
    load();
  }, [load]);

  const displayList = (settings.length > 0
    ? settings
    : DEFAULT_SETTINGS.map((d) => ({ ...d, id: d.key })))
    .filter((s) => s.key !== 'escalation_threshold');

  const handleSave = async (key, value) => {
    if (!isAdmin) return;
    setSavingKey(key);
    clearAlert();
    try {
      const res = await authApi.updateSetting(key, value);
      const updated = res.data;
      setSettings((prev) => {
        const exists = prev.some((s) => s.key === key);
        if (exists) {
          return prev.map((s) => (s.key === key ? { ...s, ...updated, value: updated.value } : s));
        }
        return [...prev, updated];
      });
      notifySuccess(`Setting "${key}" updated`);
    } catch (err) {
      notifyError(err, 'Failed to save setting');
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <DashboardLayout
      navItems={navItems}
    >
      <PageHeader
        badge="Admin portal"
        title="System settings"
        subtitle="Edit reminder schedules and notification preferences."
      />

      <DashboardAlert variant={alert?.variant} message={alert?.message} onDismiss={clearAlert} />

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {displayList.map((s) => (
            <div
              key={s.id || s.key}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start gap-3 p-6 pb-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                  <Settings className="h-5 w-5 text-slate-600 dark:text-slate-300" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{s.key}</p>
                  <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{s.description}</p>
                  <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                    Current:
                    {' '}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {JSON.stringify(parseSettingValue(s.value))}
                    </code>
                  </p>
                </div>
              </div>

              {isAdmin ? (
                <SettingEditor
                  setting={s}
                  saving={savingKey === s.key}
                  onSave={handleSave}
                />
              ) : (
                <p className="border-t border-slate-200 px-6 py-4 text-sm text-slate-500 dark:border-slate-800">
                  Contact a system administrator to update this setting.
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
