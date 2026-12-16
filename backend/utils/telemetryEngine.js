const Device = require('../models/Device');
const Router = require('../models/Router');
const Switch = require('../models/Switch');
const NetworkTraffic = require('../models/NetworkTraffic');
const Alert = require('../models/Alert');
const SystemSetting = require('../models/SystemSetting');

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

const collectTelemetrySample = async () => {
  const [devices, routers, switches, settings] = await Promise.all([
    Device.find(),
    Router.find(),
    Switch.find(),
    SystemSetting.findOne({ key: 'global' }),
  ]);

  const cpuThreshold = settings?.cpuAlertThreshold || 85;
  const bwThreshold = settings?.bandwidthAlertThreshold || 80;

  let totalBw = 0;
  let totalCpu = 0;
  let totalMem = 0;
  let totalLatency = 0;
  let totalLoss = 0;
  let onlineCount = 0;

  for (const device of devices) {
    if (device.status !== 'Offline') {
      onlineCount += 1;
      device.cpuUsage = clamp(Math.round(device.cpuUsage + (Math.random() * 10 - 5)), 5, 96);
      device.memoryUsage = clamp(Math.round(device.memoryUsage + (Math.random() * 6 - 3)), 15, 95);
      device.bandwidthUsage = clamp(Math.round(device.bandwidthUsage + (Math.random() * 40 - 20)), 10, 950);
      device.latencyMs = Number(clamp(device.latencyMs + (Math.random() * 1.6 - 0.8), 0.8, 45).toFixed(2));
      device.packetLoss = Number(clamp(device.packetLoss + (Math.random() * 0.1 - 0.05), 0, 3).toFixed(2));
      device.uptimeSeconds += 10;
      device.lastSeen = new Date();
      await device.save();

      totalBw += device.bandwidthUsage;
      totalCpu += device.cpuUsage;
      totalMem += device.memoryUsage;
      totalLatency += device.latencyMs;
      totalLoss += device.packetLoss;

      // Auto-generate High CPU alert if above threshold and no active alert exists
      if (device.cpuUsage >= cpuThreshold) {
        const existingCpuAlert = await Alert.findOne({
          device: device._id,
          type: 'High CPU',
          status: 'Active',
        });
        if (!existingCpuAlert) {
          await Alert.create({
            title: `High CPU Utilization on ${device.name}`,
            message: `${device.name} (${device.ipAddress}) CPU reached ${device.cpuUsage}%, exceeding ${cpuThreshold}% threshold.`,
            type: 'High CPU',
            severity: device.cpuUsage > 92 ? 'Critical' : 'High',
            device: device._id,
            deviceName: device.name,
            deviceIp: device.ipAddress,
            metricValue: `${device.cpuUsage}%`,
            thresholdValue: `${cpuThreshold}%`,
          });
        }
      }
    }
  }

  for (const router of routers) {
    if (router.status !== 'Offline') {
      router.cpuUsage = clamp(Math.round(router.cpuUsage + (Math.random() * 8 - 4)), 8, 92);
      router.memoryUsage = clamp(Math.round(router.memoryUsage + (Math.random() * 4 - 2)), 20, 90);
      router.throughputMbps = clamp(Math.round(router.throughputMbps + (Math.random() * 60 - 30)), 80, 1800);
      router.latencyMs = Number(clamp(router.latencyMs + (Math.random() * 1 - 0.5), 1, 25).toFixed(2));
      router.uptimeSeconds += 10;
      await router.save();
    }
  }

  for (const sw of switches) {
    if (sw.status !== 'Offline') {
      sw.cpuUsage = clamp(Math.round(sw.cpuUsage + (Math.random() * 6 - 3)), 6, 85);
      sw.memoryUsage = clamp(Math.round(sw.memoryUsage + (Math.random() * 4 - 2)), 18, 82);
      sw.uptimeSeconds += 10;
      await sw.save();
    }
  }

  const downloadMbps = Number((totalBw * 0.64 || 620 + Math.random() * 200).toFixed(1));
  const uploadMbps = Number((totalBw * 0.36 || 340 + Math.random() * 120).toFixed(1));
  const totalBandwidthMbps = Number((downloadMbps + uploadMbps).toFixed(1));
  const capacity = 2500;
  const utilization = Number(clamp((totalBandwidthMbps / capacity) * 100, 1, 100).toFixed(1));

  if (utilization >= bwThreshold) {
    const existingBwAlert = await Alert.findOne({ type: 'High Bandwidth', status: 'Active' });
    if (!existingBwAlert) {
      await Alert.create({
        title: 'Core Link High Bandwidth Utilization',
        message: `Aggregate WAN/LAN utilization reached ${utilization}% (${totalBandwidthMbps} Mbps).`,
        type: 'High Bandwidth',
        severity: 'High',
        deviceName: 'Core Network Aggregate',
        metricValue: `${utilization}%`,
        thresholdValue: `${bwThreshold}%`,
      });
    }
  }

  const sample = await NetworkTraffic.create({
    timestamp: new Date(),
    deviceName: 'Core Network Aggregate',
    uploadMbps,
    downloadMbps,
    totalBandwidthMbps,
    bandwidthCapacityMbps: capacity,
    bandwidthUtilization: utilization,
    cpuUsage: onlineCount > 0 ? Number((totalCpu / onlineCount).toFixed(1)) : 28,
    memoryUsage: onlineCount > 0 ? Number((totalMem / onlineCount).toFixed(1)) : 44,
    latencyMs: onlineCount > 0 ? Number((totalLatency / onlineCount).toFixed(2)) : 4.2,
    packetLoss: onlineCount > 0 ? Number((totalLoss / onlineCount).toFixed(3)) : 0.04,
    activeConnections: Math.round(280 + Math.random() * 180),
    protocolBreakdown: {
      https: 64,
      dns: 11,
      ssh: 7,
      other: 18,
    },
  });

  return sample;
};

let telemetryTimer = null;

const startTelemetryLoop = (intervalMs = 15000) => {
  if (telemetryTimer) clearInterval(telemetryTimer);
  telemetryTimer = setInterval(async () => {
    try {
      const settings = await SystemSetting.findOne({ key: 'global' });
      if (settings && settings.enableAutoTelemetry === false) return;
      await collectTelemetrySample();
    } catch (err) {
      console.error('Telemetry loop error:', err.message);
    }
  }, intervalMs);
};

module.exports = { collectTelemetrySample, startTelemetryLoop };
