import { NextRequest, NextResponse } from "next/server";
import { ADBController } from "../../../../lib/adb-controller";
import { DeviceManager } from "../../../../lib/device-manager";

const adbController = ADBController.getInstance();
const deviceManager = new DeviceManager();
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ipAddress, port } = body;

    if (!ipAddress) {
      return NextResponse.json(
        { success: false, error: "IP address is required" },
        { status: 400 },
      );
    }

    const device = await adbController.connectViaWiFi(ipAddress, port || 5555);

    await deviceManager.addAuditLog(
      "System",
      `Device ${device.id} connected via WiFi`,
      "info",
    );

    return NextResponse.json({
      success: true,
      message: "Device connected successfully via WiFi",
      data: device,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
