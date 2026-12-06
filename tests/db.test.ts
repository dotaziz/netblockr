import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import fs from "fs";
import os from "os";
import path from "path";
import type { Schedule } from "../src/shared/rpc";

// Point NetBlockr at throwaway files before db.ts loads, so the real hosts file and config are never touched.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "netblockr-test-"));
process.env.NETBLOCKR_CONFIG_DIR = dir;
process.env.NETBLOCKR_HOSTS_PATH = path.join(dir, "hosts");
const db = await import("../src/bun/db");

const ORIGINAL_HOSTS = "127.0.0.1 localhost\n";
const BLOCKLIST = "# StevenBlack\n0.0.0.0 ads.example.com\n0.0.0.0 tracker.example.net\n0.0.0.0 cdn.safe.org\n";
const realFetch = globalThis.fetch;
const fetched: string[] = [];

beforeAll(() => {
  globalThis.fetch = (async (url: string) => {
    fetched.push(String(url));
    return new Response(BLOCKLIST);
  }) as unknown as typeof fetch;
});

afterAll(() => {
  globalThis.fetch = realFetch;
  fs.rmSync(dir, { recursive: true, force: true });
});

beforeEach(() => {
  fs.writeFileSync(db.hostsPath, ORIGINAL_HOSTS);
  fetched.length = 0;
  db.db.run("DELETE FROM settings WHERE key = 'scheduleState'");
  db.saveConfig({ ...db.loadConfig(), enabled: true, hostsEnabled: true, enabledExtensions: [], dnsMode: "system", dnsProvider: "system", whitelist: [], schedules: [], schedulesEnabled: false, backupBeforeChanges: false });
});

const schedule = (over: Partial<Schedule>): Schedule => ({
  id: "s1", name: "Evening", startTime: "19:00", endTime: "20:00", days: ["mon"],
  action: { type: "category", category: "gambling" }, enabled: true, ...over,
});

// 2026-12-07 is a Monday.
const at = (day: number, hhmm: string) => new Date(`2026-12-${String(day).padStart(2, "0")}T${hhmm}:00`);

describe("hosts file", () => {
  test("adds the blocklist in a marked block and keeps the original entries", async () => {
    expect((await db.applyConfigToSystem(db.loadConfig())).success).toBe(true);
    const hosts = fs.readFileSync(db.hostsPath, "utf-8");
    expect(hosts.startsWith("127.0.0.1 localhost")).toBe(true);
    expect(hosts).toContain("# BEGIN NETBLOCKR");
    expect(hosts).toContain("0.0.0.0 ads.example.com");
    expect(fetched[0]).toBe("https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts");
  });

  test("uses the combined list for the chosen categories", async () => {
    await db.applyConfigToSystem({ ...db.loadConfig(), enabledExtensions: ["porn", "gambling"] });
    expect(fetched[0]).toBe("https://raw.githubusercontent.com/StevenBlack/hosts/master/alternates/gambling-porn/hosts");
  });

  test("leaves whitelisted domains and their subdomains out", async () => {
    await db.applyConfigToSystem({ ...db.loadConfig(), whitelist: [{ id: 1, domain: "safe.org" }] });
    const hosts = fs.readFileSync(db.hostsPath, "utf-8");
    expect(hosts).not.toContain("cdn.safe.org");
    expect(hosts).toContain("ads.example.com");
  });

  test("applying twice doesn't duplicate the block", async () => {
    await db.applyConfigToSystem(db.loadConfig());
    await db.applyConfigToSystem(db.loadConfig());
    expect(fs.readFileSync(db.hostsPath, "utf-8").match(/# BEGIN NETBLOCKR/g)).toHaveLength(1);
  });

  test("disabling removes the block and restores the original file", async () => {
    await db.applyConfigToSystem(db.loadConfig());
    await db.applyConfigToSystem({ ...db.loadConfig(), enabled: false });
    expect(fs.readFileSync(db.hostsPath, "utf-8")).toBe(ORIGINAL_HOSTS);
    await db.applyConfigToSystem(db.loadConfig());
    expect(db.restoreOriginalHosts().success).toBe(true);
    expect(fs.readFileSync(db.hostsPath, "utf-8")).toBe(ORIGINAL_HOSTS);
  });
});

test("keeps a single backup of the original hosts file", async () => {
  const config = { ...db.loadConfig(), backupBeforeChanges: true };
  await db.applyConfigToSystem(config);
  await db.applyConfigToSystem(config);
  const backups = fs.readdirSync(path.dirname(db.hostsPath)).filter(f => f.startsWith("hosts.netblockr-backup"));
  expect(backups).toEqual(["hosts.netblockr-backup"]);
  expect(fs.readFileSync(`${db.hostsPath}.netblockr-backup`, "utf-8")).toBe(ORIGINAL_HOSTS);
});

describe("DNS", () => {
  const base = () => ({ ...db.loadConfig(), dnsMode: "custom" });
  test("maps every provider to its servers", () => {
    expect(db.dnsServersFor({ ...base(), dnsProvider: "cleanbrowsing-family" })).toEqual(["185.228.168.168", "185.228.169.168"]);
    expect(db.dnsServersFor({ ...base(), dnsProvider: "adguard" })).toEqual(["94.140.14.14", "94.140.15.15"]);
    expect(db.dnsServersFor({ ...base(), dnsProvider: "custom", customDns: { primary: "10.0.0.1", secondary: "" } })).toEqual(["10.0.0.1"]);
  });
  test("uses the system DNS when disabled or in system mode", () => {
    expect(db.dnsServersFor({ ...base(), dnsProvider: "quad9", enabled: false })).toEqual([]);
    expect(db.dnsServersFor({ ...base(), dnsMode: "system", dnsProvider: "quad9" })).toEqual([]);
  });
});

describe("schedules", () => {
  test("same-day windows", () => {
    const s = schedule({});
    expect(db.scheduleActiveAt(s, at(7, "19:00"))).toBe(true);
    expect(db.scheduleActiveAt(s, at(7, "19:59"))).toBe(true);
    expect(db.scheduleActiveAt(s, at(7, "20:00"))).toBe(false);
    expect(db.scheduleActiveAt(s, at(8, "19:30"))).toBe(false);
    expect(db.scheduleActiveAt({ ...s, enabled: false }, at(7, "19:30"))).toBe(false);
  });

  test("overnight windows run into the next day", () => {
    const s = schedule({ startTime: "22:00", endTime: "06:00" });
    expect(db.scheduleActiveAt(s, at(7, "23:00"))).toBe(true);
    expect(db.scheduleActiveAt(s, at(8, "05:59"))).toBe(true);
    expect(db.scheduleActiveAt(s, at(8, "06:00"))).toBe(false);
    expect(db.scheduleActiveAt(s, at(8, "23:00"))).toBe(false);
  });

  test("applies while active and puts the user's own settings back after", async () => {
    db.saveConfig({ ...db.loadConfig(), enabledExtensions: ["porn"], schedulesEnabled: true, schedules: [schedule({})] });

    await db.checkSchedules(at(7, "19:05"));
    expect(db.loadConfig().enabledExtensions.sort()).toEqual(["gambling", "porn"]);

    await db.checkSchedules(at(7, "20:01"));
    expect(db.loadConfig().enabledExtensions).toEqual(["porn"]);
  });

  test("a profile schedule switches the whole setup", async () => {
    const profile = { hostsEnabled: true, extensions: ["fakenews", "gambling", "porn"], dnsProvider: "cleanbrowsing-family", dnsMode: "custom" };
    const own = db.settingsWithSchedules({ hostsEnabled: true, enabledExtensions: [], dnsProvider: "system", dnsMode: "system" }, [
      schedule({ action: { type: "profile", profileId: "kids", profileConfig: profile } }),
    ]);
    expect(own).toEqual({ hostsEnabled: true, enabledExtensions: profile.extensions, dnsProvider: "cleanbrowsing-family", dnsMode: "custom" });
  });

  test("does nothing while the active set is unchanged", async () => {
    db.saveConfig({ ...db.loadConfig(), schedulesEnabled: true, schedules: [schedule({})] });
    await db.checkSchedules(at(7, "19:05"));
    fetched.length = 0;
    await db.checkSchedules(at(7, "19:06"));
    expect(fetched).toHaveLength(0);
  });
});

test("doesn't invent log entries on a fresh database", () => {
  const fresh = db.db.query("SELECT message FROM logs").all() as { message: string }[];
  expect(fresh.some(l => l.message.includes("147,892"))).toBe(false);
});
