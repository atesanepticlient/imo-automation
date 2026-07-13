import { NextRequest, NextResponse } from "next/server";
import { ADBController } from "../../../../lib/adb-controller";
import { DeviceManager } from "../../../../lib/device-manager";

const adbController = ADBController.getInstance();
const deviceManager = new DeviceManager();

export async function PATCH(
  request: NextRequest,
  { params }: { params: { sessionId: string } },
) {
  try {
    const body = await request.json();
    const { action } = body;

    switch (action) {
      case "approve":
        await deviceManager.approveSession(params.sessionId);
        break;
      case "block":
        await deviceManager.blockSession(params.sessionId);
        break;
      default:
        return NextResponse.json(
          { success: false, error: "Invalid action" },
          { status: 400 },
        );
    }

    return NextResponse.json({
      success: true,
      message: `Session ${action}ed successfully`,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
