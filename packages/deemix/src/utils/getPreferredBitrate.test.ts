import { TrackFormats } from "deezer-sdk";
import { createServer as createHttpServer } from "http";
import { createServer, type Server } from "net";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getPreferredBitrate } from "./getPreferredBitrate.js";

const urls = vi.hoisted(() => ({ current: "" }));

vi.mock("../decryption.js", () => ({
	generateCryptedStreamURL: vi.fn(() => urls.current),
}));

const servers: Server[] = [];

async function listen(server: Server) {
	servers.push(server);
	await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
	const address = server.address();
	if (!address || typeof address === "string") throw new Error("no port");
	return `http://127.0.0.1:${address.port}/stream`;
}

function fakeTrack() {
	return {
		id: "1",
		title: "Track",
		mainArtist: { name: "Artist" },
		fallbackID: 0,
		local: false,
		filesizes: {},
		urls: {},
		checkAndRenewTrackToken: vi.fn(async () => {}),
	} as any;
}

const fakeDz = {
	currentUser: { can_stream_lossless: true, can_stream_hq: true },
} as any;

// No filesizes, so getCorrectURL goes straight to the "feeling lucky" stream URL
// and testURL requests it.
function check(track: any) {
	return getPreferredBitrate(
		fakeDz,
		track,
		TrackFormats.FLAC,
		false,
		true,
		"",
		null
	);
}

afterEach(async () => {
	await Promise.all(
		servers
			.splice(0)
			.map((s) => new Promise((resolve) => s.close(() => resolve(null))))
	);
});

describe("getPreferredBitrate testURL", () => {
	it("uses the stream URL when it answers", async () => {
		// Like the CDN: headers arrive, the (large) body keeps streaming until
		// testURL cancels the request.
		const server = createHttpServer((_req, res) => {
			res.writeHead(200, { "content-length": "10000000" });
			res.write(Buffer.alloc(1024));
		});
		urls.current = await listen(server);
		servers.push({
			close: (cb: () => void) => {
				server.closeAllConnections();
				cb();
			},
		} as any);
		const track = fakeTrack();

		await expect(check(track)).resolves.toBe(TrackFormats.FLAC);
		expect(track.urls.FLAC).toBe(urls.current);
	});

	it("rejects a stream URL that answers 403", async () => {
		urls.current = await listen(
			createHttpServer((_req, res) => {
				res.writeHead(403);
				res.end();
			})
		);
		const track = fakeTrack();

		await expect(check(track)).rejects.toThrow();
		expect(track.filesizes.flac).toBe(0);
		expect(track.urls.FLAC).toBeUndefined();
	});

	it("does not leave an unhandled rejection when connections are reset", async () => {
		let connections = 0;
		urls.current = await listen(
			createServer((socket) => {
				connections++;
				socket.resetAndDestroy();
			})
		);
		const unhandled: unknown[] = [];
		const onUnhandled = (reason: unknown) => unhandled.push(reason);
		process.on("unhandledRejection", onUnhandled);
		try {
			const results = await Promise.allSettled([
				check(fakeTrack()),
				check(fakeTrack()),
				check(fakeTrack()),
			]);
			expect(results.map((r) => r.status)).toEqual([
				"rejected",
				"rejected",
				"rejected",
			]);
			// got used to schedule its own retry after the request promise had
			// already settled, which raised "The `onCancel` handler was attached
			// after the promise rejected." as an unhandled rejection and stopped
			// the webui server. Give any such retry time to fire.
			await new Promise((resolve) => setTimeout(resolve, 3500));
		} finally {
			process.off("unhandledRejection", onUnhandled);
		}
		expect(unhandled).toEqual([]);
		// testURL itself still retries a dropped connection twice (3 tries per check)
		expect(connections).toBe(9);
	}, 10000);
});
