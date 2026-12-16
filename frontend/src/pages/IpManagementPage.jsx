import { useCallback, useEffect, useState } from 'react';
import { Edit3, Globe, Plus, Search, Trash2 } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBanner from '../components/ErrorBanner';

const INITIAL_IP = {
  ipAddress: '',
  subnetMask: '255.255.255.0',
  defaultGateway: '192.168.10.1',
  cidr: '192.168.10.0/24',
  vlanId: 10,
  allocationType: 'Static',
  status: 'Allocated',
  hostname: '',
  macAddress: '',
  notes: '',
};

const IpManagementPage = () => {
  const { hasRole } = useAuth();
  const canEdit = hasRole('admin', 'network_admin');

  const [ips, setIps] = useState([]);
  const [subnets, setSubnets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_IP);

  const fetchIps = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/ips', {
        params: {
          search: search || undefined,
          allocationType: typeFilter !== 'all' ? typeFilter : undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
        },
      });
      setIps(data.data || []);
      setSubnets(data.subnets || []);
      setError('');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load IP allocations'));
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, statusFilter]);

  useEffect(() => {
    const t = setTimeout(fetchIps, 200);
    return () => clearTimeout(t);
  }, [fetchIps]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/ips/${editingId}`, form);
      } else {
        await api.post('/ips', form);
      }
      setModalOpen(false);
      await fetchIps();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save IP record'));
    }
  };

  const handleDelete = async (id, address) => {
    if (!window.confirm(`Remove IP record ${address}?`)) return;
    try {
      await api.delete(`/ips/${id}`);
      await fetchIps();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete IP record'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            IP Address Management (IPAM)
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track static reservations, DHCP leases, subnet masks, and default gateways
          </p>
        </div>
        {canEdit && (
          <button
            onClick={() => {
              setEditingId(null);
              setForm(INITIAL_IP);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md"
          >
            <Plus className="h-4 w-4" />
            Allocate IP
          </button>
        )}
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {/* Subnet Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {subnets.map((sub) => (
          <div key={sub.cidr} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-blue-600" />
                <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">{sub.cidr}</span>
              </div>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                {sub.totalTracked} IPs
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Mask: <span className="font-mono">{sub.subnetMask}</span> • GW: <span className="font-mono">{sub.defaultGateway}</span>
            </p>
            <div className="mt-3 flex items-center gap-3 text-xs">
              <span className="text-blue-600 font-semibold">{sub.allocated} Allocated</span>
              <span className="text-emerald-600 font-semibold">{sub.available} Free</span>
              <span className="text-purple-600 font-semibold">{sub.dhcpCount} DHCP</span>
            </div>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search IP, hostname, MAC, or subnet..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm outline-none dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="all">All Allocation Types</option>
          <option value="Static">Static</option>
          <option value="DHCP">DHCP</option>
          <option value="Reserved">Reserved</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="all">All Statuses</option>
          <option value="Allocated">Allocated</option>
          <option value="Available">Available</option>
          <option value="Reserved">Reserved</option>
          <option value="Conflict">Conflict</option>
        </select>
      </div>

      {/* IP Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <LoadingSpinner label="Loading IP allocations..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
                <tr>
                  <th className="px-5 py-3.5">IP Address</th>
                  <th className="px-5 py-3.5">Subnet / Gateway</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Hostname / MAC</th>
                  <th className="px-5 py-3.5">VLAN</th>
                  <th className="px-5 py-3.5">Status</th>
                  {canEdit && <th className="px-5 py-3.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {ips.map((ip) => (
                  <tr key={ip._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5 font-mono font-semibold text-slate-900 dark:text-white">
                      {ip.ipAddress}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                      <p>{ip.subnetMask}</p>
                      <p className="text-slate-400">GW: {ip.defaultGateway}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {ip.allocationType}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <p className="font-medium text-slate-800 dark:text-slate-200">{ip.hostname || 'Unassigned'}</p>
                      <p className="font-mono text-slate-400">{ip.macAddress || '-'}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs">VLAN {ip.vlanId}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={ip.status} /></td>
                    {canEdit && (
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            onClick={() => {
                              setEditingId(ip._id);
                              setForm({
                                ipAddress: ip.ipAddress,
                                subnetMask: ip.subnetMask,
                                defaultGateway: ip.defaultGateway,
                                cidr: ip.cidr,
                                vlanId: ip.vlanId,
                                allocationType: ip.allocationType,
                                status: ip.status,
                                hostname: ip.hostname || '',
                                macAddress: ip.macAddress || '',
                                notes: ip.notes || '',
                              });
                              setModalOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-purple-50 hover:text-purple-600"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(ip._id, ip.ipAddress)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit IP Allocation' : 'Allocate New IP Address'}>
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">IP Address *</label>
            <input
              required
              value={form.ipAddress}
              onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
              placeholder="192.168.10.75"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">CIDR Subnet</label>
            <input
              value={form.cidr}
              onChange={(e) => setForm({ ...form, cidr: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Subnet Mask *</label>
            <input
              required
              value={form.subnetMask}
              onChange={(e) => setForm({ ...form, subnetMask: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Default Gateway *</label>
            <input
              required
              value={form.defaultGateway}
              onChange={(e) => setForm({ ...form, defaultGateway: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Allocation Type</label>
            <select
              value={form.allocationType}
              onChange={(e) => setForm({ ...form, allocationType: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="Static">Static</option>
              <option value="DHCP">DHCP</option>
              <option value="Reserved">Reserved</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="Allocated">Allocated</option>
              <option value="Available">Available</option>
              <option value="Reserved">Reserved</option>
              <option value="Conflict">Conflict</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Hostname</label>
            <input
              value={form.hostname}
              onChange={(e) => setForm({ ...form, hostname: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">MAC Address</label>
            <input
              value={form.macAddress}
              onChange={(e) => setForm({ ...form, macAddress: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2 text-sm font-semibold text-white">
              Save IP Record
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default IpManagementPage;
