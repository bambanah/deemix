import { spawn, type ChildProcess } from "child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "fs";
import { tmpdir } from "os";
import path from "path";
import type { Readable, Writable } from "stream";

const LOGIN_URL = "https://www.deezer.com/login";
const READ_TIMEOUT = 30_000;

export interface BrowserCookie {
	name: string;
	domain: string;
	value: string;
}

/** Finds an installed Chromium-based browser, the only kind this works with. */
export function findBrowser(
	platform: NodeJS.Platform = process.platform,
	env: NodeJS.ProcessEnv = process.env,
	exists: (file: string) => boolean = existsSync
): string | undefined {
	let candidates: string[];

	if (platform === "win32") {
		const folders = [
			env.PROGRAMFILES,
			env["PROGRAMFILES(X86)"],
			env.LOCALAPPDATA,
		].filter((folder) => folder !== undefined);
		candidates = [
			"Google\\Chrome\\Application\\chrome.exe",
			"Microsoft\\Edge\\Application\\msedge.exe",
			"BraveSoftware\\Brave-Browser\\Application\\brave.exe",
			"Chromium\\Application\\chrome.exe",
		].flatMap((file) => folders.map((folder) => path.win32.join(folder, file)));
	} else if (platform === "darwin") {
		candidates = [
			"Google Chrome",
			"Microsoft Edge",
			"Brave Browser",
			"Chromium",
		].flatMap((name) =>
			["", env.HOME ?? ""].map(
				(root) => `${root}/Applications/${name}.app/Contents/MacOS/${name}`
			)
		);
	} else {
		const folders = (env.PATH ?? "").split(":").filter(Boolean);
		candidates = [
			"google-chrome",
			"google-chrome-stable",
			"microsoft-edge",
			"brave-browser",
			"chromium",
			"chromium-browser",
		].flatMap((name) => folders.map((folder) => path.posix.join(folder, name)));
	}

	return candidates.find((file) => exists(file));
}

/** The ARL must come from deezer.com itself. */
export function findArl(cookies: BrowserCookie[]): string | null {
	const cookie = cookies.find(
		({ name, domain, value }) =>
			name === "arl" && /(^|\.)deezer\.com$/.test(domain) && value.length > 50
	);
	return cookie?.value ?? null;
}

const isRunning = (pid: number) => {
	try {
		process.kill(pid, 0);
		return true;
	} catch (error) {
		return (error as NodeJS.ErrnoException).code === "EPERM";
	}
};

/**
 * Deletes profiles left behind when the CLI was killed, since they can contain a
 * login. Their name has the ID of the process that used them.
 */
export function deleteOldProfiles(folder = tmpdir()) {
	for (const name of readdirSync(folder)) {
		const pid = /^deemix-login-(\d+)-/.exec(name)?.[1];
		if (!pid || isRunning(Number(pid))) continue;
		try {
			rmSync(path.join(folder, name), { recursive: true, force: true });
		} catch {
			// In use, or another user's
		}
	}
}

const waitForExit = (browser: ChildProcess) =>
	new Promise<void>((resolve, reject) => {
		browser.once("error", reject);
		browser.once("exit", () => resolve());
	});

/** Reads the profile's cookies through a private pipe, without opening a port. */
async function readCookies(browser: ChildProcess): Promise<BrowserCookie[]> {
	const exited = waitForExit(browser);
	const input = browser.stdio[3] as Writable;
	const output = browser.stdio[4] as Readable;
	// The browser may exit first, which is handled below
	input.on("error", () => {});
	output.on("error", () => {});

	const send = (id: number, method: string) =>
		input.write(`${JSON.stringify({ id, method })}\0`);

	const timeout = setTimeout(() => browser.kill(), READ_TIMEOUT);
	try {
		const cookies = new Promise<BrowserCookie[]>((resolve, reject) => {
			let received = "";
			output.setEncoding("utf8");
			output.on("data", (chunk: string) => {
				const messages = (received + chunk).split("\0");
				received = messages.pop() ?? "";
				for (const message of messages) {
					const { id, result } = JSON.parse(message);
					if (id !== 1) continue;
					if (result) resolve(result.cookies);
					else reject(new Error("The browser didn't return its cookies"));
				}
			});
			exited.then(
				() => reject(new Error("The browser closed unexpectedly")),
				reject
			);
		});
		send(1, "Storage.getCookies");
		const result = await cookies;

		send(2, "Browser.close");
		await exited;
		return result;
	} finally {
		clearTimeout(timeout);
		browser.kill();
	}
}

/**
 * Opens Deezer's login page in the user's own browser, with a temporary profile,
 * and returns the ARL after they have logged in and closed it. The browser isn't
 * controlled while they log in; the cookies are only read afterwards.
 * Returns null if they didn't log in.
 */
export async function getArlFromBrowser(
	executable: string
): Promise<string | null> {
	deleteOldProfiles();
	const profile = mkdtempSync(
		path.join(tmpdir(), `deemix-login-${process.pid}-`)
	);
	const args = [
		`--user-data-dir=${profile}`,
		"--no-first-run",
		"--no-default-browser-check",
		"--disable-background-mode",
		"--disable-sync",
		// Without these, a temporary profile can ask for access to the keychain
		"--password-store=basic",
		"--use-mock-keychain",
	];

	let cancelled = false;
	let browser: ChildProcess | undefined;
	const cancel = () => {
		cancelled = true;
		browser?.kill();
	};
	process.on("SIGINT", cancel);
	process.on("SIGTERM", cancel);

	try {
		browser = spawn(executable, [...args, "--new-window", LOGIN_URL], {
			stdio: "ignore",
		});
		await waitForExit(browser);
		if (cancelled) return null;

		browser = spawn(
			executable,
			[...args, "--headless", "--remote-debugging-pipe", "about:blank"],
			{ stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] }
		);
		const cookies = await readCookies(browser);
		return cancelled ? null : findArl(cookies);
	} catch (error) {
		if (cancelled) return null;
		throw error;
	} finally {
		process.off("SIGINT", cancel);
		process.off("SIGTERM", cancel);
		try {
			// Windows can keep files locked for a moment after the browser exits
			rmSync(profile, {
				recursive: true,
				force: true,
				maxRetries: 10,
				retryDelay: 200,
			});
		} catch {
			console.error(
				`Couldn't delete the temporary browser profile, which contains your login. Please delete it yourself: ${profile}`
			);
		}
	}
}
