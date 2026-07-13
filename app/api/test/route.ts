// app/api/test/route.ts
// Add this test endpoint to verify ADB connection
import { NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export async function GET() {
  try {
    // Test 1: Check ADB
    const { stdout: adbVersion } = await execAsync("adb version");

    // Test 2: List devices
    const { stdout: devices } = await execAsync("adb devices -l");

    // Test 3: Get detailed info for each device
    const deviceList = devices
      .split("\n")
      .filter((line) => line.includes("\tdevice"))
      .map((line) => line.split("\t")[0]);

    const deviceInfo = [];
    for (const serial of deviceList) {
      try {
        const { stdout: model } = await execAsync(
          `adb -s ${serial} shell getprop ro.product.model`,
        );
        const { stdout: battery } = await execAsync(
          `adb -s ${serial} shell dumpsys battery | grep level`,
        );
        const { stdout: version } = await execAsync(
          `adb -s ${serial} shell getprop ro.build.version.release`,
        );

        deviceInfo.push({
          serial,
          model: model.trim(),
          battery: battery.match(/\d+/)?.[0] || "N/A",
          android: version.trim(),
        });
      } catch (e) {
        deviceInfo.push({ serial, error: e.message });
      }
    }

    return NextResponse.json({
      success: true,
      adbWorking: true,
      deviceCount: deviceList.length,
      devices: deviceInfo,
      rawOutput: devices,
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      adbWorking: false,
      error: error.message,
      help: "Make sure ADB is installed: brew install android-platform-tools (Mac) or download Platform Tools (Windows)",
    });
  }
}
