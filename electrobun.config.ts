import type { ElectrobunConfig } from "electrobun";

export default {
	app: {
		name: "netblockr",
		identifier: "com.netblockr.app",
		version: "1.0.0",
	},
	build: {
		views: {
			mainview: {
				entrypoint: "src/mainview/index.ts",
			},
		},
		copy: {
			"resources/index.html": "views/mainview/index.html",
			"resources/styles.css": "views/mainview/styles.css",
			"resources/icons": "views/mainview/icons",
		},
		mac: {
			bundleCEF: false,
		},
		linux: {
			bundleCEF: false,
		},
		win: {
			bundleCEF: false,
		},
	},
} satisfies ElectrobunConfig;
