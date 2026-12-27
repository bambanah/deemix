import { fetchData, postToServer } from "./api-utils.js";
import { restoreLogin } from "./restore-login.js";

vi.mock("./api-utils.js");

const store = (user: object = { id: "1" }) =>
	({ arl: "abc", user, logout: vi.fn() }) as any;

beforeEach(() => {
	vi.resetAllMocks();
	vi.stubGlobal("localStorage", { getItem: () => "2" });
});
afterEach(() => vi.unstubAllGlobals());

test("does nothing when logged out", async () => {
	await restoreLogin(store({ id: null }));
	expect(fetchData).not.toHaveBeenCalled();
});

test("does nothing when the session still exists", async () => {
	vi.mocked(fetchData).mockResolvedValue({ autologin: false });
	await restoreLogin(store());
	expect(postToServer).not.toHaveBeenCalled();
});

test("logs in again with the same family account", async () => {
	vi.mocked(fetchData).mockResolvedValue({ autologin: true });
	await restoreLogin(store());
	expect(postToServer).toHaveBeenCalledWith("loginArl", {
		arl: "abc",
		child: 2,
	});
});

test("doesn't undo a logout from another browser in single user mode", async () => {
	vi.mocked(fetchData).mockResolvedValue({ autologin: true, singleUser: true });
	const loginStore = store();
	await restoreLogin(loginStore);
	expect(loginStore.logout).toHaveBeenCalled();
	expect(postToServer).not.toHaveBeenCalled();
});
