import { DAEMON_PORT } from "./daemon";

const BASE_URL = `http://127.0.0.1:${DAEMON_PORT}`;

/**
 * Whether a NetBlockr daemon is currently reachable on the loopback port.
 */
export async function isDaemonRunning(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/ping`, { signal: AbortSignal.timeout(500) });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Calls a method on the running daemon. Throws if the daemon is not
 * reachable or the call fails — callers should check isDaemonRunning()
 * first, or catch and fall back to direct db.ts access.
 */
export async function callDaemon<T = any>(method: string, params?: any): Promise<T> {
  const res = await fetch(`${BASE_URL}/rpc`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ method, params }),
    signal: AbortSignal.timeout(15000),
  });

  const body = await res.json();
  if (!res.ok || body.error) {
    throw new Error(body.error || `Daemon call to "${method}" failed (${res.status})`);
  }
  return body.result as T;
}
