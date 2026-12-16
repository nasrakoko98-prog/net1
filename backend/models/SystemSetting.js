const mongoose = require('mongoose');

const systemSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    organizationName: {
      type: String,
      default: 'NetPulse Enterprise IT',
      trim: true,
    },
    networkDomain: {
      type: String,
      default: 'corp.netpulse.local',
      trim: true,
    },
    pollingIntervalSec: {
      type: Number,
      default: 10,
      min: 3,
      max: 300,
    },
    cpuAlertThreshold: {
      type: Number,
      default: 85,
      min: 10,
      max: 100,
    },
    memoryAlertThreshold: {
      type: Number,
      default: 85,
      min: 10,
      max: 100,
    },
    bandwidthAlertThreshold: {
      type: Number,
      default: 80,
      min: 10,
      max: 100,
    },
    latencyAlertThreshold: {
      type: Number,
      default: 50,
      min: 1,
    },
    packetLossThreshold: {
      type: Number,
      default: 2,
      min: 0.1,
    },
    enableAutoTelemetry: {
      type: Boolean,
      default: true,
    },
    enableEmailNotifications: {
      type: Boolean,
      default: true,
    },
    retentionDays: {
      type: Number,
      default: 30,
    },
    defaultTheme: {
      type: String,
      enum: ['light', 'dark'],
      default: 'light',
    },
    snmpCommunity: {
      type: String,
      default: 'nms_ro_v2c',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SystemSetting', systemSettingSchema);
