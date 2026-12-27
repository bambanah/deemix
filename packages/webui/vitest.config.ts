import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		include: ["src/**/*.test.ts"],
		globals: true,
		env: {
			// Keep tests away from the real login, queue and settings
			DEEMIX_DATA_DIR: mkdtempSync(join(tmpdir(), "deemix-webui-test-")),
		},
	},
	plugins: [tsconfigPaths()],
});
