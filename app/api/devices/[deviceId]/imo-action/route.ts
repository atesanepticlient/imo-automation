import { NextRequest, NextResponse } from "next/server";
import { ADBController } from "../../../../../lib/adb-controller";
import { DeviceManager } from "../../../../../lib/device-manager";

const adbController = ADBController.getInstance();
const deviceManager = new DeviceManager();

export async function POST(
  request: NextRequest,
  { params }: { params: { deviceId: string } },
) {
  try {
    const body = await request.json();
    const result = await adbController.executeImoAction(params.deviceId, body);

    await deviceManager.addAuditLog(
      "System",
      `IMO action "${body.action}" executed on device ${params.deviceId}`,
      "info",
    );

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
