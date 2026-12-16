import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Lock, Moon, Save, ServerCog, Sun, User } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import ErrorBanner from '../components/ErrorBanner';

const SettingsPage = () => {
  const { user, updateLocalUser, hasRole } = useAuth();
  const { theme, setTheme } = useTheme();
  const canEditSystem = hasRole('admin', 'network_admin');

  const [profile, setProfile] = useState({
    name: user?.name || '',
    department: user?.department || '',
    phone: user?.phone || '',
  });
  const [notif, setNotif] = useState(
    user?.notificationPreferences || {
      emailAlerts: true,
      offlineAlerts: true,
      highCpuAlerts: true,
      highBandwidthAlerts: true,
      criticalOnly: false,
    }
  );
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [system, setSystem] = useState({
    organizationName: 'NetPulse Enterprise IT',
    networkDomain: 'corp.netpulse.local',
    pollingIntervalSec: 15,
    cpuAlertThreshold: 85,
    memoryAlertThreshold: 85,
    bandwidthAlertThreshold: 80,
    enableAutoTelemetry: true,
  });

  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadSystem = async () => {
      try {
        const { data } = await api.get('/settings');
        if (data.data) setSystem(data.data);
      } catch {
        // Ignore if not loaded
      }
    };
    loadSystem();
  }, []);

  const showSaved = (msg) => {
    setError('');
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3500);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/profile', {
        ...profile,
        theme,
        notificationPreferences: notif,
      });
      updateLocalUser(data.user);
      showSaved('Profile and notification preferences saved');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update profile'));
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      return setError('New passwords do not match');
    }
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showSaved('Password changed successfully');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to change password'));
    }
  };

  const handleSaveSystem = async (e) => {
    e.preventDefault();
    try {
      await api.put('/settings', system);
      showSaved('Global NMS thresholds and system settings saved');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update system settings'));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          System & Account Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your profile, security credentials, alert preferences, theme, and NMS thresholds
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Profile & Notifications */}
        <form
          onSubmit={handleSaveProfile}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <User className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Profile & Appearance</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Full Name</label>
              <input
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Department</label>
              <input
                value={profile.department}
                onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Phone Number</label>
            <input
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          {/* Theme Switcher */}
          <div>
            <label className="mb-2 block text-xs font-semibold">Interface Theme</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold ${
                  theme === 'light'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <Sun className="h-4 w-4" /> Light Mode
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold ${
                  theme === 'dark'
                    ? 'border-purple-500 bg-purple-950/50 text-purple-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <Moon className="h-4 w-4" /> Dark Mode
              </button>
            </div>
          </div>

          {/* Notification Settings */}
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Bell className="h-3.5 w-3.5" /> Notification Preferences
            </div>
            {[
              ['emailAlerts', 'Receive email incident summaries'],
              ['offlineAlerts', 'Device offline immediate alerts'],
              ['highCpuAlerts', 'High CPU threshold notifications'],
              ['highBandwidthAlerts', 'High bandwidth saturation alerts'],
              ['criticalOnly', 'Only notify for Critical severity'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/60">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(notif[key])}
                  onChange={(e) => setNotif({ ...notif, [key]: e.target.checked })}
                  className="h-4 w-4 accent-blue-600"
                />
              </label>
            ))}
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            <Save className="h-4 w-4" /> Save Profile & Preferences
          </button>
        </form>

        <div className="space-y-6">
          {/* Password Settings */}
          <form
            onSubmit={handleChangePassword}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <Lock className="h-5 w-5 text-purple-600" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Security & Password</h2>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Current Password</label>
              <input
                type="password"
                required
                value={passwords.currentPassword}
                onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Confirm Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwords.confirmPassword}
                  onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white dark:bg-purple-600"
            >
              Update Password
            </button>
          </form>

          {/* System Settings */}
          <form
            onSubmit={handleSaveSystem}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <ServerCog className="h-5 w-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">System & Telemetry Settings</h2>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Organization Name</label>
                <input
                  disabled={!canEditSystem}
                  value={system.organizationName}
                  onChange={(e) => setSystem({ ...system, organizationName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Network Domain</label>
                <input
                  disabled={!canEditSystem}
                  value={system.networkDomain}
                  onChange={(e) => setSystem({ ...system, networkDomain: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">CPU Alert Threshold (%)</label>
                <input
                  disabled={!canEditSystem}
                  type="number"
                  value={system.cpuAlertThreshold}
                  onChange={(e) => setSystem({ ...system, cpuAlertThreshold: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Bandwidth Threshold (%)</label>
                <input
                  disabled={!canEditSystem}
                  type="number"
                  value={system.bandwidthAlertThreshold}
                  onChange={(e) => setSystem({ ...system, bandwidthAlertThreshold: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <label className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/60">
              <span>Enable Automated Background Telemetry Collector</span>
              <input
                disabled={!canEditSystem}
                type="checkbox"
                checked={Boolean(system.enableAutoTelemetry)}
                onChange={(e) => setSystem({ ...system, enableAutoTelemetry: e.target.checked })}
                className="h-4 w-4 accent-blue-600"
              />
            </label>

            {canEditSystem && (
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white"
              >
                <Save className="h-4 w-4" /> Save System Configuration
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
