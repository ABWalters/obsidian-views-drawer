// Runs a drop for a deleted path only if the path is still missing after a delay.
// Sync tools often delete a file and create it again a moment later.
// Pure, with no Obsidian imports.

/** How long a deleted path must stay missing before its saved keys are dropped. */
export const DROP_DELAY_MS = 10_000;

export class PendingDrops {
	private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
	private readonly isPresent: (path: string) => boolean;
	private readonly drop: (path: string) => void;
	private readonly delayMs: number;

	constructor(
		isPresent: (path: string) => boolean,
		drop: (path: string) => void,
		delayMs = DROP_DELAY_MS,
	) {
		this.isPresent = isPresent;
		this.drop = drop;
		this.delayMs = delayMs;
	}

	/** Starts, or restarts, the wait for `path`. */
	schedule(path: string): void {
		clearTimeout(this.timers.get(path));
		const timer = setTimeout(() => {
			this.timers.delete(path);
			if (!this.isPresent(path)) this.drop(path);
		}, this.delayMs);
		this.timers.set(path, timer);
	}

	/** Cancels every wait. Call when the plugin unloads. */
	clear(): void {
		for (const timer of this.timers.values()) clearTimeout(timer);
		this.timers.clear();
	}
}
