import { describe, expect, it, vi } from "vitest";

import { NotYourPrivatePlaylist } from "../errors.js";
import { Collection } from "./Collection.js";
import { generatePlaylistItem } from "./generatePlaylistItem.js";

function makeDz(currentUserId: unknown, playlist?: any) {
	return {
		currentUser: { id: currentUserId },
		api: {
			get_playlist: vi.fn(async () => playlist),
			get_artist: vi.fn(async () => ({ id: 5080, name: "Various Artists" })),
		},
		gw: {},
	} as any;
}

function makePlaylist(creatorId: unknown, isPublic = false) {
	return {
		public: isPublic,
		title: "Private Playlist",
		creator: { id: creatorId, name: "Owner" },
		picture_small:
			"https://cdn-images.dzcdn.net/images/cover/abc/120x120-000000-80-0-0.jpg",
		explicit: false,
	} as any;
}

describe("generatePlaylistItem ownership check", () => {
	it("accepts a private playlist when the owner id is a string", async () => {
		const playlist = makePlaylist("12345");
		const dz = makeDz(12345, playlist);

		const collection = await generatePlaylistItem(dz, "999", 1, undefined, []);

		expect(collection).toBeInstanceOf(Collection);
		expect(dz.api.get_artist).toHaveBeenCalledWith(5080);
	});

	it("accepts a private playlist when the current user id is a string", async () => {
		const playlist = makePlaylist(12345);
		const dz = makeDz("12345", playlist);

		const collection = await generatePlaylistItem(dz, "999", 1, undefined, []);

		expect(collection).toBeInstanceOf(Collection);
	});

	it("still rejects a private playlist owned by another user", async () => {
		const dz = makeDz(12345, makePlaylist(54321));

		await expect(
			generatePlaylistItem(dz, "999", 1, undefined, [])
		).rejects.toBeInstanceOf(NotYourPrivatePlaylist);
	});

	it("rejects a private playlist with an invalid owner id", async () => {
		const dz = makeDz(12345, makePlaylist("012345"));

		await expect(
			generatePlaylistItem(dz, "999", 1, undefined, [])
		).rejects.toBeInstanceOf(NotYourPrivatePlaylist);
	});

	it("rejects a private playlist when the current user id is missing", async () => {
		const dz = makeDz(undefined, makePlaylist(12345));

		await expect(
			generatePlaylistItem(dz, "999", 1, undefined, [])
		).rejects.toBeInstanceOf(NotYourPrivatePlaylist);
	});

	it("does not check ownership for a public playlist", async () => {
		const dz = makeDz(12345, makePlaylist(54321, true));

		const collection = await generatePlaylistItem(dz, "999", 1, undefined, []);

		expect(collection).toBeInstanceOf(Collection);
	});
});
