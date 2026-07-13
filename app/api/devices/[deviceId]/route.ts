import { NextRequest, NextResponse } from "next/server";
import { ADBController } from "../../../../lib/adb-controller";
import { DeviceManager } from "../../../../lib/device-manager";
const adbController = ADBController.getInstance();
const deviceManager = new DeviceManager();
export async function GET(
  request: NextRequest,
  { params }: { params: { deviceId: string } },
) {
  try {
    const device = await deviceManager.getDevice(params.deviceId);

    if (!device) {
      return NextResponse.json(
        { success: false, error: "Device not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ success: true, data: device });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { deviceId: string } },
) {
  try {
    await adbController.disconnectDevice(params.deviceId);

    await deviceManager.addAuditLog(
      "Admin",
      `Device ${params.deviceId} disconnected`,
      "warn",
    );

    return NextResponse.json({
      success: true,
      message: "Device disconnected successfully",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
