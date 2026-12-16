const Router = require('../models/Router');
const NetworkInterface = require('../models/NetworkInterface');

// GET /api/routers
const getRouters = async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;
    if (search) {
      query.$or = [
        { hostname: { $regex: search, $options: 'i' } },
        { ipAddress: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
        { model: { $regex: search, $options: 'i' } },
      ];
    }

    const routers = await Router.find(query).sort({ createdAt: -1 }).lean();
    const routerIds = routers.map((r) => r._id);
    const interfaces = await NetworkInterface.find({ router: { $in: routerIds } }).lean();

    const interfaceMap = interfaces.reduce((acc, iface) => {
      const key = String(iface.router);
      if (!acc[key]) acc[key] = [];
      acc[key].push(iface);
      return acc;
    }, {});

    const enriched = routers.map((r) => ({
      ...r,
      interfaces: interfaceMap[String(r._id)] || [],
    }));

    res.json({ success: true, count: enriched.length, data: enriched });
  } catch (error) {
    next(error);
  }
};

// GET /api/routers/:id
const getRouterById = async (req, res, next) => {
  try {
    const router = await Router.findById(req.params.id).lean();
    if (!router) return res.status(404).json({ success: false, message: 'Router not found' });
    const interfaces = await NetworkInterface.find({ router: router._id }).lean();
    res.json({ success: true, data: { ...router, interfaces } });
  } catch (error) {
    next(error);
  }
};

// POST /api/routers
const createRouter = async (req, res, next) => {
  try {
    const router = await Router.create(req.body);

    const defaultInterfaces = [
      {
        name: 'GigabitEthernet0/0',
        description: 'WAN Uplink Interface',
        router: router._id,
        ipAddress: router.wanIp || '203.0.113.1',
        subnetMask: '255.255.255.252',
        speedMbps: 10000,
        status: router.status === 'Offline' ? 'Down' : 'Up',
        rxMbps: 340,
        txMbps: 210,
      },
      {
        name: 'GigabitEthernet0/1',
        description: 'LAN Core Trunk',
        router: router._id,
        ipAddress: router.ipAddress,
        subnetMask: '255.255.255.0',
        speedMbps: 1000,
        status: router.status === 'Offline' ? 'Down' : 'Up',
        rxMbps: 220,
        txMbps: 190,
      },
    ];
    const interfaces = await NetworkInterface.insertMany(defaultInterfaces);

    res.status(201).json({
      success: true,
      data: { ...router.toObject(), interfaces },
      message: 'Router added with default network interfaces',
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/routers/:id
const updateRouter = async (req, res, next) => {
  try {
    const router = await Router.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).lean();
    if (!router) return res.status(404).json({ success: false, message: 'Router not found' });
    const interfaces = await NetworkInterface.find({ router: router._id }).lean();
    res.json({ success: true, data: { ...router, interfaces }, message: 'Router updated successfully' });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/routers/:id
const deleteRouter = async (req, res, next) => {
  try {
    const router = await Router.findByIdAndDelete(req.params.id);
    if (!router) return res.status(404).json({ success: false, message: 'Router not found' });
    await NetworkInterface.deleteMany({ router: router._id });
    res.json({ success: true, message: 'Router and associated interfaces deleted' });
  } catch (error) {
    next(error);
  }
};

// POST /api/routers/:id/interfaces
const addInterface = async (req, res, next) => {
  try {
    const router = await Router.findById(req.params.id);
    if (!router) return res.status(404).json({ success: false, message: 'Router not found' });

    const iface = await NetworkInterface.create({
      ...req.body,
      router: router._id,
    });
    res.status(201).json({ success: true, data: iface, message: 'Interface added' });
  } catch (error) {
    next(error);
  }
};

// PUT /api/routers/:id/interfaces/:ifaceId
const updateInterface = async (req, res, next) => {
  try {
    const iface = await NetworkInterface.findOneAndUpdate(
      { _id: req.params.ifaceId, router: req.params.id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!iface) return res.status(404).json({ success: false, message: 'Interface not found' });
    res.json({ success: true, data: iface, message: 'Interface updated' });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/routers/:id/interfaces/:ifaceId
const deleteInterface = async (req, res, next) => {
  try {
    const iface = await NetworkInterface.findOneAndDelete({
      _id: req.params.ifaceId,
      router: req.params.id,
    });
    if (!iface) return res.status(404).json({ success: false, message: 'Interface not found' });
    res.json({ success: true, message: 'Interface removed' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRouters,
  getRouterById,
  createRouter,
  updateRouter,
  deleteRouter,
  addInterface,
  updateInterface,
  deleteInterface,
};
