import type { MainRPC } from "../shared/rpc";
import os from "os";
import {
  loadConfig,
  saveConfig,
  applyConfigToSystem,
  canWriteHosts,
  startScheduler,
  restoreOriginalHosts,
  setAutostart,
  db,
  type Config,
} from "./db";
import { isDaemonRunning, callDaemon } from "./daemonClient";
import { runDaemon } from "./daemon";

/**
 * Backend access: prefer the running daemon (single source of truth for the
 * DB and hosts file) when one is reachable; otherwise fall back to touching
 * the database directly in this process. This keeps the CLI and GUI usable
 * standalone (no daemon installed) while getting daemon-backed consistency
 * once the systemd/launchd service (see packaging/) is running.
 */
async function makeBackend() {
  const useDaemon = await isDaemonRunning();
  return {
    useDaemon,
    getConfig: (): Promise<Config> =>
      useDaemon ? callDaemon<Config>("getConfig") : Promise.resolve(loadConfig()),
    saveConfig: (config: Config): Promise<{ success: boolean }> =>
      useDaemon ? callDaemon("saveConfig", config) : (saveConfig(config), Promise.resolve({ success: true })),
    applyConfig: (): Promise<{ success: boolean; error?: string }> =>
      useDaemon ? callDaemon("applyConfig") : loadConfigAndApply(),
    getLogs: () =>
      useDaemon
        ? callDaemon("getLogs")
        : Promise.resolve(db.query("SELECT id, timestamp, type, message, user FROM logs ORDER BY timestamp DESC").all()),
    addLog: (params: { type: string; message: string; user?: string }) =>
      useDaemon
        ? callDaemon("addLog", params)
        : (db.run("INSERT INTO logs (timestamp, type, message, user) VALUES (?, ?, ?, ?)", [
            new Date().toISOString(), params.type, params.message, params.user || "User",
          ]), Promise.resolve({ success: true })),
    restoreOriginalHosts: (): Promise<{ success: boolean; error?: string }> =>
      useDaemon ? callDaemon("restoreOriginalHosts") : Promise.resolve(restoreOriginalHosts()),
    // Autostart registration is per-user filesystem state, not part of the
    // shared hosts-file/DB story the daemon exists to serialize — always
    // handled directly in this process regardless of daemon presence.
    setAutostart: (enabled: boolean): Promise<{ success: boolean; error?: string }> =>
      Promise.resolve(setAutostart(enabled)),
  };
}

function loadConfigAndApply() {
  return applyConfigToSystem(loadConfig());
}

// CLI Routing
const args = Bun.argv.slice(2);
const command = args[0] || "gui"; // Default to GUI if run without arguments

if (command === "daemon") {
  runDaemon();
} else if (command !== "gui") {
  // electrobun/bun starts its own internal server/update-check on import,
  // which keeps the event loop alive indefinitely. CLI commands are meant
  // to be one-shot, so exit explicitly once the command's work is done
  // rather than waiting for the loop to drain naturally.
  handleCli(command, args.slice(1))
    .then(() => process.exit(0))
    .catch(e => {
      console.error("Error:", e.message || e);
      process.exit(1);
    });
} else {
  startGui();
}

async function handleCli(cmd: string, cmdArgs: string[]) {
  if (cmd === "help" || cmd === undefined) {
    printHelp();
    return;
  }

  const backend = await makeBackend();
  const config = await backend.getConfig();

  switch (cmd) {
    case "status": {
      console.log(`Daemon: ${backend.useDaemon ? "RUNNING (managing hosts file + schedules)" : "NOT RUNNING (using direct access — install the service in packaging/ for reliable background scheduling)"}`);
      console.log(`Global Protection: ${config.enabled ? "ENABLED" : "DISABLED"}`);
      console.log(`Scheduled Rules: ${config.schedulesEnabled ? "ENABLED" : "DISABLED"}`);
      break;
    }

    case "list":
      console.log(`Global Protection: ${config.enabled ? "ENABLED" : "DISABLED"}`);
      console.log(`Hosts Blocking: ${config.hostsEnabled ? "ENABLED" : "DISABLED"}`);
      console.log(`Active Extensions: ${config.enabledExtensions.join(", ") || "(None)"}`);
      console.log(`DNS Override Mode: ${config.dnsMode === "custom" ? `CUSTOM (${config.dnsProvider})` : "SYSTEM DEFAULT"}`);
      console.log("\nWhitelist:");
      if (!config.whitelist || config.whitelist.length === 0) {
        console.log("  (None)");
      } else {
        config.whitelist.forEach(w => console.log(`  - ${w.domain}`));
      }
      break;

    case "add": {
      const domainToAdd = cmdArgs[0];
      if (!domainToAdd) {
        console.error("Error: Please specify a domain to whitelist (e.g., netblockr add my-safe-site.com)");
        process.exit(1);
      }
      const whitelist = config.whitelist || [];
      if (whitelist.some(w => w.domain === domainToAdd)) {
        console.log(`Domain "${domainToAdd}" is already whitelisted.`);
        break;
      }
      whitelist.push({ id: Date.now(), domain: domainToAdd, addedAt: new Date().toISOString(), reason: "Added via CLI" });
      config.whitelist = whitelist;
      await backend.saveConfig(config);
      console.log(`Added "${domainToAdd}" to whitelist.`);
      const applyRes = await backend.applyConfig();
      if (applyRes.success) console.log("Changes applied successfully!");
      else console.error(`Warning: Could not apply changes: ${applyRes.error}`);
      break;
    }

    case "remove": {
      const domainToRemove = cmdArgs[0];
      if (!domainToRemove) {
        console.error("Error: Please specify a domain to remove from whitelist (e.g., netblockr remove my-safe-site.com)");
        process.exit(1);
      }
      const whitelist = config.whitelist || [];
      if (!whitelist.some(w => w.domain === domainToRemove)) {
        console.log(`Domain "${domainToRemove}" is not in the whitelist.`);
        break;
      }
      config.whitelist = whitelist.filter(w => w.domain !== domainToRemove);
      await backend.saveConfig(config);
      console.log(`Removed "${domainToRemove}" from whitelist.`);
      const applyRes = await backend.applyConfig();
      if (applyRes.success) console.log("Changes applied successfully!");
      else console.error(`Warning: Could not apply changes: ${applyRes.error}`);
      break;
    }

    case "start": {
      config.enabled = true;
      await backend.saveConfig(config);
      console.log("Starting system-wide network blocking...");
      const res = await backend.applyConfig();
      if (res.success) {
        console.log("NetBlockr is now ACTIVE.");
      } else {
        console.error(`Error: ${res.error}`);
        process.exit(1);
      }
      break;
    }

    case "stop": {
      config.enabled = false;
      await backend.saveConfig(config);
      console.log("Stopping system-wide network blocking...");
      const res = await backend.applyConfig();
      if (res.success) {
        console.log("NetBlockr is now INACTIVE. Protection disabled.");
      } else {
        console.error(`Error: ${res.error}`);
        process.exit(1);
      }
      break;
    }

    default:
      printHelp();
      process.exit(command === "help" ? 0 : 1);
  }
}

function printHelp() {
  console.log(`NetBlockr - System-Wide Hosts and DNS Blocker

Usage:
  netblockr <command> [options]

Commands:
  list                  List current blocking configuration & whitelist
  status                Show whether the background daemon is running
  add <domain>          Add a domain to the whitelist
  remove <domain>       Remove a domain from the whitelist
  start                 Enable system-wide blocking (requires root/sudo)
  stop                  Disable system-wide blocking (requires root/sudo)
  gui                   Open the NetBlockr dashboard interface (default)
  daemon                Run the background service in the foreground
                         (managed by systemd/launchd — see packaging/)
  help                  Show this help menu
`);
}

async function startGui() {
  // Imported lazily: this module registers its own process-level signal
  // handlers and starts an internal server as a side effect of import, which
  // would otherwise fire for CLI/daemon commands that never touch the GUI.
  const { BrowserWindow, BrowserView } = await import("electrobun/bun");

  // The rpc instance must be built *before* the window/view is constructed
  // and passed in via the `rpc` constructor option. BrowserView's own
  // constructor does `this.rpc = options.rpc` — if none is passed, its
  // internal createStreams() auto-creates a connected RPC instance with
  // EMPTY handlers and wires that to the real transport instead. Calling
  // BrowserView.defineRPC({ view, handlers }) *after* the window exists (the
  // previous shape here) doesn't attach anything to that view at all — `view`
  // isn't a real field of that config — it just builds an orphaned, never-
  // connected RPC pair while the actual mainView quietly keeps its
  // empty-handler default. That's why every RPC call was failing with
  // "no handler", for every method, the whole time.
  const rpc = BrowserView.defineRPC<MainRPC>({
    // Matches the webview side (src/mainview/index.ts) — applyConfig and
    // restoreOriginalHosts fetch the blocklist over the network before
    // writing, which routinely exceeds the 1000ms default.
    maxRequestTime: 30000,
    handlers: {
      requests: {
        getConfig: async () => {
          const backend = await makeBackend();
          return backend.getConfig();
        },
        saveConfig: async (configData) => {
          const backend = await makeBackend();
          const config = await backend.getConfig();
          const merged = { ...config, ...configData };
          return backend.saveConfig(merged);
        },
        applyConfig: async () => {
          const backend = await makeBackend();
          return backend.applyConfig();
        },
        checkPermission: async () => {
          return { writable: canWriteHosts() };
        },
        getSystemInfo: async () => {
          return {
            name: "NetBlockr",
            platform: os.platform(),
            bunVersion: Bun.version,
            ebVersion: "1.18.1"
          };
        },
        getLogs: async () => {
          const backend = await makeBackend();
          return backend.getLogs();
        },
        addLog: async (params) => {
          const backend = await makeBackend();
          return backend.addLog(params);
        },
        restoreOriginalHosts: async () => {
          const backend = await makeBackend();
          return backend.restoreOriginalHosts();
        },
        setAutostart: async (params) => {
          const backend = await makeBackend();
          return backend.setAutostart(params.enabled);
        }
      },
      messages: {
        log: (params) => {
          console.log("[Webview Log]:", params.text);
        }
      }
    }
  });

  // Now create the window, handing it the already-built rpc instance.
  new BrowserWindow({
    title: "NetBlockr",
    url: "views://mainview/index.html",
    frame: {
      width: 900,
      height: 750,
      x: 100,
      y: 100,
    },
    rpc,
  });

  console.log("NetBlockr GUI started!");

  // If no daemon is managing schedules in the background, run the scheduler
  // locally for as long as this GUI window is open — same as before, so
  // schedules still work for anyone who hasn't installed the service unit.
  isDaemonRunning().then(running => {
    if (!running) {
      console.log("No background daemon detected — running the schedule checker locally while the GUI is open. Install the service in packaging/ for schedules to keep working when the GUI is closed.");
      startScheduler();
    }
  });
}
