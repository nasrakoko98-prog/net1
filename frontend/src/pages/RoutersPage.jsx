import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Edit3,
  Network,
  Plus,
  Router as RouterIcon,
  Search,
  Trash2,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBanner from '../components/ErrorBanner';

const INITIAL_ROUTER = {
  hostname: '',
  ipAddress: '',
  wanIp: '',
  lanSubnet: '192.168.10.0/24',
  macAddress: '00:1A:2B:3C:4D:99',
  manufacturer: 'Cisco',
  model: 'ISR 4451-X',
  firmwareVersion: 'IOS-XE 17.9.4',
  location: '',
  status: 'Online',
  routingProtocol: 'OSPF',
};

const RoutersPage = () => {
  const { hasRole } = useAuth();
  const canEdit = hasRole('admin', 'network_admin');

  const [routers, setRouters] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_ROUTER);

  const [ifaceModal, setIfaceModal] = useState(false);
  const [ifaceForm, setIfaceForm] = useState({
    name: 'GigabitEthernet0/2',
    description: 'Branch Tunnel',
    ipAddress: '10.10.10.1',
    subnetMask: '255.255.255.0',
    speedMbps: 1000,
    status: 'Up',
  });

  const fetchRouters = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/routers', { params: { search: search || undefined } });
      const list = data.data || [];
      setRouters(list);
      setSelected((prev) => {
        if (!list.length) return null;
        return list.find((r) => r._id === prev?._id) || list[0];
      });
      setError('');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load routers'));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchRouters();
  }, [fetchRouters]);

  const handleSaveRouter = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/routers/${editingId}`, form);
      } else {
        await api.post('/routers', form);
      }
      setModalOpen(false);
      await fetchRouters();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save router'));
    }
  };

  const handleDeleteRouter = async (id, hostname) => {
    if (!window.confirm(`Delete router "${hostname}"?`)) return;
    try {
      await api.delete(`/routers/${id}`);
      await fetchRouters();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete router'));
    }
  };

  const handleAddInterface = async (e) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await api.post(`/routers/${selected._id}/interfaces`, ifaceForm);
      setIfaceModal(false);
      await fetchRouters();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to add interface'));
    }
  };

  const toggleInterfaceStatus = async (iface) => {
    if (!selected) return;
    const nextStatus = iface.status === 'Up' ? 'Admin Down' : 'Up';
    try {
      await api.put(`/routers/${selected._id}/interfaces/${iface._id}`, { status: nextStatus });
      await fetchRouters();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update interface'));
    }
  };

  const handleDeleteInterface = async (ifaceId) => {
    if (!selected) return;
    try {
      await api.delete(`/routers/${selected._id}/interfaces/${ifaceId}`);
      await fetchRouters();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete interface'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Router Management
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Configure gateway routing, WAN/LAN interfaces, and monitor router performance
          </p>
        </div>
        {canEdit && (
          <button
            onClick={() => {
              setEditingId(null);
              setForm(INITIAL_ROUTER);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md"
          >
            <Plus className="h-4 w-4" />
            Add Router
          </button>
        )}
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search routers by hostname, IP, location..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Loading routers..." />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          {/* Router List */}
          <div className="space-y-3">
            {routers.map((router) => (
              <div
                key={router._id}
                onClick={() => setSelected(router)}
                className={`cursor-pointer rounded-2xl border p-4 transition ${
                  selected?._id === router._id
                    ? 'border-blue-500 bg-blue-50/40 shadow-md dark:border-blue-500 dark:bg-blue-950/30'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white">
                      <RouterIcon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">{router.hostname}</h3>
                      <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{router.ipAddress}</p>
                    </div>
                  </div>
                  <StatusBadge status={router.status} />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <div>
                    <p className="text-slate-400">Protocol</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">{router.routingProtocol}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">CPU</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">{router.cpuUsage}%</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Throughput</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">{router.throughputMbps} Mbps</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Selected Router Detail & Interfaces */}
          <div className="space-y-6 xl:col-span-2">
            {selected ? (
              <>
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-3">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{selected.hostname}</h2>
                        <StatusBadge status={selected.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {selected.manufacturer} {selected.model} • {selected.firmwareVersion} • {selected.location}
                      </p>
                    </div>
                    {canEdit && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setEditingId(selected._id);
                            setForm({
                              hostname: selected.hostname,
                              ipAddress: selected.ipAddress,
                              wanIp: selected.wanIp,
                              lanSubnet: selected.lanSubnet,
                              macAddress: selected.macAddress,
                              manufacturer: selected.manufacturer,
                              model: selected.model,
                              firmwareVersion: selected.firmwareVersion,
                              location: selected.location,
                              status: selected.status,
                              routingProtocol: selected.routingProtocol,
                            });
                            setModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Configure
                        </button>
                        <button
                          onClick={() => handleDeleteRouter(selected._id, selected.hostname)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                      <p className="text-[11px] uppercase text-slate-500">Management IP</p>
                      <p className="mt-1 font-mono text-sm font-semibold">{selected.ipAddress}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                      <p className="text-[11px] uppercase text-slate-500">WAN Gateway IP</p>
                      <p className="mt-1 font-mono text-sm font-semibold">{selected.wanIp}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                      <p className="text-[11px] uppercase text-slate-500">LAN Subnet</p>
                      <p className="mt-1 font-mono text-sm font-semibold">{selected.lanSubnet}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                      <p className="text-[11px] uppercase text-slate-500">Latency / Loss</p>
                      <p className="mt-1 text-sm font-semibold">{selected.latencyMs}ms / {selected.packetLoss}%</p>
                    </div>
                  </div>
                </div>

                {/* Performance Chart */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-3 flex items-center gap-2">
                    <Activity className="h-4 w-4 text-blue-600" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Interface Rx / Tx Throughput Comparison (Mbps)
                    </h3>
                  </div>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={selected.interfaces || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <Tooltip />
                        <Bar dataKey="rxMbps" name="Rx (Mbps)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="txMbps" name="Tx (Mbps)" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Network Interfaces Table */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Network className="h-4 w-4 text-purple-600" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Network Interfaces ({selected.interfaces?.length || 0})
                      </h3>
                    </div>
                    {canEdit && (
                      <button
                        onClick={() => setIfaceModal(true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Interface
                      </button>
                    )}
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                        <tr>
                          <th className="py-2.5">Interface</th>
                          <th className="py-2.5">IP / Mask</th>
                          <th className="py-2.5">Speed</th>
                          <th className="py-2.5">Rx / Tx</th>
                          <th className="py-2.5">Status</th>
                          {canEdit && <th className="py-2.5 text-right">Actions</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {(selected.interfaces || []).map((iface) => (
                          <tr key={iface._id}>
                            <td className="py-3">
                              <p className="font-semibold text-slate-900 dark:text-white">{iface.name}</p>
                              <p className="text-slate-500">{iface.description}</p>
                            </td>
                            <td className="py-3 font-mono">
                              {iface.ipAddress} <br />
                              <span className="text-slate-400">{iface.subnetMask}</span>
                            </td>
                            <td className="py-3">{iface.speedMbps} Mbps</td>
                            <td className="py-3">
                              {iface.rxMbps} / {iface.txMbps} Mbps
                            </td>
                            <td className="py-3">
                              <StatusBadge status={iface.status} />
                            </td>
                            {canEdit && (
                              <td className="py-3 text-right">
                                <div className="inline-flex gap-2">
                                  <button
                                    onClick={() => toggleInterfaceStatus(iface)}
                                    className="rounded-md border border-slate-200 px-2 py-1 font-semibold hover:bg-slate-50 dark:border-slate-700"
                                  >
                                    {iface.status === 'Up' ? 'Disable' : 'Enable'}
                                  </button>
                                  <button
                                    onClick={() => handleDeleteInterface(iface._id)}
                                    className="rounded-md p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-500">
                Select or add a router to inspect interfaces and performance metrics.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add/Edit Router Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Configure Router' : 'Add New Router'}
        size="lg"
      >
        <form onSubmit={handleSaveRouter} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Hostname *</label>
            <input
              required
              value={form.hostname}
              onChange={(e) => setForm({ ...form, hostname: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Management IP *</label>
            <input
              required
              value={form.ipAddress}
              onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">WAN IP</label>
            <input
              value={form.wanIp}
              onChange={(e) => setForm({ ...form, wanIp: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">LAN Subnet</label>
            <input
              value={form.lanSubnet}
              onChange={(e) => setForm({ ...form, lanSubnet: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Routing Protocol</label>
            <select
              value={form.routingProtocol}
              onChange={(e) => setForm({ ...form, routingProtocol: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="OSPF">OSPF</option>
              <option value="BGP">BGP</option>
              <option value="EIGRP">EIGRP</option>
              <option value="RIP">RIP</option>
              <option value="Static">Static</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="Online">Online</option>
              <option value="Degraded">Degraded</option>
              <option value="Offline">Offline</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Manufacturer / Model</label>
            <input
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Location *</label>
            <input
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2 text-sm font-semibold text-white">
              Save Router
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Interface Modal */}
      <Modal open={ifaceModal} onClose={() => setIfaceModal(false)} title="Add Network Interface">
        <form onSubmit={handleAddInterface} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Interface Name *</label>
            <input
              required
              value={ifaceForm.name}
              onChange={(e) => setIfaceForm({ ...ifaceForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Description</label>
            <input
              value={ifaceForm.description}
              onChange={(e) => setIfaceForm({ ...ifaceForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">IP Address *</label>
              <input
                required
                value={ifaceForm.ipAddress}
                onChange={(e) => setIfaceForm({ ...ifaceForm, ipAddress: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Subnet Mask</label>
              <input
                value={ifaceForm.subnetMask}
                onChange={(e) => setIfaceForm({ ...ifaceForm, subnetMask: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setIfaceModal(false)} className="rounded-xl border px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
              Add Interface
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default RoutersPage;
