import { NextRequest, NextResponse } from "next/server";
import { DeviceManager } from "../../../../../../lib/device-manager";
import { ADBController } from "../../../../../../lib/adb-controller";

const adbController = ADBController.getInstance();
const deviceManager = new DeviceManager();
export async function POST(
  request: NextRequest,
  { params }: { params: { deviceId: string } },
) {
  try {
    const body = await request.json().catch(() => ({}));
    const streamUrl = await adbController.startScreenStream(
      params.deviceId,
      body.config,
    );

    return NextResponse.json({
      success: true,
      message: "Stream started successfully",
      data: { streamUrl },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
