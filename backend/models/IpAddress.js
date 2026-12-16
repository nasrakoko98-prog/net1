const mongoose = require('mongoose');

const ipAddressSchema = new mongoose.Schema(
  {
    ipAddress: {
      type: String,
      required: [true, 'IP address is required'],
      unique: true,
      trim: true,
    },
    subnetMask: {
      type: String,
      required: [true, 'Subnet mask is required'],
      default: '255.255.255.0',
      trim: true,
    },
    defaultGateway: {
      type: String,
      required: [true, 'Default gateway is required'],
      trim: true,
    },
    cidr: {
      type: String,
      default: '192.168.10.0/24',
      trim: true,
    },
    vlanId: {
      type: Number,
      default: 10,
    },
    allocationType: {
      type: String,
      enum: ['Static', 'DHCP', 'Reserved'],
      default: 'Static',
    },
    status: {
      type: String,
      enum: ['Allocated', 'Available', 'Reserved', 'Conflict'],
      default: 'Allocated',
    },
    hostname: {
      type: String,
      default: '',
      trim: true,
    },
    macAddress: {
      type: String,
      default: '',
      uppercase: true,
      trim: true,
    },
    assignedDevice: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Device',
      default: null,
    },
    dnsServers: {
      type: [String],
      default: ['8.8.8.8', '1.1.1.1'],
    },
    leaseStart: {
      type: Date,
      default: null,
    },
    leaseEnd: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('IpAddress', ipAddressSchema);
