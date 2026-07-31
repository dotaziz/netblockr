# NetBlockr

A lightweight, system-wide hosts and DNS blocker built with **Electrobun** and **Bun**. 

Uses Steven Black's curated blocklists to redirect ads, malware, and unwanted domains to `0.0.0.0` at the system level. Features a type-safe RPC boundary and operates as both a command-line utility (CLI) and a desktop application (GUI).

## Features

- **Hosts File Blocking** — Block domains at the system level using Steven Black's curated hosts.
- **Category Selection** — Choose what to block: ads, malware, adult content, gambling, social media, fake news.
- **DNS Override** — Set custom DNS providers (Cloudflare, Quad9, Google, etc.).
- **Whitelist** — Exclude specific domains from the blocklist.
- **Hybrid Interface** — Open a desktop GUI for dashboard configuration, or run commands purely in the terminal.
- **No Telemetry** — Runs entirely locally with minimal resource usage.

---

## Installation

### From Source

1. **Install Bun**
   Make sure you have [Bun](https://bun.sh) installed.

2. **Clone and Install Dependencies**
   ```bash
   git clone https://github.com/dotaziz/netblockr.git
   cd netblockr
   bun install
   ```

3. **Build the Application**
   ```bash
   bun run build
   ```

---

## CLI Usage

NetBlockr can be controlled directly from your terminal:

*   **View current configurations & Whitelist:**
    ```bash
    bun src/bun/index.ts list
    ```
*   **Add a domain to the whitelist:**
    ```bash
    bun src/bun/index.ts add safe-domain.com
    ```
*   **Remove a domain from the whitelist:**
    ```bash
    bun src/bun/index.ts remove safe-domain.com
    ```
*   **Enable system-wide blocking (Requires sudo / admin privileges):**
    ```bash
    sudo bun src/bun/index.ts start
    ```
*   **Stop system-wide blocking (Requires sudo / admin privileges):**
    ```bash
    sudo bun src/bun/index.ts stop
    ```

---

## GUI Usage

To open the desktop dashboard to manage extensions, categories, whitelists, and DNS settings visually:

```bash
bun start
```

---

## Project Structure

```
netblockr/
├── src/
│   ├── bun/
│   │   └── index.ts        # Main process (Bun CLI routing, hosts & resolv.conf manager)
│   ├── shared/
│   │   └── rpc.ts          # Type-safe IPC definition (Main <-> View)
│   └── mainview/
│       └── index.ts        # View entrypoint (registers RPC and boots client modules)
├── resources/              # Frontend web resources
│   ├── icons/             # Graphical assets & icons
│   ├── js/                # Client state, modules, and dashboard components
│   ├── index.html         # Main dashboard UI structure
│   └── styles.css         # Styling stylesheet
├── package.json            # NPM scripts and dependencies
├── tsconfig.json           # TypeScript compilation config
├── electrobun.config.ts    # Electrobun build configuration
└── README.md
```

## License

MIT License. See LICENSE for details.
