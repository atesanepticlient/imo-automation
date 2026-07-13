import { NextRequest, NextResponse } from "next/server";
import { ADBController } from "../../../../lib/adb-controller";
import { DeviceManager } from "../../../../lib/device-manager";

const adbController = ADBController.getInstance();
const deviceManager = new DeviceManager();

export async function POST(request: NextRequest) {
  try {
    const device = await adbController.connectViaUSB();

    await deviceManager.addAuditLog(
      "System",
      `Device ${device.id} connected via USB`,
      "info",
    );

    return NextResponse.json({
      success: true,
      message: "Device connected successfully via USB",
      data: device,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
