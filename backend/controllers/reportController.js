const Report = require('../models/Report');
const Device = require('../models/Device');
const NetworkTraffic = require('../models/NetworkTraffic');
const Alert = require('../models/Alert');

// GET /api/reports
const getReports = async (req, res, next) => {
  try {
    const reports = await Report.find().sort({ createdAt: -1 });
    res.json({ success: true, count: reports.length, data: reports });
  } catch (error) {
    next(error);
  }
};

// GET /api/reports/:id
const getReportById = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
    res.json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};

// POST /api/reports/generate
const generateReport = async (req, res, next) => {
  try {
    const { title, reportType, format = 'PDF', startDate, endDate } = req.body;
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 7 * 86400000);
    const end = endDate ? new Date(endDate) : new Date();

    let summaryMetrics = {};
    let records = [];

    if (reportType === 'Device Inventory') {
      const devices = await Device.find().lean();
      const online = devices.filter((d) => d.status === 'Online').length;
      const offline = devices.filter((d) => d.status === 'Offline').length;
      summaryMetrics = {
        totalDevices: devices.length,
        onlineDevices: online,
        offlineDevices: offline,
        warningDevices: devices.filter((d) => d.status === 'Warning').length,
      };
      records = devices.map((d) => ({
        Name: d.name,
        Type: d.deviceType,
        IP: d.ipAddress,
        MAC: d.macAddress,
        Location: d.location,
        Manufacturer: d.manufacturer,
        Status: d.status,
        CPU: `${d.cpuUsage}%`,
        Memory: `${d.memoryUsage}%`,
      }));
    } else if (reportType === 'Offline Devices') {
      const offlineDevices = await Device.find({ status: { $in: ['Offline', 'Warning'] } }).lean();
      summaryMetrics = {
        impactedDevices: offlineDevices.length,
        offlineCount: offlineDevices.filter((d) => d.status === 'Offline').length,
        warningCount: offlineDevices.filter((d) => d.status === 'Warning').length,
      };
      records = offlineDevices.map((d) => ({
        Name: d.name,
        Type: d.deviceType,
        IP: d.ipAddress,
        MAC: d.macAddress,
        Location: d.location,
        Status: d.status,
        LastSeen: d.lastSeen ? new Date(d.lastSeen).toLocaleString() : 'Unknown',
      }));
    } else if (reportType === 'Bandwidth Usage') {
      const traffic = await NetworkTraffic.find({
        timestamp: { $gte: start, $lte: end },
      })
        .sort({ timestamp: -1 })
        .limit(50)
        .lean();
      const avgTotal =
        traffic.length > 0
          ? Number((traffic.reduce((s, t) => s + t.totalBandwidthMbps, 0) / traffic.length).toFixed(1))
          : 0;
      const peak = traffic.length > 0 ? Math.max(...traffic.map((t) => t.totalBandwidthMbps)) : 0;
      summaryMetrics = {
        samplesAnalyzed: traffic.length,
        avgBandwidthMbps: avgTotal,
        peakBandwidthMbps: peak,
        avgUtilizationPct:
          traffic.length > 0
            ? Number((traffic.reduce((s, t) => s + t.bandwidthUtilization, 0) / traffic.length).toFixed(1))
            : 0,
      };
      records = traffic.map((t) => ({
        Timestamp: new Date(t.timestamp).toLocaleString(),
        UploadMbps: t.uploadMbps,
        DownloadMbps: t.downloadMbps,
        TotalMbps: t.totalBandwidthMbps,
        UtilizationPct: `${t.bandwidthUtilization}%`,
        ActiveConnections: t.activeConnections,
      }));
    } else if (reportType === 'Alert Summary') {
      const alerts = await Alert.find().sort({ createdAt: -1 }).limit(100).lean();
      summaryMetrics = {
        totalAlerts: alerts.length,
        activeAlerts: alerts.filter((a) => a.status === 'Active').length,
        criticalAlerts: alerts.filter((a) => a.severity === 'Critical').length,
        resolvedAlerts: alerts.filter((a) => a.status === 'Resolved').length,
      };
      records = alerts.map((a) => ({
        Title: a.title,
        Type: a.type,
        Severity: a.severity,
        Status: a.status,
        Device: a.deviceName,
        IP: a.deviceIp || '-',
        CreatedAt: new Date(a.createdAt).toLocaleString(),
      }));
    } else {
      // Network Performance (default)
      const [devices, traffic, alerts] = await Promise.all([
        Device.find().lean(),
        NetworkTraffic.find().sort({ timestamp: -1 }).limit(30).lean(),
        Alert.find({ status: 'Active' }).lean(),
      ]);
      const avgCpu =
        traffic.length > 0
          ? Number((traffic.reduce((s, t) => s + t.cpuUsage, 0) / traffic.length).toFixed(1))
          : 0;
      const avgMem =
        traffic.length > 0
          ? Number((traffic.reduce((s, t) => s + t.memoryUsage, 0) / traffic.length).toFixed(1))
          : 0;
      const avgLatency =
        traffic.length > 0
          ? Number((traffic.reduce((s, t) => s + t.latencyMs, 0) / traffic.length).toFixed(2))
          : 0;
      summaryMetrics = {
        totalDevices: devices.length,
        onlineRatePct:
          devices.length > 0
            ? Number(((devices.filter((d) => d.status === 'Online').length / devices.length) * 100).toFixed(1))
            : 100,
        avgCpuPct: avgCpu,
        avgMemoryPct: avgMem,
        avgLatencyMs: avgLatency,
        activeAlerts: alerts.length,
      };
      records = devices.map((d) => ({
        Device: d.name,
        Type: d.deviceType,
        IP: d.ipAddress,
        Status: d.status,
        CPU: `${d.cpuUsage}%`,
        Memory: `${d.memoryUsage}%`,
        BandwidthMbps: d.bandwidthUsage,
        LatencyMs: `${d.latencyMs} ms`,
        PacketLoss: `${d.packetLoss}%`,
      }));
    }

    const report = await Report.create({
      title: title || `${reportType} Report - ${new Date().toLocaleDateString()}`,
      reportType,
      dateRange: { start, end },
      generatedBy: req.user._id,
      generatedByName: req.user.name,
      summaryMetrics,
      records,
      format,
    });

    res.status(201).json({ success: true, data: report, message: 'Report generated and saved' });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/reports/:id
const deleteReport = async (req, res, next) => {
  try {
    const report = await Report.findByIdAndDelete(req.params.id);
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
    res.json({ success: true, message: 'Report deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getReports, getReportById, generateReport, deleteReport };
