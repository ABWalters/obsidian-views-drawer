import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type BaseEntry, sortBases, viewsFrom } from '../src/parse.ts';

test('viewsFrom keeps named views with their types and skips the rest', () => {
	const data = {
		views: [
			{ type: 'table', name: 'All notes' },
			{ type: 'cards' },
			{ type: 'list', name: '  Open  ' },
			'not a view',
			{ name: 7 },
		],
	};
	assert.deepEqual(viewsFrom(data), [
		{ name: 'All notes', type: 'table' },
		{ name: 'Open', type: 'list' },
	]);
});

test('viewsFrom gives an empty type when the YAML has none', () => {
	assert.deepEqual(viewsFrom({ views: [{ name: 'Plain', type: 3 }] }), [
		{ name: 'Plain', type: '' },
	]);
});

test('viewsFrom returns no views for malformed or empty data', () => {
	assert.deepEqual(viewsFrom(null), []);
	assert.deepEqual(viewsFrom('just text'), []);
	assert.deepEqual(viewsFrom({ views: 'nope' }), []);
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
