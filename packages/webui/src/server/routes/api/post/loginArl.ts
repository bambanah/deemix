import { DeemixApp, sessionDZ } from "@/deemixApp.js";
import { logger } from "@/helpers/logger.js";
import {
	getLoginCredentials,
	resetLoginCredentials,
	saveLoginCredentials,
} from "@/helpers/loginStorage.js";
import { type ApiHandler } from "@/types.js";
import { Deezer } from "deezer-sdk";
import type { RequestHandler } from "express";

export interface RawLoginArlBody {
	arl: string;
	child?: number;
	/** Log in even if this session is already logged in */
	force?: boolean;
}

const LoginStatus = {
	NOT_AVAILABLE: -1,
	FAILED: 0,
	SUCCESS: 1,
	ALREADY_LOGGED: 2,
	FORCED_SUCCESS: 3,
};

const path: ApiHandler["path"] = "/loginArl";

// An ARL is a hex token. Reject anything else up front so a stray paste (the
// whole DevTools cookie row, surrounding quotes, etc.) returns a clear error
// instead of failing deep in the cookie jar with an opaque "Cookie failed to
// parse" that surfaces to the user as a generic "Couldn't log in".
const ARL_REGEX = /^[a-f0-9]+$/i;

const handler: RequestHandler<any, any, RawLoginArlBody, any> = async (
	req,
	res
) => {
	if (!sessionDZ[req.session.id]) sessionDZ[req.session.id] = new Deezer();
	const deemix: DeemixApp = req.app.get("deemix");
	const current: Deezer = sessionDZ[req.session.id];
	const isSingleUser: boolean = req.app.get("isSingleUser");

	if (!req.body || !req.body.arl) {
		res.status(400).send();
		return;
	}

	// Strip whitespace/newlines that commonly sneak in when copying the cookie.
	const arl = String(req.body.arl).replace(/\s+/g, "");

	if (!arl) {
		res.status(400).send();
		return;
	}

	if (!ARL_REGEX.test(arl)) {
		logger.warn("Rejected ARL login: value contains invalid characters");
		res.status(200).send({ status: LoginStatus.FAILED, error: "invalidArl" });
		return;
	}

	const sendResult = (status: number, dz: Deezer, error?: string) =>
		res.status(200).send({
			status,
			error,
			arl,
			user: dz.currentUser,
			childs: dz.childs,
			currentChild: dz.selectedAccount,
		});

	if (current.loggedIn && !req.body.force) {
		sendResult(LoginStatus.ALREADY_LOGGED, current);
		return;
	}

	// Only replaces the current login once it has succeeded
	const dz = new Deezer();
	let loggedIn: boolean;
	try {
		loggedIn = await dz.loginViaArl(arl, req.body.child);
	} catch (e) {
		// Says nothing about the ARL, so keep the saved one
		logger.error(e);
		sendResult(LoginStatus.NOT_AVAILABLE, current, "notReachable");
		return;
	}

	const available = loggedIn ? "yes" : await deemix.isDeezerAvailable();

	// Nothing below waits, so this stays true until the result is sent
	const latest = sessionDZ[req.session.id];
	if (latest !== current) {
		// Logged out, or in with another ARL, while waiting for Deezer
		sendResult(
			latest.loggedIn ? LoginStatus.ALREADY_LOGGED : LoginStatus.FAILED,
			latest
		);
		return;
	}

	if (loggedIn) {
		current.loggedIn = false;
		sessionDZ[req.session.id] = dz;
		if (isSingleUser) saveLoginCredentials({ arl });
		deemix.startQueue(dz);
		sendResult(LoginStatus.SUCCESS, dz);
		return;
	}

	if (available !== "yes") {
		sendResult(
			LoginStatus.NOT_AVAILABLE,
			current,
			available === "no-network" ? "notReachable" : undefined
		);
		return;
	}

	if (isSingleUser && getLoginCredentials().arl === arl)
		resetLoginCredentials();
	sendResult(LoginStatus.FAILED, current);
};

const apiHandler = { path, handler };

export default apiHandler;
