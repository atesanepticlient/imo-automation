// lib/device-manager.ts
import db from "./db";
import { ADBController } from "./adb-controller";
import { DashboardStats, Device, ImoAccount } from "../types";
import { Session } from "inspector/promises";

export class DeviceManager {
  private adbController: ADBController;

  constructor() {
    this.adbController = ADBController.getInstance();
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const devices = db
      .prepare("SELECT COUNT(*) as total FROM devices")
      .get() as any;
    const onlineDevices = db
      .prepare("SELECT COUNT(*) as total FROM devices WHERE status = 'online'")
      .get() as any;
    const accounts = db
      .prepare("SELECT COUNT(*) as total FROM imo_accounts")
      .get() as any;
    const activeAccounts = db
      .prepare(
        "SELECT COUNT(*) as total FROM imo_accounts WHERE status = 'active'",
      )
      .get() as any;
    const pendingSessions = db
      .prepare(
        "SELECT COUNT(*) as total FROM sessions WHERE status = 'pending'",
      )
      .get() as any;
    const activeStreams = db
      .prepare("SELECT COUNT(*) as total FROM device_streams")
      .get() as any;

    return {
      totalDevices: devices.total,
      onlineDevices: onlineDevices.total,
      totalAccounts: accounts.total,
      activeAccounts: activeAccounts.total,
      pendingSessions: pendingSessions.total,
      activeStreams: activeStreams.total,
    };
  }

  async getAllDevices(): Promise<Device[]> {
    const devices = db
      .prepare("SELECT * FROM devices ORDER BY created_at DESC")
      .all() as any[];

    return devices.map((device) => ({
      ...device,
      imoAccounts: db
        .prepare("SELECT * FROM imo_accounts WHERE device_id = ?")
        .all(device.id),
    }));
  }

  async getDevice(deviceId: string): Promise<Device | null> {
    const device = db
      .prepare("SELECT * FROM devices WHERE id = ?")
      .get(deviceId) as any;
    if (!device) return null;

    const accounts = db
      .prepare("SELECT * FROM imo_accounts WHERE device_id = ?")
      .all(deviceId) as any[];

    return { ...device, imoAccounts: accounts };
  }

  async updateDeviceStatus(
    deviceId: string,
    status: string,
    batteryLevel?: number,
  ): Promise<void> {
    const stmt = db.prepare(`
      UPDATE devices 
      SET status = ?, 
          battery_level = COALESCE(?, battery_level),
          updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    stmt.run(status, batteryLevel, deviceId);
  }

  async getAccounts(filters?: {
    status?: string;
    deviceId?: string;
  }): Promise<ImoAccount[]> {
    let query = "SELECT * FROM imo_accounts WHERE 1=1";
    const params: any[] = [];

    if (filters?.status) {
      query += " AND status = ?";
      params.push(filters.status);
    }

    if (filters?.deviceId) {
      query += " AND device_id = ?";
      params.push(filters.deviceId);
    }

    query += " ORDER BY created_at DESC";

    return db.prepare(query).all(...params) as ImoAccount[];
  }

  async updateAccountStatus(accountId: string, status: string): Promise<void> {
    db.prepare(
      "UPDATE imo_accounts SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    ).run(status, accountId);
  }

  async getSessions(filters?: { status?: string }): Promise<Session[]> {
    let query = "SELECT * FROM sessions WHERE 1=1";
    const params: any[] = [];

    if (filters?.status) {
      query += " AND status = ?";
      params.push(filters.status);
    }

    query += " ORDER BY created_at DESC";

    return db.prepare(query).all(...params) as Session[];
  }

  async approveSession(sessionId: string): Promise<void> {
    db.prepare(
      "UPDATE sessions SET status = 'approved', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    ).run(sessionId);
  }

  async blockSession(sessionId: string): Promise<void> {
    db.prepare(
      "UPDATE sessions SET status = 'blocked', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    ).run(sessionId);
  }

  async addAuditLog(
    actor: string,
    event: string,
    severity: "info" | "warn" | "critical" = "info",
  ): Promise<void> {
    db.prepare(
      "INSERT INTO audit_logs (actor, event, severity) VALUES (?, ?, ?)",
    ).run(actor, event, severity);
  }

  async getAuditLogs(limit: number = 50): Promise<any[]> {
    return db
      .prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?")
      .all(limit);
  }
}
