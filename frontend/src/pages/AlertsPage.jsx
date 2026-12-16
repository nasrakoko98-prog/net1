import { useCallback, useEffect, useState } from 'react';
import { Bell, Check, CheckCheck, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBanner from '../components/ErrorBanner';

const AlertsPage = () => {
  const { hasRole } = useAuth();
  const canManage = hasRole('admin', 'network_admin');

  const [alerts, setAlerts] = useState([]);
  const [summary, setSummary] = useState({ activeCount: 0, criticalCount: 0, resolvedCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    message: '',
    type: 'Network Failure',
    severity: 'High',
    deviceName: 'CORE-RTR-01',
    deviceIp: '10.0.0.1',
  });

  const fetchAlerts = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/alerts', {
        params: {
          status: statusFilter !== 'all' ? statusFilter : undefined,
          severity: severityFilter !== 'all' ? severityFilter : undefined,
        },
      });
      setAlerts(data.data || []);
      setSummary(data.summary || { activeCount: 0, criticalCount: 0, resolvedCount: 0 });
      setError('');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load alerts'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, severityFilter]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const handleAcknowledge = async (id) => {
    try {
      await api.put(`/alerts/${id}/acknowledge`);
      await fetchAlerts();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to acknowledge alert'));
    }
  };

  const handleResolve = async (id) => {
    try {
      await api.put(`/alerts/${id}/resolve`);
      await fetchAlerts();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to resolve alert'));
    }
  };

  const handleAckAll = async () => {
    try {
      await api.put('/alerts/acknowledge-all');
      await fetchAlerts();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to acknowledge all alerts'));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/alerts/${id}`);
      await fetchAlerts();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete alert'));
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/alerts', form);
      setCreateOpen(false);
      await fetchAlerts();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to log alert'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Alerts & Incident History
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real-time notifications for offline devices, high CPU, bandwidth spikes, and failures
          </p>
        </div>

        {canManage && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleAckAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <CheckCheck className="h-4 w-4" /> Acknowledge All
            </button>
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-md"
            >
              <Plus className="h-4 w-4" /> Log Incident
            </button>
          </div>
        )}
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Active Alerts" value={summary.activeCount} subtitle="Unacknowledged incidents" icon={Bell} accent="rose" />
        <StatCard title="Critical Incidents" value={summary.criticalCount} subtitle="Immediate attention required" icon={ShieldAlert} accent="amber" />
        <StatCard title="Resolved History" value={summary.resolvedCount} subtitle="Closed network events" icon={Check} accent="emerald" />
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="all">All Alert States</option>
          <option value="Active">Active</option>
          <option value="Acknowledged">Acknowledged</option>
          <option value="Resolved">Resolved</option>
        </select>
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="all">All Severities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading alert history..." />
      ) : (
        <div className="space-y-3">
          {alerts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              No alerts found matching your filters.
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert._id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={alert.severity} />
                    <StatusBadge status={alert.status} />
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {alert.type}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(alert.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{alert.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{alert.message}</p>
                  <p className="text-xs text-slate-500">
                    Node: <span className="font-semibold">{alert.deviceName}</span>{' '}
                    {alert.deviceIp && <span className="font-mono">({alert.deviceIp})</span>}
                    {alert.metricValue && ` • Observed: ${alert.metricValue}`}
                  </p>
                </div>

                {canManage && (
                  <div className="flex shrink-0 items-center gap-2">
                    {alert.status === 'Active' && (
                      <button
                        onClick={() => handleAcknowledge(alert._id)}
                        className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                      >
                        Acknowledge
                      </button>
                    )}
                    {alert.status !== 'Resolved' && (
                      <button
                        onClick={() => handleResolve(alert._id)}
                        className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                      >
                        Resolve
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(alert._id)}
                      className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete Alert"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Log Manual Network Incident">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Alert Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Core Link Flap Detected"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Device Offline">Device Offline</option>
                <option value="High CPU">High CPU</option>
                <option value="High Bandwidth">High Bandwidth</option>
                <option value="Network Failure">Network Failure</option>
                <option value="Packet Loss">Packet Loss</option>
                <option value="IP Conflict">IP Conflict</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Severity</label>
              <select
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Message *</label>
            <textarea
              required
              rows={3}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button>
            <button type="submit" className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Create Alert</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AlertsPage;
