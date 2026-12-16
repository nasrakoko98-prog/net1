const User = require('../models/User');
const Device = require('../models/Device');
const Router = require('../models/Router');
const Switch = require('../models/Switch');
const NetworkInterface = require('../models/NetworkInterface');
const IpAddress = require('../models/IpAddress');
const NetworkTraffic = require('../models/NetworkTraffic');
const Alert = require('../models/Alert');
const Report = require('../models/Report');
const SystemSetting = require('../models/SystemSetting');

const seedDatabase = async ({ force = false } = {}) => {
  const userCount = await User.countDocuments();
  if (userCount > 0 && !force) {
    return { seeded: false, message: 'Database already populated' };
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Device.deleteMany({}),
      Router.deleteMany({}),
      Switch.deleteMany({}),
      NetworkInterface.deleteMany({}),
      IpAddress.deleteMany({}),
      NetworkTraffic.deleteMany({}),
      Alert.deleteMany({}),
      Report.deleteMany({}),
      SystemSetting.deleteMany({}),
    ]);
  }

  // 1. System Settings
  await SystemSetting.create({
    key: 'global',
    organizationName: 'NetPulse Enterprise IT',
    networkDomain: 'corp.netpulse.local',
    pollingIntervalSec: 15,
    cpuAlertThreshold: 85,
    memoryAlertThreshold: 85,
    bandwidthAlertThreshold: 80,
    latencyAlertThreshold: 50,
    packetLossThreshold: 2,
    enableAutoTelemetry: true,
    enableEmailNotifications: true,
    retentionDays: 30,
    defaultTheme: 'light',
  });

  // 2. Users (Admin, Network Admin, Regular User)
  const users = await User.create([
    {
      name: 'Alex Morgan',
      email: 'admin@netpulse.io',
      password: 'Password123!',
      role: 'admin',
      department: 'IT Infrastructure & Security',
      phone: '+1 (555) 234-8801',
      status: 'active',
    },
    {
      name: 'Jordan Vance',
      email: 'netadmin@netpulse.io',
      password: 'Password123!',
      role: 'network_admin',
      department: 'Network Operations Center',
      phone: '+1 (555) 234-8802',
      status: 'active',
    },
    {
      name: 'Taylor Brooks',
      email: 'user@netpulse.io',
      password: 'Password123!',
      role: 'user',
      department: 'Helpdesk & Monitoring',
      phone: '+1 (555) 234-8803',
      status: 'active',
    },
  ]);

  // 3. Devices with topology parent-child relationships
  const coreRouterDev = await Device.create({
    name: 'CORE-RTR-01',
    hostname: 'core-rtr-01.corp.netpulse.local',
    ipAddress: '10.0.0.1',
    macAddress: '00:1A:2B:3C:4D:01',
    deviceType: 'Router',
    location: 'HQ Data Center - Rack A1',
    status: 'Online',
    manufacturer: 'Cisco',
    model: 'ASR 1001-X',
    osVersion: 'IOS-XE 17.9.4',
    cpuUsage: 34,
    memoryUsage: 48,
    bandwidthUsage: 640,
    latencyMs: 1.8,
    packetLoss: 0,
    uptimeSeconds: 4320000,
    topologyPosition: { x: 450, y: 60 },
  });

  const firewallDev = await Device.create({
    name: 'EDGE-FW-01',
    hostname: 'edge-fw-01.corp.netpulse.local',
    ipAddress: '10.0.0.2',
    macAddress: '00:1A:2B:3C:4D:02',
    deviceType: 'Firewall',
    location: 'HQ Data Center - Rack A1',
    status: 'Online',
    manufacturer: 'Palo Alto',
    model: 'PA-3220',
    osVersion: 'PAN-OS 11.1',
    cpuUsage: 41,
    memoryUsage: 56,
    bandwidthUsage: 520,
    latencyMs: 2.1,
    packetLoss: 0,
    uptimeSeconds: 3890000,
    parentDevice: coreRouterDev._id,
    topologyPosition: { x: 220, y: 170 },
  });

  const branchRouterDev = await Device.create({
    name: 'BRANCH-RTR-02',
    hostname: 'branch-rtr-02.corp.netpulse.local',
    ipAddress: '10.0.2.1',
    macAddress: '00:1A:2B:3C:4D:03',
    deviceType: 'Router',
    location: 'Campus Building B - MDF',
    status: 'Online',
    manufacturer: 'Juniper',
    model: 'MX204',
    osVersion: 'Junos 23.4R1',
    cpuUsage: 29,
    memoryUsage: 44,
    bandwidthUsage: 310,
    latencyMs: 4.3,
    packetLoss: 0.02,
    uptimeSeconds: 2150000,
    parentDevice: coreRouterDev._id,
    topologyPosition: { x: 680, y: 170 },
  });

  const distSwitch1 = await Device.create({
    name: 'DIST-SW-01',
    hostname: 'dist-sw-01.corp.netpulse.local',
    ipAddress: '192.168.10.2',
    macAddress: '00:1C:73:22:11:01',
    deviceType: 'Switch',
    location: 'HQ Data Center - Rack B2',
    status: 'Online',
    manufacturer: 'Cisco',
    model: 'Catalyst 9300-48P',
    osVersion: 'IOS-XE 17.6',
    cpuUsage: 22,
    memoryUsage: 39,
    bandwidthUsage: 410,
    latencyMs: 1.2,
    packetLoss: 0,
    uptimeSeconds: 3100000,
    parentDevice: firewallDev._id,
    topologyPosition: { x: 220, y: 310 },
  });

  const distSwitch2 = await Device.create({
    name: 'ACCESS-SW-02',
    hostname: 'access-sw-02.corp.netpulse.local',
    ipAddress: '192.168.20.2',
    macAddress: '00:1C:73:22:11:02',
    deviceType: 'Switch',
    location: 'Campus Building B - Floor 2',
    status: 'Warning',
    manufacturer: 'Aruba',
    model: 'CX 6300M',
    osVersion: 'AOS-CX 10.12',
    cpuUsage: 79,
    memoryUsage: 74,
    bandwidthUsage: 290,
    latencyMs: 8.6,
    packetLoss: 0.4,
    uptimeSeconds: 980000,
    parentDevice: branchRouterDev._id,
    topologyPosition: { x: 680, y: 310 },
  });

  const appServer = await Device.create({
    name: 'PROD-APP-SRV01',
    hostname: 'prod-app-01.corp.netpulse.local',
    ipAddress: '192.168.10.50',
    macAddress: 'D4:3D:7E:91:20:10',
    deviceType: 'Server',
    location: 'HQ Data Center - Rack C1',
    status: 'Online',
    manufacturer: 'Dell EMC',
    model: 'PowerEdge R750',
    osVersion: 'Ubuntu 24.04 LTS',
    cpuUsage: 62,
    memoryUsage: 71,
    bandwidthUsage: 380,
    latencyMs: 1.5,
    packetLoss: 0,
    uptimeSeconds: 5120000,
    parentDevice: distSwitch1._id,
    topologyPosition: { x: 100, y: 450 },
  });

  const dbServer = await Device.create({
    name: 'PROD-DB-SRV02',
    hostname: 'prod-db-02.corp.netpulse.local',
    ipAddress: '192.168.10.51',
    macAddress: 'D4:3D:7E:91:20:11',
    deviceType: 'Server',
    location: 'HQ Data Center - Rack C2',
    status: 'Online',
    manufacturer: 'HPE',
    model: 'ProLiant DL380 Gen11',
    osVersion: 'RHEL 9.4',
    cpuUsage: 54,
    memoryUsage: 81,
    bandwidthUsage: 295,
    latencyMs: 1.4,
    packetLoss: 0,
    uptimeSeconds: 4820000,
    parentDevice: distSwitch1._id,
    topologyPosition: { x: 260, y: 450 },
  });

  const backupServer = await Device.create({
    name: 'BACKUP-NAS-01',
    hostname: 'backup-nas-01.corp.netpulse.local',
    ipAddress: '192.168.10.60',
    macAddress: '00:11:32:AA:BB:09',
    deviceType: 'Server',
    location: 'HQ Data Center - Rack C4',
    status: 'Offline',
    manufacturer: 'Synology',
    model: 'RS2423RP+',
    osVersion: 'DSM 7.2',
    cpuUsage: 0,
    memoryUsage: 0,
    bandwidthUsage: 0,
    latencyMs: 0,
    packetLoss: 100,
    uptimeSeconds: 0,
    parentDevice: distSwitch1._id,
    topologyPosition: { x: 400, y: 450 },
  });

  const ws1 = await Device.create({
    name: 'NOC-WS-01',
    hostname: 'noc-ws-01.corp.netpulse.local',
    ipAddress: '192.168.20.101',
    macAddress: 'F0:18:98:44:12:01',
    deviceType: 'Computer',
    location: 'NOC Operations Room',
    status: 'Online',
    manufacturer: 'Dell',
    model: 'Precision 3660',
    osVersion: 'Windows 11 Pro',
    cpuUsage: 28,
    memoryUsage: 52,
    bandwidthUsage: 48,
    latencyMs: 2.3,
    packetLoss: 0,
    uptimeSeconds: 412000,
    parentDevice: distSwitch2._id,
    topologyPosition: { x: 580, y: 450 },
  });

  const ws2 = await Device.create({
    name: 'ENG-WS-14',
    hostname: 'eng-ws-14.corp.netpulse.local',
    ipAddress: '192.168.20.114',
    macAddress: 'F0:18:98:44:12:14',
    deviceType: 'Computer',
    location: 'Campus Building B - Lab 204',
    status: 'Online',
    manufacturer: 'Lenovo',
    model: 'ThinkStation P3',
    osVersion: 'Ubuntu 22.04',
    cpuUsage: 36,
    memoryUsage: 47,
    bandwidthUsage: 64,
    latencyMs: 3.1,
    packetLoss: 0,
    uptimeSeconds: 295000,
    parentDevice: distSwitch2._id,
    topologyPosition: { x: 760, y: 450 },
  });

  // 4. Routers + Network Interfaces
  const routers = await Router.create([
    {
      hostname: 'CORE-RTR-01',
      ipAddress: '10.0.0.1',
      wanIp: '203.0.113.10',
      lanSubnet: '10.0.0.0/24',
      macAddress: '00:1A:2B:3C:4D:01',
      manufacturer: 'Cisco',
      model: 'ASR 1001-X',
      firmwareVersion: 'IOS-XE 17.9.4',
      location: 'HQ Data Center - Rack A1',
      status: 'Online',
      routingProtocol: 'BGP',
      cpuUsage: 34,
      memoryUsage: 48,
      throughputMbps: 940,
      latencyMs: 1.8,
      packetLoss: 0,
      uptimeSeconds: 4320000,
      deviceRef: coreRouterDev._id,
    },
    {
      hostname: 'BRANCH-RTR-02',
      ipAddress: '10.0.2.1',
      wanIp: '198.51.100.22',
      lanSubnet: '192.168.20.0/24',
      macAddress: '00:1A:2B:3C:4D:03',
      manufacturer: 'Juniper',
      model: 'MX204',
      firmwareVersion: 'Junos 23.4R1',
      location: 'Campus Building B - MDF',
      status: 'Online',
      routingProtocol: 'OSPF',
      cpuUsage: 29,
      memoryUsage: 44,
      throughputMbps: 510,
      latencyMs: 4.3,
      packetLoss: 0.02,
      uptimeSeconds: 2150000,
      deviceRef: branchRouterDev._id,
    },
    {
      hostname: 'DR-EDGE-RTR-03',
      ipAddress: '10.0.9.1',
      wanIp: '192.0.2.45',
      lanSubnet: '10.9.0.0/24',
      macAddress: '00:1A:2B:3C:4D:09',
      manufacturer: 'MikroTik',
      model: 'CCR2116-12G-4S+',
      firmwareVersion: 'RouterOS 7.14',
      location: 'Disaster Recovery Site',
      status: 'Degraded',
      routingProtocol: 'OSPF',
      cpuUsage: 74,
      memoryUsage: 68,
      throughputMbps: 220,
      latencyMs: 18.4,
      packetLoss: 0.8,
      uptimeSeconds: 615000,
    },
  ]);

  await NetworkInterface.insertMany([
    {
      name: 'TenGigabitEthernet0/0/0',
      description: 'Primary ISP Fiber Uplinks',
      router: routers[0]._id,
      ipAddress: '203.0.113.10',
      subnetMask: '255.255.255.252',
      macAddress: '00:1A:2B:3C:4D:10',
      speedMbps: 10000,
      status: 'Up',
      rxMbps: 612,
      txMbps: 328,
    },
    {
      name: 'GigabitEthernet0/0/1',
      description: 'HQ Core Distribution Trunk',
      router: routers[0]._id,
      ipAddress: '10.0.0.1',
      subnetMask: '255.255.255.0',
      macAddress: '00:1A:2B:3C:4D:11',
      speedMbps: 1000,
      status: 'Up',
      rxMbps: 410,
      txMbps: 295,
    },
    {
      name: 'xe-0/0/0',
      description: 'Campus Metro Ethernet WAN',
      router: routers[1]._id,
      ipAddress: '198.51.100.22',
      subnetMask: '255.255.255.252',
      macAddress: '00:1A:2B:3C:4D:20',
      speedMbps: 10000,
      status: 'Up',
      rxMbps: 290,
      txMbps: 220,
    },
    {
      name: 'ge-0/0/1',
      description: 'Building B Access VLANs',
      router: routers[1]._id,
      ipAddress: '192.168.20.1',
      subnetMask: '255.255.255.0',
      macAddress: '00:1A:2B:3C:4D:21',
      speedMbps: 1000,
      status: 'Up',
      rxMbps: 185,
      txMbps: 140,
    },
    {
      name: 'sfp-sfpplus1',
      description: 'DR Site Replication Tunnel',
      router: routers[2]._id,
      ipAddress: '192.0.2.45',
      subnetMask: '255.255.255.248',
      macAddress: '00:1A:2B:3C:4D:30',
      speedMbps: 10000,
      status: 'Up',
      rxMbps: 140,
      txMbps: 80,
      errorsCount: 14,
    },
  ]);

  // 5. Switches with VLANs & Ports
  const makePorts = (count, prefix) =>
    Array.from({ length: count }, (_, idx) => {
      const p = idx + 1;
      const isUplink = p >= count - 1;
      const connected = p <= Math.ceil(count * 0.5) || isUplink;
      return {
        portNumber: p,
        label: isUplink ? `Uplink-SFP${p}` : `Gi1/0/${p}`,
        status: connected ? 'Connected' : p === count - 2 ? 'Disabled' : 'Disconnected',
        speed: isUplink ? '10Gbps' : '1Gbps',
        vlanId: isUplink ? 1 : p <= 6 ? 10 : p <= 14 ? 20 : 30,
        mode: isUplink ? 'Trunk' : 'Access',
        connectedDeviceName: isUplink
          ? 'CORE-RTR-01'
          : connected
          ? `${prefix}-NODE-${String(p).padStart(2, '0')}`
          : '',
        connectedMac: connected
          ? `00:50:56:AA:${prefix === 'HQ' ? '10' : '20'}:${p.toString(16).padStart(2, '0').toUpperCase()}`
          : '',
        poeEnabled: p <= 12,
        rxMbps: connected ? Math.floor(25 + Math.random() * 90) : 0,
        txMbps: connected ? Math.floor(15 + Math.random() * 70) : 0,
      };
    });

  await Switch.create([
    {
      name: 'DIST-SW-01',
      hostname: 'dist-sw-01.corp.netpulse.local',
      ipAddress: '192.168.10.2',
      macAddress: '00:1C:73:22:11:01',
      manufacturer: 'Cisco',
      model: 'Catalyst 9300-48P',
      location: 'HQ Data Center - Rack B2',
      status: 'Online',
      totalPorts: 24,
      managementVlan: 10,
      spanningTreeMode: 'RSTP',
      cpuUsage: 22,
      memoryUsage: 39,
      uptimeSeconds: 3100000,
      deviceRef: distSwitch1._id,
      vlans: [
        { vlanId: 1, name: 'Native-Trunk', subnet: '192.168.1.0/24', description: 'Switch Interconnects' },
        { vlanId: 10, name: 'Servers-Mgmt', subnet: '192.168.10.0/24', description: 'Production Servers & Management' },
        { vlanId: 20, name: 'Corporate-LAN', subnet: '192.168.20.0/24', description: 'Workstations' },
        { vlanId: 30, name: 'VoIP-Voice', subnet: '192.168.30.0/24', description: 'IP Telephony' },
      ],
      ports: makePorts(24, 'HQ'),
    },
    {
      name: 'ACCESS-SW-02',
      hostname: 'access-sw-02.corp.netpulse.local',
      ipAddress: '192.168.20.2',
      macAddress: '00:1C:73:22:11:02',
      manufacturer: 'Aruba',
      model: 'CX 6300M',
      location: 'Campus Building B - Floor 2',
      status: 'Warning',
      totalPorts: 24,
      managementVlan: 10,
      spanningTreeMode: 'MSTP',
      cpuUsage: 79,
      memoryUsage: 74,
      uptimeSeconds: 980000,
      deviceRef: distSwitch2._id,
      vlans: [
        { vlanId: 1, name: 'Default', subnet: '192.168.1.0/24', description: 'Default Trunk' },
        { vlanId: 20, name: 'Campus-Users', subnet: '192.168.20.0/24', description: 'Student & Faculty Labs' },
        { vlanId: 40, name: 'Guest-WiFi', subnet: '172.16.40.0/24', description: 'Isolated Guest Access' },
      ],
      ports: makePorts(24, 'BLDG-B'),
    },
  ]);

  // 6. IP Address Management
  await IpAddress.create([
    {
      ipAddress: '10.0.0.1',
      subnetMask: '255.255.255.0',
      defaultGateway: '10.0.0.254',
      cidr: '10.0.0.0/24',
      vlanId: 1,
      allocationType: 'Static',
      status: 'Allocated',
      hostname: 'core-rtr-01.corp.netpulse.local',
      macAddress: '00:1A:2B:3C:4D:01',
      assignedDevice: coreRouterDev._id,
    },
    {
      ipAddress: '192.168.10.2',
      subnetMask: '255.255.255.0',
      defaultGateway: '192.168.10.1',
      cidr: '192.168.10.0/24',
      vlanId: 10,
      allocationType: 'Static',
      status: 'Allocated',
      hostname: 'dist-sw-01.corp.netpulse.local',
      macAddress: '00:1C:73:22:11:01',
      assignedDevice: distSwitch1._id,
    },
    {
      ipAddress: '192.168.10.50',
      subnetMask: '255.255.255.0',
      defaultGateway: '192.168.10.1',
      cidr: '192.168.10.0/24',
      vlanId: 10,
      allocationType: 'Static',
      status: 'Allocated',
      hostname: 'prod-app-01.corp.netpulse.local',
      macAddress: 'D4:3D:7E:91:20:10',
      assignedDevice: appServer._id,
    },
    {
      ipAddress: '192.168.10.51',
      subnetMask: '255.255.255.0',
      defaultGateway: '192.168.10.1',
      cidr: '192.168.10.0/24',
      vlanId: 10,
      allocationType: 'Static',
      status: 'Allocated',
      hostname: 'prod-db-02.corp.netpulse.local',
      macAddress: 'D4:3D:7E:91:20:11',
      assignedDevice: dbServer._id,
    },
    {
      ipAddress: '192.168.10.60',
      subnetMask: '255.255.255.0',
      defaultGateway: '192.168.10.1',
      cidr: '192.168.10.0/24',
      vlanId: 10,
      allocationType: 'Reserved',
      status: 'Reserved',
      hostname: 'backup-nas-01.corp.netpulse.local',
      macAddress: '00:11:32:AA:BB:09',
      assignedDevice: backupServer._id,
    },
    {
      ipAddress: '192.168.10.99',
      subnetMask: '255.255.255.0',
      defaultGateway: '192.168.10.1',
      cidr: '192.168.10.0/24',
      vlanId: 10,
      allocationType: 'Static',
      status: 'Available',
      notes: 'Spare Server Pool IP',
    },
    {
      ipAddress: '192.168.20.101',
      subnetMask: '255.255.255.0',
      defaultGateway: '192.168.20.1',
      cidr: '192.168.20.0/24',
      vlanId: 20,
      allocationType: 'DHCP',
      status: 'Allocated',
      hostname: 'noc-ws-01.corp.netpulse.local',
      macAddress: 'F0:18:98:44:12:01',
      assignedDevice: ws1._id,
      leaseStart: new Date(Date.now() - 3600 * 1000 * 4),
      leaseEnd: new Date(Date.now() + 3600 * 1000 * 20),
    },
    {
      ipAddress: '192.168.20.114',
      subnetMask: '255.255.255.0',
      defaultGateway: '192.168.20.1',
      cidr: '192.168.20.0/24',
      vlanId: 20,
      allocationType: 'DHCP',
      status: 'Allocated',
      hostname: 'eng-ws-14.corp.netpulse.local',
      macAddress: 'F0:18:98:44:12:14',
      assignedDevice: ws2._id,
      leaseStart: new Date(Date.now() - 3600 * 1000 * 2),
      leaseEnd: new Date(Date.now() + 3600 * 1000 * 22),
    },
    {
      ipAddress: '192.168.20.150',
      subnetMask: '255.255.255.0',
      defaultGateway: '192.168.20.1',
      cidr: '192.168.20.0/24',
      vlanId: 20,
      allocationType: 'DHCP',
      status: 'Available',
      notes: 'DHCP Pool Range 192.168.20.100-200',
    },
  ]);

  // 7. Network Traffic Historical Series (16 points over last 4 hours)
  const trafficSamples = [];
  const now = Date.now();
  for (let i = 15; i >= 0; i -= 1) {
    const ts = new Date(now - i * 15 * 60 * 1000);
    const wave = Math.sin((15 - i) * 0.5) * 180;
    const downloadMbps = Number((920 + wave + Math.random() * 90).toFixed(1));
    const uploadMbps = Number((460 + wave * 0.45 + Math.random() * 55).toFixed(1));
    const totalBandwidthMbps = Number((downloadMbps + uploadMbps).toFixed(1));
    trafficSamples.push({
      timestamp: ts,
      deviceName: 'Core Network Aggregate',
      uploadMbps,
      downloadMbps,
      totalBandwidthMbps,
      bandwidthCapacityMbps: 2500,
      bandwidthUtilization: Number(((totalBandwidthMbps / 2500) * 100).toFixed(1)),
      cpuUsage: Number((34 + Math.sin(i * 0.6) * 8 + Math.random() * 6).toFixed(1)),
      memoryUsage: Number((52 + Math.cos(i * 0.4) * 5 + Math.random() * 4).toFixed(1)),
      latencyMs: Number((3.4 + Math.random() * 2.1).toFixed(2)),
      packetLoss: Number((0.02 + Math.random() * 0.08).toFixed(3)),
      activeConnections: Math.round(310 + Math.random() * 140),
      protocolBreakdown: { https: 64, dns: 11, ssh: 7, other: 18 },
    });
  }
  await NetworkTraffic.insertMany(trafficSamples);

  // 8. Alerts
  await Alert.create([
    {
      title: 'Device Offline: BACKUP-NAS-01',
      message: 'Storage server BACKUP-NAS-01 (192.168.10.60) failed 3 consecutive ICMP health checks.',
      type: 'Device Offline',
      severity: 'Critical',
      status: 'Active',
      device: backupServer._id,
      deviceName: 'BACKUP-NAS-01',
      deviceIp: '192.168.10.60',
      metricValue: '0% reachability',
      thresholdValue: '100%',
    },
    {
      title: 'Elevated CPU on ACCESS-SW-02',
      message: 'Switch ACCESS-SW-02 (192.168.20.2) CPU utilization reached 79% during lab traffic spike.',
      type: 'High CPU',
      severity: 'High',
      status: 'Active',
      device: distSwitch2._id,
      deviceName: 'ACCESS-SW-02',
      deviceIp: '192.168.20.2',
      metricValue: '79%',
      thresholdValue: '75%',
    },
    {
      title: 'DR Replication Link Packet Loss',
      message: 'DR-EDGE-RTR-03 sfp-sfpplus1 interface reporting 0.8% packet loss and 18.4ms latency.',
      type: 'Packet Loss',
      severity: 'Medium',
      status: 'Acknowledged',
      deviceName: 'DR-EDGE-RTR-03',
      deviceIp: '10.0.9.1',
      metricValue: '0.8%',
      thresholdValue: '0.5%',
      acknowledgedBy: users[1]._id,
      acknowledgedAt: new Date(Date.now() - 3600 * 1000),
    },
    {
      title: 'Peak Bandwidth Threshold Reached',
      message: 'Core WAN interface TenGigabitEthernet0/0/0 crossed 80% utilization during automated backup window.',
      type: 'High Bandwidth',
      severity: 'Low',
      status: 'Resolved',
      device: coreRouterDev._id,
      deviceName: 'CORE-RTR-01',
      deviceIp: '10.0.0.1',
      metricValue: '82%',
      thresholdValue: '80%',
      resolvedAt: new Date(Date.now() - 7200 * 1000),
    },
  ]);

  // 9. Sample Saved Report
  await Report.create({
    title: 'Weekly Network Performance & Availability Audit',
    reportType: 'Network Performance',
    generatedBy: users[0]._id,
    generatedByName: users[0].name,
    format: 'PDF',
    summaryMetrics: {
      totalDevices: 10,
      onlineRatePct: 80.0,
      avgCpuPct: 39.7,
      avgMemoryPct: 51.8,
      avgLatencyMs: 2.8,
      activeAlerts: 2,
    },
    records: [
      { Device: 'CORE-RTR-01', Type: 'Router', IP: '10.0.0.1', Status: 'Online', CPU: '34%', Memory: '48%' },
      { Device: 'PROD-APP-SRV01', Type: 'Server', IP: '192.168.10.50', Status: 'Online', CPU: '62%', Memory: '71%' },
      { Device: 'BACKUP-NAS-01', Type: 'Server', IP: '192.168.10.60', Status: 'Offline', CPU: '0%', Memory: '0%' },
    ],
  });

  return { seeded: true, message: 'Sample NMS dataset seeded successfully' };
};

if (require.main === module) {
  require('dotenv').config();
  const { connectDB, disconnectDB } = require('../config/db');
  connectDB()
    .then(() => seedDatabase({ force: true }))
    .then((res) => {
      console.log(res.message);
      return disconnectDB();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
