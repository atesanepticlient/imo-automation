import { NextRequest, NextResponse } from "next/server";
import { DeviceManager } from "../../../lib/device-manager";

const deviceManager = new DeviceManager();

export async function GET(request: NextRequest) {
  try {
    const devices = await deviceManager.getAllDevices();
    const stats = await deviceManager.getDashboardStats();

    return NextResponse.json({
      success: true,
      data: {
        devices,
        stats,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
