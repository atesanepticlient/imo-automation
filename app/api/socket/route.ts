import { NextRequest } from "next/server";
import { Server as SocketIOServer } from "socket.io";
import { DeviceManager } from "../../../lib/device-manager";

declare global {
  var io: SocketIOServer | undefined;
}


const deviceManager = new DeviceManager();

export async function GET(request: NextRequest) {
  if (!global.io) {
    console.log("Initializing Socket.IO server...");

    global.io = new SocketIOServer({
      cors: {
        origin: "*",
        methods: ["GET", "POST"],
      },
    });

    global.io.on("connection", (socket) => {
      console.log("Client connected:", socket.id);

      // Send initial data
      socket.emit("initial_data", {
        message: "Connected to device management server",
      });

      socket.on("request_devices", async () => {
        const devices = await deviceManager.getAllDevices();
        socket.emit("devices_update", devices);
      });

      socket.on("disconnect", () => {
        console.log("Client disconnected:", socket.id);
      });
    });

    // Start polling for device updates
    setInterval(async () => {
      if (global.io) {
        const devices = await deviceManager.getAllDevices();
        global.io.emit("devices_heartbeat", devices);
      }
    }, 5000);
  }

  return new Response("Socket.IO server running", { status: 200 });
}
