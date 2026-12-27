import { app, deemixApp } from "@/main.js";
import {
	getLoginCredentials,
	resetLoginCredentials,
	saveLoginCredentials,
} from "@/helpers/loginStorage.js";
import { Deezer } from "deezer-sdk";
import request from "supertest";

const GOOD = "aaaa";
const OTHER = "bbbb";
const REJECTED = "cccc";
const OFFLINE = "dddd";

function login(agent: ReturnType<typeof request.agent>, arl: string) {
	return agent.post("/api/loginArl/").send({ arl, force: true });
}

beforeEach(() => {
	app.set("isSingleUser", true);
	vi.spyOn(deemixApp, "startQueue").mockResolvedValue(null);
	vi.spyOn(deemixApp, "isDeezerAvailable").mockResolvedValue("yes");
	vi.spyOn(Deezer.prototype, "loginViaArl").mockImplementation(async function (
		this: Deezer,
		arl
	) {
		if (arl === OFFLINE) throw new Error("getaddrinfo ENOTFOUND");
		if (arl === REJECTED) return false;
		this.currentUser = { id: arl } as any;
		return (this.loggedIn = true);
	});
});

afterEach(() => {
	vi.restoreAllMocks();
	resetLoginCredentials();
	app.set("isSingleUser", false);
});

test("keeps the saved ARL when Deezer can't be reached", async () => {
	saveLoginCredentials({ arl: OFFLINE });
	const { body } = await login(request.agent(app), OFFLINE);

	expect(body).toMatchObject({ status: -1, error: "notReachable" });
	expect(getLoginCredentials().arl).toBe(OFFLINE);
});

test("keeps the saved ARL when Deezer isn't available in the country", async () => {
	vi.mocked(deemixApp.isDeezerAvailable).mockResolvedValue("no");
	saveLoginCredentials({ arl: REJECTED });
	const { body } = await login(request.agent(app), REJECTED);

	expect(body.status).toBe(-1);
	expect(getLoginCredentials().arl).toBe(REJECTED);
});

test("forgets the saved ARL when Deezer rejects it", async () => {
	saveLoginCredentials({ arl: REJECTED });
	const { body } = await login(request.agent(app), REJECTED);

	expect(body.status).toBe(0);
	expect(getLoginCredentials().arl).toBeNull();
});

test("switches accounts while logged in", async () => {
	const agent = request.agent(app);
	await login(agent, GOOD);
	const { body } = await login(agent, OTHER);

	expect(body).toMatchObject({ status: 1, user: { id: OTHER } });
	expect(getLoginCredentials().arl).toBe(OTHER);
});

test.each([REJECTED, OFFLINE])(
	"stays logged in when switching to %s fails",
	async (arl) => {
		const agent = request.agent(app);
		await login(agent, GOOD);
		const { body } = await login(agent, arl);

		expect(body.user.id).toBe(GOOD);
		expect(getLoginCredentials().arl).toBe(GOOD);
		const unforced = await agent.post("/api/loginArl/").send({ arl: OTHER });
		expect(unforced.body).toMatchObject({ status: 2, user: { id: GOOD } });
		expect(getLoginCredentials().arl).toBe(GOOD);
	}
);

test("doesn't undo a logout that happens while logging in", async () => {
	const agent = request.agent(app);
	await agent.get("/api/connect");
	let finishLogin!: () => void;
	vi.mocked(Deezer.prototype.loginViaArl).mockImplementation(async function (
		this: Deezer
	) {
		await new Promise<void>((resolve) => (finishLogin = resolve));
		return (this.loggedIn = true);
	});

	const pending = login(agent, GOOD).then(({ body }) => body);
	await vi.waitFor(() => expect(finishLogin).toBeDefined());
	await agent.post("/api/logout");
	finishLogin();

	expect((await pending).status).toBe(0);
	expect(getLoginCredentials().arl).toBeNull();
	expect(deemixApp.startQueue).not.toHaveBeenCalled();
});

test("a rejected login doesn't affect one that succeeded meanwhile", async () => {
	const agent = request.agent(app);
	await agent.get("/api/connect");
	saveLoginCredentials({ arl: REJECTED });
	let finishCheck!: () => void;
	vi.mocked(deemixApp.isDeezerAvailable).mockImplementation(
		() => new Promise((resolve) => (finishCheck = () => resolve("yes")))
	);

	const pending = login(agent, REJECTED).then(({ body }) => body);
	await vi.waitFor(() => expect(finishCheck).toBeDefined());
	await login(agent, GOOD);
	finishCheck();

	expect(await pending).toMatchObject({ status: 2, user: { id: GOOD } });
	expect(getLoginCredentials().arl).toBe(GOOD);
});
