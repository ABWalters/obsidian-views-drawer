// Decides what to do with the data the plugin read from data.json. Pure, with no Obsidian imports.
//
// loadData() gives null when nothing has been saved, and undefined when the file exists but
// cannot be read, such as a truncated file. Undefined must not look like an empty state. The
// next save would then overwrite the groups, pins and hidden items that are still on disk.

export type StartupOutcome = 'load' | 'unreadable';
export type ReloadOutcome = 'load' | 'ignore';

/**
 * At startup, loads the data. An unreadable file blocks saving until a later external reload
 * reads it. A missing file starts empty, as before.
 */
export function startupOutcome(loaded: unknown, fileExists: boolean): StartupOutcome {
	return loaded === undefined && fileExists ? 'unreadable' : 'load';
}

/** After an external change, such as sync. Only data that was read is adopted. */
export function reloadOutcome(loaded: unknown): ReloadOutcome {
	return loaded === null || loaded === undefined ? 'ignore' : 'load';
}
