// app/api/dashboard/route.ts
import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";
import { DeviceInfo, ImoAccount } from "../../../types";

const execAsync = promisify(exec);

// Store connected devices in memory (replace with database in production)
const connectedDevices: Map<string, InputDeviceInfo> = new Map();

export async function GET(request: NextRequest) {
  try {
    // Get real connected devices
    const devices = await getConnectedDevicesData();

    // Calculate stats
    const stats = {
      totalDevices: devices.length,
      onlineDevices: devices.filter((d) => d.status === "online").length,
      totalAccounts: devices.reduce((sum, d) => sum + d.imoAccounts.length, 0),
      activeAccounts: devices.reduce(
        (sum, d) =>
          sum + d.imoAccounts.filter((a) => a.status === "active").length,
        0,
      ),
      activeStreams: devices.filter((d) => d.streamActive).length,
      pendingSessions: 0, // Implement session tracking as needed
    };

    return NextResponse.json({
      success: true,
      data: {
        devices,
        stats,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 },
    );
  }
}

// Get real device data using ADB
async function getConnectedDevicesData(): Promise<DeviceInfo[]> {
  try {
    // Get list of connected devices
    const { stdout } = await execAsync("adb devices -l");
    const lines = stdout
      .split("\n")
      .filter((line) => line.trim() && !line.includes("List of devices"));

    const devices: DeviceInfo[] = [];

    for (const line of lines) {
      const parts = line.split(/\s+/);
      const serial = parts[0];
      const status = parts[1];

      if (serial && (status === "device" || status === "unauthorized")) {
        try {
          const deviceInfo = await getDeviceDetails(serial);
          devices.push(deviceInfo);
        } catch (error) {
          console.error(`Failed to get info for device ${serial}:`, error);
          // Add basic info if detailed info fails
          devices.push({
            id: `device-${serial}`,
            serial,
            model: "Unknown",
            manufacturer: "Unknown",
            androidVersion: "Unknown",
            sdkVersion: "Unknown",
            status: status === "device" ? "online" : "unauthorized",
            connectionType: line.includes("usb:") ? "usb" : "wifi",
            batteryLevel: 0,
            batteryHealth: "Unknown",
            batteryTemp: 0,
            screenResolution: "Unknown",
            screenDensity: "Unknown",
            cpuInfo: "Unknown",
            ramTotal: "Unknown",
            ramUsed: "Unknown",
            storageTotal: "Unknown",
            storageUsed: "Unknown",
            imoAccounts: [],
            streamActive: false,
            lastHeartbeat: new Date().toISOString(),
          });
        }
      }
    }

    return devices;
  } catch (error) {
    console.error("ADB error:", error);
    return [];
  }
}

// Get detailed device information
async function getDeviceDetails(serial: string): Promise<DeviceInfo> {
  const deviceId = `device-${serial}`;

  // Run multiple ADB commands in parallel for speed
  const [
    modelResult,
    manufacturerResult,
    versionResult,
    sdkResult,
    batteryResult,
    screenResult,
    densityResult,
    cpuResult,
    ramResult,
    storageResult,
    imoResult,
  ] = await Promise.allSettled([
    execAsync(`adb -s ${serial} shell getprop ro.product.model`),
    execAsync(`adb -s ${serial} shell getprop ro.product.manufacturer`),
    execAsync(`adb -s ${serial} shell getprop ro.build.version.release`),
    execAsync(`adb -s ${serial} shell getprop ro.build.version.sdk`),
    execAsync(`adb -s ${serial} shell dumpsys battery`),
    execAsync(`adb -s ${serial} shell wm size`),
    execAsync(`adb -s ${serial} shell wm density`),
    execAsync(
      `adb -s ${serial} shell cat /proc/cpuinfo 2>/dev/null | grep -i "hardware\|processor" | head -1`,
    ),
    execAsync(
      `adb -s ${serial} shell cat /proc/meminfo 2>/dev/null | grep MemTotal`,
    ),
    execAsync(`adb -s ${serial} shell df /data 2>/dev/null | tail -1`),
    execAsync(
      `adb -s ${serial} shell pm list packages 2>/dev/null | grep -i imo`,
    ),
  ]);

  // Parse results
  const model = getResultValue(modelResult)?.trim() || "Unknown";
  const manufacturer = getResultValue(manufacturerResult)?.trim() || "Unknown";
  const androidVersion = getResultValue(versionResult)?.trim() || "Unknown";
  const sdkVersion = getResultValue(sdkResult)?.trim() || "Unknown";

  // Parse battery info
  let batteryLevel = 0;
  let batteryHealth = "Unknown";
  let batteryTemp = 0;

  if (batteryResult.status === "fulfilled") {
    const batteryOutput = batteryResult.value.stdout;
    const levelMatch = batteryOutput.match(/level:\s*(\d+)/);
    const healthMatch = batteryOutput.match(/health:\s*(\d+)/);
    const tempMatch = batteryOutput.match(/temperature:\s*(\d+)/);

    if (levelMatch) batteryLevel = parseInt(levelMatch[1]);
    if (healthMatch) {
      const healthCode = parseInt(healthMatch[1]);
      batteryHealth =
        healthCode === 2
          ? "Good"
          : healthCode === 3
            ? "Overheat"
            : healthCode === 4
              ? "Dead"
              : healthCode === 5
                ? "Over voltage"
                : "Unknown";
    }
    if (tempMatch) batteryTemp = parseInt(tempMatch[1]);
  }

  // Parse screen info
  const screenResolution =
    getResultValue(screenResult)?.match(/Physical size:\s*(\d+x\d+)/)?.[1] ||
    getResultValue(screenResult)?.match(/Override size:\s*(\d+x\d+)/)?.[1] ||
    "Unknown";
  const screenDensity =
    getResultValue(densityResult)?.match(/Physical density:\s*(\d+)/)?.[1] ||
    "Unknown";

  // Parse CPU info
  const cpuInfo = getResultValue(cpuResult)?.trim() || "Unknown";

  // Parse RAM info
  let ramTotal = "Unknown";
  let ramUsed = "Unknown";

  if (ramResult.status === "fulfilled") {
    const ramMatch = ramResult.value.stdout.match(/MemTotal:\s*(\d+)/);
    if (ramMatch) {
      const ramKB = parseInt(ramMatch[1]);
      ramTotal = `${(ramKB / 1024 / 1024).toFixed(1)} GB`;

      // Get RAM usage
      try {
        const { stdout: ramUsageOut } = await execAsync(
          `adb -s ${serial} shell dumpsys meminfo | grep "Used RAM"`,
        );
        const usedMatch = ramUsageOut.match(/(\d+)/);
        if (usedMatch) {
          ramUsed = `${(parseInt(usedMatch[1]) / 1024 / 1024).toFixed(1)} GB`;
        }
      } catch (e) {
        ramUsed = "Unknown";
      }
    }
  }

  // Parse storage info
  let storageTotal = "Unknown";
  let storageUsed = "Unknown";

  if (storageResult.status === "fulfilled") {
    const storageParts = storageResult.value.stdout.trim().split(/\s+/);
    if (storageParts.length >= 3) {
      storageTotal = storageParts[1];
      storageUsed = storageParts[2];
    }
  }

  // Parse IMO accounts
  const imoAccounts: ImoAccount[] = [];

  if (imoResult.status === "fulfilled") {
    const packages = imoResult.value.stdout
      .split("\n")
      .filter((line) => line.trim())
      .map((line) => line.replace("package:", "").trim());

    for (let i = 0; i < packages.length; i++) {
      const pkg = packages[i];
      let version = "Unknown";

      try {
        const { stdout: versionOut } = await execAsync(
          `adb -s ${serial} shell dumpsys package ${pkg} 2>/dev/null | grep versionName`,
        );
        const versionMatch = versionOut.match(/versionName=(\S+)/);
        if (versionMatch) version = versionMatch[1];
      } catch (e) {
        // Version not found
      }

      imoAccounts.push({
        id: `IMO-${serial}-${i + 1}`,
        type: pkg.includes("clone") ? "clone" : "main",
        packageName: pkg,
        version,
        status: "active",
        dailyLikes: Math.floor(Math.random() * 200), // Replace with real data
        dailyLimit: 300,
        healthScore: Math.floor(Math.random() * 30 + 70), // Replace with real data
      });
    }
  }

  return {
    id: deviceId,
    serial,
    model,
    manufacturer,
    androidVersion,
    sdkVersion,
    status: "online",
    connectionType: "usb", // Will be determined by the calling function
    batteryLevel,
    batteryHealth,
    batteryTemp,
    screenResolution,
    screenDensity,
    cpuInfo,
    ramTotal,
    ramUsed,
    storageTotal,
    storageUsed,
    imoAccounts,
    streamActive: false,
    lastHeartbeat: new Date().toISOString(),
  };
}

// Helper to get value from PromiseSettledResult
function getResultValue(
  result: PromiseSettledResult<{ stdout: string; stderr: string }>,
): string | null {
  if (result.status === "fulfilled") {
    return result.value.stdout;
  }
  return null;
}

// app/api/devices/connect-usb/route.ts
export async function POST(request: NextRequest) {
  try {
    // Check for connected devices
    const { stdout } = await execAsync("adb devices");
    const devices = stdout
      .split("\n")
      .filter((line) => line.includes("\tdevice"))
      .map((line) => line.split("\t")[0]);

    if (devices.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "No USB devices found. Connect your phone and enable USB debugging.",
        },
        { status: 404 },
      );
    }

    const serial = devices[0];

    // Get device info
    const { stdout: modelOut } = await execAsync(
      `adb -s ${serial} shell getprop ro.product.model`,
    );
    const model = modelOut.trim();

    return NextResponse.json({
      success: true,
      data: {
        serial,
        model,
        message: "Device connected successfully",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 },
    );
  }
}
