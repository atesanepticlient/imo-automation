// app/api/devices/check-connection/route.ts
import { NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export async function GET() {
  try {
    // Start ADB server if not running
    await execAsync("adb start-server");

    // Get connected devices
    const { stdout } = await execAsync("adb devices -l");

    // Parse devices
    const devices = [];
    const lines = stdout.split("\n");

    for (const line of lines) {
      if (line.trim() && !line.includes("List of devices")) {
        const parts = line.split(/\s+/);
        const serial = parts[0];
        const status = parts[1];

        if (serial && status === "device") {
          // Get device info
          try {
            const model = await execAsync(
              `adb -s ${serial} shell getprop ro.product.model`,
            );
            const manufacturer = await execAsync(
              `adb -s ${serial} shell getprop ro.product.manufacturer`,
            );
            const androidVersion = await execAsync(
              `adb -s ${serial} shell getprop ro.build.version.release`,
            );
            const battery = await execAsync(
              `adb -s ${serial} shell dumpsys battery | grep level`,
            );
            const screenSize = await execAsync(
              `adb -s ${serial} shell wm size`,
            );

            devices.push({
              serial,
              model: model.stdout.trim(),
              manufacturer: manufacturer.stdout.trim(),
              androidVersion: androidVersion.stdout.trim(),
              batteryLevel: parseInt(battery.stdout.match(/\d+/)?.[0] || "0"),
              screenSize: screenSize.stdout.match(/\d+x\d+/)?.[0] || "Unknown",
              status: "online",
            });
          } catch (error) {
            devices.push({
              serial,
              status: "error",
              error: error.message,
            });
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      adbInstalled: true,
      deviceCount: devices.length,
      devices: devices,
    });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      adbInstalled: false,
      error: error.message,
      instructions: getInstallInstructions(),
    });
  }
}

function getInstallInstructions() {
  const platform = process.platform;

  if (platform === "darwin") {
    return "Run: brew install android-platform-tools";
  } else if (platform === "win32") {
    return "Download from: https://developer.android.com/studio/releases/platform-tools";
  } else {
    return "Run: sudo apt install android-tools-adb";
  }
}
