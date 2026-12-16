import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Edit3,
  Eye,
  Plus,
  Search,
  Server,
  Trash2,
  Wifi,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBanner from '../components/ErrorBanner';

const INITIAL_FORM = {
  name: '',
  hostname: '',
  ipAddress: '',
  macAddress: '',
  deviceType: 'Server',
  location: '',
  status: 'Online',
  manufacturer: '',
  model: '',
  osVersion: '',
  parentDevice: '',
  notes: '',
};

const DevicesPage = () => {
  const { hasRole } = useAuth();
  const canEdit = hasRole('admin', 'network_admin');

  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const [detailModal, setDetailModal] = useState(null);
  const [pingResult, setPingResult] = useState(null);
  const [pingingId, setPingingId] = useState(null);

  const fetchDevices = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/devices', {
        params: {
          search: search || undefined,
          deviceType: typeFilter !== 'all' ? typeFilter : undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
        },
      });
      setDevices(data.data || []);
      setError('');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load devices'));
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchDevices, 200);
    return () => clearTimeout(timer);
  }, [fetchDevices]);

  const openAdd = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEdit = (device) => {
    setEditingId(device._id);
    setForm({
      name: device.name || '',
      hostname: device.hostname || '',
      ipAddress: device.ipAddress || '',
      macAddress: device.macAddress || '',
      deviceType: device.deviceType || 'Server',
      location: device.location || '',
      status: device.status || 'Online',
      manufacturer: device.manufacturer || '',
      model: device.model || '',
      osVersion: device.osVersion || '',
      parentDevice: device.parentDevice?._id || device.parentDevice || '',
      notes: device.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { ...form, parentDevice: form.parentDevice || null };
      if (editingId) {
        await api.put(`/devices/${editingId}`, payload);
      } else {
        await api.post('/devices', payload);
      }
      setModalOpen(false);
      await fetchDevices();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save device'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete device "${name}" from inventory?`)) return;
    try {
      await api.delete(`/devices/${id}`);
      await fetchDevices();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete device'));
    }
  };

  const handleViewDetails = async (id) => {
    try {
      const { data } = await api.get(`/devices/${id}`);
      setDetailModal(data.data);
      setPingResult(null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch device details'));
    }
  };

  const handlePing = async (id) => {
    setPingingId(id);
    try {
      const { data } = await api.post(`/devices/${id}/ping`);
      setPingResult({ id, ...data.data, reachable: data.reachable });
      await fetchDevices();
    } catch (err) {
      setError(extractErrorMessage(err, 'Ping probe failed'));
    } finally {
      setPingingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Device Management
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Inventory, health diagnostics, and configuration of all managed network hardware
          </p>
        </div>
        {canEdit && (
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
            Add Device
          </button>
        )}
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, IP, MAC, location, or vendor..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <option value="all">All Device Types</option>
          <option value="Router">Router</option>
          <option value="Switch">Switch</option>
          <option value="Server">Server</option>
          <option value="Computer">Computer</option>
          <option value="Firewall">Firewall</option>
          <option value="Access Point">Access Point</option>
          <option value="Printer">Printer</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <option value="all">All Statuses</option>
          <option value="Online">Online</option>
          <option value="Warning">Warning</option>
          <option value="Offline">Offline</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <LoadingSpinner label="Loading devices..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Device</th>
                  <th className="px-5 py-3.5">IP / MAC Address</th>
                  <th className="px-5 py-3.5">Type & Vendor</th>
                  <th className="px-5 py-3.5">Location</th>
                  <th className="px-5 py-3.5">CPU / RAM</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {devices.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-slate-500">
                      No devices match your current filter.
                    </td>
                  </tr>
                ) : (
                  devices.map((device) => (
                    <tr key={device._id} className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                            <Server className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">{device.name}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{device.hostname}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">{device.ipAddress}</p>
                        <p className="text-slate-500 dark:text-slate-400">{device.macAddress}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-800 dark:text-slate-200">{device.deviceType}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{device.manufacturer}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                        {device.location}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {device.cpuUsage}%
                        </span>{' '}
                        / <span className="text-slate-500">{device.memoryUsage}%</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={device.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handlePing(device._id)}
                            disabled={pingingId === device._id}
                            title="Ping Probe"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/50"
                          >
                            <Wifi className={`h-4 w-4 ${pingingId === device._id ? 'animate-pulse text-blue-600' : ''}`} />
                          </button>
                          <button
                            onClick={() => handleViewDetails(device._id)}
                            title="View Details"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {canEdit && (
                            <>
                              <button
                                onClick={() => openEdit(device)}
                                title="Edit"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-purple-50 hover:text-purple-600 dark:hover:bg-purple-950/50"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(device._id, device.name)}
                                title="Delete"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pingResult && (
        <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            <span>
              ICMP Probe to <strong className="font-mono">{pingResult.ipAddress}</strong>:{' '}
              {pingResult.reachable
                ? `Reachable (${pingResult.latencyMs} ms, ${pingResult.packetLoss}% packet loss)`
                : 'Destination Unreachable (100% packet loss)'}
            </span>
          </div>
          <button onClick={() => setPingResult(null)} className="text-xs font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Add/Edit Device Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Network Device' : 'Add Network Device'}
        subtitle="Configure hardware identity, addressing, and parent topology link"
        size="lg"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Device Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="CORE-SW-03"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Hostname</label>
            <input
              value={form.hostname}
              onChange={(e) => setForm({ ...form, hostname: e.target.value })}
              placeholder="core-sw-03.corp.local"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">IP Address *</label>
            <input
              required
              value={form.ipAddress}
              onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
              placeholder="192.168.10.25"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">MAC Address *</label>
            <input
              required
              value={form.macAddress}
              onChange={(e) => setForm({ ...form, macAddress: e.target.value })}
              placeholder="00:1A:2B:3C:4D:5E"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Device Type *</label>
            <select
              value={form.deviceType}
              onChange={(e) => setForm({ ...form, deviceType: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="Router">Router</option>
              <option value="Switch">Switch</option>
              <option value="Server">Server</option>
              <option value="Computer">Computer</option>
              <option value="Firewall">Firewall</option>
              <option value="Access Point">Access Point</option>
              <option value="Printer">Printer</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="Online">Online</option>
              <option value="Warning">Warning</option>
              <option value="Offline">Offline</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Manufacturer *</label>
            <input
              required
              value={form.manufacturer}
              onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
              placeholder="Cisco, Dell, Juniper, Aruba..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Location *</label>
            <input
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="HQ Data Center - Rack B4"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Model</label>
            <input
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              placeholder="PowerEdge R750"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Uplink Parent Device</label>
            <select
              value={form.parentDevice}
              onChange={(e) => setForm({ ...form, parentDevice: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">None (Root Node)</option>
              {devices
                .filter((d) => d._id !== editingId)
                .map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.deviceType})
                  </option>
                ))}
            </select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2 text-sm font-semibold text-white shadow-md disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Device' : 'Add Device'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Device Details Modal */}
      <Modal
        open={Boolean(detailModal)}
        onClose={() => setDetailModal(null)}
        title={detailModal?.name || 'Device Details'}
        subtitle={`${detailModal?.deviceType} • ${detailModal?.manufacturer} ${detailModal?.model || ''}`}
        size="lg"
      >
        {detailModal && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="text-[11px] uppercase text-slate-500">Status</p>
                <div className="mt-1"><StatusBadge status={detailModal.status} /></div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="text-[11px] uppercase text-slate-500">IP Address</p>
                <p className="mt-1 font-mono text-sm font-semibold">{detailModal.ipAddress}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="text-[11px] uppercase text-slate-500">CPU / Memory</p>
                <p className="mt-1 text-sm font-semibold">{detailModal.cpuUsage}% / {detailModal.memoryUsage}%</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="text-[11px] uppercase text-slate-500">Latency / Loss</p>
                <p className="mt-1 text-sm font-semibold">{detailModal.latencyMs}ms / {detailModal.packetLoss}%</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800 sm:grid-cols-2">
              <p><span className="text-slate-500">MAC Address:</span> <span className="font-mono">{detailModal.macAddress}</span></p>
              <p><span className="text-slate-500">Location:</span> {detailModal.location}</p>
              <p><span className="text-slate-500">OS / Firmware:</span> {detailModal.osVersion}</p>
              <p><span className="text-slate-500">Uplink Parent:</span> {detailModal.parentDevice?.name || 'Root Core'}</p>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Recent Alerts ({detailModal.alerts?.length || 0})
              </h4>
              {detailModal.alerts?.length ? (
                <div className="space-y-2">
                  {detailModal.alerts.map((a) => (
                    <div key={a._id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800">
                      <span>{a.title}</span>
                      <StatusBadge status={a.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No alerts recorded for this device.</p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DevicesPage;
