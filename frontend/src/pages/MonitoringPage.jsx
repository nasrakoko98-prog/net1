import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Cpu,
  Gauge,
  HardDrive,
  Radio,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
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

const MonitoringPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sampling, setSampling] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [error, setError] = useState('');

  const fetchMonitoring = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await api.get('/monitoring?limit=24');
      setData(res.data.data);
      setError('');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch telemetry data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMonitoring(false);
  }, [fetchMonitoring]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const t = setInterval(() => fetchMonitoring(true), 8000);
    return () => clearInterval(t);
  }, [autoRefresh, fetchMonitoring]);

  const handleSampleNow = async () => {
    setSampling(true);
    try {
      await api.post('/monitoring/sample');
      await fetchMonitoring(true);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to collect live sample'));
    } finally {
      setSampling(false);
    }
  };

  if (loading && !data) return <LoadingSpinner label="Connecting to telemetry stream..." fullHeight />;

  const current = data?.current || {};
  const chartData = (data?.history || []).map((item) => ({
    time: new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    download: item.downloadMbps,
    upload: item.uploadMbps,
    bandwidthPct: item.bandwidthUtilization,
    cpu: item.cpuUsage,
    memory: item.memoryUsage,
    latency: item.latencyMs,
    packetLoss: item.packetLoss,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Network Monitoring & Telemetry
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Live upload/download speed, bandwidth utilization, CPU/RAM load, latency, and packet loss
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setAutoRefresh((p) => !p)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
              autoRefresh
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900'
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${autoRefresh ? 'animate-pulse' : ''}`} />
            {autoRefresh ? 'Auto Stream: 8s' : 'Auto Stream: Paused'}
          </button>

          <button
            onClick={handleSampleNow}
            disabled={sampling}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-md disabled:opacity-60"
          >
            <Zap className={`h-3.5 w-3.5 ${sampling ? 'animate-spin' : ''}`} />
            {sampling ? 'Polling...' : 'Collect Live Sample'}
          </button>
        </div>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {/* Live Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard
          title="Download Speed"
          value={`${current.downloadMbps ?? 0} Mbps`}
          subtitle="Ingress traffic"
          icon={ArrowDown}
          accent="blue"
        />
        <StatCard
          title="Upload Speed"
          value={`${current.uploadMbps ?? 0} Mbps`}
          subtitle="Egress traffic"
          icon={ArrowUp}
          accent="purple"
        />
        <StatCard
          title="Bandwidth Util"
          value={`${current.bandwidthUtilization ?? 0}%`}
          subtitle={`${current.totalBandwidthMbps ?? 0} / ${current.bandwidthCapacityMbps ?? 2500} Mbps`}
          icon={Gauge}
          accent="cyan"
        />
        <StatCard
          title="Avg CPU Usage"
          value={`${current.avgDeviceCpu ?? current.cpuUsage ?? 0}%`}
          subtitle="Active node compute"
          icon={Cpu}
          accent="amber"
        />
        <StatCard
          title="Avg RAM Usage"
          value={`${current.avgDeviceMemory ?? current.memoryUsage ?? 0}%`}
          subtitle="Memory footprint"
          icon={HardDrive}
          accent="emerald"
        />
        <StatCard
          title="Latency / Loss"
          value={`${current.avgLatency ?? current.latencyMs ?? 0} ms`}
          subtitle={`Packet Loss: ${current.avgPacketLoss ?? current.packetLoss ?? 0}%`}
          icon={Activity}
          accent="rose"
        />
      </div>

      {/* Traffic + CPU/RAM Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-1 text-base font-bold text-slate-900 dark:text-white">
            Upload & Download Throughput (Mbps)
          </h2>
          <p className="mb-4 text-xs text-slate-500">Live bandwidth traffic time series</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="time" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip />
                <Area type="monotone" dataKey="download" name="Download Mbps" stroke="#2563eb" fill="#3b82f6" fillOpacity={0.2} />
                <Area type="monotone" dataKey="upload" name="Upload Mbps" stroke="#7c3aed" fill="#8b5cf6" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-1 text-base font-bold text-slate-900 dark:text-white">
            CPU, RAM & Latency Telemetry
          </h2>
          <p className="mb-4 text-xs text-slate-500">System resource utilization (%) & round-trip delay (ms)</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="time" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip />
                <Line type="monotone" dataKey="cpu" name="CPU (%)" stroke="#f59e0b" strokeWidth={2.2} dot={false} />
                <Line type="monotone" dataKey="memory" name="RAM (%)" stroke="#10b981" strokeWidth={2.2} dot={false} />
                <Line type="monotone" dataKey="latency" name="Latency (ms)" stroke="#ef4444" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Real-Time Device Status Matrix */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Real-Time Device Health Telemetry
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Device</th>
                <th className="px-5 py-3">IP Address</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">CPU Load</th>
                <th className="px-5 py-3">RAM Usage</th>
                <th className="px-5 py-3">Bandwidth</th>
                <th className="px-5 py-3">Latency</th>
                <th className="px-5 py-3">Packet Loss</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(data?.devices || []).map((dev) => (
                <tr key={dev._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">
                    {dev.name}
                    <span className="ml-2 text-xs font-normal text-slate-400">({dev.deviceType})</span>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs">{dev.ipAddress}</td>
                  <td className="px-5 py-3"><StatusBadge status={dev.status} /></td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className={`h-full ${dev.cpuUsage > 80 ? 'bg-rose-500' : 'bg-blue-600'}`}
                          style={{ width: `${dev.cpuUsage}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold">{dev.cpuUsage}%</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-xs font-semibold">{dev.memoryUsage}%</td>
                  <td className="px-5 py-3 text-xs">{dev.bandwidthUsage} Mbps</td>
                  <td className="px-5 py-3 text-xs">{dev.latencyMs} ms</td>
                  <td className="px-5 py-3 text-xs">{dev.packetLoss}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MonitoringPage;
