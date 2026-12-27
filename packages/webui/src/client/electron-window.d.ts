interface ElectronAPI {
	send: (channel: string, ...args: any[]) => void;
	receive: (channel: string, func: (...args: any[]) => void) => void;
	/** Resolves with the ARL, or null if the login window was closed or already open */
	loginWithDeezer: (hint: string) => Promise<string | null>;
}

declare global {
	interface Window {
		api: ElectronAPI;
	}
}

export {};
