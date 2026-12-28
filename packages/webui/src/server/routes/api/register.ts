import type { Application, RequestHandler } from "express";
import type { ApiHandler } from "../../types.js";
import getEndpoints from "./get/index.js";
import deleteEndpoints from "./delete/index.js";
import postEndpoints from "./post/index.js";
import patchEndpoints from "./patch/index.js";

const prependApiPath = (path: string) => `*/api${path}`;

interface Method {
	method: string;
	endpoints: ApiHandler[];
}

const methods: Method[] = [
	{
		method: "get",
		endpoints: getEndpoints,
	},
	{
		method: "delete",
		endpoints: deleteEndpoints,
	},
	{
		method: "post",
		endpoints: postEndpoints,
	},
	{
		method: "patch",
		endpoints: patchEndpoints,
	},
];

// Express 4 ignores the promise an async handler returns, so an error thrown in
// one (e.g. a Deezer API error) became an unhandled rejection that stopped the
// whole server. Pass it to Express instead, which answers that request with a 500.
export const catchAsyncErrors =
	(handler: RequestHandler): RequestHandler =>
	(req, res, next) => {
		Promise.resolve(handler(req, res, next)).catch(next);
	};

export function registerApis(app: Application) {
	methods.forEach(({ method, endpoints }) => {
		endpoints.forEach((endpoint) => {
			app[method](
				prependApiPath(endpoint.path),
				catchAsyncErrors(endpoint.handler)
			);
		});
	});
}
