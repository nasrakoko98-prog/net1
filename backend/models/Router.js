const mongoose = require('mongoose');

const routerSchema = new mongoose.Schema(
  {
    hostname: {
      type: String,
      required: [true, 'Router hostname is required'],
      trim: true,
    },
    ipAddress: {
      type: String,
      required: [true, 'Management IP address is required'],
      trim: true,
    },
    wanIp: {
      type: String,
      default: '203.0.113.1',
      trim: true,
    },
    lanSubnet: {
      type: String,
      default: '192.168.10.0/24',
      trim: true,
    },
    macAddress: {
      type: String,
      default: '00:1A:2B:3C:4D:01',
      trim: true,
      uppercase: true,
    },
    manufacturer: {
      type: String,
      default: 'Cisco',
      trim: true,
    },
    model: {
      type: String,
      default: 'ISR 4451-X',
      trim: true,
    },
    firmwareVersion: {
      type: String,
      default: 'IOS-XE 17.9.4',
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['Online', 'Offline', 'Degraded'],
      default: 'Online',
    },
    routingProtocol: {
      type: String,
      enum: ['OSPF', 'BGP', 'EIGRP', 'RIP', 'Static'],
      default: 'OSPF',
    },
    cpuUsage: {
      type: Number,
      default: 24,
      min: 0,
      max: 100,
    },
    memoryUsage: {
      type: Number,
      default: 42,
      min: 0,
      max: 100,
    },
    throughputMbps: {
      type: Number,
      default: 450,
      min: 0,
    },
    latencyMs: {
      type: Number,
      default: 2.5,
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
      default: 1209600,
    },
    deviceRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Device',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Router', routerSchema);
