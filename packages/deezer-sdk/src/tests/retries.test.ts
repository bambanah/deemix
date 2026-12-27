import got from "got";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { Deezer } from "../deezer.js";

const refused = Object.assign(new Error("connect ECONNREFUSED"), {
	code: "ECONNREFUSED",
});
const failingRequest = () => ({ json: () => Promise.reject(refused) }) as any;

beforeEach(() => {
	vi.useFakeTimers();
	vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

test("gives up when Deezer keeps refusing the connection", async () => {
	const { api, gw } = new Deezer();
	const post = vi.spyOn(got, "post").mockImplementation(failingRequest);
	const get = vi.spyOn(got, "get").mockImplementation(failingRequest);

	const results = Promise.allSettled([gw.get_user_data(), api.call("track/1")]);
	await vi.advanceTimersByTimeAsync(60000);

	expect((await results).map(({ status }) => status)).toEqual([
		"rejected",
		"rejected",
	]);
	expect(post).toHaveBeenCalledTimes(6);
	expect(get).toHaveBeenCalledTimes(6);
});

test("recovers from a brief connection failure", async () => {
	vi.spyOn(got, "post")
		.mockImplementationOnce(failingRequest)
		.mockImplementation(
			() =>
				({
					json: async () => ({ error: [], results: { checkForm: "token" } }),
				}) as any
		);

	const result = new Deezer().gw.get_user_data();
	await vi.advanceTimersByTimeAsync(2000);

	expect(await result).toEqual({ checkForm: "token" });
});

test("doesn't let got retry the same connection errors as well", async () => {
	vi.useRealTimers();
	let requests = 0;
	const server = http.createServer((req) => {
		requests++;
		req.socket.resetAndDestroy();
	});
	await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
	const { port } = server.address() as AddressInfo;
	const { get } = got;
	vi.spyOn(got, "get").mockImplementation(((_url: string, options: object) =>
		get(`http://127.0.0.1:${port}`, options)) as any);

	try {
		await expect(new Deezer().api.call("track/1", {}, 0)).rejects.toThrow();
		expect(requests).toBe(1);
	} finally {
		await new Promise((resolve) => server.close(resolve));
	}
});
