// lib/adb-controller.ts
import { exec } from "child_process";
import { promisify } from "util";
import db from "./db";
import { Device, ImoActionRequest, StreamConfig } from "../types";

const execAsync = promisify(exec);

export class ADBController {
  private static instance: ADBController;

  private constructor() {}

  static getInstance(): ADBController {
    if (!ADBController.instance) {
      ADBController.instance = new ADBController();
    }
    return ADBController.instance;
  }

  async startServer(): Promise<void> {
    try {
      await execAsync("adb start-server");
      console.log("ADB server started");
    } catch (error) {
      console.error("Failed to start ADB server:", error);
      throw error;
    }
  }

  async getConnectedDevices(): Promise<
    Array<{ serial: string; model: string; status: string }>
  > {
    try {
      const { stdout } = await execAsync("adb devices -l");
      return stdout
        .split("\n")
        .filter((line) => line.includes("device") && !line.includes("List"))
        .map((line) => {
          const parts = line.split(/\s+/);
          const modelMatch = line.match(/model:(\S+)/);
          return {
            serial: parts[0],
            model: modelMatch ? modelMatch[1] : "Unknown",
            status: parts[1] || "unknown",
          };
        });
    } catch (error) {
      console.error("Failed to get connected devices:", error);
      return [];
    }
  }

  async getDeviceInfo(serial: string): Promise<any> {
    try {
      const [modelResult, batteryResult] = await Promise.all([
        execAsync(`adb -s ${serial} shell getprop ro.product.model`),
        execAsync(`adb -s ${serial} shell dumpsys battery | grep level`),
      ]);

      const model = modelResult.stdout.trim();
      const batteryLevel = parseInt(
        batteryResult.stdout.match(/\d+/)?.[0] || "0",
      );

      // Get IMO account info
      const imoPackages = await this.getImoPackages(serial);

      return {
        model,
        batteryLevel,
        imoPackages,
      };
    } catch (error) {
      console.error(`Failed to get device info for ${serial}:`, error);
      throw error;
    }
  }

  private async getImoPackages(serial: string): Promise<string[]> {
    try {
      const { stdout } = await execAsync(
        `adb -s ${serial} shell pm list packages | grep imo`,
      );
      return stdout
        .split("\n")
        .filter((line) => line.trim())
        .map((line) => line.replace("package:", "").trim());
    } catch (error) {
      return [];
    }
  }

  async connectViaUSB(): Promise<Device> {
    await this.startServer();
    const devices = await this.getConnectedDevices();

    if (devices.length === 0) {
      throw new Error("No devices connected via USB");
    }

    const device = devices[0]; // Take first device for now
    const deviceInfo = await this.getDeviceInfo(device.serial);

    // Save to database
    const deviceId = `DEV-${Date.now()}`;
    const stmt = db.prepare(`
      INSERT INTO devices (id, name, model, serial_number, status, battery_level, connection_type)
      VALUES (?, ?, ?, ?, 'online', ?, 'usb')
    `);

    stmt.run(
      deviceId,
      `${deviceInfo.model} Device`,
      deviceInfo.model,
      device.serial,
      deviceInfo.batteryLevel,
    );

    // Add IMO accounts
    const accountStmt = db.prepare(`
      INSERT INTO imo_accounts (id, device_id, type, status)
      VALUES (?, ?, ?, 'active')
    `);

    deviceInfo.imoPackages.forEach((pkg: string, index: number) => {
      accountStmt.run(
        `IMO-${deviceId}-${index + 1}`,
        deviceId,
        index === 0 ? "main" : `clone${index}`,
      );
    });

    // Setup port forwarding for streaming
    const streamPort = 8554 + Math.floor(Math.random() * 100);
    await execAsync(
      `adb -s ${device.serial} forward tcp:${streamPort} tcp:8554`,
    );

    return this.getDeviceById(deviceId);
  }

  async connectViaWiFi(
    ipAddress: string,
    port: number = 5555,
  ): Promise<Device> {
    try {
      await this.startServer();
      await execAsync(`adb connect ${ipAddress}:${port}`);

      const devices = await this.getConnectedDevices();
      const connectedDevice = devices.find((d) => d.serial.includes(ipAddress));

      if (!connectedDevice) {
        throw new Error("Failed to connect to device via WiFi");
      }

      const deviceInfo = await this.getDeviceInfo(connectedDevice.serial);
      const deviceId = `DEV-${Date.now()}`;

      const stmt = db.prepare(`
        INSERT INTO devices (id, name, model, serial_number, status, battery_level, connection_type, ip_address, port)
        VALUES (?, ?, ?, ?, 'online', ?, 'wifi', ?, ?)
      `);

      stmt.run(
        deviceId,
        `${deviceInfo.model} WiFi`,
        deviceInfo.model,
        connectedDevice.serial,
        deviceInfo.batteryLevel,
        ipAddress,
        port,
      );

      return this.getDeviceById(deviceId);
    } catch (error) {
      console.error("WiFi connection failed:", error);
      throw error;
    }
  }

  async disconnectDevice(deviceId: string): Promise<void> {
    const device = await this.getDeviceById(deviceId);

    if (device) {
      try {
        if (device.connectionType === "wifi") {
          await execAsync(`adb disconnect ${device.ipAddress}:${device.port}`);
        }

        // Remove port forwarding
        if (device.streamPort) {
          await execAsync(
            `adb -s ${device.serialNumber} forward --remove tcp:${device.streamPort}`,
          );
        }
      } catch (error) {
        console.error("Error during disconnect:", error);
      }

      const stmt = db.prepare(
        "UPDATE devices SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      );
      stmt.run("offline", deviceId);
    }
  }

  async startScreenStream(
    deviceId: string,
    config?: Partial<StreamConfig>,
  ): Promise<string> {
    const device = await this.getDeviceById(deviceId);
    if (!device || device.status !== "online") {
      throw new Error("Device not available for streaming");
    }

    const streamPort =
      device.streamPort || 8554 + Math.floor(Math.random() * 100);

    // Start screen recording using scrcpy
    const scrcpyCmd = `scrcpy -s ${device.serialNumber} --no-display --record=- --max-size=1024`;
    const ffmpegCmd = `ffmpeg -i pipe:0 -f hls -hls_time 2 -hls_list_size 3 /tmp/streams/${deviceId}/live.m3u8`;

    // Create stream directory
    await execAsync(`mkdir -p /tmp/streams/${deviceId}`);

    // Start streaming pipeline
    exec(`${scrcpyCmd} | ${ffmpegCmd}`);

    const streamUrl = `/api/streams/${deviceId}/live.m3u8`;

    // Save stream info to database
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO device_streams (id, device_id, stream_url, quality, fps)
      VALUES (?, ?, ?, ?, ?)
    `);

    stmt.run(
      `stream-${deviceId}`,
      deviceId,
      streamUrl,
      config?.quality || "high",
      config?.fps || 30,
    );

    // Update device stream status
    db.prepare(
      "UPDATE devices SET stream_active = TRUE, stream_port = ? WHERE id = ?",
    ).run(streamPort, deviceId);

    return streamUrl;
  }

  async stopScreenStream(deviceId: string): Promise<void> {
    // Kill streaming processes
    try {
      await execAsync(`pkill -f "scrcpy.*${deviceId}"`);
      await execAsync(`pkill -f "ffmpeg.*${deviceId}"`);
    } catch (error) {
      console.error("Error stopping stream:", error);
    }

    // Clean up database
    db.prepare("DELETE FROM device_streams WHERE device_id = ?").run(deviceId);
    db.prepare("UPDATE devices SET stream_active = FALSE WHERE id = ?").run(
      deviceId,
    );
  }

  async executeImoAction(
    deviceId: string,
    action: ImoActionRequest,
  ): Promise<any> {
    const device = await this.getDeviceById(deviceId);
    if (!device || device.status !== "online") {
      throw new Error("Device not available");
    }

    // Execute action via ADB input commands
    switch (action.action) {
      case "like":
        // Simulate tap on like button
        await execAsync(
          `adb -s ${device.serialNumber} shell input tap 540 960`,
        );
        break;
      case "check_status":
        // Get current IMO app status
        const { stdout } = await execAsync(
          `adb -s ${device.serialNumber} shell dumpsys activity activities | grep imo`,
        );
        return { status: "active", details: stdout };
      default:
        throw new Error(`Unknown action: ${action.action}`);
    }

    // Update account stats
    if (action.accountId) {
      db.prepare(
        `
        UPDATE imo_accounts 
        SET daily_likes = daily_likes + 1, 
            total_likes = total_likes + 1,
            last_action = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND device_id = ?
      `,
      ).run(action.accountId, deviceId);
    }

    return { success: true, action: action.action };
  }

  private getDeviceById(deviceId: string): Device | null {
    const device = db
      .prepare("SELECT * FROM devices WHERE id = ?")
      .get(deviceId) as any;

    if (!device) return null;

    const accounts = db
      .prepare("SELECT * FROM imo_accounts WHERE device_id = ?")
      .all(deviceId) as any[];

    return {
      ...device,
      imoAccounts: accounts.map((acc) => ({
        ...acc,
        status: acc.status,
        dailyLikes: acc.daily_likes,
        dailyLimit: acc.daily_limit,
        totalLikes: acc.total_likes,
        lastAction: acc.last_action,
        appVersion: acc.app_version,
        healthScore: acc.health_score,
        createdAt: acc.created_at,
        updatedAt: acc.updated_at,
      })),
    };
  }
}
