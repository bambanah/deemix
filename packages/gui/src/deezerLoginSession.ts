// Adapted from deemix-remastered (GPL-3.0): https://github.com/DRAZY/deemix-remastered
import type { Cookie, Session } from "electron";

/** The ARL must come from deezer.com itself, not a domain that merely contains "deezer". */
export function isArlCookie({
	name,
	domain = "",
	value,
}: Pick<Cookie, "name" | "domain" | "value">): boolean {
	const host = domain.replace(/^\./, "");
	return (
		name === "arl" &&
		(host === "deezer.com" || host.endsWith(".deezer.com")) &&
		value.length > 50
	);
}

/** Cookies of Deezer's security check (Akamai). They don't identify the account. */
const SECURITY_CHECK_COOKIE = /^(_abck|ak_bmsc|bm_\w+|sec_cpt)$/;

/**
 * Forgets the login but keeps a passed security check until the app closes, so
 * that reopening the window doesn't make the user wait for the check again.
 */
export async function forgetDeezerLogin(session: Session): Promise<void> {
	try {
		await session.clearStorageData({
			storages: [
				"filesystem",
				"indexdb",
				"localstorage",
				"serviceworkers",
				"cachestorage",
			],
		});
		for (const { name, domain = "", path = "/" } of await session.cookies.get(
			{}
		)) {
			if (SECURITY_CHECK_COOKIE.test(name)) continue;
			await session.cookies.remove(
				`https://${domain.replace(/^\./, "")}${path}`,
				name
			);
		}
	} catch {
		await session.clearStorageData();
	}
}

/**
 * Deezer can hold up a login with a 428 and run a timed security check. Once it
 * passes, the page shows the form again without resending the login, which looks
 * like a failure. The check itself is left alone; `retry` is called at most once,
 * after it has passed.
 */
export function finishLoginAfterCheck(
	session: Session,
	retry: () => void
): () => void {
	let heldUp = false;
	let retried = false;

	session.webRequest.onCompleted(
		{ urls: ["https://*.deezer.com/*"] },
		({ url, statusCode }) => {
			const { pathname, searchParams } = new URL(url);
			if (searchParams.get("method") === "deezer_userAuth") {
				heldUp = statusCode === 428;
			} else if (
				heldUp &&
				!retried &&
				pathname === "/_sec/cp_challenge/verify" &&
				statusCode === 200
			) {
				heldUp = false;
				retried = true;
				retry();
			}
		}
	);

	return () => session.webRequest.onCompleted(null);
}

/**
 * Runs in Deezer's page: waits up to 10s for the check's overlay to close, then
 * presses the login button of the form that still holds a password. The password
 * is neither returned nor stored. Resolves to whether the button was pressed.
 */
export const PRESS_LOGIN_AGAIN = `new Promise((done) => {
	const started = Date.now();
	const timer = setInterval(() => {
		// The overlay is position: fixed, so offsetParent can't tell if it's visible
		const checking = [...document.querySelectorAll("iframe")].some(
			(f) => f.src.includes("/pages/akamai") && f.getBoundingClientRect().width > 0
		);
		const password = [
			...document.querySelectorAll('form input[name="password"], form input[type="password"]'),
		].find((i) => i.value);
		const button = password && password.form.querySelector('button[type="submit"]');
		const ready = !checking && button && !button.disabled;
		if (!ready && Date.now() - started < 10000) return;
		clearInterval(timer);
		if (ready) button.click();
		done(!!ready);
	}, 300);
})`;

/** A line of text above the login page, pushing it down rather than covering it. */
export function bannerCss(text: string): string {
	const safe = text.replace(/["\\]/g, "").replace(/\s/g, " ");
	return `html::before { content: "${safe}"; display: block; padding: 6px 12px; background: #fff3c4; color: #222; font: 13px/1.35 sans-serif; text-align: center; }`;
}
