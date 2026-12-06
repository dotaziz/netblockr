<p align="center"><img src="resources/icons/logo.svg" width="96" alt="NetBlockr logo"></p>

# NetBlockr

System-wide blocking of ads, malware, adult content, gambling and social media for your computer, using the [StevenBlack hosts](https://github.com/StevenBlack/hosts) lists. Simple, local, no telemetry.

> **On a phone?** [NetBlockr for Android](https://github.com/dotaziz/netblockr-android) blocks the same lists across every app on Android.

## Features

- **StevenBlack lists.** Ads and malware are always blocked; add fake news, gambling, adult content and social media.
- **Whitelist.** Domains that should never be blocked, with their subdomains.
- **DNS providers.** Cloudflare, Cloudflare Family, Google, Quad9, OpenDNS, OpenDNS FamilyShield, CleanBrowsing Family, AdGuard, or your own servers. Switching back to the system default puts your previous DNS back.
- **Profiles.** Home, Kids, Work and Guest, or your own, each a set of lists and a DNS provider.
- **Schedules.** Switch to a profile or add a category at set times on chosen days, including overnight windows. When a schedule ends, your own settings come back.
- **Activity log.** Every change NetBlockr makes, and why.
- **App and CLI.** Manage it from a desktop window or the terminal.
- **Background service.** Keeps schedules running with the app closed.

## Platforms

| | Hosts blocking | DNS override | Background service |
|---|---|---|---|
| Linux | Yes | Yes (systemd-resolved or `/etc/resolv.conf`) | systemd unit |
| macOS | Yes | Not yet | launchd plist |
| Windows | Untested | Not yet | Not yet |

## Install

From source. You need [Bun](https://bun.sh).

```sh
git clone https://github.com/dotaziz/netblockr.git
cd netblockr
bun install
bun run build
```

Open the app with `bun start`.

## Command line

Changing the hosts file and DNS needs root, so `start`, `stop`, `add` and `remove` are run with `sudo`.

```sh
bun src/bun/index.ts list              # current setup and whitelist
bun src/bun/index.ts status            # is protection on, is the service running
sudo bun src/bun/index.ts start        # turn blocking on
sudo bun src/bun/index.ts stop         # turn blocking off and restore the original hosts file
sudo bun src/bun/index.ts add example.com      # whitelist a domain
sudo bun src/bun/index.ts remove example.com   # take it off the whitelist
```

Without the background service, `sudo` commands use root's settings (`/root/.config/netblockr`), separate from the app's. Install the service so the app and the CLI share one setup.

## Background service

The service runs `netblockr daemon` as root: it owns the settings, writes the hosts file and DNS, and runs schedules every minute, even with the app closed. The app and CLI talk to it on `127.0.0.1:47820`, which refuses requests from web browsers.

Setup for systemd (Linux) and launchd (macOS) is in [packaging/README.md](packaging/README.md). Without the service, the app runs schedules itself while its window is open.

## How it works

- **Hosts file.** NetBlockr downloads the StevenBlack list for your chosen categories and adds it to `/etc/hosts` between `# BEGIN NETBLOCKR` and `# END NETBLOCKR`, leaving the rest of the file alone. Blocked names point to `0.0.0.0`. Before its first change it saves the original as `/etc/hosts.netblockr-backup`. Stopping, or **Restore original hosts file** in Settings, removes the block.
- **DNS.** With systemd-resolved (most current Linux desktops), NetBlockr writes `/etc/systemd/resolved.conf.d/netblockr.conf` and restarts the resolver; networks that hand out their own DNS may still be asked alongside it. Otherwise it replaces `/etc/resolv.conf` and keeps the original in its config folder. Both are undone when you go back to the system default or stop protection.
- **Settings and log** are kept in SQLite at `~/.config/netblockr/netblockr.db`.

## Development

```sh
bun run dev         # app with live reload
bun test            # backend tests, using a temporary hosts file and settings
bun run typecheck
```

`NETBLOCKR_HOSTS_PATH` and `NETBLOCKR_CONFIG_DIR` point NetBlockr at other files, so you can try it without touching your system.

```
src/
  bun/          index.ts (CLI and app window), db.ts (settings, hosts, DNS, schedules), daemon.ts (background service)
  mainview/     the app's interface, as Lit components
  shared/       rpc.ts: types shared by the backend and the interface
resources/      HTML, styles, icons and the interface's data and state modules
packaging/      service files for systemd and launchd
tests/          backend tests
```

## Credits

Blocklists by [StevenBlack/hosts](https://github.com/StevenBlack/hosts) (MIT).

## License

[MIT](LICENSE)
