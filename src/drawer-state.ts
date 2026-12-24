// Pinned and hidden items. Pure, with no Obsidian imports.
//
// A key is a Base path ("Folder/Tasks.base") or a view ("Folder/Tasks.base#View name").
// Each key has one placement: pinned, hidden, or none (the default).

export type Placement = 'pinned' | 'hidden' | 'none';

/** The saved data. Pinned keys keep the order in which they were pinned. */
export interface DrawerState {
	readonly pinned: readonly string[];
	readonly hidden: readonly string[];
}

export const EMPTY_STATE: DrawerState = { pinned: [], hidden: [] };

export function itemKey(path: string, view?: string): string {
	return view === undefined ? path : `${path}#${view}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function uniqueStrings(value: unknown): string[] {
	if (!Array.isArray(value)) return [];
	return [...new Set(value.filter((key): key is string => typeof key === 'string'))];
}

/**
 * Reads the saved data. Non-string entries are dropped, and any other saved fields are
 * ignored. A key in both lists counts as hidden.
 */
export function stateFrom(data: unknown): DrawerState {
	const record = isRecord(data) ? data : {};
	const hidden = uniqueStrings(record.hidden);
	const pinned = uniqueStrings(record.pinned).filter(key => !hidden.includes(key));
	return { pinned, hidden };
}

export function placementOf(state: DrawerState, key: string): Placement {
	if (state.hidden.includes(key)) return 'hidden';
	if (state.pinned.includes(key)) return 'pinned';
	return 'none';
}

/**
 * Moves a key to one placement. Pinning unhides a key and hiding unpins it, so a key
 * never sits in both lists. Returns `state` itself when nothing changes.
 */
export function withPlacement(
	state: DrawerState,
	key: string,
	placement: Placement,
): DrawerState {
	if (placementOf(state, key) === placement) return state;
	const pinned = state.pinned.filter(k => k !== key);
	const hidden = state.hidden.filter(k => k !== key);
	if (placement === 'pinned') pinned.push(key);
	if (placement === 'hidden') hidden.push(key);
	return { pinned, hidden };
}

/** True when `key` is the Base at `path` or one of its views. */
function belongsTo(key: string, path: string): boolean {
	return key === path || key.startsWith(`${path}#`);
}

/**
 * Rewrites keys after a Base moves or is renamed. Obsidian reports a folder rename as one
 * rename per file inside it, so each Base is handled here. Returns `state` if nothing matches.
 */
export function renamePath(state: DrawerState, oldPath: string, newPath: string): DrawerState {
	const rename = (key: string) =>
		belongsTo(key, oldPath) ? newPath + key.slice(oldPath.length) : key;
	return mapKeys(state, rename);
}

/** Drops every key of the Base at `path`, including its views. */
export function dropPath(state: DrawerState, path: string): DrawerState {
	return mapKeys(state, key => (belongsTo(key, path) ? null : key));
}

/** True when both states hold the same keys in the same order. */
export function sameState(a: DrawerState, b: DrawerState): boolean {
	const same = (x: readonly string[], y: readonly string[]) =>
		x.length === y.length && x.every((key, i) => key === y[i]);
	return same(a.pinned, b.pinned) && same(a.hidden, b.hidden);
}

/** Applies `change` to each key. A null result removes the key. */
function mapKeys(state: DrawerState, change: (key: string) => string | null): DrawerState {
	const map = (keys: readonly string[]) =>
		uniqueStrings(keys.map(key => change(key) ?? undefined));
	const next = { pinned: map(state.pinned), hidden: map(state.hidden) };
	return sameState(next, state) ? state : next;
}
