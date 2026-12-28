import {
	readLoginCredentials,
	utils,
	writeLoginCredentials,
	type LoginFile,
} from "deemix";

const configFolder = utils.getConfigFolder();

let loginData: LoginFile = {
	arl: null,
};

/** An ARL set by the server's owner. Used instead of the saved one, and never saved. */
export const getEnvArl = () => process.env.DEEMIX_ARL?.trim() || null;

export function loadLoginCredentials() {
	loginData = readLoginCredentials(configFolder);
}

export function getLoginCredentials(): LoginFile {
	const envArl = getEnvArl();
	if (envArl) return { arl: envArl };

	if (!loginData.arl) loadLoginCredentials();
	return loginData;
}

export function saveLoginCredentials(newLogin: LoginFile) {
	if (getEnvArl()) return;

	if (newLogin.arl) loginData.arl = newLogin.arl;
	writeLoginCredentials(configFolder, loginData);
}

export function resetLoginCredentials() {
	if (getEnvArl()) return;

	loginData = { arl: null };
	writeLoginCredentials(configFolder, loginData);
}
