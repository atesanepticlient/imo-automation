// app/dashboard/page.tsx
"use client";

import { useState, useEffect } from "react";
import {
  Smartphone,
  Wifi,
  WifiOff,
  Usb,
  Camera,
  MonitorOff,
  Plus,
  Trash2,
  Activity,
  Shield,
  RefreshCw,
  AlertTriangle,
  Battery,
  Signal,
  Loader2,
  AlertCircle,
  WifiIcon,
  CheckCircle2,
  XCircle,
  Zap,
  HardDrive,
  Cpu,
} from "lucide-react";

interface DeviceInfo {
  id: string;
  serial: string;
  model: string;
  manufacturer: string;
  androidVersion: string;
  sdkVersion: string;
  status: "online" | "offline" | "unauthorized";
  connectionType: "usb" | "wifi";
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

interface ImoAccount {
  id: string;
  type: "main" | "clone";
  packageName: string;
  version: string;
  status: "active" | "review" | "dead";
  dailyLikes: number;
  dailyLimit: number;
  healthScore: number;
}

interface DashboardData {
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

export default function CompleteDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [connectingDevice, setConnectingDevice] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [liveStreams, setLiveStreams] = useState<Set<string>>(new Set());
  const [deviceDetails, setDeviceDetails] = useState<DeviceInfo | null>(null);

  // Fetch all data on mount and every 10 seconds
  useEffect(() => {
    fetchDashboardData();

    const interval = setInterval(() => {
      fetchDashboardData();
    }, 10000); // Refresh every 10 seconds

    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await fetch("/api/dashboard");

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        setData(result.data);
        setError(null);
      } else {
        setError(result.error || "Failed to fetch data");
      }
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Failed to connect to server. Make sure the server is running.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Connect USB device
  const connectUSBDevice = async () => {
    setConnectingDevice(true);
    setError(null);

    try {
      const response = await fetch("/api/devices/connect-usb", {
        method: "POST",
      });

      const result = await response.json();

      if (result.success) {
        // Refresh data immediately
        await fetchDashboardData();
        alert(`Device connected successfully! Model: ${result.data.model}`);
      } else {
        setError(result.error || "Failed to connect device");
      }
    } catch (err) {
      setError(
        "Failed to connect device. Check USB connection and debugging settings.",
      );
    } finally {
      setConnectingDevice(false);
    }
  };

  // Connect WiFi device
  const connectWiFiDevice = async () => {
    const ip = prompt("Enter device IP address (e.g., 192.168.1.100):");
    if (!ip) return;

    setConnectingDevice(true);
    setError(null);

    try {
      const response = await fetch("/api/devices/connect-wifi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ipAddress: ip }),
      });

      const result = await response.json();

      if (result.success) {
        await fetchDashboardData();
        alert(`Connected to ${ip} successfully!`);
      } else {
        setError(result.error || "Failed to connect via WiFi");
      }
    } catch (err) {
      setError("Failed to connect via WiFi. Check IP address and network.");
    } finally {
      setConnectingDevice(false);
    }
  };

  // Disconnect device
  const disconnectDevice = async (deviceId: string) => {
    if (!confirm("Disconnect this device?")) return;

    try {
      const response = await fetch(`/api/devices/${deviceId}/disconnect`, {
        method: "POST",
      });

      if (response.ok) {
        await fetchDashboardData();
        if (selectedDevice === deviceId) {
          setSelectedDevice(null);
          setDeviceDetails(null);
        }
      }
    } catch (err) {
      setError("Failed to disconnect device");
    }
  };

  // Start screen streaming
  const startStream = async (deviceId: string) => {
    try {
      const response = await fetch(`/api/devices/${deviceId}/stream/start`, {
        method: "POST",
      });

      const result = await response.json();

      if (result.success) {
        setLiveStreams((prev) => new Set(prev).add(deviceId));
      }
    } catch (err) {
      setError("Failed to start stream");
    }
  };

  // Stop screen streaming
  const stopStream = async (deviceId: string) => {
    try {
      const response = await fetch(`/api/devices/${deviceId}/stream/stop`, {
        method: "POST",
      });

      if (response.ok) {
        setLiveStreams((prev) => {
          const newSet = new Set(prev);
          newSet.delete(deviceId);
          return newSet;
        });
      }
    } catch (err) {
      setError("Failed to stop stream");
    }
  };

  // Get device details
  const fetchDeviceDetails = async (deviceId: string) => {
    try {
      const response = await fetch(`/api/devices/${deviceId}`);
      const result = await response.json();

      if (result.success) {
        setDeviceDetails(result.data);
        setSelectedDevice(deviceId);
      }
    } catch (err) {
      setError("Failed to fetch device details");
    }
  };

  // Execute IMO action
  const executeImoAction = async (
    deviceId: string,
    accountId: string,
    action: string,
  ) => {
    try {
      const response = await fetch(`/api/devices/${deviceId}/imo-action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId, action }),
      });

      if (response.ok) {
        await fetchDashboardData();
      }
    } catch (err) {
      setError("Failed to execute action");
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="loading-container">
        <Loader2 className="spinner" size={64} />
        <h2>Loading Device Dashboard...</h2>
        <p>Checking for connected devices</p>
      </div>
    );
  }

  // Error state
  if (error && !data) {
    return (
      <div className="error-container">
        <AlertCircle size={64} />
        <h2>Connection Error</h2>
        <p>{error}</p>
        <button onClick={fetchDashboardData} className="retry-btn">
          <RefreshCw size={18} />
          Retry
        </button>
      </div>
    );
  }

  // No devices state
  if (!data || data.devices.length === 0) {
    return (
      <div className="no-devices-container">
        <header className="header">
          <Shield size={32} />
          <h1>Device Management Console</h1>
        </header>

        {error && (
          <div className="error-banner">
            <AlertCircle size={20} />
            {error}
            <button onClick={() => setError(null)}>×</button>
          </div>
        )}

        <div className="empty-state">
          <Smartphone size={128} />
          <h2>No Devices Connected</h2>
          <p>Connect your first Android device to get started</p>

          <div className="connection-buttons">
            <button
              onClick={connectUSBDevice}
              disabled={connectingDevice}
              className="connect-btn usb"
            >
              <Usb size={24} />
              {connectingDevice ? "Connecting..." : "Connect via USB"}
            </button>

            <button
              onClick={connectWiFiDevice}
              disabled={connectingDevice}
              className="connect-btn wifi"
            >
              <WifiIcon size={24} />
              Connect via WiFi
            </button>
          </div>

          <div className="instructions">
            <h3>Quick Setup:</h3>
            <ol>
              <li>Enable Developer Options on your Android</li>
              <li>Enable USB Debugging</li>
              <li>Connect USB cable or use WiFi</li>
              <li>Authorize the connection on your phone</li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  // Main dashboard with devices
  return (
    <div className="dashboard">
      {/* Header */}
      <header className="header">
        <div className="header-left">
          <Shield size={32} />
          <div>
            <h1>Device Management Console</h1>
            <p>
              {data.stats.onlineDevices} of {data.stats.totalDevices} devices
              online
            </p>
          </div>
        </div>

        <div className="header-actions">
          <button
            onClick={fetchDashboardData}
            className="icon-btn"
            title="Refresh"
          >
            <RefreshCw size={20} className={refreshing ? "spinning" : ""} />
          </button>
          <button
            onClick={connectUSBDevice}
            disabled={connectingDevice}
            className="primary-btn"
          >
            <Usb size={18} />
            Add USB Device
          </button>
          <button
            onClick={connectWiFiDevice}
            disabled={connectingDevice}
            className="secondary-btn"
          >
            <WifiIcon size={18} />
            Add WiFi Device
          </button>
        </div>
      </header>

      {error && (
        <div className="error-banner">
          <AlertCircle size={20} />
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {/* Stats Grid */}
      <section className="stats-grid">
        <div className="stat-card">
          <Smartphone size={24} />
          <div>
            <h3>Connected</h3>
            <p className="stat-value">{data.stats.onlineDevices}</p>
            <span>of {data.stats.totalDevices} devices</span>
          </div>
        </div>

        <div className="stat-card">
          <Activity size={24} />
          <div>
            <h3>IMO Accounts</h3>
            <p className="stat-value">{data.stats.activeAccounts}</p>
            <span>active accounts</span>
          </div>
        </div>

        <div className="stat-card">
          <Signal size={24} />
          <div>
            <h3>Streaming</h3>
            <p className="stat-value">{data.stats.activeStreams}</p>
            <span>live streams</span>
          </div>
        </div>

        <div className="stat-card">
          <AlertTriangle size={24} />
          <div>
            <h3>Alerts</h3>
            <p className="stat-value">{data.stats.pendingSessions}</p>
            <span>pending</span>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="main-content">
        {/* Device List */}
        <section className="devices-section">
          <h2>Connected Devices</h2>

          <div className="device-list">
            {data.devices.map((device) => (
              <div
                key={device.id}
                className={`device-card ${selectedDevice === device.id ? "selected" : ""}`}
                onClick={() => fetchDeviceDetails(device.id)}
              >
                <div className="device-header">
                  <div className="device-status">
                    {device.status === "online" ? (
                      <CheckCircle2 size={20} className="text-green" />
                    ) : (
                      <XCircle size={20} className="text-red" />
                    )}
                    <span>{device.status.toUpperCase()}</span>
                  </div>

                  <div className="connection-type">
                    {device.connectionType === "usb" ? (
                      <Usb size={14} />
                    ) : (
                      <WifiIcon size={14} />
                    )}
                    {device.connectionType.toUpperCase()}
                  </div>
                </div>

                <div className="device-info">
                  <h3>{device.model}</h3>
                  <p className="serial">S/N: {device.serial}</p>
                  <p>Android {device.androidVersion}</p>
                </div>

                <div className="battery-section">
                  <Battery size={18} />
                  <div className="battery-bar">
                    <div
                      className={`battery-fill ${device.batteryLevel < 20 ? "low" : ""}`}
                      style={{ width: `${device.batteryLevel}%` }}
                    />
                  </div>
                  <span>{device.batteryLevel}%</span>
                </div>

                <div className="device-stats">
                  <div className="mini-stat">
                    <span>IMO</span>
                    <strong>{device.imoAccounts.length}</strong>
                  </div>
                  <div className="mini-stat">
                    <span>Screen</span>
                    <strong>{device.screenResolution}</strong>
                  </div>
                </div>

                <div className="device-actions">
                  {liveStreams.has(device.id) ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        stopStream(device.id);
                      }}
                      className="action-btn danger"
                    >
                      <MonitorOff size={16} />
                      Stop Stream
                    </button>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startStream(device.id);
                      }}
                      className="action-btn"
                    >
                      <Camera size={16} />
                      Start Stream
                    </button>
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      disconnectDevice(device.id);
                    }}
                    className="action-btn danger"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Device Details & IMO Accounts */}
        <section className="details-section">
          {selectedDevice && deviceDetails ? (
            <>
              {/* Device Details */}
              <div className="details-panel">
                <h2>Device Details</h2>

                <div className="detail-grid">
                  <div className="detail-item">
                    <label>Model</label>
                    <span>{deviceDetails.model}</span>
                  </div>
                  <div className="detail-item">
                    <label>Manufacturer</label>
                    <span>{deviceDetails.manufacturer}</span>
                  </div>
                  <div className="detail-item">
                    <label>Android</label>
                    <span>
                      {deviceDetails.androidVersion} (SDK{" "}
                      {deviceDetails.sdkVersion})
                    </span>
                  </div>
                  <div className="detail-item">
                    <label>Screen</label>
                    <span>
                      {deviceDetails.screenResolution} @{" "}
                      {deviceDetails.screenDensity}dpi
                    </span>
                  </div>
                  <div className="detail-item">
                    <label>Battery</label>
                    <span>
                      {deviceDetails.batteryLevel}% (
                      {deviceDetails.batteryHealth})
                    </span>
                  </div>
                  <div className="detail-item">
                    <label>Temperature</label>
                    <span>{(deviceDetails.batteryTemp / 10).toFixed(1)}°C</span>
                  </div>
                  <div className="detail-item">
                    <label>CPU</label>
                    <span>{deviceDetails.cpuInfo}</span>
                  </div>
                  <div className="detail-item">
                    <label>RAM</label>
                    <span>
                      {deviceDetails.ramUsed} / {deviceDetails.ramTotal}
                    </span>
                  </div>
                  <div className="detail-item">
                    <label>Storage</label>
                    <span>
                      {deviceDetails.storageUsed} / {deviceDetails.storageTotal}
                    </span>
                  </div>
                  <div className="detail-item">
                    <label>Connection</label>
                    <span>{deviceDetails.connectionType.toUpperCase()}</span>
                  </div>
                  <div className="detail-item">
                    <label>Last Seen</label>
                    <span>
                      {new Date(
                        deviceDetails.lastHeartbeat,
                      ).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* IMO Accounts */}
              <div className="imo-panel">
                <h2>IMO Accounts ({deviceDetails.imoAccounts.length})</h2>

                {deviceDetails.imoAccounts.length > 0 ? (
                  <div className="account-list">
                    {deviceDetails.imoAccounts.map((account) => (
                      <div
                        key={account.id}
                        className={`account-card ${account.status}`}
                      >
                        <div className="account-header">
                          <span className={`status-dot ${account.status}`} />
                          <div>
                            <h4>{account.id}</h4>
                            <p>
                              {account.type.toUpperCase()} • v{account.version}
                            </p>
                          </div>
                        </div>

                        <div className="account-stats">
                          <div className="stat">
                            <span>Daily Likes</span>
                            <strong>
                              {account.dailyLikes} / {account.dailyLimit}
                            </strong>
                          </div>
                          <div className="progress-bar">
                            <div
                              className={`progress ${
                                account.dailyLikes > account.dailyLimit * 0.9
                                  ? "danger"
                                  : account.dailyLikes >
                                      account.dailyLimit * 0.7
                                    ? "warning"
                                    : "success"
                              }`}
                              style={{
                                width: `${(account.dailyLikes / account.dailyLimit) * 100}%`,
                              }}
                            />
                          </div>
                          <div className="health-score">
                            Health: {account.healthScore}%
                          </div>
                        </div>

                        <div className="account-actions">
                          <button
                            onClick={() =>
                              executeImoAction(
                                deviceDetails.id,
                                account.id,
                                "like",
                              )
                            }
                            className="action-btn small"
                          >
                            Send Like
                          </button>
                          <button
                            onClick={() =>
                              executeImoAction(
                                deviceDetails.id,
                                account.id,
                                "check",
                              )
                            }
                            className="action-btn small"
                          >
                            Check Status
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="no-accounts">
                    <Activity size={48} />
                    <p>No IMO accounts detected</p>
                  </div>
                )}
              </div>

              {/* Screen Preview */}
              {liveStreams.has(deviceDetails.id) && (
                <div className="stream-panel">
                  <h2>Live Screen</h2>
                  <div className="stream-container">
                    <video
                      src={`/api/stream/${deviceDetails.id}`}
                      autoPlay
                      muted
                      playsInline
                      className="live-stream"
                    />
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="select-prompt">
              <Smartphone size={64} />
              <h3>Select a device</h3>
              <p>Click on a device to view details and manage IMO accounts</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
