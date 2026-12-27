import { sessionDZ } from "@/deemixApp.js";
import { app, deemixApp } from "@/main.js";
import { Downloader, Single, utils } from "deemix";
import { Deezer } from "deezer-sdk";
import fs from "fs";
import request from "supertest";

function loggedInDeezer() {
	const dz = new Deezer();
	dz.loggedIn = true;
	return dz;
}

afterEach(() => {
	vi.restoreAllMocks();
	app.set("isSingleUser", false);
	for (const id of Object.keys(sessionDZ)) delete sessionDZ[id];
});

describe("logout", () => {
	test("only logs out this session", async () => {
		const agent = request.agent(app);
		await agent.get("/api/connect");
		const [id] = Object.keys(sessionDZ);
		const own = (sessionDZ[id] = loggedInDeezer());
		const other = (sessionDZ.other = loggedInDeezer());

		await agent.post("/api/logout").expect(200);
		expect(own.loggedIn).toBe(false);
		expect(sessionDZ[id].loggedIn).toBe(false);
		expect(sessionDZ.other).toBe(other);
		expect(other.loggedIn).toBe(true);
	});

	test("logs out every session in single user mode", async () => {
		app.set("isSingleUser", true);
		const other = (sessionDZ.other = loggedInDeezer());
		await request(app).post("/api/logout").expect(200);
		expect(other.loggedIn).toBe(false);
		expect(sessionDZ.other.loggedIn).toBe(false);
	});
});

describe("queue after logging out", () => {
	const usedAccounts: Deezer[] = [];
	let finishDownload: () => void;

	beforeEach(() => {
		usedAccounts.length = 0;
		vi.spyOn(Downloader.prototype, "start").mockImplementation(function (
			this: Downloader
		) {
			usedAccounts.push(this.dz);
			return new Promise((resolve) => (finishDownload = resolve as () => void));
		});

		const folder = utils.getConfigFolder() + "queue";
		fs.mkdirSync(folder, { recursive: true });
		for (const id of [1, 2]) {
			const item = new Single({
				type: "track",
				id,
				bitrate: 1,
				size: 1,
				single: {},
			});
			fs.writeFileSync(
				`${folder}/${item.uuid}.json`,
				JSON.stringify(item.toDict())
			);
			deemixApp.queue[item.uuid] = { uuid: item.uuid, status: "inQueue" };
			deemixApp.queueOrder.push(item.uuid);
		}
	});

	afterEach(() => deemixApp.cancelAllDownloads());

	test("pauses until the next login", async () => {
		const first = loggedInDeezer();
		const running = deemixApp.startQueue(first);
		first.loggedIn = false;
		finishDownload();
		await running;
		expect(usedAccounts).toEqual([first]);
		expect(deemixApp.queueOrder).toHaveLength(1);

		const second = loggedInDeezer();
		const resumed = deemixApp.startQueue(second);
		finishDownload();
		await resumed;
		expect(usedAccounts[1]).toBe(second);
	});

	test("doesn't continue on an account from an earlier run", async () => {
		const earlier = loggedInDeezer();
		deemixApp.nextDz = earlier;
		const first = loggedInDeezer();
		const running = deemixApp.startQueue(first);
		first.loggedIn = false;
		finishDownload();
		await running;
		expect(usedAccounts).toEqual([first]);
	});

	test("continues on an account that logged in meanwhile", async () => {
		const first = loggedInDeezer();
		const second = loggedInDeezer();
		const running = deemixApp.startQueue(first);
		first.loggedIn = false;
		await deemixApp.startQueue(second);
		finishDownload();
		await vi.waitFor(() => expect(usedAccounts).toHaveLength(2));
		finishDownload();
		await running;
		expect(usedAccounts[1]).toBe(second);
	});
});
