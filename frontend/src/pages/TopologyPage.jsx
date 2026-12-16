import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Monitor,
  Network,
  RefreshCw,
  Router as RouterIcon,
  Server,
  Shield,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBanner from '../components/ErrorBanner';

const ICON_MAP = {
  Router: RouterIcon,
  Switch: Network,
  Server: Server,
  Computer: Monitor,
  Firewall: Shield,
};

const TopologyPage = () => {
  const [topology, setTopology] = useState({ nodes: [], links: [] });
  const [selectedNode, setSelectedNode] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [zoom, setZoom] = useState(1);
  const [typeFilter, setTypeFilter] = useState('all');

  const fetchTopology = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/devices/topology');
      setTopology(data.data || { nodes: [], links: [] });
      setError('');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load network topology'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTopology();
  }, [fetchTopology]);

  // Compute fallback layout coordinates if any node lacks saved coordinates
  const positionedNodes = useMemo(() => {
    const tierOrder = { Router: 0, Firewall: 1, Switch: 2, Server: 3, Computer: 3, 'Access Point': 3, Printer: 3 };
    const tierCounts = {};
    return (topology.nodes || []).map((node) => {
      if (node.topologyPosition && (node.topologyPosition.x > 0 || node.topologyPosition.y > 0)) {
        return { ...node, x: node.topologyPosition.x, y: node.topologyPosition.y };
      }
      const tier = tierOrder[node.deviceType] ?? 3;
      tierCounts[tier] = (tierCounts[tier] || 0) + 1;
      return {
        ...node,
        x: 130 + (tierCounts[tier] - 1) * 180,
        y: 70 + tier * 130,
      };
    });
  }, [topology.nodes]);

  const nodeMap = useMemo(() => {
    const map = {};
    positionedNodes.forEach((n) => {
      map[n._id] = n;
    });
    return map;
  }, [positionedNodes]);

  const visibleNodes = positionedNodes.filter((n) => typeFilter === 'all' || n.deviceType === typeFilter);

  if (loading) return <LoadingSpinner label="Rendering network topology map..." fullHeight />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Visual Network Topology
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Interactive map of routers, switches, servers, workstations, and live link status
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="all">All Layers</option>
            <option value="Router">Routers</option>
            <option value="Firewall">Firewalls</option>
            <option value="Switch">Switches</option>
            <option value="Server">Servers</option>
            <option value="Computer">Computers</option>
          </select>

          <button
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(1))))}
            className="rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900"
            title="Zoom Out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(1))))}
            className="rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900"
            title="Zoom In"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            onClick={fetchTopology}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-3.5 py-2 text-xs font-semibold text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh Map
          </button>
        </div>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900">
        <span className="font-semibold text-slate-500">Link Status:</span>
        <span className="flex items-center gap-2"><span className="h-0.5 w-6 bg-emerald-500" /> Healthy</span>
        <span className="flex items-center gap-2"><span className="h-0.5 w-6 bg-amber-500" /> Degraded</span>
        <span className="flex items-center gap-2"><span className="h-0.5 w-6 border-t-2 border-dashed border-rose-500" /> Down / Offline</span>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-4">
        {/* Interactive Canvas */}
        <div className="relative h-[560px] overflow-auto rounded-2xl border border-slate-200 bg-slate-50/80 shadow-inner dark:border-slate-800 dark:bg-navy-950 xl:col-span-3">
          <div
            className="relative min-h-[540px] min-w-[900px] origin-top-left transition-transform"
            style={{ transform: `scale(${zoom})` }}
          >
            {/* SVG Connections */}
            <svg className="pointer-events-none absolute inset-0 h-full w-full">
              {(topology.links || []).map((link) => {
                const src = nodeMap[link.source];
                const dst = nodeMap[link.target];
                if (!src || !dst) return null;
                const stroke =
                  link.status === 'Down' ? '#f43f5e' : link.status === 'Degraded' ? '#f59e0b' : '#10b981';
                return (
                  <g key={link.id}>
                    <line
                      x1={src.x + 68}
                      y1={src.y + 38}
                      x2={dst.x + 68}
                      y2={dst.y + 38}
                      stroke={stroke}
                      strokeWidth={2.5}
                      strokeDasharray={link.status === 'Down' ? '6 5' : undefined}
                    />
                  </g>
                );
              })}
            </svg>

            {/* Device Nodes */}
            {visibleNodes.map((node) => {
              const Icon = ICON_MAP[node.deviceType] || Server;
              const isSelected = selectedNode?._id === node._id;
              const borderClass =
                node.status === 'Offline'
                  ? 'border-rose-400 bg-rose-50/95 dark:border-rose-700 dark:bg-rose-950/70'
                  : node.status === 'Warning'
                  ? 'border-amber-400 bg-amber-50/95 dark:border-amber-700 dark:bg-amber-950/60'
                  : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900';

              return (
                <button
                  key={node._id}
                  onClick={() => setSelectedNode(node)}
                  style={{ left: `${node.x}px`, top: `${node.y}px` }}
                  className={`absolute flex w-36 flex-col items-center rounded-2xl border-2 p-3 text-center shadow-md transition hover:-translate-y-0.5 hover:shadow-lg ${borderClass} ${
                    isSelected ? 'ring-4 ring-blue-500/30 border-blue-500' : ''
                  }`}
                >
                  <div
                    className={`mb-1.5 flex h-9 w-9 items-center justify-center rounded-xl text-white ${
                      node.status === 'Offline'
                        ? 'bg-rose-500'
                        : node.deviceType === 'Router'
                        ? 'bg-gradient-to-br from-blue-600 to-purple-600'
                        : node.deviceType === 'Switch'
                        ? 'bg-indigo-600'
                        : 'bg-slate-700'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="w-full truncate text-xs font-bold text-slate-900 dark:text-white">{node.name}</p>
                  <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">{node.ipAddress}</p>
                  <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {node.deviceType}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Node Inspector Sidebar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Node Inspector</h2>
          {selectedNode ? (
            <div className="mt-4 space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{selectedNode.name}</h3>
                <p className="text-xs text-slate-500">{selectedNode.deviceType} • {selectedNode.manufacturer}</p>
                <div className="mt-2"><StatusBadge status={selectedNode.status} /></div>
              </div>
              <div className="space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs dark:bg-slate-800/70">
                <p className="flex justify-between"><span className="text-slate-500">IP Address</span><span className="font-mono font-semibold">{selectedNode.ipAddress}</span></p>
                <p className="flex justify-between"><span className="text-slate-500">MAC Address</span><span className="font-mono">{selectedNode.macAddress}</span></p>
                <p className="flex justify-between"><span className="text-slate-500">CPU Load</span><span className="font-semibold">{selectedNode.cpuUsage}%</span></p>
                <p className="flex justify-between"><span className="text-slate-500">Memory</span><span className="font-semibold">{selectedNode.memoryUsage}%</span></p>
                <p className="flex justify-between"><span className="text-slate-500">Bandwidth</span><span className="font-semibold">{selectedNode.bandwidthUsage} Mbps</span></p>
                <p className="flex justify-between"><span className="text-slate-500">Latency</span><span className="font-semibold">{selectedNode.latencyMs} ms</span></p>
              </div>
              <p className="text-xs text-slate-500">
                Location: <span className="font-medium text-slate-700 dark:text-slate-300">{selectedNode.location}</span>
              </p>
            </div>
          ) : (
            <p className="mt-6 text-sm text-slate-500">
              Click any router, switch, server, or computer node on the topology map to inspect its live link and hardware telemetry.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default TopologyPage;
