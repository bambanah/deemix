import { BrowserWindow, session } from "electron";
import {
	bannerCss,
	finishLoginAfterCheck,
	forgetDeezerLogin,
	isArlCookie,
	PRESS_LOGIN_AGAIN,
} from "./deezerLoginSession.js";

const LOGIN_URL = "https://www.deezer.com/login";

// No "persist:" prefix, so the session (and its ARL cookie) only lives in memory
const LOGIN_PARTITION = "deezer-login";

let loginWindow: BrowserWindow | null = null;
let pendingLogin: Promise<string | null> | null = null;

/**
 * Opens Deezer's own login page and resolves with the ARL once the user has
 * logged in, or with null if they close the window first.
 */
export function openDeezerLogin(
	parent: BrowserWindow,
	hint: string
): Promise<string | null> {
	if (pendingLogin) {
		loginWindow?.focus();
		return pendingLogin;
	}

	pendingLogin = captureArl(parent, hint).finally(() => {
		pendingLogin = null;
	});
	return pendingLogin;
}

async function captureArl(
	parent: BrowserWindow,
	hint: string
): Promise<string | null> {
	const loginSession = session.fromPartition(LOGIN_PARTITION);
	loginSession.setPermissionRequestHandler((_contents, _permission, callback) =>
		callback(false)
	);
	await forgetDeezerLogin(loginSession);

	const window = new BrowserWindow({
		width: 500,
		height: 700,
		parent,
		autoHideMenuBar: true,
		title: "Deezer",
		webPreferences: {
			nodeIntegration: false,
			contextIsolation: true,
			sandbox: true,
			partition: LOGIN_PARTITION,
		},
	});
	loginWindow = window;

	const arl = await new Promise<string | null>((resolve) => {
		const checkCookies = async () => {
			const cookies = await loginSession.cookies.get({ name: "arl" });
			const cookie = cookies.find(isArlCookie);
			if (cookie) resolve(cookie.value);
		};
		const onCookieChanged = (
			_event: Electron.Event,
			cookie: Electron.Cookie,
			_cause: string,
			removed: boolean
		) => {
			if (!removed && isArlCookie(cookie)) resolve(cookie.value);
		};
		loginSession.cookies.on("changed", onCookieChanged);
		// Fallback in case the change event is missed
		const poll = setInterval(() => checkCookies().catch(() => {}), 500);

		const stopWatchingCheck = finishLoginAfterCheck(loginSession, () => {
			if (window.isDestroyed()) return;
			// If this fails the user can still press the button themselves
			window.webContents.executeJavaScript(PRESS_LOGIN_AGAIN).catch(() => {});
		});

		window.webContents.on("dom-ready", () => {
			window.webContents.insertCSS(bannerCss(hint)).catch(() => {});
		});

		window.on("closed", () => {
			clearInterval(poll);
			loginSession.cookies.off("changed", onCookieChanged);
			stopWatchingCheck();
			loginWindow = null;
			resolve(null);
		});

		// Rejects on redirects and when offline; the window stays open either way
		window.loadURL(LOGIN_URL).catch(() => {});
	});

	if (!window.isDestroyed()) window.close();
	await forgetDeezerLogin(loginSession);

	return arl;
}
