import type { Session, WebContents } from "electron";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
	bannerCss,
	finishLoginAfterCheck,
	forgetDeezerLogin,
	isArlCookie,
	PRESS_LOGIN_AGAIN,
	REMEMBER_LOGIN,
} from "./deezerLoginSession.js";

const LOGIN =
	"https://www.deezer.com/ajax/gw-light.php?method=deezer_userAuth&input=3";
const VERIFY = "https://www.deezer.com/_sec/cp_challenge/verify?x=1";

describe("isArlCookie", () => {
	const value = "a".repeat(192);

	test.each(["deezer.com", ".deezer.com", "www.deezer.com"])(
		"accepts %s",
		(domain) => expect(isArlCookie({ name: "arl", domain, value })).toBe(true)
	);

	test.each(["notdeezer.com", "deezer.com.example.org", undefined])(
		"rejects %s",
		(domain) => expect(isArlCookie({ name: "arl", domain, value })).toBe(false)
	);

	test("rejects other cookies and short values", () => {
		const domain = ".deezer.com";
		expect(isArlCookie({ name: "sid", domain, value })).toBe(false);
		expect(isArlCookie({ name: "arl", domain, value: "deleted" })).toBe(false);
	});
});

describe("forgetDeezerLogin", () => {
	test("removes the login but keeps the security check", async () => {
		const remove = vi.fn();
		const cookies = ["arl", "sid", "_abck", "bm_sz", "ak_bmsc", "sec_cpt"].map(
			(name) => ({ name, domain: ".deezer.com", path: "/" })
		);
		await forgetDeezerLogin({
			clearStorageData: vi.fn(),
			cookies: { get: async () => cookies, remove },
		} as unknown as Session);

		expect(remove.mock.calls).toEqual([
			["https://deezer.com/", "arl"],
			["https://deezer.com/", "sid"],
		]);
	});

	test("clears everything if that fails", async () => {
		const clearStorageData = vi.fn();
		await forgetDeezerLogin({
			clearStorageData,
			cookies: { get: () => Promise.reject(new Error("failed")) },
		} as unknown as Session);

		expect(clearStorageData).toHaveBeenLastCalledWith();
	});
});

describe("finishLoginAfterCheck", () => {
	function watch() {
		let listener: ((details: object) => void) | null = null;
		const run = vi
			.fn<(world: number, scripts: { code: string }[]) => Promise<void>>()
			.mockResolvedValue();
		const stop = finishLoginAfterCheck({
			id: 1,
			executeJavaScriptInIsolatedWorld: run,
			session: {
				webRequest: {
					onCompleted: (_filter: object, callback: typeof listener) =>
						(listener = callback ?? null),
				},
			},
		} as unknown as WebContents);
		const answer = (url: string, statusCode: number, webContentsId = 1) =>
			listener?.({ url, statusCode, webContentsId });
		const scripts = () => run.mock.calls.map(([, [{ code }]]) => code);
		return { answer, scripts, stop };
	}

	test("retries once the check has passed", () => {
		const { answer, scripts } = watch();
		answer(LOGIN, 428);
		expect(scripts()).toEqual([REMEMBER_LOGIN]);
		answer(VERIFY, 200);
		expect(scripts()).toEqual([REMEMBER_LOGIN, PRESS_LOGIN_AGAIN]);
	});

	test("never retries more than once", () => {
		const { answer, scripts } = watch();
		for (let i = 0; i < 3; i++) {
			answer(LOGIN, 428);
			answer(VERIFY, 200);
		}
		expect(scripts().filter((s) => s === PRESS_LOGIN_AGAIN)).toHaveLength(1);
	});

	test("doesn't retry unless a held-up login passed the check", () => {
		const { answer, scripts, stop } = watch();
		answer(VERIFY, 200);
		answer(LOGIN, 200);
		answer(VERIFY, 200);
		answer(LOGIN, 428);
		answer(VERIFY, 403);
		answer(VERIFY, 200, 2);
		stop();
		answer(VERIFY, 200);
		expect(scripts()).not.toContain(PRESS_LOGIN_AGAIN);
	});
});

describe("PRESS_LOGIN_AGAIN", () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	function openPage(href = "https://account.deezer.com/en-us/login/") {
		const listeners: Record<string, () => void> = {};
		const button = {
			disabled: false,
			click: vi.fn(),
			getClientRects: () => [1],
		};
		const field = {
			value: "made-up",
			getClientRects: () => [1],
			form: { querySelectorAll: () => [button] },
		};
		const overlay = {
			visible: true,
			src: "https://www.deezer.com/pages/akamai.html",
			getClientRects: () => (overlay.visible ? [1] : []),
		};
		const { origin, pathname } = new URL(href);
		const location = { href, origin, pathname };
		const window = {};
		const document = {
			querySelectorAll: (selector: string) =>
				selector === "iframe" ? [overlay] : [field],
			addEventListener: (type: string, listener: () => void) =>
				(listeners[type] = listener),
		};
		const run = (code: string) =>
			new Function("window", "document", "location", code)(
				window,
				document,
				location
			);
		return { button, field, overlay, location, listeners, run };
	}

	test("waits for the overlay to close, then presses once", async () => {
		const { button, overlay, run } = openPage();
		run(REMEMBER_LOGIN);
		run(PRESS_LOGIN_AGAIN);
		await vi.advanceTimersByTimeAsync(3000);
		expect(button.click).not.toHaveBeenCalled();
		overlay.visible = false;
		await vi.advanceTimersByTimeAsync(10000);
		expect(button.click).toHaveBeenCalledOnce();
	});

	type Page = ReturnType<typeof openPage>;
	test.each<[string, (page: Page) => void]>([
		["the user typed", ({ listeners }) => listeners.input()],
		["the user pressed the button", ({ listeners }) => listeners.submit()],
		["the password changed", ({ field }) => (field.value = "made")],
		["the page changed", ({ location }) => (location.href += "#signup")],
	])("does nothing if %s", async (_name, change) => {
		const page = openPage();
		page.run(REMEMBER_LOGIN);
		change(page);
		page.overlay.visible = false;
		page.run(PRESS_LOGIN_AGAIN);
		await vi.advanceTimersByTimeAsync(11000);
		expect(page.button.click).not.toHaveBeenCalled();
	});

	test.each([
		"https://account.deezer.com/en-us/signup/",
		"https://example.org/login",
	])("does nothing on %s", async (href) => {
		const { button, overlay, run } = openPage(href);
		overlay.visible = false;
		run(REMEMBER_LOGIN);
		run(PRESS_LOGIN_AGAIN);
		await vi.advanceTimersByTimeAsync(11000);
		expect(button.click).not.toHaveBeenCalled();
	});
});

test("bannerCss can't be broken out of", () => {
	const css = bannerCss('a"; } body { display: none } \\\n');
	expect(css.match(/"/g)).toHaveLength(2);
	expect(css).not.toMatch(/[\\\n]/);
});
