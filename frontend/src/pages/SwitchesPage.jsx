import { useCallback, useEffect, useState } from 'react';
import { Cable, Layers, Network, Plus, Trash2 } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBanner from '../components/ErrorBanner';

const SwitchesPage = () => {
  const { hasRole } = useAuth();
  const canEdit = hasRole('admin', 'network_admin');

  const [switches, setSwitches] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    hostname: '',
    ipAddress: '',
    manufacturer: 'Cisco',
    model: 'Catalyst 9300-24P',
    location: '',
    totalPorts: 24,
    managementVlan: 10,
    spanningTreeMode: 'RSTP',
  });

  const [selectedPort, setSelectedPort] = useState(null);
  const [vlanOpen, setVlanOpen] = useState(false);
  const [vlanForm, setVlanForm] = useState({ vlanId: 50, name: 'IoT-Devices', subnet: '192.168.50.0/24', description: '' });

  const fetchSwitches = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/switches');
      const list = data.data || [];
      setSwitches(list);
      setSelected((prev) => {
        if (!list.length) return null;
        return list.find((s) => s._id === prev?._id) || list[0];
      });
      setError('');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load switches'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSwitches();
  }, [fetchSwitches]);

  const handleCreateSwitch = async (e) => {
    e.preventDefault();
    try {
      await api.post('/switches', form);
      setAddOpen(false);
      await fetchSwitches();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to add switch'));
    }
  };

  const handleDeleteSwitch = async (id, name) => {
    if (!window.confirm(`Delete switch "${name}"?`)) return;
    try {
      await api.delete(`/switches/${id}`);
      await fetchSwitches();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete switch'));
    }
  };

  const handleUpdatePort = async (e) => {
    e.preventDefault();
    if (!selected || !selectedPort) return;
    try {
      await api.put(`/switches/${selected._id}/ports/${selectedPort.portNumber}`, selectedPort);
      setSelectedPort(null);
      await fetchSwitches();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update switch port'));
    }
  };

  const handleAddVlan = async (e) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await api.post(`/switches/${selected._id}/vlans`, vlanForm);
      setVlanOpen(false);
      await fetchSwitches();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to add VLAN'));
    }
  };

  const handleDeleteVlan = async (vlanId) => {
    if (!selected) return;
    try {
      await api.delete(`/switches/${selected._id}/vlans/${vlanId}`);
      await fetchSwitches();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to remove VLAN'));
    }
  };

  const portColor = (status) => {
    if (status === 'Connected') return 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
    if (status === 'Disabled') return 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300';
    return 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Switch & VLAN Management
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage switch port matrix, PoE states, VLAN segmentation, and connected endpoints
          </p>
        </div>
        {canEdit && (
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md"
          >
            <Plus className="h-4 w-4" />
            Add Switch
          </button>
        )}
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingSpinner label="Loading switches..." />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-4">
          {/* Switch Selector */}
          <div className="space-y-3">
            {switches.map((sw) => {
              const connectedCount = (sw.ports || []).filter((p) => p.status === 'Connected').length;
              return (
                <div
                  key={sw._id}
                  onClick={() => setSelected(sw)}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    selected?._id === sw._id
                      ? 'border-blue-500 bg-blue-50/40 shadow-md dark:border-blue-500 dark:bg-blue-950/30'
                      : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <Network className="h-5 w-5 text-blue-600" />
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white">{sw.name}</h3>
                        <p className="font-mono text-xs text-slate-500">{sw.ipAddress}</p>
                      </div>
                    </div>
                    <StatusBadge status={sw.status} />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                    <span>{connectedCount}/{sw.totalPorts} Ports Active</span>
                    <span>{sw.vlans?.length || 0} VLANs</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Switch Details */}
          <div className="space-y-6 xl:col-span-3">
            {selected && (
              <>
                {/* Overview Card */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-3">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{selected.name}</h2>
                        <StatusBadge status={selected.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {selected.manufacturer} {selected.model} • {selected.location} • STP: {selected.spanningTreeMode}
                      </p>
                    </div>
                    {canEdit && (
                      <button
                        onClick={() => handleDeleteSwitch(selected._id, selected.name)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete Switch
                      </button>
                    )}
                  </div>
                </div>

                {/* Interactive Port Grid */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Cable className="h-4 w-4 text-blue-600" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Port Matrix ({selected.totalPorts} Ports — Click a port to configure)
                      </h3>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-emerald-500" /> Connected</span>
                      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-slate-400" /> Disconnected</span>
                      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-rose-500" /> Disabled</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
                    {(selected.ports || []).map((port) => (
                      <button
                        key={port.portNumber}
                        onClick={() => setSelectedPort({ ...port })}
                        className={`flex flex-col items-center rounded-xl border p-2 text-center transition hover:scale-105 ${portColor(port.status)}`}
                        title={`${port.label} • ${port.status} • VLAN ${port.vlanId} ${port.connectedDeviceName ? `(${port.connectedDeviceName})` : ''}`}
                      >
                        <span className="text-xs font-bold">P{port.portNumber}</span>
                        <span className="text-[10px] opacity-80">V{port.vlanId}</span>
                      </button>
                    ))}
                  </div>

                  {/* Connected Devices Summary */}
                  <div className="mt-6">
                    <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Connected Endpoints
                    </h4>
                    <div className="max-h-56 overflow-y-auto overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                          <tr>
                            <th className="py-2">Port</th>
                            <th className="py-2">Connected Device</th>
                            <th className="py-2">MAC Address</th>
                            <th className="py-2">VLAN / Mode</th>
                            <th className="py-2">Speed</th>
                            <th className="py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {(selected.ports || [])
                            .filter((p) => p.status === 'Connected')
                            .map((p) => (
                              <tr key={p.portNumber}>
                                <td className="py-2 font-semibold">{p.label}</td>
                                <td className="py-2">{p.connectedDeviceName || 'Endpoint'}</td>
                                <td className="py-2 font-mono text-slate-500">{p.connectedMac || '-'}</td>
                                <td className="py-2">VLAN {p.vlanId} ({p.mode})</td>
                                <td className="py-2">{p.speed}</td>
                                <td className="py-2"><StatusBadge status={p.status} /></td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* VLAN Table */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-purple-600" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">VLAN Configuration</h3>
                    </div>
                    {canEdit && (
                      <button
                        onClick={() => setVlanOpen(true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100 dark:bg-purple-950/60 dark:text-purple-300"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add VLAN
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {(selected.vlans || []).map((v) => (
                      <div key={v.vlanId} className="flex items-start justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                        <div>
                          <p className="text-xs font-bold text-purple-600 dark:text-purple-400">VLAN {v.vlanId}</p>
                          <p className="font-semibold text-slate-900 dark:text-white">{v.name}</p>
                          <p className="font-mono text-xs text-slate-500">{v.subnet}</p>
                        </div>
                        {canEdit && v.vlanId !== 1 && (
                          <button onClick={() => handleDeleteVlan(v.vlanId)} className="text-slate-400 hover:text-rose-500">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Add Switch Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Network Switch">
        <form onSubmit={handleCreateSwitch} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Switch Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="ACCESS-SW-03"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Hostname *</label>
              <input
                required
                value={form.hostname}
                onChange={(e) => setForm({ ...form, hostname: e.target.value })}
                placeholder="access-sw-03.corp.local"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Management IP *</label>
              <input
                required
                value={form.ipAddress}
                onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
                placeholder="192.168.10.3"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Port Count</label>
              <select
                value={form.totalPorts}
                onChange={(e) => setForm({ ...form, totalPorts: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value={12}>12 Ports</option>
                <option value={24}>24 Ports</option>
                <option value={48}>48 Ports</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Location *</label>
            <input
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Building C - IDF Closet"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2 text-sm font-semibold text-white">
              Create Switch
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Port Modal */}
      <Modal
        open={Boolean(selectedPort)}
        onClose={() => setSelectedPort(null)}
        title={`Configure Port ${selectedPort?.portNumber} (${selectedPort?.label})`}
      >
        {selectedPort && (
          <form onSubmit={handleUpdatePort} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Port Status</label>
                <select
                  disabled={!canEdit}
                  value={selectedPort.status}
                  onChange={(e) => setSelectedPort({ ...selectedPort, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="Connected">Connected</option>
                  <option value="Disconnected">Disconnected</option>
                  <option value="Disabled">Disabled</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">VLAN ID</label>
                <input
                  disabled={!canEdit}
                  type="number"
                  value={selectedPort.vlanId}
                  onChange={(e) => setSelectedPort({ ...selectedPort, vlanId: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Mode</label>
                <select
                  disabled={!canEdit}
                  value={selectedPort.mode}
                  onChange={(e) => setSelectedPort({ ...selectedPort, mode: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="Access">Access</option>
                  <option value="Trunk">Trunk</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Speed</label>
                <select
                  disabled={!canEdit}
                  value={selectedPort.speed}
                  onChange={(e) => setSelectedPort({ ...selectedPort, speed: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="100Mbps">100Mbps</option>
                  <option value="1Gbps">1Gbps</option>
                  <option value="10Gbps">10Gbps</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Connected Device Name</label>
              <input
                disabled={!canEdit}
                value={selectedPort.connectedDeviceName}
                onChange={(e) => setSelectedPort({ ...selectedPort, connectedDeviceName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                disabled={!canEdit}
                type="checkbox"
                checked={selectedPort.poeEnabled}
                onChange={(e) => setSelectedPort({ ...selectedPort, poeEnabled: e.target.checked })}
              />
              Enable Power over Ethernet (PoE+)
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSelectedPort(null)} className="rounded-xl border px-4 py-2 text-sm">
                Close
              </button>
              {canEdit && (
                <button type="submit" className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
                  Apply Port Config
                </button>
              )}
            </div>
          </form>
        )}
      </Modal>

      {/* Add VLAN Modal */}
      <Modal open={vlanOpen} onClose={() => setVlanOpen(false)} title="Create VLAN">
        <form onSubmit={handleAddVlan} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">VLAN ID *</label>
              <input
                type="number"
                required
                value={vlanForm.vlanId}
                onChange={(e) => setVlanForm({ ...vlanForm, vlanId: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">VLAN Name *</label>
              <input
                required
                value={vlanForm.name}
                onChange={(e) => setVlanForm({ ...vlanForm, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Subnet CIDR</label>
            <input
              value={vlanForm.subnet}
              onChange={(e) => setVlanForm({ ...vlanForm, subnet: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setVlanOpen(false)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button>
            <button type="submit" className="rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white">Add VLAN</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SwitchesPage;
