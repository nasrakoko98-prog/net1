const mongoose = require('mongoose');

const networkTrafficSchema = new mongoose.Schema(
  {
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    device: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Device',
      default: null,
    },
    deviceName: {
      type: String,
      default: 'Core Network Aggregate',
    },
    uploadMbps: {
      type: Number,
      required: true,
      min: 0,
    },
    downloadMbps: {
      type: Number,
      required: true,
      min: 0,
    },
    totalBandwidthMbps: {
      type: Number,
      required: true,
      min: 0,
    },
    bandwidthCapacityMbps: {
      type: Number,
      default: 2000,
    },
    bandwidthUtilization: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    cpuUsage: {
      type: Number,
      default: 30,
      min: 0,
      max: 100,
    },
    memoryUsage: {
      type: Number,
      default: 45,
      min: 0,
      max: 100,
    },
    latencyMs: {
      type: Number,
      default: 5,
      min: 0,
    },
    packetLoss: {
      type: Number,
      default: 0.05,
      min: 0,
      max: 100,
    },
    activeConnections: {
      type: Number,
      default: 320,
    },
    protocolBreakdown: {
      https: { type: Number, default: 62 },
      dns: { type: Number, default: 12 },
      ssh: { type: Number, default: 8 },
      other: { type: Number, default: 18 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('NetworkTraffic', networkTrafficSchema);
