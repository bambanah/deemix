import type { Session } from "electron";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
	bannerCss,
	finishLoginAfterCheck,
	forgetDeezerLogin,
	isArlCookie,
	PRESS_LOGIN_AGAIN,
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
		const retry = vi.fn();
		const stop = finishLoginAfterCheck(
			{
				webRequest: {
					onCompleted: (_filter: object, callback: typeof listener) =>
						(listener = callback ?? null),
				},
			} as unknown as Session,
			retry
		);
		const answer = (url: string, statusCode: number) =>
			listener?.({ url, statusCode });
		return { answer, retry, stop };
	}

	test("retries once the check has passed", () => {
		const { answer, retry } = watch();
		answer(LOGIN, 428);
		expect(retry).not.toHaveBeenCalled();
		answer(VERIFY, 200);
		expect(retry).toHaveBeenCalledOnce();
	});

	test("never retries more than once", () => {
		const { answer, retry } = watch();
		for (let i = 0; i < 3; i++) {
			answer(LOGIN, 428);
			answer(VERIFY, 200);
		}
		expect(retry).toHaveBeenCalledOnce();
	});

	test("doesn't retry unless a held-up login passed the check", () => {
		const { answer, retry, stop } = watch();
		answer(VERIFY, 200);
		answer(LOGIN, 200);
		answer(VERIFY, 200);
		answer(LOGIN, 428);
		answer(VERIFY, 403);
		stop();
		answer(VERIFY, 200);
		expect(retry).not.toHaveBeenCalled();
	});
});

describe("PRESS_LOGIN_AGAIN", () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	function run(password: string) {
		const overlay = { width: 400 };
		const button = { disabled: false, click: vi.fn() };
		const frame = {
			src: "https://www.deezer.com/pages/akamai.html",
			getBoundingClientRect: () => overlay,
		};
		const input = { value: password, form: { querySelector: () => button } };
		const document = {
			querySelectorAll: (selector: string) =>
				selector === "iframe" ? [frame] : [input],
		};
		const pressed: Promise<boolean> = new Function(
			"document",
			`return ${PRESS_LOGIN_AGAIN}`
		)(document);
		return { overlay, button, pressed };
	}

	test("waits for the overlay to close", async () => {
		const { overlay, button, pressed } = run("made-up");
		await vi.advanceTimersByTimeAsync(3000);
		expect(button.click).not.toHaveBeenCalled();
		overlay.width = 0;
		await vi.advanceTimersByTimeAsync(300);
		expect(await pressed).toBe(true);
		expect(button.click).toHaveBeenCalledOnce();
	});

	test("gives up when the form is empty", async () => {
		const { overlay, button, pressed } = run("");
		overlay.width = 0;
		await vi.advanceTimersByTimeAsync(10500);
		expect(await pressed).toBe(false);
		expect(button.click).not.toHaveBeenCalled();
	});
});

test("bannerCss can't be broken out of", () => {
	const css = bannerCss('a"; } body { display: none } \\\n');
	expect(css.match(/"/g)).toHaveLength(2);
	expect(css).not.toMatch(/[\\\n]/);
});
