"use client";

import {
  Activity,
  Ban,
  CheckCircle2,
  Eye,
  Gauge,
  Laptop,
  LockKeyhole,
  MonitorOff,
  PauseCircle,
  Phone,
  ShieldCheck,
  SquareStack,
  UserCheck,
  Wifi,
  WifiOff
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type DeviceStatus = "online" | "attention" | "offline";
type AccountStatus = "active" | "review" | "dead";
type SessionStatus = "approved" | "pending" | "blocked";

type Device = {
  id: string;
  name: string;
  hub: string;
  status: DeviceStatus;
  accounts: number;
  activeAccounts: number;
  clonedApps: number;
  battery: number;
  lastSeen: string;
  streamLoad: number;
};

type Account = {
  id: string;
  device: string;
  app: string;
  status: AccountStatus;
  dailyLimit: number;
  reviewed: number;
};

type Session = {
  id: string;
  name: string;
  browser: string;
  ip: string;
  status: SessionStatus;
  location: string;
};

type AuditItem = {
  time: string;
  actor: string;
  event: string;
  severity: "info" | "warn" | "critical";
};

const initialDevices: Device[] = [
  {
    id: "D-1024",
    name: "Samsung A52 Rack 01",
    hub: "USB Hub A",
    status: "online",
    accounts: 8,
    activeAccounts: 7,
    clonedApps: 3,
    battery: 78,
    lastSeen: "now",
    streamLoad: 42
  },
  {
    id: "D-1041",
    name: "Redmi Note 12 Rack 02",
    hub: "USB Hub A",
    status: "attention",
    accounts: 6,
    activeAccounts: 4,
    clonedApps: 2,
    battery: 51,
    lastSeen: "12s ago",
    streamLoad: 61
  },
  {
    id: "D-1108",
    name: "Realme C55 Rack 03",
    hub: "USB Hub B",
    status: "online",
    accounts: 9,
    activeAccounts: 9,
    clonedApps: 4,
    battery: 92,
    lastSeen: "now",
    streamLoad: 36
  },
  {
    id: "D-1186",
    name: "Vivo Y21 Spare",
    hub: "USB Hub C",
    status: "offline",
    accounts: 4,
    activeAccounts: 0,
    clonedApps: 1,
    battery: 0,
    lastSeen: "7m ago",
    streamLoad: 0
  }
];

const accounts: Account[] = [
  { id: "IMO-8129", device: "D-1024", app: "IMO Main", status: "active", dailyLimit: 320, reviewed: 144 },
  { id: "IMO-4401", device: "D-1024", app: "IMO Clone 1", status: "active", dailyLimit: 300, reviewed: 118 },
  { id: "IMO-9833", device: "D-1041", app: "IMO Main", status: "review", dailyLimit: 220, reviewed: 206 },
  { id: "IMO-7022", device: "D-1041", app: "IMO Clone 2", status: "dead", dailyLimit: 0, reviewed: 0 },
  { id: "IMO-6651", device: "D-1108", app: "IMO Clone 1", status: "active", dailyLimit: 360, reviewed: 88 },
  { id: "IMO-1210", device: "D-1108", app: "IMO Clone 4", status: "active", dailyLimit: 360, reviewed: 132 }
];

const initialSessions: Session[] = [
  {
    id: "S-2901",
    name: "Admin Laptop",
    browser: "Chrome 126",
    ip: "103.91.18.22",
    status: "approved",
    location: "Dhaka Office"
  },
  {
    id: "S-2920",
    name: "New Windows Device",
    browser: "Edge 126",
    ip: "103.91.18.48",
    status: "pending",
    location: "Unknown"
  },
  {
    id: "S-2888",
    name: "Old MacBook",
    browser: "Safari 18",
    ip: "103.91.18.31",
    status: "blocked",
    location: "Former Staff"
  }
];

const auditTrail: AuditItem[] = [
  {
    time: "14:39",
    actor: "Super Admin",
    event: "Approved trusted browser session for Admin Laptop",
    severity: "info"
  },
  {
    time: "14:34",
    actor: "Policy Engine",
    event: "Stopped unattended high-volume engagement request",
    severity: "critical"
  },
  {
    time: "14:28",
    actor: "Device Agent",
    event: "Redmi Note 12 reported two accounts requiring manual review",
    severity: "warn"
  },
  {
    time: "14:22",
    actor: "Screen Service",
    event: "Live stream health recovered for Realme C55 Rack 03",
    severity: "info"
  }
];

const queueItems = [
  {
    group: "Pinned Group A",
    device: "D-1024",
    state: "Ready for supervised review",
    links: 38
  },
  {
    group: "Pinned Group B",
    device: "D-1108",
    state: "Screen verification needed",
    links: 21
  },
  {
    group: "Pinned Group C",
    device: "D-1041",
    state: "Paused by policy gate",
    links: 0
  }
];

function classNames(...items: Array<string | false | null | undefined>) {
  return items.filter(Boolean).join(" ");
}

function useLiveDevices() {
  const [devices, setDevices] = useState(initialDevices);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setDevices((current) =>
        current.map((device) => {
          if (device.status === "offline") return device;

          const streamChange = Math.round((Math.random() - 0.45) * 8);
          const batteryChange = Math.random() > 0.72 ? -1 : 0;

          return {
            ...device,
            battery: Math.max(12, Math.min(100, device.battery + batteryChange)),
            streamLoad: Math.max(18, Math.min(96, device.streamLoad + streamChange)),
            lastSeen: Math.random() > 0.8 ? "1s ago" : "now"
          };
        })
      );
    }, 2200);

    return () => window.clearInterval(timer);
  }, []);

  return [devices, setDevices] as const;
}

export default function OperationsDashboard() {
  const [devices, setDevices] = useLiveDevices();
  const [sessions, setSessions] = useState(initialSessions);
  const [selectedDevice, setSelectedDevice] = useState(initialDevices[0].id);

  const totals = useMemo(() => {
    const online = devices.filter((device) => device.status === "online").length;
    const attention = devices.filter((device) => device.status === "attention").length;
    const totalAccounts = devices.reduce((sum, device) => sum + device.accounts, 0);
    const activeAccounts = devices.reduce((sum, device) => sum + device.activeAccounts, 0);

    return { online, attention, totalAccounts, activeAccounts };
  }, [devices]);

  const approveSession = (sessionId: string) => {
    setSessions((current) =>
      current.map((session) =>
        session.id === sessionId ? { ...session, status: "approved" } : session
      )
    );
  };

  const blockSession = (sessionId: string) => {
    setSessions((current) =>
      current.map((session) =>
        session.id === sessionId ? { ...session, status: "blocked" } : session
      )
    );
  };

  const disconnectDevice = (deviceId: string) => {
    setDevices((current) =>
      current.map((device) =>
        device.id === deviceId
          ? { ...device, status: "offline", activeAccounts: 0, streamLoad: 0, lastSeen: "just now" }
          : device
      )
    );
  };

  return (
    <main className="app-shell">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand-lockup">
          <div className="brand-mark">
            <ShieldCheck size={23} aria-hidden="true" />
          </div>
          <div>
            <p className="eyebrow">IMO Operations</p>
            <h1>Control Console</h1>
          </div>
        </div>

        <nav className="nav-list">
          <a className="active" href="#overview">
            <Gauge size={18} aria-hidden="true" />
            Overview
          </a>
          <a href="#devices">
            <Phone size={18} aria-hidden="true" />
            Devices
          </a>
          <a href="#sessions">
            <Laptop size={18} aria-hidden="true" />
            Sessions
          </a>
          <a href="#monitoring">
            <Eye size={18} aria-hidden="true" />
            Live View
          </a>
          <a href="#policy">
            <LockKeyhole size={18} aria-hidden="true" />
            Policy Gate
          </a>
        </nav>

        <section className="sidebar-panel" aria-label="System mode">
          <div className="mode-header">
            <PauseCircle size={18} aria-hidden="true" />
            <span>Supervised mode</span>
          </div>
          <p>
            Unattended mass engagement and ban-evasion controls are disabled. Operators can review
            device state, authorize sessions, and inspect queues.
          </p>
        </section>
      </aside>

      <section className="workspace">
        <header className="topbar" id="overview">
          <div>
            <p className="eyebrow">Live fleet status</p>
            <h2>Device, account, and access monitoring</h2>
          </div>
          <div className="topbar-actions">
            <button className="icon-button" type="button" aria-label="Open stream wall">
              <Eye size={18} />
            </button>
            <button className="primary-button" type="button">
              <UserCheck size={18} />
              Review Pending
            </button>
          </div>
        </header>

        <section className="metric-grid" aria-label="Overview metrics">
          <MetricCard icon={<Phone size={20} />} label="Connected phones" value={String(totals.online)} detail={`${devices.length} registered`} />
          <MetricCard icon={<SquareStack size={20} />} label="Active IMO IDs" value={String(totals.activeAccounts)} detail={`${totals.totalAccounts} assigned`} />
          <MetricCard icon={<Activity size={20} />} label="Needs attention" value={String(totals.attention)} detail="Accounts or streams" />
          <MetricCard icon={<LockKeyhole size={20} />} label="Pending sessions" value={String(sessions.filter((session) => session.status === "pending").length)} detail="Manual approval" />
        </section>

        <section className="split-layout">
          <div className="panel" id="devices">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Fleet</p>
                <h3>Device distribution</h3>
              </div>
              <span className="live-pill">
                <Wifi size={15} />
                Realtime
              </span>
            </div>

            <div className="device-list">
              {devices.map((device) => (
                <div
                  className={classNames("device-row", selectedDevice === device.id && "selected")}
                  key={device.id}
                  onClick={() => setSelectedDevice(device.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedDevice(device.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                >
                  <StatusDot status={device.status} />
                  <div className="row-main">
                    <strong>{device.name}</strong>
                    <span>{device.id} · {device.hub} · {device.clonedApps} cloned apps</span>
                  </div>
                  <div className="row-stats">
                    <strong>{device.activeAccounts}/{device.accounts}</strong>
                    <span>active IDs</span>
                  </div>
                  <button
                    className="ghost-button danger"
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      disconnectDevice(device.id);
                    }}
                  >
                    <MonitorOff size={16} />
                      Disconnect
                    </button>
                </div>
              ))}
            </div>
          </div>

          <div className="panel" id="monitoring">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Screen wall</p>
                <h3>Live monitoring</h3>
              </div>
              <span className="muted-small">WebRTC or scrcpy bridge ready</span>
            </div>

            <div className="screen-grid">
              {devices.slice(0, 4).map((device, index) => (
                <div className="screen-tile" key={device.id}>
                  <div className={classNames("mock-phone-screen", device.status === "offline" && "offline")}>
                    <div className="screen-status-bar">
                      <span>{device.name.split(" ")[0]}</span>
                      {device.status === "offline" ? <WifiOff size={14} /> : <Wifi size={14} />}
                    </div>
                    <div className="chat-lines" style={{ "--offset": `${index * 7}%` } as React.CSSProperties}>
                      <span />
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                  <div className="screen-caption">
                    <strong>{device.id}</strong>
                    <span>{device.streamLoad}% stream load</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="two-column">
          <div className="panel">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Accounts</p>
                <h3>Health monitor</h3>
              </div>
              <button className="ghost-button" type="button">
                <CheckCircle2 size={16} />
                Export
              </button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>IMO ID</th>
                    <th>Device</th>
                    <th>App</th>
                    <th>Status</th>
                    <th>Daily limit</th>
                    <th>Reviewed</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((account) => (
                    <tr key={account.id}>
                      <td>{account.id}</td>
                      <td>{account.device}</td>
                      <td>{account.app}</td>
                      <td>
                        <span className={classNames("status-badge", account.status)}>{account.status}</span>
                      </td>
                      <td>{account.dailyLimit}</td>
                      <td>{account.reviewed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel" id="sessions">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Access control</p>
                <h3>Browser sessions</h3>
              </div>
            </div>

            <div className="session-list">
              {sessions.map((session) => (
                <div className="session-row" key={session.id}>
                  <div className="session-meta">
                    <Laptop size={18} />
                    <div>
                      <strong>{session.name}</strong>
                      <span>{session.browser} · {session.ip} · {session.location}</span>
                    </div>
                  </div>
                  <span className={classNames("status-badge", session.status)}>{session.status}</span>
                  <div className="session-actions">
                    <button className="icon-button success" type="button" aria-label={`Approve ${session.name}`} onClick={() => approveSession(session.id)}>
                      <CheckCircle2 size={17} />
                    </button>
                    <button className="icon-button danger" type="button" aria-label={`Block ${session.name}`} onClick={() => blockSession(session.id)}>
                      <Ban size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="two-column" id="policy">
          <div className="panel">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Supervised queue</p>
                <h3>Pinned group review</h3>
              </div>
              <span className="status-badge blocked">automation disabled</span>
            </div>

            <div className="queue-list">
              {queueItems.map((item) => (
                <div className="queue-row" key={item.group}>
                  <div>
                    <strong>{item.group}</strong>
                    <span>{item.device} · {item.links} candidate links</span>
                  </div>
                  <span>{item.state}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Audit</p>
                <h3>Operational events</h3>
              </div>
            </div>

            <div className="audit-list">
              {auditTrail.map((item) => (
                <div className={classNames("audit-row", item.severity)} key={`${item.time}-${item.event}`}>
                  <span>{item.time}</span>
                  <div>
                    <strong>{item.actor}</strong>
                    <p>{item.event}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}

function MetricCard({
  icon,
  label,
  value,
  detail
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <article className="metric-card">
      <div className="metric-icon">{icon}</div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <p>{detail}</p>
      </div>
    </article>
  );
}

function StatusDot({ status }: { status: DeviceStatus }) {
  return <span className={classNames("status-dot", status)} aria-label={status} />;
}
