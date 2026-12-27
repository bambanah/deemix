import { spawnSync } from "child_process";
import { existsSync, mkdirSync, mkdtempSync } from "fs";
import { tmpdir } from "os";
import path from "path";
import { deleteOldProfiles, findArl, findBrowser } from "./browser-login";

const ARL = "a".repeat(192);

describe("findBrowser", () => {
	test("prefers Chrome over Edge on Windows", () => {
		const env = {
			PROGRAMFILES: "C:\\Program Files",
			"PROGRAMFILES(X86)": "C:\\Program Files (x86)",
		};
		const edge =
			"C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
		const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

		expect(findBrowser("win32", env, (file) => file === edge)).toBe(edge);
		expect(
			findBrowser("win32", env, (file) => [edge, chrome].includes(file))
		).toBe(chrome);
	});

	test("finds an app on macOS", () => {
		const brave =
			"/Applications/Brave Browser.app/Contents/MacOS/Brave Browser";

		expect(findBrowser("darwin", {}, (file) => file === brave)).toBe(brave);
		expect(
			findBrowser(
				"darwin",
				{ HOME: "/Users/me" },
				(file) => file === `/Users/me${brave}`
			)
		).toBe(`/Users/me${brave}`);
	});

	test("searches the PATH on Linux", () => {
		const env = { PATH: "/usr/local/bin:/usr/bin" };

		expect(
			findBrowser("linux", env, (file) => file === "/usr/bin/chromium")
		).toBe("/usr/bin/chromium");
	});

	test("returns undefined when there is none", () => {
		expect(findBrowser("linux", {}, () => false)).toBeUndefined();
	});
});

describe("findArl", () => {
	test("returns the ARL of deezer.com", () => {
		expect(
			findArl([
				{ name: "sid", domain: ".deezer.com", value: "b".repeat(192) },
				{ name: "arl", domain: ".deezer.com", value: ARL },
			])
		).toBe(ARL);
	});

	test.each([
		["another domain", { name: "arl", domain: "notdeezer.com", value: ARL }],
		["a placeholder", { name: "arl", domain: ".deezer.com", value: "x" }],
	])("ignores %s", (_, cookie) => {
		expect(findArl([cookie])).toBeNull();
	});
});

test("deleteOldProfiles only deletes profiles of processes that have ended", () => {
	const folder = mkdtempSync(path.join(tmpdir(), "deemix-cli-profiles-"));
	const { pid: endedPid } = spawnSync(process.execPath, ["--version"]);
	const ended = path.join(folder, `deemix-login-${endedPid}-abc`);
	const running = path.join(folder, `deemix-login-${process.pid}-abc`);
	const unrelated = path.join(folder, "something-else");
	for (const dir of [ended, running, unrelated]) mkdirSync(dir);

	deleteOldProfiles(folder);

	expect([ended, running, unrelated].map((dir) => existsSync(dir))).toEqual([
		false,
		true,
		true,
	]);
});
