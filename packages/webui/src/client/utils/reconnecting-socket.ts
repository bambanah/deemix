const RECONNECT_DELAY = 3000;

/**
 * A WebSocket that connects again when the connection is lost. Dispatches "open"
 * and "error" like a WebSocket, and "reconnect" when it is back.
 */
export class ReconnectingSocket extends EventTarget {
	private readonly url: string;
	private listeners: Record<string, (data: any) => any> = {};
	private ws!: WebSocket;
	private hasConnected = false;

	constructor(url: string) {
		super();
		this.url = url;
		this.connect();
	}

	private connect() {
		this.ws = new WebSocket(this.url);

		this.ws.addEventListener("open", () => {
			this.dispatchEvent(new Event("open"));
			if (this.hasConnected) this.dispatchEvent(new Event("reconnect"));
			this.hasConnected = true;
		});
		this.ws.addEventListener("message", (event) => {
			const { key, data } = JSON.parse(event.data);
			this.listeners[key]?.(data);
		});
		this.ws.addEventListener("error", () =>
			this.dispatchEvent(new Event("error"))
		);
		// Also fires when connecting fails
		this.ws.addEventListener("close", () =>
			setTimeout(() => this.connect(), RECONNECT_DELAY)
		);
	}

	get readyState() {
		return this.ws.readyState;
	}

	emit(key: string, data?: any) {
		if (this.readyState !== WebSocket.OPEN) return false;

		this.ws.send(JSON.stringify({ key, data }));
	}

	on(key: string, cb: (data: any) => any) {
		this.listeners[key] ??= cb;
	}

	off(key: string) {
		delete this.listeners[key];
	}
}
