import { isLoopbackBindAddress, isTrustedRequest } from "./request-origin.js";

const check = (
	headers: Record<string, string>,
	loopbackOnly: boolean,
	url = "/api/connect"
) => isTrustedRequest({ headers, url }, loopbackOnly);

describe("isLoopbackBindAddress", () => {
	test("recognises loopback spellings", () => {
		for (const address of ["127.0.0.1", "127.1", "LOCALHOST", "::1", "[::1]"])
			expect(isLoopbackBindAddress(address)).toBe(true);
	});

	test("treats other addresses as non-loopback", () => {
		for (const address of ["0.0.0.0", "::", "192.168.1.10"])
			expect(isLoopbackBindAddress(address)).toBe(false);
	});
});

describe("isTrustedRequest", () => {
	test("allows same-origin browser requests", () => {
		expect(
			check({ host: "localhost:6595", origin: "http://localhost:6595" }, true)
		).toBe(true);
	});

	test("allows requests without an Origin, such as curl", () => {
		expect(check({ host: "127.0.0.1:6595" }, true)).toBe(true);
	});

	test("rejects requests from another origin", () => {
		for (const origin of [
			"https://evil.example",
			"http://localhost:3000",
			"null",
		]) {
			expect(check({ host: "localhost:6595", origin }, false)).toBe(false);
		}
	});

	test("rejects cross-site API requests that omit Origin", () => {
		for (const site of ["cross-site", "same-site"]) {
			expect(
				check({ host: "localhost:6595", "sec-fetch-site": site }, true)
			).toBe(false);
		}
	});

	test("allows cross-site navigation to the UI itself", () => {
		expect(
			check(
				{ host: "localhost:6595", "sec-fetch-site": "cross-site" },
				true,
				"/"
			)
		).toBe(true);
	});

	test("rejects non-loopback Host headers when bound to loopback", () => {
		expect(
			check(
				{
					host: "rebind.evil.example:6595",
					origin: "http://rebind.evil.example:6595",
				},
				true
			)
		).toBe(false);
	});

	test("allows LAN hosts when bound to all interfaces", () => {
		expect(
			check(
				{ host: "192.168.1.10:6595", origin: "http://192.168.1.10:6595" },
				false
			)
		).toBe(true);
	});

	test("allows reverse proxies that rewrite the Host header", () => {
		expect(
			check(
				{
					host: "localhost:6595",
					origin: "https://deemix.example.com",
					"x-forwarded-host": "deemix.example.com",
					"x-forwarded-proto": "https",
				},
				false
			)
		).toBe(true);
	});

	test("rejects an Origin whose scheme differs from the forwarded scheme", () => {
		expect(
			check(
				{
					host: "localhost:6595",
					origin: "http://deemix.example.com",
					"x-forwarded-host": "deemix.example.com",
					"x-forwarded-proto": "https",
				},
				false
			)
		).toBe(false);
	});
});
