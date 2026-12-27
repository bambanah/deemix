import { ReconnectingSocket } from "./reconnecting-socket.js";

class FakeWebSocket extends EventTarget {
	static OPEN = 1;
	static all: FakeWebSocket[] = [];
	readyState = 0;
	send = vi.fn();

	constructor() {
		super();
		FakeWebSocket.all.push(this);
	}
	open() {
		this.readyState = 1;
		this.dispatchEvent(new Event("open"));
	}
	close() {
		this.readyState = 3;
		this.dispatchEvent(new Event("close"));
	}
	receive(key: string, data: unknown) {
		this.dispatchEvent(
			new MessageEvent("message", { data: JSON.stringify({ key, data }) })
		);
	}
}

beforeEach(() => {
	vi.useFakeTimers();
	vi.stubGlobal("WebSocket", FakeWebSocket);
	FakeWebSocket.all = [];
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

test("reconnects and keeps its listeners", () => {
	const socket = new ReconnectingSocket("ws://localhost");
	const listener = vi.fn();
	const reconnected = vi.fn();
	socket.on("message", listener);
	socket.addEventListener("reconnect", reconnected);

	FakeWebSocket.all[0].open();
	expect(reconnected).not.toHaveBeenCalled();

	FakeWebSocket.all[0].close();
	expect(socket.emit("test")).toBe(false);
	vi.advanceTimersByTime(3000);
	FakeWebSocket.all[1].close(); // Still down
	vi.advanceTimersByTime(3000);
	FakeWebSocket.all[2].open();
	expect(reconnected).toHaveBeenCalledOnce();

	FakeWebSocket.all[2].receive("message", 1);
	expect(listener).toHaveBeenCalledExactlyOnceWith(1);
	socket.emit("test");
	expect(FakeWebSocket.all[2].send).toHaveBeenCalledOnce();
});

test("stops calling a removed listener", () => {
	const socket = new ReconnectingSocket("ws://localhost");
	const listener = vi.fn();
	socket.on("message", listener);
	socket.off("message");
	FakeWebSocket.all[0].receive("message", 1);
	expect(listener).not.toHaveBeenCalled();
});
