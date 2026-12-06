import type { RPCSchema } from "electrobun/bun";

export type ProfileConfig = { hostsEnabled: boolean; extensions: string[]; dnsProvider: string; dnsMode: string };

export type Schedule = {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  days: string[];
  action: {
    type: "profile" | "category";
    profileId?: string;
    // Snapshot of the profile's settings when the schedule was saved: profiles only live in the
    // frontend, so the daemon can't look one up by ID.
    profileConfig?: ProfileConfig;
    category?: string;
  };
  enabled: boolean;
};

export type WhitelistEntry = { id: number; domain: string; addedAt?: string; reason?: string };

export interface Config {
  enabled: boolean;
  hostsEnabled: boolean;
  enabledExtensions: string[];
  dnsMode: string;
  dnsProvider: string;
  customDns: { primary: string; secondary: string };
  whitelist: WhitelistEntry[];
  lastUpdate: string;
  schedulesEnabled: boolean;
  schedules: Schedule[];
  // Whether to copy the hosts file aside before NetBlockr overwrites it.
  backupBeforeChanges: boolean;
}

export type LogEntry = { id: number; timestamp: string; type: string; message: string; user: string };

export type Result = { success: boolean; error?: string };

/** Requests the webview makes of the Bun process, and the messages Bun receives. */
export type MainRPC = {
  bun: RPCSchema<{
    requests: {
      getConfig: { params: void; response: Config };
      saveConfig: { params: Partial<Config>; response: Result };
      applyConfig: { params: void; response: Result };
      checkPermission: { params: void; response: { writable: boolean } };
      getSystemInfo: { params: void; response: { name: string; platform: string; bunVersion: string; ebVersion: string } };
      getLogs: { params: void; response: LogEntry[] };
      addLog: { params: { type: string; message: string; user?: string }; response: Result };
      restoreOriginalHosts: { params: void; response: Result };
      setAutostart: { params: { enabled: boolean }; response: Result };
    };
    messages: {
      log: { text: string };
    };
  }>;
  webview: RPCSchema<{ requests: {}; messages: {} }>;
};
