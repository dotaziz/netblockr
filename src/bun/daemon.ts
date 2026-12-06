import path from "path";
import fs from "fs";
import {
  configDir,
  loadConfig,
  saveConfig,
  applyConfigToSystem,
  canWriteHosts,
  startScheduler,
  restoreOriginalHosts,
  setAutostart,
  db,
} from "./db";

// Fixed loopback port. Bound to 127.0.0.1 only — never reachable off-box.
export const DAEMON_PORT = 47820;
const PID_FILE = path.join(configDir, "daemon.pid");

function isProcessAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function readExistingPid(): number | null {
  try {
    const raw = fs.readFileSync(PID_FILE, "utf-8").trim();
    const pid = parseInt(raw, 10);
    return Number.isFinite(pid) ? pid : null;
  } catch {
    return null;
  }
}

type RpcHandler = (params: any) => Promise<any> | any;

const handlers: Record<string, RpcHandler> = {
  getConfig: async () => loadConfig(),
  saveConfig: async (params) => {
    const config = loadConfig();
    const merged = { ...config, ...params };
    saveConfig(merged);
    return { success: true };
  },
  applyConfig: async () => {
    const config = loadConfig();
    return applyConfigToSystem(config);
  },
  checkPermission: async () => ({ writable: canWriteHosts() }),
  getLogs: async () => {
    return db.query("SELECT id, timestamp, type, message, user FROM logs ORDER BY timestamp DESC").all();
  },
  addLog: async (params: { type: string; message: string; user?: string }) => {
    db.run("INSERT INTO logs (timestamp, type, message, user) VALUES (?, ?, ?, ?)", [
      new Date().toISOString(),
      params.type,
      params.message,
      params.user || "User",
    ]);
    return { success: true };
  },
  restoreOriginalHosts: async () => restoreOriginalHosts(),
  setAutostart: async (params: { enabled: boolean }) => setAutostart(params.enabled),
};

/**
 * Runs the NetBlockr daemon in the foreground: a local HTTP RPC server on
 * 127.0.0.1 plus the schedule-checking loop. Intended to be supervised by a
 * system service manager (systemd --user unit on Linux, launchd agent on
 * macOS — see packaging/) so scheduled rules keep firing whether or not the
 * GUI or a CLI command happens to be running. The daemon is a normal,
 * visible background service: it appears in `systemctl status`, Activity
 * Monitor, `ps`, etc., the same way a sync client or print spooler would.
 */
export async function runDaemon(): Promise<void> {
  const existingPid = readExistingPid();
  if (existingPid && isProcessAlive(existingPid)) {
    console.error(`NetBlockr daemon is already running (pid ${existingPid}).`);
    process.exit(1);
  }

  fs.writeFileSync(PID_FILE, String(process.pid), "utf-8");

  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: DAEMON_PORT,
    async fetch(req) {
      const url = new URL(req.url);

      if (url.pathname === "/ping") {
        return Response.json({ ok: true, pid: process.pid });
      }

      if (url.pathname === "/rpc" && req.method === "POST") {
        // Browsers send an Origin header and can post text/plain cross-site without a CORS
        // preflight, so a web page could otherwise switch protection off. Only local tools may call.
        if (req.headers.get("origin") !== null || !req.headers.get("content-type")?.startsWith("application/json")) {
          return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        let body: { method?: string; params?: any };
        try {
          body = await req.json();
        } catch {
          return Response.json({ error: "Invalid JSON body" }, { status: 400 });
        }

        const handler = body.method ? handlers[body.method] : undefined;
        if (!handler) {
          return Response.json({ error: `Unknown method "${body.method}"` }, { status: 404 });
        }

        try {
          const result = await handler(body.params);
          return Response.json({ result });
        } catch (e: any) {
          return Response.json({ error: e?.message || String(e) }, { status: 500 });
        }
      }

      return new Response("Not found", { status: 404 });
    },
  });

  const scheduler = startScheduler();

  const shutdown = () => {
    console.log("NetBlockr daemon shutting down...");
    clearInterval(scheduler);
    server.stop();
    try {
      const pid = readExistingPid();
      if (pid === process.pid) fs.unlinkSync(PID_FILE);
    } catch {
      // best effort cleanup
    }
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  console.log(`NetBlockr daemon listening on http://127.0.0.1:${DAEMON_PORT} (pid ${process.pid})`);
}
