import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PendingDrops } from '../src/pending-drops.ts';

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

test('a deleted path is dropped once it stays missing for the delay', async () => {
	const dropped: string[] = [];
	const pending = new PendingDrops(() => false, path => dropped.push(path), 10);
	pending.schedule('a.base');
	assert.deepEqual(dropped, []);
	await wait(30);
	assert.deepEqual(dropped, ['a.base']);
});

test('a path that is created again before the delay is kept', async () => {
	const dropped: string[] = [];
	const pending = new PendingDrops(() => true, path => dropped.push(path), 10);
	pending.schedule('a.base');
	await wait(30);
	assert.deepEqual(dropped, []);
});

test('scheduling again restarts the wait, so only one drop runs', async () => {
	const dropped: string[] = [];
	const pending = new PendingDrops(() => false, path => dropped.push(path), 20);
	pending.schedule('a.base');
	await wait(10);
	pending.schedule('a.base');
	await wait(15);
	assert.deepEqual(dropped, []);
	await wait(30);
	assert.deepEqual(dropped, ['a.base']);
});

test('clear cancels every wait', async () => {
	const dropped: string[] = [];
	const pending = new PendingDrops(() => false, path => dropped.push(path), 10);
	pending.schedule('a.base');
	pending.schedule('b.base');
	pending.clear();
	await wait(30);
	assert.deepEqual(dropped, []);
});
