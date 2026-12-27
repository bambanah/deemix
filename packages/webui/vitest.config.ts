import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

// Keep tests away from the real login, queue and settings
const dataDir = mkdtempSync(join(tmpdir(), "deemix-webui-test-"));
process.on("exit", () => rmSync(dataDir, { recursive: true, force: true }));

export default defineConfig({
	test: {
		include: ["src/**/*.test.ts"],
		globals: true,
		env: { DEEMIX_DATA_DIR: dataDir },
	},
	plugins: [tsconfigPaths()],
});
