import { findArl, findBrowser } from "./browser-login";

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
				{ name: "sid", domain: ".deezer.com", value: ARL },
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
