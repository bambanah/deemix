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

export function parseAllowedHosts(value: string | undefined) {
	const hostnames = (value ?? "")
		.split(",")
		.map((entry) => entry.trim())
		.filter(Boolean)
		.map(hostnameOf)
		.filter((hostname): hostname is string => hostname !== null);
	return new Set(hostnames);
}

export interface TrustPolicy {
	loopbackOnly: boolean;
	allowedHosts: Set<string>;
}

export function isTrustedRequest(
	{ headers, url }: { headers: IncomingHttpHeaders; url?: string },
	{ loopbackOnly, allowedHosts }: TrustPolicy
): boolean {
	const host = headers.host;
	if (!host) return false;

	if (loopbackOnly) {
		const hostname = hostnameOf(host);
		if (
			!hostname ||
			!(isLoopbackHostname(hostname) || allowedHosts.has(hostname))
		)
			return false;
	}

	const fetchSite = firstHeaderValue(headers["sec-fetch-site"]);
	const isCrossSite = !!fetchSite && CROSS_SITE_FETCH.has(fetchSite);

	const origin = headers.origin;
	if (origin === undefined) return !(isApiPath(url) && isCrossSite);
	if (isCrossSite) return false;

	let originUrl: URL;
	try {
		originUrl = new URL(origin);
	} catch {
		return false;
	}

	return (
		originUrl.host === host ||
		originUrl.host === firstHeaderValue(headers["x-forwarded-host"])
	);
}
