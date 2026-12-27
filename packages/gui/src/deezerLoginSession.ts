// Adapted from deemix-remastered (GPL-3.0): https://github.com/DRAZY/deemix-remastered
import type { Cookie, Session, WebContents } from "electron";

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

/** Keeps the scripts below, and what they remember, out of reach of the page's own. */
const RETRY_WORLD = 1218;

const VISIBLE = `const visible = (selector, root = document) =>
	[...root.querySelectorAll(selector)].filter((e) => e.getClientRects().length);`;

/**
 * Runs when a login is held up: remembers the password field so that the retry can
 * tell whether anything changed. Typing or submitting after this cancels the retry.
 * The password itself is neither returned nor stored, only its length.
 */
export const REMEMBER_LOGIN = `{
	${VISIBLE}
	const fields = visible("input[type=password]");
	const field = fields.length === 1 && fields[0].value ? fields[0] : null;
	window.heldLogin = field && {
		field,
		length: field.value.length,
		href: location.href,
		changed: false,
	};
	if (!window.heldLoginHooked) {
		window.heldLoginHooked = true;
		for (const type of ["input", "submit"])
			document.addEventListener(type, () => {
				if (window.heldLogin) window.heldLogin.changed = true;
			}, true);
	}
}`;

/**
 * Runs once the check has passed: waits up to 10s for the login button of that same
 * form to be usable, then presses it. Does nothing if anything changed meanwhile.
 */
export const PRESS_LOGIN_AGAIN = `{
	${VISIBLE}
	const held = window.heldLogin;
	let attempts = 40;
	const timer = setInterval(() => {
		let stop = true;
		try {
			if (
				!held ||
				held.changed ||
				location.href !== held.href ||
				held.field.value.length !== held.length ||
				!/^https:\\/\\/(www|account)\\.deezer\\.com$/.test(location.origin) ||
				!/^\\/([a-z]{2}(-[a-z]{2})?\\/)?login\\/?$/i.test(location.pathname)
			)
				return;
			const checking = visible("iframe").some((f) => f.src.includes("/pages/akamai"));
			const fields = visible("input[type=password]");
			const buttons =
				!checking && fields.length === 1 && fields[0] === held.field && held.field.form
					? visible("button[type=submit], input[type=submit]", held.field.form)
					: [];
			if (buttons.length === 1 && !buttons[0].disabled) buttons[0].click();
			else stop = --attempts <= 0;
		} finally {
			if (stop) clearInterval(timer);
		}
	}, 250);
}`;

/**
 * Deezer can hold up a login with a 428 and run a timed security check. Once it
 * passes, the page shows the form again without resending the login, which looks
 * like a failure. The check itself is left alone; the login button is pressed again
 * at most once, after it has passed. Returns a function that stops watching.
 */
export function finishLoginAfterCheck(contents: WebContents): () => void {
	// Taken now because `contents` can't be used once its window has closed
	const { webRequest } = contents.session;
	const { id } = contents;
	let heldUp = false;
	let retried = false;

	// If a script fails the user can still press the button themselves
	const run = (code: string) =>
		contents
			.executeJavaScriptInIsolatedWorld(RETRY_WORLD, [{ code }])
			.catch(() => {});

	webRequest.onCompleted(
		{ urls: ["https://*.deezer.com/*"] },
		({ url, statusCode, webContentsId }) => {
			if (webContentsId !== id || retried) return;
			const { pathname, searchParams } = new URL(url);
			if (searchParams.get("method") === "deezer_userAuth") {
				heldUp = statusCode === 428;
				if (heldUp) run(REMEMBER_LOGIN);
			} else if (
				heldUp &&
				pathname === "/_sec/cp_challenge/verify" &&
				statusCode === 200
			) {
				retried = true;
				run(PRESS_LOGIN_AGAIN);
			}
		}
	);

	return () => webRequest.onCompleted(null);
}

/** A line of text above the login page, pushing it down rather than covering it. */
export function bannerCss(text: string): string {
	const safe = text.replace(/["\\]/g, "").replace(/\s/g, " ");
	return `html::before { content: "${safe}"; display: block; padding: 6px 12px; background: #fff3c4; color: #222; font: 13px/1.35 sans-serif; text-align: center; }`;
}
