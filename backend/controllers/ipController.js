const IpAddress = require('../models/IpAddress');

// GET /api/ips
const getIpAddresses = async (req, res, next) => {
  try {
    const { search, allocationType, status, cidr } = req.query;
    const query = {};
    if (allocationType && allocationType !== 'all') query.allocationType = allocationType;
    if (status && status !== 'all') query.status = status;
    if (cidr && cidr !== 'all') query.cidr = cidr;
    if (search) {
      query.$or = [
        { ipAddress: { $regex: search, $options: 'i' } },
        { hostname: { $regex: search, $options: 'i' } },
        { macAddress: { $regex: search, $options: 'i' } },
        { cidr: { $regex: search, $options: 'i' } },
      ];
    }

    const ips = await IpAddress.find(query)
      .populate('assignedDevice', 'name deviceType status location')
      .sort({ ipAddress: 1 });

    // Compute subnet summaries
    const allIps = await IpAddress.find().lean();
    const subnetMap = {};
    allIps.forEach((ip) => {
      const key = ip.cidr || 'Unassigned';
      if (!subnetMap[key]) {
        subnetMap[key] = {
          cidr: key,
          subnetMask: ip.subnetMask,
          defaultGateway: ip.defaultGateway,
          totalTracked: 0,
          allocated: 0,
          available: 0,
          reserved: 0,
          dhcpCount: 0,
          staticCount: 0,
        };
      }
      subnetMap[key].totalTracked += 1;
      if (ip.status === 'Allocated') subnetMap[key].allocated += 1;
      if (ip.status === 'Available') subnetMap[key].available += 1;
      if (ip.status === 'Reserved') subnetMap[key].reserved += 1;
      if (ip.allocationType === 'DHCP') subnetMap[key].dhcpCount += 1;
      if (ip.allocationType === 'Static') subnetMap[key].staticCount += 1;
    });

    res.json({
      success: true,
      count: ips.length,
      data: ips,
      subnets: Object.values(subnetMap),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/ips
const createIpAddress = async (req, res, next) => {
  try {
    const ip = await IpAddress.create(req.body);
    const populated = await IpAddress.findById(ip._id).populate(
      'assignedDevice',
      'name deviceType status location'
    );
    res.status(201).json({ success: true, data: populated, message: 'IP address record created' });
  } catch (error) {
    next(error);
  }
};

// PUT /api/ips/:id
const updateIpAddress = async (req, res, next) => {
  try {
    const ip = await IpAddress.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('assignedDevice', 'name deviceType status location');
    if (!ip) return res.status(404).json({ success: false, message: 'IP address record not found' });
    res.json({ success: true, data: ip, message: 'IP address record updated' });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/ips/:id
const deleteIpAddress = async (req, res, next) => {
  try {
    const ip = await IpAddress.findByIdAndDelete(req.params.id);
    if (!ip) return res.status(404).json({ success: false, message: 'IP address record not found' });
    res.json({ success: true, message: 'IP address record deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getIpAddresses, createIpAddress, updateIpAddress, deleteIpAddress };
