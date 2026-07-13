// lib/db.ts
import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data', 'device-management.db');

// Ensure directory exists
import fs from 'fs';
if (!fs.existsSync(path.join(process.cwd(), 'data'))) {
  fs.mkdirSync(path.join(process.cwd(), 'data'), { recursive: true });
}

const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS devices (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    model TEXT NOT NULL,
    serial_number TEXT UNIQUE NOT NULL,
    status TEXT CHECK(status IN ('online', 'offline', 'attention')) DEFAULT 'offline',
    battery_level INTEGER DEFAULT 0,
    connection_type TEXT CHECK(connection_type IN ('usb', 'wifi')),
    ip_address TEXT,
    port INTEGER,
    stream_active BOOLEAN DEFAULT FALSE,
    stream_port INTEGER,
    last_heartbeat DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS imo_accounts (
    id TEXT PRIMARY KEY,
    device_id TEXT NOT NULL,
    type TEXT CHECK(type IN ('main', 'clone1', 'clone2', 'clone3', 'clone4')),
    status TEXT CHECK(status IN ('active', 'review', 'dead', 'blocked')) DEFAULT 'active',
    daily_likes INTEGER DEFAULT 0,
    daily_limit INTEGER DEFAULT 300,
    total_likes INTEGER DEFAULT 0,
    last_action DATETIME,
    app_version TEXT,
    health_score INTEGER DEFAULT 100,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    device_name TEXT NOT NULL,
    browser TEXT NOT NULL,
    ip_address TEXT NOT NULL,
    status TEXT CHECK(status IN ('pending', 'approved', 'blocked')) DEFAULT 'pending',
    location TEXT,
    user_id TEXT,
    last_active DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor TEXT NOT NULL,
    event TEXT NOT NULL,
    severity TEXT CHECK(severity IN ('info', 'warn', 'critical')) DEFAULT 'info',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS device_streams (
    id TEXT PRIMARY KEY,
    device_id TEXT NOT NULL UNIQUE,
    stream_url TEXT,
    quality TEXT DEFAULT 'high',
    fps INTEGER DEFAULT 30,
    bitrate INTEGER DEFAULT 2000,
    resolution TEXT DEFAULT '1080x1920',
    started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
  );
`);

export default db;