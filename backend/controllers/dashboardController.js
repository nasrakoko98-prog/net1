const Device = require('../models/Device');
const Router = require('../models/Router');
const Switch = require('../models/Switch');
const Alert = require('../models/Alert');
const NetworkTraffic = require('../models/NetworkTraffic');
const IpAddress = require('../models/IpAddress');

// GET /api/dashboard
const getDashboardOverview = async (req, res, next) => {
  try {
    const [devices, routers, switches, activeAlerts, recentAlerts, trafficHistory, ipCount] =
      await Promise.all([
        Device.find().lean(),
        Router.find().lean(),
        Switch.find().lean(),
        Alert.countDocuments({ status: 'Active' }),
        Alert.find().sort({ createdAt: -1 }).limit(6).lean(),
        NetworkTraffic.find().sort({ timestamp: -1 }).limit(16).lean(),
        IpAddress.countDocuments({ status: 'Allocated' }),
      ]);

    const totalDevices = devices.length;
    const onlineDevices = devices.filter((d) => d.status === 'Online').length;
    const offlineDevices = devices.filter((d) => d.status === 'Offline').length;
    const warningDevices = devices.filter((d) => d.status === 'Warning').length;

    const activeRouters = routers.filter((r) => r.status === 'Online').length;
    const activeSwitches = switches.filter((s) => s.status === 'Online').length;

    const chronologicalTraffic = [...trafficHistory].reverse();
    const latestTraffic = chronologicalTraffic[chronologicalTraffic.length - 1] || {
      uploadMbps: 0,
      downloadMbps: 0,
      totalBandwidthMbps: 0,
      bandwidthUtilization: 0,
      cpuUsage: 0,
      memoryUsage: 0,
      latencyMs: 0,
      packetLoss: 0,
    };

    const avgCpu =
      devices.length > 0
        ? Number((devices.reduce((sum, d) => sum + (d.cpuUsage || 0), 0) / devices.length).toFixed(1))
        : latestTraffic.cpuUsage;
    const avgMemory =
      devices.length > 0
        ? Number((devices.reduce((sum, d) => sum + (d.memoryUsage || 0), 0) / devices.length).toFixed(1))
        : latestTraffic.memoryUsage;

    // Device type distribution for charts
    const typeCounts = devices.reduce((acc, d) => {
      acc[d.deviceType] = (acc[d.deviceType] || 0) + 1;
      return acc;
    }, {});
    const deviceDistribution = Object.entries(typeCounts).map(([name, value]) => ({ name, value }));

    // Determine overall network health status
    let networkStatus = 'Healthy';
    if (offlineDevices > 2 || activeAlerts > 4) {
      networkStatus = 'Critical';
    } else if (offlineDevices > 0 || warningDevices > 0 || activeAlerts > 0) {
      networkStatus = 'Degraded';
    }

    res.json({
      success: true,
      data: {
        stats: {
          totalDevices,
          onlineDevices,
          offlineDevices,
          warningDevices,
          totalRouters: routers.length,
          activeRouters,
          totalSwitches: switches.length,
          activeSwitches,
          activeAlerts,
          allocatedIps: ipCount,
          networkTrafficMbps: latestTraffic.totalBandwidthMbps,
          uploadMbps: latestTraffic.uploadMbps,
          downloadMbps: latestTraffic.downloadMbps,
          bandwidthUtilization: latestTraffic.bandwidthUtilization,
          cpuUsage: avgCpu,
          memoryUsage: avgMemory,
          latencyMs: latestTraffic.latencyMs,
          packetLoss: latestTraffic.packetLoss,
          networkStatus,
        },
        trafficSeries: chronologicalTraffic,
        deviceDistribution,
        recentAlerts,
        topDevices: [...devices]
          .sort((a, b) => (b.bandwidthUsage || 0) - (a.bandwidthUsage || 0))
          .slice(0, 5),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardOverview };
