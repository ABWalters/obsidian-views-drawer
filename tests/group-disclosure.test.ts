import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type DisclosureStorage, GroupDisclosure } from '../src/group-disclosure.ts';

function memory(saved: unknown = null): DisclosureStorage & { saved: unknown } {
	const storage = {
		saved: null as unknown,
		load: () => saved,
		save(names: string[]) {
			storage.saved = names;
		},
	};
	return storage;
}

test('groups start closed, and toggling saves the open ones on this device', () => {
	const storage = memory();
	const disclosure = new GroupDisclosure(storage);
	assert.equal(disclosure.isOpen('Work'), false);
	disclosure.toggle('Work');
	assert.equal(disclosure.isOpen('Work'), true);
	assert.deepEqual(storage.saved, ['Work']);
	disclosure.toggle('Work');
	assert.deepEqual(storage.saved, []);
});

test('the open groups are read from storage, ignoring other values', () => {
	const disclosure = new GroupDisclosure(memory(['Work', 7, null]));
	assert.equal(disclosure.isOpen('Work'), true);
	assert.equal(new GroupDisclosure(memory('junk')).isOpen('Work'), false);
});

test('rename carries the open state to the new name, and forget drops it', () => {
	const storage = memory(['Work']);
	const disclosure = new GroupDisclosure(storage);
	disclosure.rename('Work', 'Office');
	assert.equal(disclosure.isOpen('Work'), false);
	assert.equal(disclosure.isOpen('Office'), true);
	disclosure.forget('Office');
	assert.deepEqual(storage.saved, []);
});
