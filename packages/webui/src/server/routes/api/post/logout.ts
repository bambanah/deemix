import { Deezer } from "deezer-sdk";
import { sessionDZ } from "../../../deemixApp.js";
import { resetLoginCredentials } from "../../../helpers/loginStorage.js";
import type { ApiHandler } from "../../../types.js";

const path: ApiHandler["path"] = "/logout";

const handler: ApiHandler["handler"] = (req, res) => {
	const isSingleUser = req.app.get("isSingleUser");
	// In single user mode every browser shares the same login
	const sessions = isSingleUser ? Object.keys(sessionDZ) : [req.session.id];

	for (const id of sessions) {
		// Stops the queue from continuing on this account
		if (sessionDZ[id]) sessionDZ[id].loggedIn = false;
		sessionDZ[id] = new Deezer();
	}

	if (isSingleUser) resetLoginCredentials();
	res.send({ logged_out: true });
};

const apiHandler: ApiHandler = { path, handler };

export default apiHandler;
