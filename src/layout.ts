// Turns Bases and saved placements into the rows the panel shows. Pure, with no Obsidian imports.

import type { BaseEntry } from './parse';
// The .ts extension lets `node --test` load this file directly, as the tests do.
import { type DrawerState, type Placement, itemKey, placementOf } from './drawer-state.ts';
import { groupOf } from './groups.ts';

/** A Base. Its `key` is its path, which is also the link that opens it. */
export interface BaseRow {
	kind: 'base';
	key: string;
	path: string;
	name: string;
	placement: Placement;
	/** Name of the user group that holds this Base, or null. */
	group: string | null;
	/** Folder text shown after the name, only when another Base has the same name. */
	hint: string;
	/** Every named view in file order, including hidden ones. */
	views: ViewRow[];
}

/** A view. Its `key` is "path#view name", which is also the link that opens it. */
export interface ViewRow {
	kind: 'view';
	key: string;
	/** Path of the Base that holds the view. */
	path: string;
	view: string;
	type: string;
	placement: Placement;
	/** Name of the user group that holds this view, or null. */
	group: string | null;
	/** The Base's name, with its hint when it has one. Shown in the Pinned and Hidden groups. */
	baseLabel: string;
}

export type ItemRow = BaseRow | ViewRow;

/** A user group. Its items are the ones not pinned or hidden, sorted A to Z. */
export interface GroupRow {
	name: string;
	items: ItemRow[];
}

type NamedBase = Pick<BaseEntry, 'path' | 'name' | 'folder'>;

export interface DrawerLayout {
	/** Every Base in list order. The drill-in page reads from here. */
	bases: BaseRow[];
	/** Pinned Bases and views, in the order they were pinned. */
	pinned: ItemRow[];
	/** User groups, in the user's order. Empty groups are kept. */
	groups: GroupRow[];
	/** Bases with no placement and no group, in list order. */
	all: BaseRow[];
	/** Hidden Bases, and hidden views of Bases that are not hidden, in list order. */
	hidden: ItemRow[];
}

/** The views of a Base that are not hidden. These show on its drill-in page and in its count. */
export function shownViews(base: BaseRow): ViewRow[] {
	return base.views.filter(view => view.placement !== 'hidden');
}

/**
 * Builds the layout. Each item sits in one place only:
 * - a pinned Base is listed under Pinned and nowhere else;
 * - a pinned view is listed under Pinned and also stays in its Base;
 * - a hidden Base leaves the list, and so do its views, which are not listed separately;
 * - a hidden view leaves its Base's drill-in page and appears under Hidden;
 * - a grouped Base or view is listed under its group, unless it is pinned or hidden.
 *   Unpinning or unhiding it returns it to its group.
 */
export function buildLayout(entries: readonly BaseEntry[], state: DrawerState): DrawerLayout {
	const hints = hintsFor(entries);
	const bases = entries.map(entry => baseRow(entry, state, hints.get(entry.path) ?? ''));

	const byKey = new Map<string, ItemRow>();
	for (const base of bases) {
		byKey.set(base.key, base);
		for (const view of base.views) byKey.set(view.key, view);
	}

	const pinned: ItemRow[] = [];
	for (const key of state.pinned) {
		const row = byKey.get(key);
		// A view of a hidden Base is hidden with its Base. Skip it here as well.
		if (!row || byKey.get(row.path)?.placement === 'hidden') continue;
		pinned.push(row);
	}

	const groups = state.groups.map(group => ({
		name: group.name,
		items: group.items
			.map(key => byKey.get(key))
			.filter((row): row is ItemRow => isGroupedRow(row, byKey))
			.sort(byLabel),
	}));

	const all = bases.filter(base => base.placement === 'none' && base.group === null);

	const hidden: ItemRow[] = [];
	for (const base of bases) {
		if (base.placement === 'hidden') {
			hidden.push(base);
			continue;
		}
		for (const view of base.views) {
			if (view.placement === 'hidden') hidden.push(view);
		}
	}

	return { bases, pinned, groups, all, hidden };
}

/**
 * True when a grouped item is listed in its group: it is not pinned or hidden, and its Base
 * is not hidden.
 */
function isGroupedRow(row: ItemRow | undefined, byKey: Map<string, ItemRow>): row is ItemRow {
	if (!row || row.placement !== 'none') return false;
	return byKey.get(row.path)?.placement !== 'hidden';
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function labelOf(row: ItemRow): string {
	return row.kind === 'base' ? row.name : row.view;
}

function byLabel(a: ItemRow, b: ItemRow): number {
	return collator.compare(labelOf(a), labelOf(b));
}

function baseRow(entry: BaseEntry, state: DrawerState, hint: string): BaseRow {
	const path = entry.path;
	const baseLabel = hint ? `${entry.name} · ${hint}` : entry.name;
	const base: BaseRow = {
		kind: 'base',
		key: path,
		path,
		name: entry.name,
		placement: placementOf(state, path),
		group: groupOf(state, path),
		hint,
		views: [],
	};
	base.views = entry.views.map(view => {
		const key = itemKey(path, view.name);
		return {
			kind: 'view',
			key,
			path,
			view: view.name,
			type: view.type,
			placement: placementOf(state, key),
			group: groupOf(state, key),
			baseLabel,
		};
	});
	return base;
}

/**
 * For each group of Bases that share a name, the part of the folder path that differs.
 * The folder parts shared by the whole group are dropped. Bases with unique names get no hint.
 */
export function hintsFor(entries: readonly NamedBase[]): Map<string, string> {
	const groups = new Map<string, NamedBase[]>();
	for (const entry of entries) {
		groups.set(entry.name, [...(groups.get(entry.name) ?? []), entry]);
	}

	const hints = new Map<string, string>();
	for (const group of groups.values()) {
		if (group.length < 2) continue;
		const folders = group.map(entry => (entry.folder ? entry.folder.split('/') : []));
		const shared = sharedPrefixLength(folders);
		group.forEach((entry, i) => {
			const rest = (folders[i] ?? []).slice(shared).join('/');
			// A Base whose folder is entirely shared still needs a label: use its full folder.
			hints.set(entry.path, rest || entry.folder || 'vault root');
		});
	}
	return hints;
}

function sharedPrefixLength(lists: string[][]): number {
	const shortest = Math.min(...lists.map(list => list.length));
	let length = 0;
	while (length < shortest) {
		const part = lists[0]?.[length];
		if (!lists.every(list => list[length] === part)) break;
		length++;
	}
	return length;
}

const ICON_BY_VIEW_TYPE: Record<string, string> = {
	table: 'table',
	cards: 'layout-grid',
	list: 'list',
	map: 'map',
};

/** The Lucide icon for a view type. Unknown types get a plain file icon. */
export function iconForViewType(type: string): string {
	return ICON_BY_VIEW_TYPE[type] ?? 'file';
}
