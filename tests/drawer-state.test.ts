import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
	EMPTY_STATE,
	dropPath,
	itemKey,
	placementOf,
	renamePath,
	stateFrom,
	withPlacement,
} from '../src/drawer-state.ts';

test('stateFrom keeps string keys and ignores other saved fields', () => {
	const saved = {
		pinned: ['a.base', 7, 'b.base#Open', 'a.base'],
		hidden: ['c.base'],
		expanded: ['a.base'],
	};
	assert.deepEqual(stateFrom(saved), {
		pinned: ['a.base', 'b.base#Open'],
		hidden: ['c.base'],
		groups: [],
	});
	assert.deepEqual(stateFrom('junk'), EMPTY_STATE);
});

test('stateFrom counts a key saved in both lists as hidden', () => {
	const state = stateFrom({ pinned: ['a.base'], hidden: ['a.base'] });
	assert.equal(placementOf(state, 'a.base'), 'hidden');
	assert.deepEqual(state.pinned, []);
});

test('pinning unhides a key, and hiding unpins it', () => {
	let state = withPlacement(EMPTY_STATE, 'a.base', 'hidden');
	state = withPlacement(state, 'a.base', 'pinned');
	assert.equal(placementOf(state, 'a.base'), 'pinned');
	assert.deepEqual(state.hidden, []);

	state = withPlacement(state, 'a.base', 'hidden');
	assert.equal(placementOf(state, 'a.base'), 'hidden');
	assert.deepEqual(state.pinned, []);
});

test('pinned keys keep the order in which they were pinned', () => {
	let state = withPlacement(EMPTY_STATE, 'z.base', 'pinned');
	state = withPlacement(state, 'a.base', 'pinned');
	assert.deepEqual(state.pinned, ['z.base', 'a.base']);
});

test('withPlacement returns the same state when nothing changes', () => {
	const state = withPlacement(EMPTY_STATE, 'a.base', 'pinned');
	assert.equal(withPlacement(state, 'a.base', 'pinned'), state);
	assert.equal(withPlacement(state, 'b.base', 'none'), state);
});

test('renamePath moves a Base key and its view keys, and leaves similar paths alone', () => {
	const state = {
		pinned: [itemKey('Old/Tasks.base', 'Today')],
		hidden: ['Old/Tasks.base', 'Old/Tasks.base.bak'],
		groups: [],
	};
	const renamed = renamePath(state, 'Old/Tasks.base', 'New/Tasks.base');
	assert.deepEqual(renamed, {
		pinned: ['New/Tasks.base#Today'],
		hidden: ['New/Tasks.base', 'Old/Tasks.base.bak'],
		groups: [],
	});
});

test('renamePath returns the same state when no key matches', () => {
	const state = { pinned: ['a.base'], hidden: [], groups: [] };
	assert.equal(renamePath(state, 'b.base', 'c.base'), state);
});

test('dropPath removes a deleted Base and all of its views', () => {
	const state = {
		pinned: ['a.base#One', 'a.base.bak'],
		hidden: ['a.base', 'b.base#Two'],
		groups: [],
	};
	assert.deepEqual(dropPath(state, 'a.base'), {
		pinned: ['a.base.bak'],
		hidden: ['b.base#Two'],
		groups: [],
	});
	assert.equal(dropPath(state, 'missing.base'), state);
});

test('stateFrom reads groups, skipping blank and repeated names', () => {
	const state = stateFrom({
		groups: [
			{ name: ' Work ', items: ['a.base', 'b.base#Open'] },
			{ name: 'work', items: ['c.base'] },
			{ name: '   ', items: ['d.base'] },
			'junk',
			{ name: 'Home', items: [] },
		],
	});
	assert.deepEqual(state.groups, [
		{ name: 'Work', items: ['a.base', 'b.base#Open'] },
		{ name: 'Home', items: [] },
	]);
});

test('a key listed in two groups stays in the first one', () => {
	const state = stateFrom({
		groups: [
			{ name: 'One', items: ['a.base'] },
			{ name: 'Two', items: ['a.base', 'b.base'] },
		],
	});
	assert.deepEqual(state.groups, [
		{ name: 'One', items: ['a.base'] },
		{ name: 'Two', items: ['b.base'] },
	]);
});

test('renamePath and dropPath update group items and keep empty groups', () => {
	const state = {
		pinned: [],
		hidden: [],
		groups: [
			{ name: 'Work', items: ['Old/Tasks.base', 'Old/Tasks.base#Today'] },
			{ name: 'Empty', items: [] },
		],
	};
	assert.deepEqual(renamePath(state, 'Old/Tasks.base', 'New/Tasks.base').groups, [
		{ name: 'Work', items: ['New/Tasks.base', 'New/Tasks.base#Today'] },
		{ name: 'Empty', items: [] },
	]);
	assert.deepEqual(dropPath(state, 'Old/Tasks.base').groups, [
		{ name: 'Work', items: [] },
		{ name: 'Empty', items: [] },
	]);
});
