import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reloadOutcome, startupOutcome } from '../src/load-outcome.ts';

test('an unreadable data.json blocks saving at startup', () => {
	assert.equal(startupOutcome(undefined, true), 'unreadable');
});

test('a missing data.json, or saved data, loads at startup', () => {
	assert.equal(startupOutcome(null, false), 'load');
	assert.equal(startupOutcome(undefined, false), 'load');
	assert.equal(startupOutcome({ pinned: [] }, true), 'load');
});

test('an external reload ignores null and undefined, and adopts real data', () => {
	assert.equal(reloadOutcome(undefined), 'ignore');
	assert.equal(reloadOutcome(null), 'ignore');
	assert.equal(reloadOutcome({ groups: [] }), 'load');
});
