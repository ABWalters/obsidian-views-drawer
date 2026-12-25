import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { BaseEntry } from '../src/parse.ts';
import {
	type DrawerState,
	EMPTY_STATE,
	itemKey,
	withPlacement,
} from '../src/drawer-state.ts';
import { addToGroup, renameGroup } from '../src/groups.ts';
import { buildLayout, hintsFor, shownViews } from '../src/layout.ts';

const tasks: BaseEntry = {
	path: 'Habits/Tasks.base',
	name: 'Tasks',
	folder: 'Habits',
	views: [
		{ name: 'Today', type: 'list' },
		{ name: 'Week', type: 'table' },
	],
};
const notes: BaseEntry = {
	path: 'Notes.base',
	name: 'Notes',
	folder: '',
	views: [{ name: 'All', type: 'table' }],
};
const entries = [notes, tasks];

function state(partial: Partial<DrawerState>): DrawerState {
	return { ...EMPTY_STATE, ...partial };
}

test('a pinned Base appears only under Pinned', () => {
	const layout = buildLayout(entries, state({ pinned: ['Notes.base'] }));
	assert.deepEqual(
		layout.pinned.map(row => row.key),
		['Notes.base'],
	);
	assert.deepEqual(
		layout.all.map(row => row.key),
		['Habits/Tasks.base'],
	);
});

test('a pinned view appears under Pinned with its Base name, and stays in its Base', () => {
	const key = itemKey(tasks.path, 'Today');
	const layout = buildLayout(entries, state({ pinned: [key] }));
	const [row] = layout.pinned;
	assert.equal(row?.kind, 'view');
	assert.equal(row?.kind === 'view' && row.baseLabel, 'Tasks');
	const base = layout.bases.find(b => b.path === tasks.path);
	assert.deepEqual(
		shownViews(base!).map(v => v.view),
		['Today', 'Week'],
	);
});

test('hidden views leave the drill-in page and appear under Hidden', () => {
	const key = itemKey(tasks.path, 'Week');
	const layout = buildLayout(entries, state({ hidden: [key] }));
	const base = layout.bases.find(b => b.path === tasks.path)!;
	assert.deepEqual(
		shownViews(base).map(v => v.view),
		['Today'],
	);
	assert.deepEqual(
		layout.hidden.map(row => row.key),
		[key],
	);
});

test('a hidden Base leaves the list, and its views are not listed separately', () => {
	const layout = buildLayout(
		entries,
		state({ hidden: [tasks.path, itemKey(tasks.path, 'Today')] }),
	);
	assert.deepEqual(
		layout.all.map(row => row.key),
		['Notes.base'],
	);
	assert.deepEqual(
		layout.hidden.map(row => row.key),
		[tasks.path],
	);
});

test('a pinned view of a hidden Base is not shown under Pinned', () => {
	const layout = buildLayout(
		entries,
		state({ pinned: [itemKey(tasks.path, 'Today')], hidden: [tasks.path] }),
	);
	assert.deepEqual(layout.pinned, []);
});

test('pinned items keep the order in which they were pinned', () => {
	const layout = buildLayout(
		entries,
		state({ pinned: [itemKey(tasks.path, 'Week'), 'Notes.base'] }),
	);
	assert.deepEqual(
		layout.pinned.map(row => row.key),
		['Habits/Tasks.base#Week', 'Notes.base'],
	);
});

test('a saved key for a deleted Base or view is ignored', () => {
	const layout = buildLayout(entries, state({ pinned: ['gone.base', 'Notes.base#Old'] }));
	assert.deepEqual(layout.pinned, []);
});

test('hints show only the part of the folder that differs for shared names', () => {
	const hints = hintsFor([
		{ path: 'Home/Projects.base', name: 'Projects', folder: 'Home' },
		{ path: 'Work/Projects.base', name: 'Projects', folder: 'Work' },
		{ path: 'Notes.base', name: 'Notes', folder: '' },
	]);
	assert.equal(hints.get('Home/Projects.base'), 'Home');
	assert.equal(hints.get('Work/Projects.base'), 'Work');
	assert.equal(hints.has('Notes.base'), false);
});

test('a Base in a folder shared by the whole group keeps a label', () => {
	const hints = hintsFor([
		{ path: 'Area/Plan.base', name: 'Plan', folder: 'Area' },
		{ path: 'Area/Sub/Plan.base', name: 'Plan', folder: 'Area/Sub' },
	]);
	assert.equal(hints.get('Area/Plan.base'), 'Area');
	assert.equal(hints.get('Area/Sub/Plan.base'), 'Sub');
});

test('a clashing Base shows its hint on its row and in its pinned view label', () => {
	const home: BaseEntry = {
		path: 'Home/Projects.base',
		name: 'Projects',
		folder: 'Home',
		views: [{ name: 'Open', type: 'list' }],
	};
	const work: BaseEntry = { ...home, path: 'Work/Projects.base', folder: 'Work' };
	const layout = buildLayout(
		[home, work],
		state({ pinned: ['Work/Projects.base#Open'] }),
	);
	assert.equal(layout.all.find(b => b.path === home.path)?.hint, 'Home');
	assert.equal(layout.pinned[0]?.kind === 'view' && layout.pinned[0].baseLabel, 'Projects · Work');
});

test('groups keep their order, and their items are sorted A to Z', () => {
	let grouped = addToGroup(EMPTY_STATE, 'Notes.base', 'Zeta');
	grouped = addToGroup(grouped, itemKey(tasks.path, 'Week'), 'Alpha');
	grouped = addToGroup(grouped, tasks.path, 'Alpha');
	const layout = buildLayout(entries, grouped);
	assert.deepEqual(
		layout.groups.map(group => group.name),
		['Zeta', 'Alpha'],
	);
	assert.deepEqual(
		layout.groups[1]?.items.map(row => row.key),
		[tasks.path, itemKey(tasks.path, 'Week')],
	);
	assert.deepEqual(layout.all, []);
});

test('a grouped view is listed in its group with its Base name, and stays in its Base', () => {
	const grouped = addToGroup(EMPTY_STATE, itemKey(tasks.path, 'Today'), 'Work');
	const layout = buildLayout(entries, grouped);
	const [row] = layout.groups[0]?.items ?? [];
	assert.equal(row?.kind === 'view' && row.baseLabel, 'Tasks');
	const base = layout.bases.find(b => b.path === tasks.path);
	assert.equal(base && shownViews(base).length, 2);
});

test('pinned and hidden items leave their group, and return to it when unpinned', () => {
	const grouped = addToGroup(EMPTY_STATE, 'Notes.base', 'Work');
	const pinned = withPlacement(grouped, 'Notes.base', 'pinned');
	assert.deepEqual(buildLayout(entries, pinned).groups[0]?.items, []);
	assert.deepEqual(
		buildLayout(entries, pinned).pinned.map(row => row.key),
		['Notes.base'],
	);

	const hidden = withPlacement(grouped, 'Notes.base', 'hidden');
	assert.deepEqual(buildLayout(entries, hidden).groups[0]?.items, []);

	const back = withPlacement(hidden, 'Notes.base', 'none');
	assert.deepEqual(
		buildLayout(entries, back).groups[0]?.items.map(row => row.key),
		['Notes.base'],
	);
});

test('a grouped view of a hidden Base is not listed in its group', () => {
	const grouped = addToGroup(EMPTY_STATE, itemKey(tasks.path, 'Week'), 'Work');
	const layout = buildLayout(entries, withPlacement(grouped, tasks.path, 'hidden'));
	assert.deepEqual(layout.groups[0]?.items, []);
});

test('an empty group is kept, and a renamed group keeps its items', () => {
	const grouped = renameGroup(addToGroup(EMPTY_STATE, 'Notes.base', 'Work'), 'Work', 'Office');
	const layout = buildLayout(entries, grouped);
	assert.deepEqual(
		layout.groups.map(group => [group.name, group.items.length]),
		[['Office', 1]],
	);
	assert.equal(buildLayout(entries, EMPTY_STATE).groups.length, 0);
});

test('saved groups are kept in the layout when there are no Bases', () => {
	const grouped = addToGroup(EMPTY_STATE, 'Gone.base', 'Work');
	const layout = buildLayout([], renameGroup(grouped, 'Work', 'Office'));
	assert.deepEqual(
		layout.groups.map(group => [group.name, group.items.length]),
		[['Office', 0]],
	);
});
