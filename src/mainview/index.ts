import { Electroview } from "electrobun/view";
import type { MainRPC } from "../shared/rpc";

// Set up the type-safe RPC boundary.
// Default maxRequestTime is 1000ms, which is fine for local DB reads
// (getConfig/saveConfig/getLogs) but far too short for applyConfig /
// restoreOriginalHosts — both fetch the blocklist from GitHub over the
// network before writing the hosts file, which can easily take longer.
const rpc = Electroview.defineRPC<MainRPC>({
  maxRequestTime: 30000,
  handlers: {
    requests: {}
  }
});

// Instantiate Electroview to register native webview-to-Bun socket transport
new Electroview({ rpc });

export type WebviewRPC = typeof rpc;

declare global {
  interface Window {
    rpc: WebviewRPC;
  }
}

// Exposed globally so the plain JS modules in resources/js can reach it.
window.rpc = rpc;

rpc.send.log({ text: "Electrobun view wrapper loaded, importing main app modules." });

// Import the main entrypoint of NetBlockr
import "../../resources/js/main.js";
import "./components/app";
