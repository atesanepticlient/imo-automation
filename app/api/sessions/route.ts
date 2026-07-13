import { NextRequest, NextResponse } from "next/server";
import { ADBController } from "../../../lib/adb-controller";
import { DeviceManager } from "../../../lib/device-manager";

const adbController = ADBController.getInstance();
const deviceManager = new DeviceManager();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const sessions = await deviceManager.getSessions({
      status: status || undefined,
    });

    return NextResponse.json({ success: true, data: sessions });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await request.json();

    // Register new session
    const sessionId = `S-${Date.now()}`;
    // Save to database using deviceManager or direct DB access

    return NextResponse.json({
      success: true,
      data: { id: sessionId, ...session },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
