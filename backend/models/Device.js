const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Device name is required'],
      trim: true,
    },
    hostname: {
      type: String,
      trim: true,
      default: '',
    },
    ipAddress: {
      type: String,
      required: [true, 'IP address is required'],
      trim: true,
    },
    macAddress: {
      type: String,
      required: [true, 'MAC address is required'],
      trim: true,
      uppercase: true,
    },
    deviceType: {
      type: String,
      enum: ['Router', 'Switch', 'Server', 'Computer', 'Firewall', 'Access Point', 'Printer'],
      required: [true, 'Device type is required'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['Online', 'Offline', 'Warning'],
      default: 'Online',
    },
    manufacturer: {
      type: String,
      required: [true, 'Manufacturer is required'],
      trim: true,
    },
    model: {
      type: String,
      default: 'Enterprise Series',
      trim: true,
    },
    osVersion: {
      type: String,
      default: 'v1.0',
      trim: true,
    },
    cpuUsage: {
      type: Number,
      default: 18,
      min: 0,
      max: 100,
    },
    memoryUsage: {
      type: Number,
      default: 35,
      min: 0,
      max: 100,
    },
    bandwidthUsage: {
      type: Number,
      default: 120,
      min: 0,
    },
    latencyMs: {
      type: Number,
      default: 4,
      min: 0,
    },
    packetLoss: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    uptimeSeconds: {
      type: Number,
      default: 86400,
      min: 0,
    },
    parentDevice: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Device',
      default: null,
    },
    topologyPosition: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
    },
    notes: {
      type: String,
      default: '',
    },
    lastSeen: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Device', deviceSchema);
