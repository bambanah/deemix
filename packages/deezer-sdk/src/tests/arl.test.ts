import { Deezer } from "../deezer.js";

test("only sends the ARL over https", async () => {
	const deezer = new Deezer();
	deezer.gw.api_call = async () => ({ USER: { USER_ID: 0 } });
	await deezer.loginViaArl("abcdef1234");

	const path = "www.deezer.com/ajax/gw-light.php";
	expect(await deezer.cookieJar.getCookieString(`https://${path}`)).toBe(
		"arl=abcdef1234"
	);
	expect(await deezer.cookieJar.getCookieString(`http://${path}`)).toBe("");
});
