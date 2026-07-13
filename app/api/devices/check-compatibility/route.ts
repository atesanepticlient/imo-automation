import { NextRequest, NextResponse } from "next/server";
import { ADBController } from "../../../../lib/adb-controller";
import { DeviceManager } from "../../../../lib/device-manager";

const adbController = ADBController.getInstance();
const deviceManager = new DeviceManager();
export async function GET(request: NextRequest) {
  try {
    const devices = await adbController.getConnectedDevices();

    const compatibleDevices = devices.map((device) => ({
      serial: device.serial,
      model: device.model,
      compatible: true,
      features: ["screen_streaming", "remote_control", "imo_automation"],
    }));

    return NextResponse.json({
      success: true,
      data: {
        devices: compatibleDevices,
        total: compatibleDevices.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
