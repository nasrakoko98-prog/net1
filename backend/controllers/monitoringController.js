const NetworkTraffic = require('../models/NetworkTraffic');
const Device = require('../models/Device');
const { collectTelemetrySample } = require('../utils/telemetryEngine');

// GET /api/monitoring
const getMonitoringData = async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 24, 100);
    const [trafficHistory, devices] = await Promise.all([
      NetworkTraffic.find().sort({ timestamp: -1 }).limit(limit).lean(),
      Device.find().sort({ cpuUsage: -1 }).lean(),
    ]);

    const chronological = [...trafficHistory].reverse();
    const latest = chronological[chronological.length - 1] || {
      uploadMbps: 0,
      downloadMbps: 0,
      totalBandwidthMbps: 0,
      bandwidthCapacityMbps: 2000,
      bandwidthUtilization: 0,
      cpuUsage: 0,
      memoryUsage: 0,
      latencyMs: 0,
      packetLoss: 0,
      activeConnections: 0,
      protocolBreakdown: { https: 60, dns: 15, ssh: 10, other: 15 },
    };

    const onlineDevices = devices.filter((d) => d.status === 'Online');
    const avgDeviceCpu =
      onlineDevices.length > 0
        ? Number((onlineDevices.reduce((s, d) => s + (d.cpuUsage || 0), 0) / onlineDevices.length).toFixed(1))
        : 0;
    const avgDeviceMemory =
      onlineDevices.length > 0
        ? Number((onlineDevices.reduce((s, d) => s + (d.memoryUsage || 0), 0) / onlineDevices.length).toFixed(1))
        : 0;
    const avgLatency =
      onlineDevices.length > 0
        ? Number((onlineDevices.reduce((s, d) => s + (d.latencyMs || 0), 0) / onlineDevices.length).toFixed(2))
        : 0;
    const avgPacketLoss =
      onlineDevices.length > 0
        ? Number((onlineDevices.reduce((s, d) => s + (d.packetLoss || 0), 0) / onlineDevices.length).toFixed(3))
        : 0;

    res.json({
      success: true,
      data: {
        current: {
          ...latest,
          avgDeviceCpu,
          avgDeviceMemory,
          avgLatency,
          avgPacketLoss,
        },
        history: chronological,
        devices,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/monitoring/sample
const triggerTelemetrySample = async (req, res, next) => {
  try {
    const sample = await collectTelemetrySample();
    res.status(201).json({ success: true, data: sample, message: 'Live telemetry sample collected' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMonitoringData, triggerTelemetrySample };
