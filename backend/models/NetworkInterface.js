const mongoose = require('mongoose');

const networkInterfaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Interface name is required'],
      trim: true,
    },
    description: {
      type: String,
      default: 'Uplink Interface',
      trim: true,
    },
    router: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Router',
      default: null,
    },
    device: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Device',
      default: null,
    },
    ipAddress: {
      type: String,
      required: [true, 'Interface IP address is required'],
      trim: true,
    },
    subnetMask: {
      type: String,
      default: '255.255.255.0',
      trim: true,
    },
    macAddress: {
      type: String,
      default: '00:1B:44:11:3A:B7',
      uppercase: true,
      trim: true,
    },
    speedMbps: {
      type: Number,
      default: 1000,
    },
    duplex: {
      type: String,
      enum: ['Full', 'Half', 'Auto'],
      default: 'Full',
    },
    status: {
      type: String,
      enum: ['Up', 'Down', 'Admin Down'],
      default: 'Up',
    },
    rxMbps: {
      type: Number,
      default: 145,
    },
    txMbps: {
      type: Number,
      default: 98,
    },
    mtu: {
      type: Number,
      default: 1500,
    },
    errorsCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('NetworkInterface', networkInterfaceSchema);
