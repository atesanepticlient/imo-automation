// types/index.ts
export interface Device {
  id: string;
  name: string;
  model: string;
  serialNumber: string;
  status: "online" | "offline" | "attention";
  batteryLevel: number;
  connectionType: "usb" | "wifi";
  ipAddress?: string;
  port?: number;
  imoAccounts: ImoAccount[];
  streamActive: boolean;
  streamPort?: number;
  lastHeartbeat: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ImoAccount {
  id: string;
  deviceId: string;
  type: "main" | "clone1" | "clone2" | "clone3" | "clone4";
  status: "active" | "review" | "dead" | "blocked";
  dailyLikes: number;
  dailyLimit: number;
  totalLikes: number;
  lastAction: Date;
  appVersion: string;
  healthScore: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Session {
  id: string;
  deviceName: string;
  browser: string;
  ipAddress: string;
  status: "pending" | "approved" | "blocked";
  location: string;
  userId?: string;
  lastActive: Date;
  createdAt: Date;
}

export interface DeviceConnectionRequest {
  connectionType: "usb" | "wifi";
  ipAddress?: string;
  port?: number;
}

export interface ImoActionRequest {
  accountId: string;
  action: "like" | "follow" | "comment" | "check_status";
  targetId?: string;
  amount?: number;
}

export interface StreamConfig {
  quality: "low" | "medium" | "high";
  fps: number;
  bitrate: number;
  resolution: string;
}

export interface DashboardStats {
  totalDevices: number;
  onlineDevices: number;
  totalAccounts: number;
  activeAccounts: number;
  pendingSessions: number;
  activeStreams: number;
}




// types/index.ts
export interface DeviceInfo {
  id: string;
  serial: string;
  model: string;
  manufacturer: string;
  androidVersion: string;
  sdkVersion: string;
  status: 'online' | 'offline' | 'unauthorized';
  connectionType: 'usb' | 'wifi';
  batteryLevel: number;
  batteryHealth: string;
  batteryTemp: number;
  screenResolution: string;
  screenDensity: string;
  cpuInfo: string;
  ramTotal: string;
  ramUsed: string;
  storageTotal: string;
  storageUsed: string;
  imoAccounts: ImoAccount[];
  streamActive: boolean;
  streamPort?: number;
  lastHeartbeat: string;
}

export interface ImoAccount {
  id: string;
  type: 'main' | 'clone';
  packageName: string;
  version: string;
  status: 'active' | 'review' | 'dead';
  dailyLikes: number;
  dailyLimit: number;
  healthScore: number;
}

export interface DashboardData {
  devices: DeviceInfo[];
  stats: {
    totalDevices: number;
    onlineDevices: number;
    totalAccounts: number;
    activeAccounts: number;
    activeStreams: number;
    pendingSessions: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp?: string;
}