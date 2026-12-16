const Alert = require('../models/Alert');

// GET /api/alerts
const getAlerts = async (req, res, next) => {
  try {
    const { status, severity, type, search } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;
    if (severity && severity !== 'all') query.severity = severity;
    if (type && type !== 'all') query.type = type;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { message: { $regex: search, $options: 'i' } },
        { deviceName: { $regex: search, $options: 'i' } },
        { deviceIp: { $regex: search, $options: 'i' } },
      ];
    }

    const [alerts, activeCount, criticalCount, resolvedCount] = await Promise.all([
      Alert.find(query)
        .populate('device', 'name ipAddress deviceType status')
        .populate('acknowledgedBy', 'name email')
        .sort({ createdAt: -1 }),
      Alert.countDocuments({ status: 'Active' }),
      Alert.countDocuments({ severity: 'Critical', status: { $ne: 'Resolved' } }),
      Alert.countDocuments({ status: 'Resolved' }),
    ]);

    res.json({
      success: true,
      count: alerts.length,
      summary: { activeCount, criticalCount, resolvedCount },
      data: alerts,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/alerts
const createAlert = async (req, res, next) => {
  try {
    const alert = await Alert.create(req.body);
    res.status(201).json({ success: true, data: alert, message: 'Alert logged' });
  } catch (error) {
    next(error);
  }
};

// PUT /api/alerts/:id/acknowledge
const acknowledgeAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      {
        status: 'Acknowledged',
        acknowledgedBy: req.user._id,
        acknowledgedAt: new Date(),
      },
      { new: true }
    ).populate('acknowledgedBy', 'name email');
    if (!alert) return res.status(404).json({ success: false, message: 'Alert not found' });
    res.json({ success: true, data: alert, message: 'Alert acknowledged' });
  } catch (error) {
    next(error);
  }
};

// PUT /api/alerts/:id/resolve
const resolveAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      {
        status: 'Resolved',
        resolvedAt: new Date(),
      },
      { new: true }
    );
    if (!alert) return res.status(404).json({ success: false, message: 'Alert not found' });
    res.json({ success: true, data: alert, message: 'Alert resolved' });
  } catch (error) {
    next(error);
  }
};

// PUT /api/alerts/acknowledge-all
const acknowledgeAllAlerts = async (req, res, next) => {
  try {
    const result = await Alert.updateMany(
      { status: 'Active' },
      {
        status: 'Acknowledged',
        acknowledgedBy: req.user._id,
        acknowledgedAt: new Date(),
      }
    );
    res.json({
      success: true,
      message: `${result.modifiedCount} active alerts acknowledged`,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/alerts/:id
const deleteAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findByIdAndDelete(req.params.id);
    if (!alert) return res.status(404).json({ success: false, message: 'Alert not found' });
    res.json({ success: true, message: 'Alert deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAlerts,
  createAlert,
  acknowledgeAlert,
  resolveAlert,
  acknowledgeAllAlerts,
  deleteAlert,
};
