// User-defined groups of Bases and views. Pure, with no Obsidian imports.
//
// A group has a name and the keys it holds. A key is in at most one group. Names are trimmed
// and compared without case, so "Tasks" and "tasks" are the same name. Every function returns
// the state it was given when nothing changes.

import type { DrawerState, Group } from './drawer-state.ts';

/** Why a group name cannot be used. */
export type NameProblem = 'empty' | 'taken';

export function cleanName(raw: string): string {
	return raw.trim();
}

function sameName(a: string, b: string): boolean {
	return a.toLowerCase() === b.toLowerCase();
}

/**
 * Why `raw` cannot name a group, or null when it can. `renaming` is the group's current name,
 * which it may keep, including in another letter case.
 */
export function nameProblem(
	state: DrawerState,
	raw: string,
	renaming?: string,
): NameProblem | null {
	const name = cleanName(raw);
	if (name === '') return 'empty';
	const clash = state.groups.some(
		group =>
			sameName(group.name, name) && (renaming === undefined || !sameName(group.name, renaming)),
	);
	return clash ? 'taken' : null;
}

/**
 * Cleans saved or edited groups. A group with a blank name, or a name an earlier group uses,
 * is dropped. A key stays in the first group that lists it. Empty groups are kept.
 */
export function normalizeGroups(groups: readonly Group[]): Group[] {
	const names = new Set<string>();
	const claimed = new Set<string>();
	const result: Group[] = [];
	for (const group of groups) {
		const name = cleanName(group.name);
		const folded = name.toLowerCase();
		if (name === '' || names.has(folded)) continue;
		names.add(folded);
		const items = group.items.filter(key => !claimed.has(key));
		for (const key of items) claimed.add(key);
		result.push({ name, items: [...new Set(items)] });
	}
	return result;
}

/** The name of the group that holds `key`, or null when it has none. */
export function groupOf(state: DrawerState, key: string): string | null {
	return state.groups.find(group => group.items.includes(key))?.name ?? null;
}

function withoutKey(groups: readonly Group[], key: string): Group[] {
	return groups.map(group =>
		group.items.includes(key)
			? { name: group.name, items: group.items.filter(item => item !== key) }
			: group,
	);
}

/**
 * Puts `key` in the group called `raw`, and takes it out of any other group. A group with that
 * name is reused, in any letter case. Otherwise a new group is added at the end. A blank name
 * changes nothing.
 */
export function addToGroup(state: DrawerState, key: string, raw: string): DrawerState {
	const name = cleanName(raw);
	if (name === '') return state;
	const existing = state.groups.find(group => sameName(group.name, name));
	if (existing?.items.includes(key)) return state;

	const groups = withoutKey(state.groups, key);
	const index = groups.findIndex(group => group.name === existing?.name);
	const next =
		index === -1
			? [...groups, { name, items: [key] }]
			: groups.map((group, i) =>
					i === index ? { name: group.name, items: [...group.items, key] } : group,
				);
	return { ...state, groups: next };
}

/** Takes `key` out of its group. The group stays, even when it is empty. */
export function removeFromGroup(state: DrawerState, key: string): DrawerState {
	if (groupOf(state, key) === null) return state;
	return { ...state, groups: withoutKey(state.groups, key) };
}

/** Renames a group. A name that is blank or already used by another group changes nothing. */
export function renameGroup(state: DrawerState, from: string, raw: string): DrawerState {
	const name = cleanName(raw);
	if (name === from || nameProblem(state, name, from) !== null) return state;
	if (!state.groups.some(group => group.name === from)) return state;
	const groups = state.groups.map(group =>
		group.name === from ? { name, items: group.items } : group,
	);
	return { ...state, groups };
}

/** Deletes a group. Its keys are not deleted: they become ungrouped. */
export function deleteGroup(state: DrawerState, name: string): DrawerState {
	if (!state.groups.some(group => group.name === name)) return state;
	return { ...state, groups: state.groups.filter(group => group.name !== name) };
}

/** Moves a group one place up (`step` -1) or down (`step` 1). It stops at either end. */
export function moveGroup(state: DrawerState, name: string, step: -1 | 1): DrawerState {
	const index = state.groups.findIndex(group => group.name === name);
	const target = index + step;
	if (index === -1 || target < 0 || target >= state.groups.length) return state;
	const groups = [...state.groups];
	const [moved] = groups.splice(index, 1);
	if (moved) groups.splice(target, 0, moved);
	return { ...state, groups };
}
