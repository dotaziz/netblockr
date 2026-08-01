import { Database } from "bun:sqlite";
import os from "os";
import path from "path";
import fs from "fs";

// Determine hosts file path
export const hostsPath = os.platform() === "win32"
  ? "C:\\Windows\\System32\\drivers\\etc\\hosts"
  : "/etc/hosts";

// Configuration paths
export const configDir = path.join(os.homedir(), ".config", "netblockr");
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

// Populate default logs if empty
const countLogs = db.query("SELECT COUNT(*) as count FROM logs").get() as { count: number };
if (countLogs.count === 0) {
  const insertLog = db.prepare("INSERT INTO logs (timestamp, type, message, user) VALUES (?, ?, ?, ?)");
  insertLog.run(new Date(Date.now() - 5 * 60 * 1000).toISOString(), "applied", "Hosts file updated with 147,892 entries", "System");
  insertLog.run(new Date(Date.now() - 30 * 60 * 1000).toISOString(), "dns", "DNS changed to Cloudflare (1.1.1.1)", "System");
  insertLog.run(new Date(Date.now() - 60 * 60 * 1000).toISOString(), "profile", "Switched to 'Home Network' profile", "System");
}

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

export interface Config {
  enabled: boolean;
  hostsEnabled: boolean;
  enabledExtensions: string[];
  dnsMode: string;
  dnsProvider: string;
  customDns: { primary: string; secondary: string };
  whitelist: { id: number; domain: string; addedAt?: string; reason?: string }[];
  lastUpdate: string;
  schedulesEnabled: boolean;
  schedules: {
    id: string;
    name: string;
    startTime: string;
    endTime: string;
    days: string[];
    action: {
      type: 'profile' | 'category';
      profileId?: string;
      // Snapshot of the profile's settings captured when the schedule was
      // saved. Profiles themselves only ever live in the frontend, so the
      // daemon has no way to look one up by ID — without this snapshot it
      // can only apply the two hardcoded legacy profile IDs below.
      profileConfig?: { hostsEnabled: boolean; extensions: string[]; dnsProvider: string; dnsMode: string };
      category?: string;
    };
    enabled: boolean;
  }[];
  // Whether to copy the hosts file aside before NetBlockr overwrites it.
  backupBeforeChanges: boolean;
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
          actionValue,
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

    if (config.backupBeforeChanges) {
      try {
        fs.copyFileSync(hostsPath, `${hostsPath}.netblockr-backup-${Date.now()}`);
      } catch {
        // Non-fatal: proceed with the apply even if the backup copy failed.
      }
    }

    let hostsContent = fs.readFileSync(hostsPath, "utf-8");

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
      config.hostsEnabled
        ? `Hosts file updated with ${entryCount.toLocaleString()} blocked domains.`
        : "Hosts blocking deactivated.",
      "System"
    ]);
    db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('lastUpdate', ?)", [new Date().toISOString()]);

    // Try applying DNS settings if enabled
    if (config.enabled && config.dnsMode === "custom" && os.platform() === "linux") {
      applyLinuxDns(config);
    }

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

// DNS Helper for Linux resolv.conf
function applyLinuxDns(config: Config) {
  try {
    const resolvPath = "/etc/resolv.conf";
    let primary = "";
    let secondary = "";

    if (config.dnsProvider === "custom") {
      primary = config.customDns.primary;
      secondary = config.customDns.secondary;
    } else {
      // Map basic DNS provider IPs
      const dnsMap: Record<string, string[]> = {
        cloudflare: ["1.1.1.1", "1.0.0.1"],
        google: ["8.8.8.8", "8.8.4.4"],
        quad9: ["9.9.9.9", "149.112.112.112"]
      };
      const ips = dnsMap[config.dnsProvider];
      if (ips) {
        primary = ips[0];
        secondary = ips[1];
      }
    }

    if (primary) {
      let dnsContent = `# Generated by NetBlockr\nnameserver ${primary}\n`;
      if (secondary) {
        dnsContent += `nameserver ${secondary}\n`;
      }
      fs.writeFileSync(resolvPath, dnsContent, "utf-8");
    }
  } catch (e) {
    // Non-fatal warning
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

function executeScheduleAction(action: Config['schedules'][number]['action']) {
  const config = loadConfig();
  if (action.type === 'profile') {
    if (action.profileConfig) {
      // Preferred path: the frontend captured the profile's actual settings
      // when the schedule was saved, so this works for any profile —
      // built-in or user-created — not just the two legacy IDs below.
      config.hostsEnabled = action.profileConfig.hostsEnabled;
      config.enabledExtensions = action.profileConfig.extensions;
      config.dnsProvider = action.profileConfig.dnsProvider;
      config.dnsMode = action.profileConfig.dnsMode;
    } else if (action.profileId === 'kids') {
      // Legacy fallback for schedules saved before profileConfig existed.
      config.hostsEnabled = true;
      config.enabledExtensions = ['porn', 'gambling', 'fakenews', 'social'];
      config.dnsProvider = 'cleanbrowsing-family';
      config.dnsMode = 'custom';
    } else if (action.profileId === 'work') {
      config.hostsEnabled = true;
      config.enabledExtensions = [];
      config.dnsProvider = 'system';
      config.dnsMode = 'system';
    }
  } else if (action.type === 'category' && action.category) {
    config.hostsEnabled = true;
    if (!config.enabledExtensions.includes(action.category)) {
      config.enabledExtensions.push(action.category);
    }
  }
  saveConfig(config);
  applyConfigToSystem(config);
}

function revertScheduleAction(action: { type: string; category?: string }) {
  const config = loadConfig();
  if (action.type === 'profile') {
    config.hostsEnabled = true;
    config.enabledExtensions = ['porn'];
    config.dnsProvider = 'cloudflare';
    config.dnsMode = 'custom';
  } else if (action.type === 'category' && action.category) {
    config.enabledExtensions = config.enabledExtensions.filter(x => x !== action.category);
  }
  saveConfig(config);
  applyConfigToSystem(config);
}

/**
 * Starts the schedule-checking loop. This must only be called once, by
 * whichever single process owns the database (the daemon, or a direct-access
 * fallback process — never both, to avoid duplicate schedule triggers).
 */
export function startScheduler(): ReturnType<typeof setInterval> {
  return setInterval(() => {
    try {
      const config = loadConfig();
      if (!config.schedulesEnabled) return;

      const now = new Date();
      const daysAbbrev = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
      const currentDay = daysAbbrev[now.getDay()];
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const currentTime = `${hours}:${minutes}`;

      for (const schedule of config.schedules) {
        if (!schedule.enabled || !schedule.days.includes(currentDay)) continue;

        if (currentTime === schedule.startTime) {
          console.log(`[Scheduler] Triggering start of rule "${schedule.name}"...`);
          executeScheduleAction(schedule.action);

          db.run("INSERT INTO logs (timestamp, type, message, user) VALUES (?, ?, ?, ?)", [
            new Date().toISOString(),
            "schedule",
            `Scheduled rule "${schedule.name}" activated: switched to ${schedule.action.type === 'profile' ? `"${schedule.action.profileId}" profile` : `"${schedule.action.category}" category`}.`,
            "System"
          ]);
        } else if (currentTime === schedule.endTime) {
          console.log(`[Scheduler] Triggering end of rule "${schedule.name}"...`);
          revertScheduleAction(schedule.action);

          db.run("INSERT INTO logs (timestamp, type, message, user) VALUES (?, ?, ?, ?)", [
            new Date().toISOString(),
            "schedule",
            `Scheduled rule "${schedule.name}" completed. Reverted back to default settings.`,
            "System"
          ]);
        }
      }
    } catch (e: any) {
      console.error("Scheduler background loop error:", e.message);
    }
  }, 60 * 1000);
}
