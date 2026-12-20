import type { IncomingHttpHeaders } from "http";

const LOOPBACK_HOSTNAMES = new Set(["localhost", "[::1]"]);

const hostnameOf = (hostHeader: string) => {
	try {
		return new URL(`http://${hostHeader}`).hostname;
	} catch {
		return null;
	}
};

const isLoopbackHostname = (hostname: string) =>
	LOOPBACK_HOSTNAMES.has(hostname) || /^127(\.\d{1,3}){3}$/.test(hostname);

export function isLoopbackBindAddress(address: string) {
	const host =
		address.includes(":") && !address.startsWith("[")
			? `[${address}]`
			: address;
	const hostname = hostnameOf(host);
	return hostname !== null && isLoopbackHostname(hostname);
}

const firstHeaderValue = (value: string | string[] | undefined) =>
	(Array.isArray(value) ? value[0] : value)?.split(",")[0].trim();

const CROSS_SITE_FETCH = new Set(["cross-site", "same-site"]);

const isApiPath = (url: string | undefined) =>
	!!url && /\/api\//.test(url.split("?")[0]);

export function isTrustedRequest(
	{ headers, url }: { headers: IncomingHttpHeaders; url?: string },
	loopbackOnly: boolean
): boolean {
	const host = headers.host;
	if (!host) return false;

	if (loopbackOnly) {
		const hostname = hostnameOf(host);
		if (!hostname || !isLoopbackHostname(hostname)) return false;
	}

	const origin = headers.origin;
	if (origin === undefined) {
		const fetchSite = firstHeaderValue(headers["sec-fetch-site"]);
		return !(isApiPath(url) && fetchSite && CROSS_SITE_FETCH.has(fetchSite));
	}

	let originUrl: URL;
	try {
		originUrl = new URL(origin);
	} catch {
		return false;
	}

	const forwardedProto = firstHeaderValue(headers["x-forwarded-proto"]);
	if (forwardedProto && originUrl.protocol !== `${forwardedProto}:`)
		return false;

	return (
		originUrl.host === host ||
		originUrl.host === firstHeaderValue(headers["x-forwarded-host"])
	);
}
