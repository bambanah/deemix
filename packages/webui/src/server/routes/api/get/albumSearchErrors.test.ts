import express from "express";
import request from "supertest";

const fakeDz = vi.hoisted(() => ({
	gw: {
		search_music: vi.fn(),
		get_album_page: vi.fn(),
	},
}));

vi.mock("@/deemixApp.js", () => ({
	sessionDZ: new Proxy({}, { get: () => fakeDz }),
}));

import { apiHandler } from "./albumSearch.js";

function app() {
	const a = express();
	a.use((req, _res, next) => {
		(req as any).session = { id: "test" };
		next();
	});
	a.get("/api/album-search/", apiHandler.handler);
	return a;
}

describe("album-search with an album Deezer won't return", () => {
	it("returns the other albums instead of failing", async () => {
		fakeDz.gw.search_music.mockResolvedValue({
			data: [{ ALB_ID: "1" }, { ALB_ID: "2" }, { ALB_ID: "3" }],
		});
		fakeDz.gw.get_album_page.mockImplementation(async (id: string) => {
			if (id === "2") throw new Error("Track unavailable on Deezer");
			return {
				DATA: { ALB_ID: id },
				SONGS: { data: [{ DURATION: "60" }], total: 1 },
			};
		});

		const res = await request(app())
			.get("/api/album-search/?term=artist")
			.expect(200);

		expect(res.body.data.map((a: any) => a.ALB_ID)).toEqual(["1", "3"]);
		expect(res.body.total).toBe(2);
	});

	it("answers 400 once for an empty term", async () => {
		await request(app()).get("/api/album-search/?term=").expect(400);
		expect(fakeDz.gw.search_music).not.toHaveBeenCalledWith(
			"",
			expect.anything(),
			expect.anything()
		);
	});
});
