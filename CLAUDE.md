# NetBlockr (Electrobun) Project Rules & Guidelines

This document outlines the commands, conventions, boundaries, and architectural patterns for NetBlockr, migrated to **Electrobun** (from Neutralinojs) and modularized with **Lit**.

## Tech Stack
- **Runtime & Package Manager**: [Bun](https://bun.sh)
- **Frontend / View**: Lit (Web Components), HTML5, Vanilla JavaScript, CSS variables (located in `resources/`)
- **Main/Bun Process**: TypeScript 5, Electrobun framework (`electrobun/bun`)
- **View Bridge**: Electrobun view wrapper (`electrobun/view`) in `src/mainview/index.ts`
- **RPC Communication**: Custom schema defined in [`rpc.ts`](file:///home/aziz/dev/opensource/netblockr/src/shared/rpc.ts)

## Commands
- **Build the Application**: `bun run build` (or `bunx electrobun build`)
- **Run Developer Server (Dev Mode)**: `bun run dev` (runs developer build and watches for view changes)
- **Start the Application**: `bun run start`
- **System-Wide Clean & Dependency Install**: `bun install`

## Architectural Conventions & Patterns
- **Lit Web Components**: All frontend UI views are modularized into Lit component classes under [`src/mainview/components/`](file:///home/aziz/dev/opensource/netblockr/src/mainview/components/).
- **Light DOM Rendering**: Lit elements must render to the Light DOM (`createRenderRoot() { return this; }`) so that global styles in `resources/styles.css` apply correctly.
- **State Store**: The central state store is imported from `resources/js/main.js`. Components subscribe to store changes using the `subscribeKey('keyName')` method on `BaseComponent`.
- **RPC Layer**: Always maintain type-safe communications between views and main Bun processes by defining and extending methods in [`rpc.ts`](file:///home/aziz/dev/opensource/netblockr/src/shared/rpc.ts).

## Project Boundaries
- **No Neutralinojs Legacy Files**: Neutralino-specific files have been completely removed. Do not re-add them.
- **Root/Admin Privileges**: Modifying the system hosts file requires write access. Inform/warn the user or catch file write exceptions gracefully when permission is denied.
