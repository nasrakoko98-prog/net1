const Switch = require('../models/Switch');

const buildDefaultPorts = (totalPorts = 24) => {
  const ports = [];
  for (let i = 1; i <= totalPorts; i += 1) {
    const isUplink = i >= totalPorts - 1;
    ports.push({
      portNumber: i,
      label: isUplink ? `Uplink-${i}` : `Gi1/0/${i}`,
      status: i <= Math.ceil(totalPorts * 0.4) || isUplink ? 'Connected' : 'Disconnected',
      speed: isUplink ? '10Gbps' : '1Gbps',
      vlanId: isUplink ? 1 : i % 2 === 0 ? 10 : 20,
      mode: isUplink ? 'Trunk' : 'Access',
      connectedDeviceName: isUplink
        ? 'Core Router Uplink'
        : i <= Math.ceil(totalPorts * 0.4)
        ? `Workstation-${i}`
        : '',
      connectedMac:
        i <= Math.ceil(totalPorts * 0.4)
          ? `AA:BB:CC:10:00:${i.toString(16).padStart(2, '0').toUpperCase()}`
          : '',
      poeEnabled: i <= 8,
      rxMbps: i <= Math.ceil(totalPorts * 0.4) ? Math.floor(Math.random() * 80 + 10) : 0,
      txMbps: i <= Math.ceil(totalPorts * 0.4) ? Math.floor(Math.random() * 60 + 5) : 0,
    });
  }
  return ports;
};

// GET /api/switches
const getSwitches = async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { hostname: { $regex: search, $options: 'i' } },
        { ipAddress: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
      ];
    }
    const switches = await Switch.find(query).sort({ createdAt: -1 });
    res.json({ success: true, count: switches.length, data: switches });
  } catch (error) {
    next(error);
  }
};

// GET /api/switches/:id
const getSwitchById = async (req, res, next) => {
  try {
    const sw = await Switch.findById(req.params.id);
    if (!sw) return res.status(404).json({ success: false, message: 'Switch not found' });
    res.json({ success: true, data: sw });
  } catch (error) {
    next(error);
  }
};

// POST /api/switches
const createSwitch = async (req, res, next) => {
  try {
    const totalPorts = Number(req.body.totalPorts) || 24;
    const vlans =
      req.body.vlans && req.body.vlans.length > 0
        ? req.body.vlans
        : [
            { vlanId: 1, name: 'Default', subnet: '192.168.1.0/24', description: 'Native VLAN' },
            { vlanId: 10, name: 'Management', subnet: '192.168.10.0/24', description: 'IT Admin VLAN' },
            { vlanId: 20, name: 'Corporate-LAN', subnet: '192.168.20.0/24', description: 'Staff & Workstations' },
          ];
    const ports =
      req.body.ports && req.body.ports.length > 0 ? req.body.ports : buildDefaultPorts(totalPorts);

    const sw = await Switch.create({
      ...req.body,
      totalPorts,
      vlans,
      ports,
    });
    res.status(201).json({ success: true, data: sw, message: 'Switch created successfully' });
  } catch (error) {
    next(error);
  }
};

// PUT /api/switches/:id
const updateSwitch = async (req, res, next) => {
  try {
    const sw = await Switch.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!sw) return res.status(404).json({ success: false, message: 'Switch not found' });
    res.json({ success: true, data: sw, message: 'Switch updated successfully' });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/switches/:id
const deleteSwitch = async (req, res, next) => {
  try {
    const sw = await Switch.findByIdAndDelete(req.params.id);
    if (!sw) return res.status(404).json({ success: false, message: 'Switch not found' });
    res.json({ success: true, message: 'Switch deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// PUT /api/switches/:id/ports/:portNumber
const updateSwitchPort = async (req, res, next) => {
  try {
    const sw = await Switch.findById(req.params.id);
    if (!sw) return res.status(404).json({ success: false, message: 'Switch not found' });

    const portNum = Number(req.params.portNumber);
    const port = sw.ports.find((p) => p.portNumber === portNum);
    if (!port) return res.status(404).json({ success: false, message: 'Port not found' });

    const allowed = ['status', 'speed', 'vlanId', 'mode', 'connectedDeviceName', 'connectedMac', 'poeEnabled', 'label'];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) port[field] = req.body[field];
    });

    if (port.status !== 'Connected') {
      port.rxMbps = 0;
      port.txMbps = 0;
    } else if (port.rxMbps === 0) {
      port.rxMbps = 45;
      port.txMbps = 32;
    }

    await sw.save();
    res.json({ success: true, data: sw, message: `Port ${portNum} updated` });
  } catch (error) {
    next(error);
  }
};

// POST /api/switches/:id/vlans
const addVlan = async (req, res, next) => {
  try {
    const sw = await Switch.findById(req.params.id);
    if (!sw) return res.status(404).json({ success: false, message: 'Switch not found' });

    const { vlanId, name, subnet, description } = req.body;
    if (sw.vlans.some((v) => v.vlanId === Number(vlanId))) {
      return res.status(400).json({ success: false, message: `VLAN ${vlanId} already exists on this switch` });
    }

    sw.vlans.push({ vlanId: Number(vlanId), name, subnet, description });
    await sw.save();
    res.status(201).json({ success: true, data: sw, message: `VLAN ${vlanId} added` });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/switches/:id/vlans/:vlanId
const deleteVlan = async (req, res, next) => {
  try {
    const sw = await Switch.findById(req.params.id);
    if (!sw) return res.status(404).json({ success: false, message: 'Switch not found' });

    sw.vlans = sw.vlans.filter((v) => v.vlanId !== Number(req.params.vlanId));
    await sw.save();
    res.json({ success: true, data: sw, message: `VLAN ${req.params.vlanId} removed` });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSwitches,
  getSwitchById,
  createSwitch,
  updateSwitch,
  deleteSwitch,
  updateSwitchPort,
  addVlan,
  deleteVlan,
};
