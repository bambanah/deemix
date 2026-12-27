import { createPinia, setActivePinia } from "pinia";

const family = [
	{ id: "1", name: "Parent", picture: "" },
	{ id: "2", name: "Child", picture: "" },
];

async function newPage() {
	const { useLoginStore } = await import("./login.js");
	setActivePinia(createPinia());
	return useLoginStore();
}

beforeEach(() => {
	const storage = new Map<string, string>();
	vi.stubGlobal("localStorage", {
		getItem: (key: string) => storage.get(key) ?? null,
		setItem: (key: string, value: string) => storage.set(key, String(value)),
		removeItem: (key: string) => storage.delete(key),
	});
});
afterEach(() => vi.unstubAllGlobals());

const login = { status: 1, arl: "abc", user: family[0], childs: family };

test("remembers the selected family account", async () => {
	const store = await newPage();
	store.login({ ...login, currentChild: 0 });
	expect(store.accounts).toEqual(family);

	store.setAccount(family[1], "1");
	expect(store.user.name).toBe("Child");
	expect((await newPage()).accountNum).toBe(1);
});

test("forgets the family account when logging out", async () => {
	const store = await newPage();
	store.login({ ...login, currentChild: 1 });
	store.logout();

	expect(store.accounts).toEqual([]);
	expect(store.accountNum).toBe(0);
	expect((await newPage()).accountNum).toBe(0);
});
