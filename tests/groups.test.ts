import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_STATE, type DrawerState } from '../src/drawer-state.ts';
import {
	addToGroup,
	deleteGroup,
	groupOf,
	moveGroup,
	nameProblem,
	removeFromGroup,
	renameGroup,
} from '../src/groups.ts';

const names = (state: DrawerState) => state.groups.map(group => group.name);

test('addToGroup creates a group at the end and moves the key out of its old group', () => {
	let state = addToGroup(EMPTY_STATE, 'a.base', 'Work');
	state = addToGroup(state, 'b.base', 'Home');
	state = addToGroup(state, 'a.base', ' Home ');
	assert.deepEqual(state.groups, [
		{ name: 'Work', items: [] },
		{ name: 'Home', items: ['b.base', 'a.base'] },
	]);
	assert.equal(groupOf(state, 'a.base'), 'Home');
});

test('addToGroup reuses a group whose name differs only in case', () => {
	const state = addToGroup(EMPTY_STATE, 'a.base', 'Work');
	assert.deepEqual(names(addToGroup(state, 'b.base', 'WORK')), ['Work']);
});

test('addToGroup ignores a blank name and returns the same state for a key already there', () => {
	const state = addToGroup(EMPTY_STATE, 'a.base', 'Work');
	assert.equal(addToGroup(state, 'b.base', '   '), state);
	assert.equal(addToGroup(state, 'a.base', 'work'), state);
});

test('renameGroup refuses a name another group uses, but allows a change of case', () => {
	let state = addToGroup(EMPTY_STATE, 'a.base', 'Work');
	state = addToGroup(state, 'b.base', 'Home');
	assert.equal(renameGroup(state, 'Work', 'home'), state);
	assert.equal(renameGroup(state, 'Work', '  '), state);
	assert.deepEqual(names(renameGroup(state, 'Work', 'WORK')), ['WORK', 'Home']);
	assert.deepEqual(renameGroup(state, 'Work', 'Office').groups[0], {
		name: 'Office',
		items: ['a.base'],
	});
});

test('removeFromGroup leaves the group in place, even when it is empty', () => {
	const state = addToGroup(EMPTY_STATE, 'a.base', 'Work');
	const after = removeFromGroup(state, 'a.base');
	assert.deepEqual(after.groups, [{ name: 'Work', items: [] }]);
	assert.equal(removeFromGroup(after, 'a.base'), after);
});

test('deleteGroup makes its keys ungrouped and keeps other groups', () => {
	let state = addToGroup(EMPTY_STATE, 'a.base', 'Work');
	state = addToGroup(state, 'b.base', 'Home');
	state = deleteGroup(state, 'Work');
	assert.equal(groupOf(state, 'a.base'), null);
	assert.deepEqual(names(state), ['Home']);
	assert.equal(deleteGroup(state, 'Work'), state);
});

test('moveGroup swaps a group with its neighbour and stops at the ends', () => {
	let state = addToGroup(EMPTY_STATE, 'a.base', 'One');
	state = addToGroup(state, 'b.base', 'Two');
	state = addToGroup(state, 'c.base', 'Three');
	assert.deepEqual(names(moveGroup(state, 'Three', -1)), ['One', 'Three', 'Two']);
	assert.deepEqual(names(moveGroup(state, 'Two', 1)), ['One', 'Three', 'Two']);
	assert.equal(moveGroup(state, 'One', -1), state);
	assert.equal(moveGroup(state, 'Three', 1), state);
});

test('nameProblem reports an empty name, and a name in use by another group', () => {
	const state = addToGroup(EMPTY_STATE, 'a.base', 'Work');
	assert.equal(nameProblem(state, '  '), 'empty');
	assert.equal(nameProblem(state, 'work'), 'taken');
	assert.equal(nameProblem(state, 'work', 'Work'), null);
	assert.equal(nameProblem(state, 'Home'), null);
});
