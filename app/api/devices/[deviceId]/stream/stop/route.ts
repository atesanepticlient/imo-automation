import { NextRequest, NextResponse } from "next/server";
import { ADBController } from "../../../../../../lib/adb-controller";
import { DeviceManager } from "../../../../../../lib/device-manager";

const adbController = ADBController.getInstance();
const deviceManager = new DeviceManager();
export async function POST(
  request: NextRequest,
  { params }: { params: { deviceId: string } },
) {
  try {
    await adbController.stopScreenStream(params.deviceId);

    return NextResponse.json({
      success: true,
      message: "Stream stopped successfully",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
