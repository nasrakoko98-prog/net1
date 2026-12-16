const mongoose = require('mongoose');

const switchPortSchema = new mongoose.Schema(
  {
    portNumber: { type: Number, required: true },
    label: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Connected', 'Disconnected', 'Disabled'],
      default: 'Disconnected',
    },
    speed: {
      type: String,
      enum: ['100Mbps', '1Gbps', '10Gbps'],
      default: '1Gbps',
    },
    vlanId: { type: Number, default: 1 },
    mode: {
      type: String,
      enum: ['Access', 'Trunk'],
      default: 'Access',
    },
    connectedDeviceName: { type: String, default: '' },
    connectedMac: { type: String, default: '' },
    poeEnabled: { type: Boolean, default: false },
    rxMbps: { type: Number, default: 0 },
    txMbps: { type: Number, default: 0 },
  },
  { _id: true }
);

const vlanSchema = new mongoose.Schema(
  {
    vlanId: { type: Number, required: true },
    name: { type: String, required: true, trim: true },
    subnet: { type: String, default: '' },
    description: { type: String, default: '' },
  },
  { _id: true }
);

const switchSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Switch name is required'],
      trim: true,
    },
    hostname: {
      type: String,
      required: [true, 'Switch hostname is required'],
      trim: true,
    },
    ipAddress: {
      type: String,
      required: [true, 'Switch IP address is required'],
      trim: true,
    },
    macAddress: {
      type: String,
      default: '00:1C:73:22:11:01',
      uppercase: true,
      trim: true,
    },
    manufacturer: {
      type: String,
      default: 'Cisco',
      trim: true,
    },
    model: {
      type: String,
      default: 'Catalyst 9300-24P',
      trim: true,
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
    totalPorts: {
      type: Number,
      default: 24,
      min: 4,
      max: 48,
    },
    managementVlan: {
      type: Number,
      default: 10,
    },
    spanningTreeMode: {
      type: String,
      enum: ['RSTP', 'MSTP', 'PVST+'],
      default: 'RSTP',
    },
    cpuUsage: { type: Number, default: 19 },
    memoryUsage: { type: Number, default: 34 },
    uptimeSeconds: { type: Number, default: 950400 },
    vlans: [vlanSchema],
    ports: [switchPortSchema],
    deviceRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Device',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Switch', switchSchema);
