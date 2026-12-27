import { BrowserWindow, session } from "electron";
import {
	bannerCss,
	finishLoginAfterCheck,
	forgetDeezerLogin,
	isArlCookie,
} from "./deezerLoginSession.js";

const LOGIN_URL = "https://www.deezer.com/login";

// No "persist:" prefix, so the session (and its ARL cookie) only lives in memory
const LOGIN_PARTITION = "deezer-login";

let loginWindow: BrowserWindow | null = null;
let pendingLogin: Promise<string | null> | null = null;

/**
 * Opens Deezer's own login page and resolves with the ARL once the user has
 * logged in, or with null if they close the window first. Rejects if the page
 * can't be loaded. While a login is pending, further calls only focus its window
 * and resolve with null, so that each login is handled once.
 */
export async function openDeezerLogin(
	parent: BrowserWindow,
	hint: string
): Promise<string | null> {
	if (pendingLogin) {
		if (loginWindow?.isMinimized()) loginWindow.restore();
		loginWindow?.focus();
		return null;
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
	if (parent.isDestroyed()) return null;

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
	// Signing in with Google, Apple or Facebook opens a popup
	window.webContents.setWindowOpenHandler(({ url }) => ({
		action:
			url === "about:blank" || url.startsWith("https://") ? "allow" : "deny",
	}));

	const login = new Promise<string | null>((resolve, reject) => {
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

		const stopWatchingCheck = finishLoginAfterCheck(window.webContents);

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

		window.loadURL(LOGIN_URL).catch((error) => {
			// Redirects and closing the window also end up here
			if (error.code !== "ERR_ABORTED" && !window.isDestroyed()) reject(error);
		});
	});

	try {
		return await login;
	} finally {
		// Unlike close(), the page can't prevent this
		if (!window.isDestroyed()) window.destroy();
		// Only in memory, so not worth failing the login over
		await forgetDeezerLogin(loginSession).catch(() => {});
	}
}
