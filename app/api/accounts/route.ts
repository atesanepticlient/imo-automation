import { NextRequest, NextResponse } from "next/server";
import { ADBController } from "../../../lib/adb-controller";
import { DeviceManager } from "../../../lib/device-manager";


const adbController = ADBController.getInstance();
const deviceManager = new DeviceManager();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const deviceId = searchParams.get("deviceId");

    const accounts = await deviceManager.getAccounts({
      status: status || undefined,
      deviceId: deviceId || undefined,
    });

    return NextResponse.json({ success: true, data: accounts });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
