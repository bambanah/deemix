import type { useLoginStore } from "@/stores/login";
import { fetchData, postToServer } from "./api-utils";

/**
 * Logs in again if the server has lost this page's session, for example because it
 * restarted. Also keeps the session from expiring.
 */
export async function restoreLogin(
	loginStore: ReturnType<typeof useLoginStore>
) {
	if (!loginStore.user.id) return;

	const child = Number(localStorage.getItem("accountNum")) || 0;
	// In single user mode this logs in with the login saved on the server
	const { autologin, singleUser } = await fetchData("connect", { child });
	if (!autologin) return;

	if (singleUser) {
		loginStore.logout();
		return;
	}

	const result = await postToServer("loginArl", { arl: loginStore.arl, child });
	// Keeps the ARL, as this can also mean that Deezer couldn't be reached
	if (!result || result.status <= 0)
		loginStore.$patch({ user: { id: null, name: "", picture: "" } });
}
