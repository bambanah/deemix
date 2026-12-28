import express from "express";
import request from "supertest";
import { catchAsyncErrors } from "./register.js";

describe("catchAsyncErrors", () => {
	it("answers 500 instead of leaving an unhandled rejection", async () => {
		const unhandled: unknown[] = [];
		const onUnhandled = (reason: unknown) => unhandled.push(reason);
		process.on("unhandledRejection", onUnhandled);
		try {
			const app = express();
			app.get(
				"/boom",
				catchAsyncErrors(async () => {
					throw new Error("Track unavailable on Deezer");
				})
			);
			// keep the default handler from printing the stack in test output
			app.use(
				(
					_err: unknown,
					_req: express.Request,
					res: express.Response,
					// eslint-disable-next-line @typescript-eslint/no-unused-vars
					_next: express.NextFunction
				) => {
					res.status(500).send("error");
				}
			);

			await request(app).get("/boom").expect(500);
			await new Promise((resolve) => setImmediate(resolve));
		} finally {
			process.off("unhandledRejection", onUnhandled);
		}
		expect(unhandled).toEqual([]);
	});

	it("leaves normal handlers alone", async () => {
		const app = express();
		app.get(
			"/ok",
			catchAsyncErrors(async (_req, res) => {
				res.send({ ok: true });
			})
		);
		await request(app).get("/ok").expect(200, { ok: true });
	});
});
