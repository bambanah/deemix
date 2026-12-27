import { ReconnectingSocket } from "./reconnecting-socket";

export const socket = new ReconnectingSocket(
	(location.protocol === "https:" ? "wss://" : "ws://") +
		location.host +
		location.base
);
