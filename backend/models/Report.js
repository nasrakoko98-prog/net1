const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Report title is required'],
      trim: true,
    },
    reportType: {
      type: String,
      enum: [
        'Network Performance',
        'Device Inventory',
        'Bandwidth Usage',
        'Offline Devices',
        'Alert Summary',
      ],
      required: true,
    },
    dateRange: {
      start: { type: Date, default: () => new Date(Date.now() - 7 * 86400000) },
      end: { type: Date, default: Date.now },
    },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    generatedByName: {
      type: String,
      default: 'System Administrator',
    },
    summaryMetrics: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    records: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    format: {
      type: String,
      enum: ['PDF', 'Excel', 'JSON'],
      default: 'PDF',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Report', reportSchema);
