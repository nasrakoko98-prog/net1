import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Cpu,
  HardDrive,
  Network,
  RefreshCw,
  Router as RouterIcon,
  Server,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { extractErrorMessage } from '../services/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBanner from '../components/ErrorBanner';

const PIE_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];

const DashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoLive, setAutoLive] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      const res = await api.get('/dashboard');
      setData(res.data.data);
      setError('');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard telemetry'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard(false);
  }, [fetchDashboard]);

  useEffect(() => {
    if (!autoLive) return undefined;
    const interval = setInterval(() => fetchDashboard(true), 10000);
    return () => clearInterval(interval);
  }, [autoLive, fetchDashboard]);

  if (loading && !data) return <LoadingSpinner label="Loading network telemetry..." fullHeight />;

  const stats = data?.stats || {};
  const trafficChartData = (data?.trafficSeries || []).map((point) => ({
    time: new Date(point.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    download: point.downloadMbps,
    upload: point.uploadMbps,
    utilization: point.bandwidthUtilization,
    cpu: point.cpuUsage,
    memory: point.memoryUsage,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Network Operations Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Centralized real-time infrastructure health, traffic analytics, and active incidents
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-800 dark:bg-slate-900">
            <span className="text-slate-500 dark:text-slate-400">Network Status:</span>
            <StatusBadge status={stats.networkStatus || 'Healthy'} pulse={stats.networkStatus !== 'Healthy'} />
          </div>

          <button
            onClick={() => setAutoLive((prev) => !prev)}
            className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              autoLive
                ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            {autoLive ? 'Live Polling: ON' : 'Live Polling: OFF'}
          </button>

          <button
            onClick={() => fetchDashboard(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Devices"
          value={stats.totalDevices ?? 0}
          subtitle={`${stats.allocatedIps ?? 0} IPs allocated`}
          icon={Server}
          accent="blue"
        />
        <StatCard
          title="Online Devices"
          value={stats.onlineDevices ?? 0}
          subtitle={`${stats.totalDevices ? Math.round((stats.onlineDevices / stats.totalDevices) * 100) : 0}% availability`}
          icon={Wifi}
          accent="emerald"
        />
        <StatCard
          title="Offline Devices"
          value={stats.offlineDevices ?? 0}
          subtitle={`${stats.warningDevices ?? 0} warning state`}
          icon={WifiOff}
          accent="rose"
        />
        <StatCard
          title="Active Routers"
          value={`${stats.activeRouters ?? 0} / ${stats.totalRouters ?? 0}`}
          subtitle="WAN & Core BGP/OSPF"
          icon={RouterIcon}
          accent="purple"
        />
        <StatCard
          title="Active Switches"
          value={`${stats.activeSwitches ?? 0} / ${stats.totalSwitches ?? 0}`}
          subtitle="VLAN & Port Fabric"
          icon={Network}
          accent="cyan"
        />
      </div>

      {/* Resource & Traffic KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Network Traffic"
          value={`${stats.networkTrafficMbps ?? 0} Mbps`}
          subtitle="Aggregate WAN/LAN throughput"
          icon={Activity}
          accent="blue"
          trend={
            <div className="flex w-full items-center justify-between text-xs">
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <ArrowDownRight className="h-3.5 w-3.5" /> Down: {stats.downloadMbps ?? 0} Mbps
              </span>
              <span className="flex items-center gap-1 text-purple-600 dark:text-purple-400">
                <ArrowUpRight className="h-3.5 w-3.5" /> Up: {stats.uploadMbps ?? 0} Mbps
              </span>
            </div>
          }
        />
        <StatCard
          title="CPU Usage"
          value={`${stats.cpuUsage ?? 0}%`}
          subtitle="Average across active nodes"
          icon={Cpu}
          accent="purple"
          trend={
            <div className="w-full">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-600"
                  style={{ width: `${Math.min(stats.cpuUsage || 0, 100)}%` }}
                />
              </div>
            </div>
          }
        />
        <StatCard
          title="Memory Usage"
          value={`${stats.memoryUsage ?? 0}%`}
          subtitle="System RAM utilization"
          icon={HardDrive}
          accent="amber"
          trend={
            <div className="w-full">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500"
                  style={{ width: `${Math.min(stats.memoryUsage || 0, 100)}%` }}
                />
              </div>
            </div>
          }
        />
        <StatCard
          title="Bandwidth Usage"
          value={`${stats.bandwidthUtilization ?? 0}%`}
          subtitle={`Latency: ${stats.latencyMs ?? 0} ms • Loss: ${stats.packetLoss ?? 0}%`}
          icon={AlertTriangle}
          accent={stats.activeAlerts > 0 ? 'rose' : 'emerald'}
          trend={
            <Link to="/alerts" className="text-blue-600 hover:underline dark:text-blue-400">
              {stats.activeAlerts ?? 0} active alerts requiring review →
            </Link>
          }
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Real-Time Network Traffic (Mbps)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Download vs Upload throughput trend across core uplinks
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trafficChartData}>
                <defs>
                  <linearGradient id="dlGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ulGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="download"
                  name="Download (Mbps)"
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  fill="url(#dlGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="upload"
                  name="Upload (Mbps)"
                  stroke="#8b5cf6"
                  strokeWidth={2.5}
                  fill="url(#ulGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Device Distribution */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Device Inventory Mix</h2>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Managed infrastructure by hardware category
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.deviceDistribution || []}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {(data?.deviceDistribution || []).map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            {(data?.deviceDistribution || []).map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs dark:bg-slate-800/70">
                <span className="flex items-center gap-1.5 truncate text-slate-700 dark:text-slate-300">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  {item.name}
                </span>
                <span className="font-bold text-slate-900 dark:text-white">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Bandwidth Devices + Recent Alerts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Top Bandwidth Consumers
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Mbps throughput by node</p>
            </div>
            <Link to="/monitoring" className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">
              Full Monitoring →
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.topDevices || []} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip />
                <Bar dataKey="bandwidthUsage" name="Bandwidth (Mbps)" fill="#6366f1" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Network Alerts</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Latest incidents and threshold breaches</p>
            </div>
            <Link to="/alerts" className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">
              Manage Alerts →
            </Link>
          </div>
          <div className="space-y-3">
            {(data?.recentAlerts || []).length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">No recent alerts recorded.</p>
            ) : (
              data.recentAlerts.map((alert) => (
                <div
                  key={alert._id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={alert.severity} />
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {alert.title}
                      </p>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                      {alert.message}
                    </p>
                  </div>
                  <StatusBadge status={alert.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
