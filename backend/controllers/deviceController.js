const Device = require('../models/Device');
const Alert = require('../models/Alert');
const IpAddress = require('../models/IpAddress');

// GET /api/devices
const getDevices = async (req, res, next) => {
  try {
    const { search, deviceType, status, location } = req.query;
    const query = {};
    if (deviceType && deviceType !== 'all') query.deviceType = deviceType;
    if (status && status !== 'all') query.status = status;
    if (location && location !== 'all') query.location = { $regex: location, $options: 'i' };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { hostname: { $regex: search, $options: 'i' } },
        { ipAddress: { $regex: search, $options: 'i' } },
        { macAddress: { $regex: search, $options: 'i' } },
        { manufacturer: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
      ];
    }

    const devices = await Device.find(query)
      .populate('parentDevice', 'name ipAddress deviceType status')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: devices.length, data: devices });
  } catch (error) {
    next(error);
  }
};

// GET /api/devices/:id
const getDeviceById = async (req, res, next) => {
  try {
    const device = await Device.findById(req.params.id).populate(
      'parentDevice',
      'name ipAddress deviceType status'
    );
    if (!device) {
      return res.status(404).json({ success: false, message: 'Device not found' });
    }
    const [alerts, ipAllocations] = await Promise.all([
      Alert.find({ device: device._id }).sort({ createdAt: -1 }).limit(10),
      IpAddress.find({ assignedDevice: device._id }),
    ]);

    res.json({
      success: true,
      data: {
        ...device.toObject(),
        alerts,
        ipAllocations,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/devices
const createDevice = async (req, res, next) => {
  try {
    const device = await Device.create({
      ...req.body,
      hostname: req.body.hostname || req.body.name.toLowerCase().replace(/\s+/g, '-'),
      lastSeen: new Date(),
    });

    if (device.status === 'Offline') {
      await Alert.create({
        title: `Device Offline: ${device.name}`,
        message: `${device.deviceType} ${device.name} (${device.ipAddress}) was registered in Offline state.`,
        type: 'Device Offline',
        severity: 'Critical',
        device: device._id,
        deviceName: device.name,
        deviceIp: device.ipAddress,
        metricValue: 'Offline',
        thresholdValue: 'Online',
      });
    }

    res.status(201).json({ success: true, data: device, message: 'Device added successfully' });
  } catch (error) {
    next(error);
  }
};

// PUT /api/devices/:id
const updateDevice = async (req, res, next) => {
  try {
    const existing = await Device.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Device not found' });
    }

    const previousStatus = existing.status;
    Object.assign(existing, req.body);
    if (existing.status === 'Online') {
      existing.lastSeen = new Date();
    }
    await existing.save();

    if (previousStatus !== 'Offline' && existing.status === 'Offline') {
      await Alert.create({
        title: `Device Offline: ${existing.name}`,
        message: `${existing.deviceType} ${existing.name} (${existing.ipAddress}) stopped responding to telemetry polls.`,
        type: 'Device Offline',
        severity: 'Critical',
        device: existing._id,
        deviceName: existing.name,
        deviceIp: existing.ipAddress,
        metricValue: '0% reachability',
        thresholdValue: '100% reachability',
      });
    } else if (previousStatus === 'Offline' && existing.status === 'Online') {
      await Alert.updateMany(
        { device: existing._id, type: 'Device Offline', status: { $ne: 'Resolved' } },
        { status: 'Resolved', resolvedAt: new Date() }
      );
    }

    res.json({ success: true, data: existing, message: 'Device updated successfully' });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/devices/:id
const deleteDevice = async (req, res, next) => {
  try {
    const device = await Device.findByIdAndDelete(req.params.id);
    if (!device) {
      return res.status(404).json({ success: false, message: 'Device not found' });
    }
    await Device.updateMany({ parentDevice: device._id }, { parentDevice: null });
    res.json({ success: true, message: 'Device deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// POST /api/devices/:id/ping
const pingDevice = async (req, res, next) => {
  try {
    const device = await Device.findById(req.params.id);
    if (!device) {
      return res.status(404).json({ success: false, message: 'Device not found' });
    }

    if (device.status === 'Offline') {
      return res.json({
        success: true,
        reachable: false,
        data: {
          ipAddress: device.ipAddress,
          latencyMs: null,
          packetLoss: 100,
          status: 'Offline',
          checkedAt: new Date(),
        },
      });
    }

    const jitter = Number((Math.random() * 4 + 1.2).toFixed(2));
    device.latencyMs = jitter;
    device.packetLoss = Number((Math.random() * 0.4).toFixed(2));
    device.lastSeen = new Date();
    await device.save();

    res.json({
      success: true,
      reachable: true,
      data: {
        ipAddress: device.ipAddress,
        latencyMs: device.latencyMs,
        packetLoss: device.packetLoss,
        status: device.status,
        checkedAt: device.lastSeen,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/devices/topology
const getTopology = async (req, res, next) => {
  try {
    const devices = await Device.find().populate('parentDevice', 'name ipAddress deviceType status');

    const nodes = devices.map((d) => ({
      _id: d._id,
      name: d.name,
      hostname: d.hostname,
      ipAddress: d.ipAddress,
      macAddress: d.macAddress,
      deviceType: d.deviceType,
      status: d.status,
      location: d.location,
      manufacturer: d.manufacturer,
      cpuUsage: d.cpuUsage,
      memoryUsage: d.memoryUsage,
      bandwidthUsage: d.bandwidthUsage,
      latencyMs: d.latencyMs,
      parentDevice: d.parentDevice ? d.parentDevice._id : null,
      topologyPosition: d.topologyPosition,
    }));

    const links = devices
      .filter((d) => d.parentDevice)
      .map((d) => ({
        id: `${d.parentDevice._id}-${d._id}`,
        source: d.parentDevice._id,
        sourceName: d.parentDevice.name,
        target: d._id,
        targetName: d.name,
        status:
          d.status === 'Offline' || d.parentDevice.status === 'Offline'
            ? 'Down'
            : d.status === 'Warning' || d.parentDevice.status === 'Warning'
            ? 'Degraded'
            : 'Healthy',
        bandwidthMbps: d.bandwidthUsage || 100,
        latencyMs: d.latencyMs || 2,
      }));

    res.json({
      success: true,
      data: { nodes, links },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDevices,
  getDeviceById,
  createDevice,
  updateDevice,
  deleteDevice,
  pingDevice,
  getTopology,
};
