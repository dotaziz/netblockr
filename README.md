# NetBlockr

A lightweight, cross-platform desktop application for managing system-wide host and DNS blocking. Uses Steven Black's curated blocklists to block ads, malware, and unwanted domains with no browser extensions, no telemetry, and minimal resource usage.

## Features

- **Hosts File Blocking** — Block domains at the system level using Steven Black's unified hosts
- **DNS Override** — Configure custom DNS providers (Cloudflare, Quad9, Google, etc.)
- **Category Selection** — Choose what to block: ads, malware, adult content, gambling, social media, fake news
- **Profile Management** — Create and switch between different blocking configurations
- **Scheduled Blocking** — Time-based rules for automatic profile switching
- **Whitelist** — Allow specific domains that would otherwise be blocked
- **Password Protection** — Prevent unauthorized changes to settings
- **Cross-Platform** — Works on Windows, macOS, and Linux

## Target Users

- Technical users (developers, sysadmins)
- School administrators managing lab computers
- Parents setting up family devices
- Anyone wanting system-level network control without complexity

## Installation

### From Releases

Download the latest release for your platform:

- **Windows**: `netblockr-Windows64_Installer.exe`
- **macOS**: `NetBlockr.dmg`
- **Linux**: `netblockr.deb` or `netblockr.AppImage`

### From Source

1. **Install Neutralino CLI**
   ```bash
   npm install -g @neutralinojs/neu
   ```

2. **Clone and Setup**
   ```bash
   git clone https://github.com/dotaziz/netblockr.git
   cd netblockr
   neu update
   ```

3. **Run in Development**
   ```bash
   neu run
   ```

4. **Build for Distribution**
   ```bash
   neu build --release
   ```

## Project Structure

```
netblockr/
├── .github/workflows/        # GitHub Actions CI/CD workflows
├── build automation/         # Build scripts and automation
│   ├── template.iss         # Windows installer script (Inno Setup)
│   ├── build-*.sh           # Platform build scripts
│   └── GITHUB_ACTIONS_SETUP.md
├── _app_scaffolds/          # Platform-specific packaging
│   ├── linux/              # Linux .desktop and install scripts
│   ├── mac/                # macOS app bundle and packaging
│   └── win/                # Windows-specific files
├── resources/              # App resources
│   ├── icons/             # App icons
│   ├── js/                # JavaScript files
│   ├── index.html         # Main UI
│   └── styles.css         # Styles
├── neutralino.config.json  # Neutralino configuration
└── README.md
```

## How It Works

### Hosts Blocking

NetBlockr modifies the system hosts file (`/etc/hosts` on Linux/macOS, `C:\Windows\System32\drivers\etc\hosts` on Windows) to redirect blocked domains to `0.0.0.0`. This approach:

- Works for all applications, not just browsers
- Requires no browser extensions
- Uses minimal system resources
- Is transparent and easily reversible

### DNS Override

NetBlockr can override your system's DNS resolver to use privacy-focused or filtering DNS providers:

| Provider | Primary | Secondary | Features |
|----------|---------|-----------|----------|
| Cloudflare | 1.1.1.1 | 1.0.0.1 | Fast, privacy-focused |
| Cloudflare Family | 1.1.1.3 | 1.0.0.3 | Blocks malware + adult |
| Quad9 | 9.9.9.9 | 149.112.112.112 | Threat blocking |
| CleanBrowsing Security | 185.228.168.9 | 185.228.169.9 | Phishing/malware blocking |
| CleanBrowsing Family | 185.228.168.168 | 185.228.169.168 | Adult + proxy blocking |
| Google | 8.8.8.8 | 8.8.4.4 | General purpose |
| OpenDNS | 208.67.222.222 | 208.67.220.220 | Configurable filtering |

### Blocklist Source

Blocklists are sourced from [Steven Black's unified hosts](https://github.com/StevenBlack/hosts), which aggregates and curates entries from multiple reputable sources. The lists are regularly updated and maintained.

## Configuration

### Neutralino Config

The main configuration is in `neutralino.config.json`:

- Window size and properties
- Build targets and architectures
- API permissions
- Application metadata

### Build Automation

Platform-specific build scripts are in `build automation/`:

- `build-linux.sh` — Linux .deb and AppImage
- `build-mac.sh` — macOS .app and .dmg
- `template.iss` — Windows Inno Setup installer

## GitHub Actions

Automated builds are configured via GitHub Actions:

- Triggered on push to main branch
- Builds for all platforms simultaneously
- Creates releases with built binaries
- Supports code signing

See `build automation/GITHUB_ACTIONS_SETUP.md` for configuration details.

## Requirements

- **Administrator/Root Access** — Required to modify hosts file and DNS settings
- **Neutralino.js** — Cross-platform desktop framework
- **Node.js** — For build tools only (not required at runtime)

## Privacy

- No data leaves your device
- No telemetry or analytics
- No accounts required
- All blocking happens locally

## License

MIT License. See LICENSE for details.

## Credits

- [Steven Black's hosts](https://github.com/StevenBlack/hosts) — Curated blocklists
- [Neutralino.js](https://neutralino.js.org/) — Desktop framework
- [dotaziz](https://github.com/dotaziz) — Author

## Support

- [Issues](https://github.com/dotaziz/netblockr/issues) — Bug reports and feature requests
- [Discussions](https://github.com/dotaziz/netblockr/discussions) — Questions and community

---

NetBlockr — System-wide hosts and DNS blocking
