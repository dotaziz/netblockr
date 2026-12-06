import { Database } from "bun:sqlite";
import os from "os";
import path from "path";
import fs from "fs";
import { spawnSync } from "child_process";
import { DNS_PROVIDERS } from "../../resources/js/data/dns.js";
import type { Config, Schedule } from "../shared/rpc";

export type { Config };

// Determine hosts file path
// Both paths can be overridden, which the tests use to stay away from the real system files.
export const hostsPath = process.env.NETBLOCKR_HOSTS_PATH ?? (os.platform() === "win32"
  ? "C:\\Windows\\System32\\drivers\\etc\\hosts"
  : "/etc/hosts");

// Configuration paths
export const configDir = process.env.NETBLOCKR_CONFIG_DIR ?? path.join(os.homedir(), ".config", "netblockr");
fs.mkdirSync(configDir, { recursive: true });
export const dbPath = path.join(configDir, "netblockr.db");

// Initialize SQLite database.
// WAL mode + a busy timeout let the daemon and any direct-access fallback
// callers (CLI/GUI running without the daemon installed) touch the same
// file concurrently without throwing SQLITE_BUSY on the first contention.
export const db = new Database(dbPath);
db.run("PRAGMA journal_mode = WAL");
db.run("PRAGMA busy_timeout = 5000");

// Initialize tables
db.run(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  )
`);

db.run(`
  CREATE TABLE IF NOT EXISTS enabled_extensions (
    name TEXT PRIMARY KEY
  )
`);

db.run(`
  CREATE TABLE IF NOT EXISTS whitelist (
    id INTEGER PRIMARY KEY,
    domain TEXT UNIQUE,
    added_at TEXT,
    reason TEXT
  )
`);

db.run(`
  CREATE TABLE IF NOT EXISTS schedules (
    id TEXT PRIMARY KEY,
    name TEXT,
    start_time TEXT,
    end_time TEXT,
    days TEXT,
    action_type TEXT,
    action_value TEXT,
    enabled INTEGER
  )
`);

db.run(`
  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT,
    type TEXT,
    message TEXT,
    user TEXT
  )
`);

// Populate default settings
const initSetting = (key: string, defaultValue: string) => {
  db.run("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", [key, defaultValue]);
};

initSetting("enabled", "true");
initSetting("hostsEnabled", "true");
initSetting("dnsMode", "custom");
initSetting("dnsProvider", "cloudflare");
initSetting("customDnsPrimary", "");
initSetting("customDnsSecondary", "");
initSetting("lastUpdate", new Date().toISOString());
initSetting("schedulesEnabled", "false");

// Default default extension (porn)
const countExtensions = db.query("SELECT COUNT(*) as count FROM enabled_extensions").get() as { count: number };
if (countExtensions.count === 0) {
  db.run("INSERT INTO enabled_extensions (name) VALUES ('porn')");
}

// Load configuration from SQLite
export function loadConfig(): Config {
  const getSetting = (key: string, defaultValue: string): string => {
    const row = db.query("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | null;
    return row ? row.value : defaultValue;
  };

  const enabled = getSetting("enabled", "true") === "true";
  const hostsEnabled = getSetting("hostsEnabled", "true") === "true";
  const dnsMode = getSetting("dnsMode", "custom");
  const dnsProvider = getSetting("dnsProvider", "cloudflare");
  const customDnsPrimary = getSetting("customDnsPrimary", "");
  const customDnsSecondary = getSetting("customDnsSecondary", "");
  const lastUpdate = getSetting("lastUpdate", new Date().toISOString());
  const schedulesEnabled = getSetting("schedulesEnabled", "false") === "true";
  const backupBeforeChanges = getSetting("backupBeforeChanges", "true") === "true";

  const extensionsRows = db.query("SELECT name FROM enabled_extensions").all() as { name: string }[];
  const enabledExtensions = extensionsRows.map(r => r.name);

  const whitelistRows = db.query("SELECT id, domain, added_at, reason FROM whitelist ORDER BY added_at DESC").all() as { id: number; domain: string; added_at: string; reason: string }[];
  const whitelist = whitelistRows.map(r => ({
    id: r.id,
    domain: r.domain,
    addedAt: r.added_at,
    reason: r.reason
  }));

  const schedulesRows = db.query("SELECT id, name, start_time, end_time, days, action_type, action_value, enabled FROM schedules").all() as any[];
  const schedules = schedulesRows.map(r => {
    let profileId: string | undefined;
    let profileConfig: Config['schedules'][number]['action']['profileConfig'];

    if (r.action_type === 'profile') {
      // action_value is JSON ({profileId, profileConfig}) for schedules saved
      // since the profileConfig snapshot was introduced; fall back to
      // treating it as a bare profileId string for older rows.
      try {
        const parsed = JSON.parse(r.action_value);
        profileId = parsed.profileId;
        profileConfig = parsed.profileConfig;
      } catch {
        profileId = r.action_value;
      }
    }

    return {
      id: r.id,
      name: r.name,
      startTime: r.start_time,
      endTime: r.end_time,
      days: r.days ? r.days.split(",") : [],
      action: {
        type: r.action_type,
        profileId,
        profileConfig,
        category: r.action_type === 'category' ? r.action_value : undefined,
      },
      enabled: r.enabled === 1
    };
  });

  return {
    enabled,
    hostsEnabled,
    enabledExtensions,
    dnsMode,
    dnsProvider,
    customDns: { primary: customDnsPrimary, secondary: customDnsSecondary },
    whitelist,
    lastUpdate,
    schedulesEnabled,
    schedules,
    backupBeforeChanges
  };
}

// Save configuration to SQLite
export function saveConfig(config: Config) {
  try {
    const oldConfig = loadConfig();

    db.transaction(() => {
      db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('enabled', ?)", [String(config.enabled)]);
      db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('hostsEnabled', ?)", [String(config.hostsEnabled)]);
      db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('dnsMode', ?)", [config.dnsMode]);
      db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('dnsProvider', ?)", [config.dnsProvider]);
      db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('customDnsPrimary', ?)", [config.customDns.primary]);
      db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('customDnsSecondary', ?)", [config.customDns.secondary]);
      db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('lastUpdate', ?)", [new Date().toISOString()]);
      db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('schedulesEnabled', ?)", [String(config.schedulesEnabled)]);
      db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('backupBeforeChanges', ?)", [String(config.backupBeforeChanges)]);

      // Update extensions
      db.run("DELETE FROM enabled_extensions");
      for (const ext of config.enabledExtensions) {
        db.run("INSERT INTO enabled_extensions (name) VALUES (?)", [ext]);
      }

      // Update whitelist
      db.run("DELETE FROM whitelist");
      for (const w of config.whitelist) {
        db.run("INSERT OR REPLACE INTO whitelist (id, domain, added_at, reason) VALUES (?, ?, ?, ?)", [
          w.id || Date.now(),
          w.domain,
          w.addedAt || new Date().toISOString(),
          w.reason || "Added manually"
        ]);
      }

      // Update schedules
      db.run("DELETE FROM schedules");
      for (const s of config.schedules) {
        const actionValue = s.action.type === 'profile'
          ? JSON.stringify({ profileId: s.action.profileId, profileConfig: s.action.profileConfig })
          : s.action.category;
        db.run("INSERT INTO schedules (id, name, start_time, end_time, days, action_type, action_value, enabled) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
          s.id,
          s.name,
          s.startTime,
          s.endTime,
          s.days.join(","),
          s.action.type,
          actionValue ?? null,
          s.enabled ? 1 : 0
        ]);
      }
    })();

    // Diff configurations and insert log entries for audit trail
    const logsToInsert: { type: string; message: string }[] = [];

    if (oldConfig.hostsEnabled !== config.hostsEnabled) {
      logsToInsert.push({
        type: "applied",
        message: config.hostsEnabled ? "Hosts blocking activated." : "Hosts blocking deactivated."
      });
    }

    // Extensions diff
    const addedExts = config.enabledExtensions.filter(x => !oldConfig.enabledExtensions.includes(x));
    const removedExts = oldConfig.enabledExtensions.filter(x => !config.enabledExtensions.includes(x));

    for (const ext of addedExts) {
      logsToInsert.push({ type: "applied", message: `Enabled ${ext.charAt(0).toUpperCase() + ext.slice(1)} category blocker.` });
    }
    for (const ext of removedExts) {
      logsToInsert.push({ type: "applied", message: `Disabled ${ext.charAt(0).toUpperCase() + ext.slice(1)} category blocker.` });
    }

    // DNS diff
    if (oldConfig.dnsMode !== config.dnsMode || oldConfig.dnsProvider !== config.dnsProvider ||
        oldConfig.customDns.primary !== config.customDns.primary) {
      if (config.dnsMode === "system") {
        logsToInsert.push({ type: "dns", message: "DNS changed to system default resolver." });
      } else {
        const providerName = config.dnsProvider === "custom"
          ? `custom (${config.customDns.primary})`
          : config.dnsProvider.charAt(0).toUpperCase() + config.dnsProvider.slice(1);
        logsToInsert.push({ type: "dns", message: `DNS resolver changed to ${providerName}.` });
      }
    }

    // Whitelist diff
    const oldWhitelistDomains = oldConfig.whitelist.map(w => w.domain);
    const newWhitelistDomains = config.whitelist.map(w => w.domain);

    const addedDomains = newWhitelistDomains.filter(d => !oldWhitelistDomains.includes(d));
    const removedDomains = oldWhitelistDomains.filter(d => !newWhitelistDomains.includes(d));

    for (const d of addedDomains) {
      logsToInsert.push({ type: "whitelist", message: `Added ${d} to whitelist.` });
    }
    for (const d of removedDomains) {
      logsToInsert.push({ type: "whitelist", message: `Removed ${d} from whitelist.` });
    }

    // Write all diff logs to SQLite
    if (logsToInsert.length > 0) {
      const stmt = db.prepare("INSERT INTO logs (timestamp, type, message, user) VALUES (?, ?, ?, ?)");
      for (const log of logsToInsert) {
        stmt.run(new Date().toISOString(), log.type, log.message, "System");
      }
    }

  } catch (e: any) {
    console.error("Error saving config to SQLite:", e.message);
  }
}

// Check hosts file write permissions
export function canWriteHosts(): boolean {
  try {
    fs.accessSync(hostsPath, fs.constants.W_OK);
    return true;
  } catch (e) {
    return false;
  }
}

// Get the GitHub raw URL for the hosts file based on selected extensions
export function getHostsUrl(extensions: string[] = []) {
  const baseUrl = "https://raw.githubusercontent.com/StevenBlack/hosts/master";
  if (!extensions || extensions.length === 0) {
    return `${baseUrl}/hosts`;
  }
  const sorted = [...extensions].sort();
  const pathPart = sorted.join("-");
  return `${baseUrl}/alternates/${pathPart}/hosts`;
}

// Apply blocking rules to hosts file
export async function applyConfigToSystem(config: Config): Promise<{ success: boolean; error?: string }> {
  try {
    if (!fs.existsSync(hostsPath)) {
      return { success: false, error: `Hosts file not found at ${hostsPath}` };
    }

    let hostsContent = fs.readFileSync(hostsPath, "utf-8");

    // One backup of the file as it was before NetBlockr, refreshed only while it has no NetBlockr
    // block, so repeated applies (schedules run every day) don't pile up copies.
    if (config.backupBeforeChanges && !hostsContent.includes("# BEGIN NETBLOCKR")) {
      try {
        fs.writeFileSync(`${hostsPath}.netblockr-backup`, hostsContent, "utf-8");
      } catch {
        // Non-fatal: proceed with the apply even if the backup copy failed.
      }
    }

    // Remove existing netblockr block
    const regex = /# BEGIN NETBLOCKR[\s\S]*?# END NETBLOCKR/g;
    hostsContent = hostsContent.replace(regex, "").trim() + "\n";

    if (config.enabled && config.hostsEnabled) {
      console.log("Fetching blocklist...");
      const hostsUrl = getHostsUrl(config.enabledExtensions);
      const res = await fetch(hostsUrl);
      if (!res.ok) {
        return { success: false, error: `Failed to fetch blocklist from ${hostsUrl} (Status ${res.status})` };
      }

      let blocklistData = await res.text();

      // Apply whitelist filtering if domains are configured
      if (config.whitelist && config.whitelist.length > 0) {
        const lines = blocklistData.split("\n");
        const filteredLines = lines.filter(line => {
          const trimmed = line.trim();
          if (trimmed.startsWith("#") || trimmed === "") return true;

          const parts = trimmed.split(/\s+/);
          if (parts.length >= 2) {
            const domain = parts[1].toLowerCase();
            // If domain is whitelisted, skip this block rule
            if (config.whitelist.some(w => domain === w.domain.toLowerCase() || domain.endsWith("." + w.domain.toLowerCase()))) {
              return false;
            }
          }
          return true;
        });
        blocklistData = filteredLines.join("\n");
      }

      let block = "\n# BEGIN NETBLOCKR\n";
      block += blocklistData.trim();
      block += "\n# END NETBLOCKR\n";
      hostsContent += block;
    }

    fs.writeFileSync(hostsPath, hostsContent.trim() + "\n", "utf-8");

    // Write dynamic log entry to SQLite
    const blockLines = hostsContent.match(/# BEGIN NETBLOCKR[\s\S]*?# END NETBLOCKR/);
    const entryCount = blockLines ? blockLines[0].split("\n").filter(l => l.trim() && !l.startsWith("#")).length : 0;
    db.run("INSERT INTO logs (timestamp, type, message, user) VALUES (?, ?, ?, ?)", [
      new Date().toISOString(),
      "applied",
      !config.enabled
        ? "Protection disabled: NetBlockr entries removed from the hosts file."
        : config.hostsEnabled
          ? `Hosts file updated with ${entryCount.toLocaleString()} blocked domains.`
          : "Hosts blocking deactivated.",
      "System"
    ]);
    db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('lastUpdate', ?)", [new Date().toISOString()]);

    const dns = applyDns(config);
    if (dns.message) addSystemLog("dns", dns.message);

    return { success: true };
  } catch (e: any) {
    return {
      success: false,
      error: e.code === "EACCES" || e.code === "EPERM"
        ? "Permission denied. Please run this action with sudo / administrator privileges."
        : e.message
    };
  }
}

function addSystemLog(type: string, message: string) {
  db.run("INSERT INTO logs (timestamp, type, message, user) VALUES (?, ?, ?, ?)", [new Date().toISOString(), type, message, "System"]);
}

/** The DNS servers a config asks for, or none for the system default. */
export function dnsServersFor(config: Config): string[] {
  if (!config.enabled || config.dnsMode !== "custom" || config.dnsProvider === "system") return [];
  if (config.dnsProvider === "custom") return [config.customDns.primary, config.customDns.secondary].filter(Boolean);
  const provider = (DNS_PROVIDERS as Record<string, { primary: string | null; secondary: string | null }>)[config.dnsProvider];
  return provider ? [provider.primary, provider.secondary].filter((ip): ip is string => !!ip) : [];
}

const RESOLVED_DROPIN = "/etc/systemd/resolved.conf.d/netblockr.conf";
const RESOLV_CONF = "/etc/resolv.conf";
const resolvBackup = () => path.join(configDir, "resolv.conf.backup");

function usesSystemdResolved(): boolean {
  try {
    return fs.realpathSync(RESOLV_CONF).startsWith("/run/systemd/resolve/");
  } catch {
    return false;
  }
}

function restartResolved(): string | null {
  const res = spawnSync("systemctl", ["restart", "systemd-resolved"], { encoding: "utf-8" });
  return res.status === 0 ? null : (res.stderr || "systemctl failed").trim();
}

/**
 * Points the system at the chosen DNS servers, or puts back what was there before.
 * With systemd-resolved, writing /etc/resolv.conf is pointless (it's regenerated), so a
 * resolved drop-in is used instead. Otherwise resolv.conf is replaced and its original kept.
 */
export function applyDns(config: Config): { message?: string } {
  if (os.platform() !== "linux") {
    return dnsServersFor(config).length ? { message: "DNS override is only supported on Linux; the hosts file was still applied." } : {};
  }
  const servers = dnsServersFor(config);
  try {
    if (usesSystemdResolved()) {
      const current = fs.existsSync(RESOLVED_DROPIN) ? fs.readFileSync(RESOLVED_DROPIN, "utf-8") : null;
      if (servers.length === 0) {
        if (current === null) return {};
        fs.unlinkSync(RESOLVED_DROPIN);
        const error = restartResolved();
        return { message: error ? `DNS reset, but restarting systemd-resolved failed: ${error}` : "DNS restored to the system default." };
      }
      // Domains=~. makes these servers the default route for every domain.
      const wanted = `# Managed by NetBlockr\n[Resolve]\nDNS=${servers.join(" ")}\nDomains=~.\n`;
      if (current === wanted) return {};
      fs.mkdirSync(path.dirname(RESOLVED_DROPIN), { recursive: true });
      fs.writeFileSync(RESOLVED_DROPIN, wanted, "utf-8");
      const error = restartResolved();
      return { message: error ? `DNS set, but restarting systemd-resolved failed: ${error}` : `DNS set to ${servers.join(", ")}.` };
    }

    const backup = resolvBackup();
    if (servers.length === 0) {
      if (!fs.existsSync(backup)) return {};
      fs.copyFileSync(backup, RESOLV_CONF);
      fs.unlinkSync(backup);
      return { message: "DNS restored to the system default." };
    }
    const wanted = `# Generated by NetBlockr\n${servers.map(ip => `nameserver ${ip}`).join("\n")}\n`;
    if (fs.readFileSync(RESOLV_CONF, "utf-8") === wanted) return {};
    if (!fs.existsSync(backup)) fs.copyFileSync(RESOLV_CONF, backup);
    fs.writeFileSync(RESOLV_CONF, wanted, "utf-8");
    return { message: `DNS set to ${servers.join(", ")}.` };
  } catch (e: any) {
    return { message: `Could not change DNS: ${e.code === "EACCES" || e.code === "EPERM" ? "permission denied (run with sudo)" : e.message}` };
  }
}

// Strip NetBlockr's managed block from the hosts file without fetching a
// fresh blocklist — used by the "Restore Original Hosts File" action.
export function restoreOriginalHosts(): { success: boolean; error?: string } {
  try {
    if (!fs.existsSync(hostsPath)) {
      return { success: false, error: `Hosts file not found at ${hostsPath}` };
    }

    let hostsContent = fs.readFileSync(hostsPath, "utf-8");
    const regex = /# BEGIN NETBLOCKR[\s\S]*?# END NETBLOCKR/g;
    const hadBlock = regex.test(hostsContent);
    hostsContent = hostsContent.replace(regex, "").trim() + "\n";
    fs.writeFileSync(hostsPath, hostsContent, "utf-8");

    db.run("INSERT INTO logs (timestamp, type, message, user) VALUES (?, ?, ?, ?)", [
      new Date().toISOString(),
      "applied",
      hadBlock ? "Restored original hosts file (NetBlockr entries removed)." : "Hosts file already had no NetBlockr entries.",
      "System"
    ]);

    return { success: true };
  } catch (e: any) {
    return {
      success: false,
      error: e.code === "EACCES" || e.code === "EPERM"
        ? "Permission denied. Please run this action with sudo / administrator privileges."
        : e.message
    };
  }
}

// Registers (or unregisters) NetBlockr to launch on login via a standard
// XDG autostart entry — visible in normal "Startup Applications" tooling,
// same mechanism any ordinary desktop app uses. Linux only for now.
export function setAutostart(enabled: boolean): { success: boolean; error?: string } {
  if (os.platform() !== "linux") {
    return { success: false, error: "Autostart is not yet supported on this platform." };
  }

  try {
    const autostartDir = path.join(os.homedir(), ".config", "autostart");
    const desktopFile = path.join(autostartDir, "netblockr.desktop");

    if (enabled) {
      fs.mkdirSync(autostartDir, { recursive: true });
      // process.execPath alone is just the bun binary with no script — it
      // won't actually launch the app. Reconstruct the real invocation from
      // argv instead (argv[0] = bun, argv[1] = this script's path).
      const exec = `${process.argv[0]} ${process.argv[1]} gui`;
      const contents = `[Desktop Entry]
Type=Application
Name=NetBlockr
Comment=Start NetBlockr on login
Exec=${exec}
Icon=netblockr
Terminal=false
X-GNOME-Autostart-enabled=true
`;
      fs.writeFileSync(desktopFile, contents, "utf-8");
    } else if (fs.existsSync(desktopFile)) {
      fs.unlinkSync(desktopFile);
    }

    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/** Whether a schedule covers [now]. Windows that end before they start run overnight into the next day. */
export function scheduleActiveAt(schedule: Schedule, now: Date): boolean {
  if (!schedule.enabled) return false;
  const start = toMinutes(schedule.startTime);
  const end = toMinutes(schedule.endTime);
  const minute = now.getHours() * 60 + now.getMinutes();
  const today = DAYS[now.getDay()];
  const yesterday = DAYS[(now.getDay() + 6) % 7];
  if (start === end) return false;
  if (start < end) return schedule.days.includes(today) && minute >= start && minute < end;
  return (schedule.days.includes(today) && minute >= start) || (schedule.days.includes(yesterday) && minute < end);
}

type ScheduledSettings = Pick<Config, "hostsEnabled" | "enabledExtensions" | "dnsProvider" | "dnsMode">;

/** The settings with each active schedule's action applied on top, in order. */
export function settingsWithSchedules(base: ScheduledSettings, active: Schedule[]): ScheduledSettings {
  const result: ScheduledSettings = { ...base, enabledExtensions: [...base.enabledExtensions] };
  for (const { action } of active) {
    if (action.type === "profile" && action.profileConfig) {
      result.hostsEnabled = action.profileConfig.hostsEnabled;
      result.enabledExtensions = [...action.profileConfig.extensions];
      result.dnsProvider = action.profileConfig.dnsProvider;
      result.dnsMode = action.profileConfig.dnsMode;
    } else if (action.type === "category" && action.category) {
      result.hostsEnabled = true;
      if (!result.enabledExtensions.includes(action.category)) result.enabledExtensions.push(action.category);
    }
  }
  return result;
}

type ScheduleState = { active: string[]; saved: ScheduledSettings | null };

function loadScheduleState(): ScheduleState {
  const row = db.query("SELECT value FROM settings WHERE key = 'scheduleState'").get() as { value: string } | null;
  try {
    return row ? JSON.parse(row.value) : { active: [], saved: null };
  } catch {
    return { active: [], saved: null };
  }
}

/**
 * Applies schedules for [now]. Before the first schedule starts, the user's own settings are kept
 * aside; when the last one ends they're put back. Only acts when the set of active schedules changes,
 * so it's safe to run every minute and right after startup.
 */
export async function checkSchedules(now = new Date()): Promise<void> {
  const config = loadConfig();
  const active = config.schedulesEnabled ? config.schedules.filter(s => scheduleActiveAt(s, now)) : [];
  const ids = active.map(s => s.id).sort();
  const state = loadScheduleState();
  if (ids.join() === [...state.active].sort().join()) return;

  const own: ScheduledSettings = state.saved ?? {
    hostsEnabled: config.hostsEnabled,
    enabledExtensions: config.enabledExtensions,
    dnsProvider: config.dnsProvider,
    dnsMode: config.dnsMode,
  };
  const next = settingsWithSchedules(own, active);
  const started = active.filter(s => !state.active.includes(s.id)).map(s => s.name);
  const ended = config.schedules.filter(s => state.active.includes(s.id) && !ids.includes(s.id)).map(s => s.name);

  db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('scheduleState', ?)", [
    JSON.stringify({ active: ids, saved: ids.length ? own : null } satisfies ScheduleState),
  ]);
  saveConfig({ ...config, ...next });
  for (const name of started) addSystemLog("schedule", `Scheduled rule "${name}" started.`);
  for (const name of ended) addSystemLog("schedule", `Scheduled rule "${name}" ended.`);
  if (!ids.length) addSystemLog("schedule", "No schedules active: your own settings are back.");

  const result = await applyConfigToSystem(loadConfig());
  if (!result.success) addSystemLog("schedule", `Could not apply schedule: ${result.error}`);
}

/**
 * Starts the schedule loop: once now, then every minute. Only one process may run it (the daemon,
 * or the GUI when no daemon is running) so schedules don't fire twice.
 */
export function startScheduler(): ReturnType<typeof setInterval> {
  const tick = () => checkSchedules().catch((e: any) => console.error("Scheduler error:", e?.message ?? e));
  tick();
  return setInterval(tick, 60 * 1000);
}
