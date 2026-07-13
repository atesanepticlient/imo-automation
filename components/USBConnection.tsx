// components/USBConnection.tsx
"use client";

import { useState, useEffect } from "react";
import {
  Usb,
  Loader2,
  Smartphone,
  Cable,
  Check,
  AlertCircle,
  Battery,
  HardDrive,
} from "lucide-react";

interface USBDevice {
  serial: string;
  model: string;
  status: "connected" | "authorized" | "unauthorized" | "offline";
  batteryLevel?: number;
  androidVersion?: string;
  screenSize?: string;
  transportId?: string;
}

export default function USBConnection() {
  const [devices, setDevices] = useState<USBDevice[]>([]);
  const [scanning, setScanning] = useState(false);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adbStatus, setAdbStatus] = useState<
    "running" | "stopped" | "checking"
  >("checking");
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [deviceDetails, setDeviceDetails] = useState<any>(null);

  // Check ADB status
  const checkADBStatus = async () => {
    try {
      const response = await fetch("/api/devices/adb-status");
      const data = await response.json();

      if (data.success) {
        setAdbStatus(data.running ? "running" : "stopped");
      }
    } catch (error) {
      setAdbStatus("stopped");
    }
  };

  // Start ADB server
  const startADB = async () => {
    try {
      const response = await fetch("/api/devices/adb-start", {
        method: "POST",
      });
      const data = await response.json();

      if (data.success) {
        setAdbStatus("running");
        scanForDevices();
      }
    } catch (error) {
      setError("Failed to start ADB server");
    }
  };

  // Scan for USB connected devices
  const scanForDevices = async () => {
    setScanning(true);
    setError(null);

    try {
      const response = await fetch("/api/devices/scan-usb");
      const data = await response.json();

      if (data.success) {
        setDevices(data.devices);

        if (data.devices.length === 0) {
          setError(
            "No devices found. Connect your phone via USB and enable USB debugging.",
          );
        }
      } else {
        setError(data.error || "Failed to scan for devices");
      }
    } catch (error) {
      setError("Failed to scan for USB devices");
    } finally {
      setScanning(false);
    }
  };

  // Connect to specific device
  const connectDevice = async (serial: string) => {
    setConnecting(serial);
    setError(null);

    try {
      // First, ensure device is authorized
      const authResponse = await fetch("/api/devices/check-authorization", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serial }),
      });

      const authData = await authResponse.json();

      if (!authData.authorized) {
        setError(
          "Device not authorized. Please allow USB debugging on your phone.",
        );
        return;
      }

      // Connect device
      const response = await fetch("/api/devices/connect-usb", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serial,
          method: "usb",
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Update device status
        setDevices((prev) =>
          prev.map((d) =>
            d.serial === serial ? { ...d, status: "connected" } : d,
          ),
        );

        // Get detailed device info
        fetchDeviceDetails(serial);

        // Auto-start screen mirroring if configured
        if (data.autoStream) {
          // Handle auto-stream start
        }
      } else {
        setError(data.error || "Failed to connect device");
      }
    } catch (error) {
      setError("Failed to connect to device");
    } finally {
      setConnecting(null);
    }
  };

  // Get detailed device information
  const fetchDeviceDetails = async (serial: string) => {
    try {
      const response = await fetch(`/api/devices/${serial}/details`);
      const data = await response.json();

      if (data.success) {
        setDeviceDetails(data.device);
      }
    } catch (error) {
      console.error("Failed to fetch device details:", error);
    }
  };

  // Disconnect device
  const disconnectDevice = async (serial: string) => {
    try {
      const response = await fetch(`/api/devices/${serial}/disconnect-usb`, {
        method: "POST",
      });

      if (response.ok) {
        setDevices((prev) => prev.filter((d) => d.serial !== serial));
        if (selectedDevice === serial) {
          setSelectedDevice(null);
          setDeviceDetails(null);
        }
      }
    } catch (error) {
      setError("Failed to disconnect device");
    }
  };

  useEffect(() => {
    checkADBStatus();

    // Auto-scan for devices every 5 seconds
    const interval = setInterval(() => {
      if (adbStatus === "running") {
        scanForDevices();
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [adbStatus]);

  return (
    <div className="usb-connection-panel">
      <div className="connection-header">
        <h2>
          <Usb size={24} />
          USB Device Connection
        </h2>
        <div className="adb-status">
          <span className={`status-dot ${adbStatus}`} />
          <span>ADB Server: {adbStatus.toUpperCase()}</span>
          {adbStatus === "stopped" && (
            <button onClick={startADB} className="start-adb-btn">
              Start ADB
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="error-message">
          <AlertCircle size={16} />
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {/* Scan Button */}
      <div className="scan-section">
        <button
          className="scan-btn"
          onClick={scanForDevices}
          disabled={scanning || adbStatus !== "running"}
        >
          {scanning ? (
            <>
              <Loader2 className="animate-spin" size={18} />
              Scanning USB Devices...
            </>
          ) : (
            <>
              <Usb size={18} />
              Scan for USB Devices
            </>
          )}
        </button>
      </div>

      {/* Device List */}
      {devices.length > 0 && (
        <div className="device-list">
          {devices.map((device) => (
            <div
              key={device.serial}
              className={`device-item ${device.status} ${selectedDevice === device.serial ? "selected" : ""}`}
              onClick={() => {
                setSelectedDevice(device.serial);
                fetchDeviceDetails(device.serial);
              }}
            >
              <div className="device-info">
                <div className="device-icon">
                  <Smartphone size={24} />
                  <span className={`connection-indicator ${device.status}`}>
                    {device.status === "connected" && <Check size={12} />}
                  </span>
                </div>

                <div className="device-details">
                  <h4>{device.model}</h4>
                  <p className="serial-number">S/N: {device.serial}</p>
                  <div className="device-meta">
                    {device.batteryLevel && (
                      <span className="meta-item">
                        <Battery size={14} />
                        {device.batteryLevel}%
                      </span>
                    )}
                    {device.androidVersion && (
                      <span className="meta-item">
                        Android {device.androidVersion}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="device-actions">
                {device.status === "authorized" ||
                device.status === "connected" ? (
                  <>
                    <button
                      className="connect-btn active"
                      onClick={() => connectDevice(device.serial)}
                      disabled={connecting === device.serial}
                    >
                      {connecting === device.serial ? (
                        <Loader2 className="animate-spin" size={16} />
                      ) : device.status === "connected" ? (
                        <>
                          <Check size={16} />
                          Connected
                        </>
                      ) : (
                        <>
                          <Cable size={16} />
                          Connect
                        </>
                      )}
                    </button>

                    {device.status === "connected" && (
                      <button
                        className="disconnect-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          disconnectDevice(device.serial);
                        }}
                      >
                        Disconnect
                      </button>
                    )}
                  </>
                ) : (
                  <div className="unauthorized-message">
                    <AlertCircle size={16} />
                    <span>
                      {device.status === "unauthorized"
                        ? "Allow USB debugging on phone"
                        : "Device offline"}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Device Details Panel */}
      {selectedDevice && deviceDetails && (
        <div className="device-details-panel">
          <h3>Device Information</h3>

          <div className="details-grid">
            <div className="detail-item">
              <label>Model</label>
              <span>{deviceDetails.model}</span>
            </div>
            <div className="detail-item">
              <label>Manufacturer</label>
              <span>{deviceDetails.manufacturer}</span>
            </div>
            <div className="detail-item">
              <label>Android Version</label>
              <span>{deviceDetails.androidVersion}</span>
            </div>
            <div className="detail-item">
              <label>SDK Version</label>
              <span>{deviceDetails.sdkVersion}</span>
            </div>
            <div className="detail-item">
              <label>Screen Resolution</label>
              <span>{deviceDetails.screenResolution}</span>
            </div>
            <div className="detail-item">
              <label>Screen Density</label>
              <span>{deviceDetails.screenDensity} dpi</span>
            </div>
            <div className="detail-item">
              <label>Battery Level</label>
              <div className="battery-bar">
                <div
                  className="battery-fill"
                  style={{ width: `${deviceDetails.batteryLevel}%` }}
                />
              </div>
              <span>{deviceDetails.batteryLevel}%</span>
            </div>
            <div className="detail-item">
              <label>Storage</label>
              <span>
                {deviceDetails.storageUsed} / {deviceDetails.storageTotal}
              </span>
            </div>
            <div className="detail-item">
              <label>RAM</label>
              <span>
                {deviceDetails.ramUsed} / {deviceDetails.ramTotal}
              </span>
            </div>
            <div className="detail-item">
              <label>CPU</label>
              <span>{deviceDetails.cpuInfo}</span>
            </div>
            <div className="detail-item">
              <label>Transport ID</label>
              <span>{deviceDetails.transportId}</span>
            </div>
            <div className="detail-item">
              <label>USB Speed</label>
              <span>{deviceDetails.usbSpeed || "High Speed"}</span>
            </div>
          </div>
        </div>
      )}

      {/* Setup Instructions */}
      {devices.length === 0 && !scanning && (
        <div className="setup-instructions">
          <h3>
            <Usb size={20} />
            How to Connect via USB
          </h3>

          <div className="steps">
            <div className="step">
              <span className="step-number">1</span>
              <div>
                <h4>Enable Developer Options</h4>
                <p>Go to Settings → About Phone → Tap "Build Number" 7 times</p>
              </div>
            </div>

            <div className="step">
              <span className="step-number">2</span>
              <div>
                <h4>Enable USB Debugging</h4>
                <p>Settings → Developer Options → Enable "USB Debugging"</p>
                <p className="note">
                  Also enable "Stay Awake" to prevent screen timeout
                </p>
              </div>
            </div>

            <div className="step">
              <span className="step-number">3</span>
              <div>
                <h4>Connect USB Cable</h4>
                <p>
                  Use a high-quality USB cable to connect your phone to the
                  computer
                </p>
                <p className="warning">Avoid using charging-only cables</p>
              </div>
            </div>

            <div className="step">
              <span className="step-number">4</span>
              <div>
                <h4>Authorize Connection</h4>
                <p>
                  When prompted on your phone, check "Always allow" and tap
                  "Allow"
                </p>
                <p className="note">
                  This grants USB debugging permission from this computer
                </p>
              </div>
            </div>

            <div className="step">
              <span className="step-number">5</span>
              <div>
                <h4>Verify Connection</h4>
                <p>
                  Run <code>adb devices</code> in terminal to verify the
                  connection
                </p>
                <p>Device should show as "device" (not "unauthorized")</p>
              </div>
            </div>
          </div>

          <div className="troubleshooting">
            <h4>Troubleshooting Tips</h4>
            <ul>
              <li>Try a different USB cable or USB port</li>
              <li>
                Restart ADB server:{" "}
                <code>adb kill-server && adb start-server</code>
              </li>
              <li>Revoke USB debugging authorizations and reconnect</li>
              <li>Check if phone drivers are installed (Windows)</li>
              <li>Try USB 2.0 port instead of USB 3.0</li>
              <li>Disable and re-enable USB debugging</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
