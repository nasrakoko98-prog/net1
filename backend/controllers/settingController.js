const SystemSetting = require('../models/SystemSetting');

// GET /api/settings
const getSettings = async (req, res, next) => {
  try {
    let settings = await SystemSetting.findOne({ key: 'global' });
    if (!settings) {
      settings = await SystemSetting.create({ key: 'global' });
    }
    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

// PUT /api/settings
const updateSettings = async (req, res, next) => {
  try {
    const settings = await SystemSetting.findOneAndUpdate(
      { key: 'global' },
      { ...req.body, key: 'global' },
      { new: true, upsert: true, runValidators: true }
    );
    res.json({ success: true, data: settings, message: 'System settings saved successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSettings, updateSettings };
