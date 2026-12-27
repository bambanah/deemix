import { readLoginCredentials, writeLoginCredentials } from "deemix";
import type { Deezer } from "deezer-sdk";
import { existsSync, readFileSync } from "fs";
import readline from "node:readline/promises";
import path from "path";
import { findBrowser, getArlFromBrowser } from "./browser-login";

const readLegacyArl = (configFolder: string) => {
	const arlFileLocation = path.join(configFolder, ".arl");

	if (!existsSync(arlFileLocation)) return null;

	return readFileSync(arlFileLocation).toString().trim() || null;
};

export const deezerLogin = async (dz: Deezer, configFolder: string) => {
	const storedArl = readLoginCredentials(configFolder).arl;
	const legacyArl = storedArl ? null : readLegacyArl(configFolder);
	const arl = storedArl ?? legacyArl;

	if (arl && (await dz.loginViaArl(arl))) {
		if (legacyArl) writeLoginCredentials(configFolder, { arl: legacyArl });

		return true;
	}

	if (!process.stdin.isTTY) {
		console.error(
			"No valid ARL found. Log in through the deemix web UI, or run this command with a terminal attached (docker exec -it, for the Docker image) to be prompted for an ARL."
		);

		process.exit(1);
	}

	const rl = readline.createInterface({
		input: process.stdin,
		output: process.stdout,
	});
	const promptedArl = await rl.question("Enter your ARL: ");
	rl.close();

	await dz.loginViaArl(promptedArl);

	if (dz.loggedIn) writeLoginCredentials(configFolder, { arl: promptedArl });

	return dz.loggedIn;
};

export const browserLogin = async (dz: Deezer, configFolder: string) => {
	const browser = findBrowser();
	if (!browser) {
		console.error(
			"No supported browser found. --login needs Chrome, Edge, Brave or Chromium."
		);
		return false;
	}

	// Closing the window doesn't quit the browser on macOS
	const close =
		process.platform === "darwin"
			? "quit that browser (Cmd+Q)"
			: "close that window";
	console.log(
		`Log in to Deezer in the browser window that opens. Once you're logged in, ${close} and wait here: the login is saved after it closes.`
	);

	let arl: string | null;
	try {
		arl = await getArlFromBrowser(browser);
	} catch (error) {
		console.error(
			`Couldn't log in through the browser: ${error instanceof Error ? error.message : error}`
		);
		return false;
	}

	if (!arl || !(await dz.loginViaArl(arl))) return false;

	writeLoginCredentials(configFolder, { arl });
	console.log("Logged in. The login is saved for next time.");
	return true;
};
