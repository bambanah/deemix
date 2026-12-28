import { Deezer } from "deezer-sdk";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import request from "supertest";

const dataDir = mkdtempSync(join(tmpdir(), "deemix-arl-env-"));
const loginFile = join(dataDir, "login.json");
const savedLogin = JSON.stringify({ arl: "saved" });

// Set before the server is loaded, as when it starts
vi.stubEnv("DEEMIX_DATA_DIR", dataDir);
vi.stubEnv("DEEMIX_ARL", " fromenv\n");
vi.stubEnv("DEEMIX_SINGLE_USER", "false");
writeFileSync(loginFile, savedLogin);
const { app, deemixApp, server } = await import("@/main.js");

const loginViaArl = vi.spyOn(Deezer.prototype, "loginViaArl");

beforeEach(() => {
	loginViaArl.mockReset();
	loginViaArl.mockImplementation(async function (this: Deezer, arl) {
		this.loggedIn = arl === "fromenv";
		return this.loggedIn;
	});
	vi.spyOn(deemixApp, "isDeezerAvailable").mockResolvedValue("yes");
	vi.spyOn(deemixApp, "startQueue").mockResolvedValue(undefined);
});

afterAll(() => {
	server.close();
	vi.unstubAllEnvs();
});

test("logs every client in with DEEMIX_ARL, without revealing it", async () => {
	for (const client of [request.agent(app), request.agent(app)]) {
		const { body, text } = await client.get("/api/connect").expect(200);

		expect(body).toMatchObject({ autologin: false, singleUser: true });
		expect(text).not.toContain("fromenv");
	}
	expect(loginViaArl.mock.calls.map(([arl]) => arl)).toEqual([
		"fromenv",
		"fromenv",
	]);
});

test("leaves the saved login alone", async () => {
	const client = request.agent(app);
	await client.get("/api/connect");
	await client.post("/api/logout").expect(200);

	loginViaArl.mockResolvedValue(false);
	const { body } = await client.get("/api/connect");
	expect(body.autologin).toBe(true);

	expect(existsSync(loginFile)).toBe(true);
	expect(readFileSync(loginFile, "utf8")).toBe(savedLogin);
});
