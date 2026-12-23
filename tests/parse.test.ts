import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type BaseEntry, sortBases, viewNamesFrom } from '../src/parse.ts';

test('viewNamesFrom keeps named views in order and skips the rest', () => {
	const data = {
		views: [
			{ type: 'table', name: 'All notes' },
			{ type: 'cards' },
			{ type: 'list', name: '  Open  ' },
			'not a view',
			{ name: 7 },
		],
	};
	assert.deepEqual(viewNamesFrom(data), ['All notes', 'Open']);
});

test('viewNamesFrom returns no views for malformed or empty data', () => {
	assert.deepEqual(viewNamesFrom(null), []);
	assert.deepEqual(viewNamesFrom('just text'), []);
	assert.deepEqual(viewNamesFrom({ views: 'nope' }), []);
});

test('sortBases orders by name, ignoring case, then by path', () => {
	const entry = (path: string, name: string): BaseEntry => ({
		path,
		name,
		folder: '',
		views: [],
	});
	const sorted = sortBases([
		entry('b/Zeta.base', 'Zeta'),
		entry('a/alpha.base', 'alpha'),
		entry('z/Alpha.base', 'Alpha'),
	]).map(e => e.path);
	assert.deepEqual(sorted, ['a/alpha.base', 'z/Alpha.base', 'b/Zeta.base']);
});
