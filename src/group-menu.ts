// The menus for moving an item to a group, and for editing a group's heading.

import { Menu } from 'obsidian';
import type { MenuTarget } from './item-menu';
import { NameModal } from './name-modal';
import { type GroupDisclosure } from './group-disclosure';
import { nameProblem } from './groups';
import type { ViewsHost } from './views-view';

/** Lists the groups for one item, with the item's current group ticked. */
export function showGroupPicker(
	position: { x: number; y: number },
	target: MenuTarget,
	host: ViewsHost,
): void {
	const { store } = host;
	const menu = new Menu();

	menu.addItem(item => item.setTitle(`Move “${target.title}” to`).setIsLabel(true));
	for (const group of store.state.groups) {
		menu.addItem(item =>
			item
				.setTitle(group.name)
				.setIcon('folder')
				.setChecked(group.name === target.group)
				.onClick(() => store.addToGroup(target.key, group.name)),
		);
	}
	menu.addSeparator();
	menu.addItem(item =>
		item
			.setTitle('New group…')
			.setIcon('folder-plus')
			.onClick(() =>
				new NameModal(host.app, {
					title: 'New group',
					initial: '',
					submit: 'Create',
					check: value => nameProblem(store.state, value),
					onSubmit: name => store.addToGroup(target.key, name),
				}).open(),
			),
	);
	menu.addItem(item =>
		item
			.setTitle('Remove from group')
			.setIcon('x')
			.onClick(() => store.removeFromGroup(target.key)),
	);
	menu.showAtPosition(position);
}

/** The menu for a group heading: rename, reorder, or delete. Deleting never deletes files. */
export function showGroupMenu(
	position: { x: number; y: number },
	name: string,
	host: ViewsHost,
	disclosure: GroupDisclosure,
): void {
	const { store } = host;
	const menu = new Menu();

	menu.addItem(item => item.setTitle(name).setIsLabel(true));
	menu.addItem(item =>
		item
			.setTitle('Rename…')
			.setIcon('pencil')
			.onClick(() =>
				new NameModal(host.app, {
					title: 'Rename group',
					initial: name,
					submit: 'Rename',
					check: value => nameProblem(store.state, value, name),
					onSubmit: next => {
						store.renameGroup(name, next);
						disclosure.rename(name, next);
					},
				}).open(),
			),
	);
	menu.addItem(item =>
		item
			.setTitle('Move up')
			.setIcon('arrow-up')
			.onClick(() => store.moveGroup(name, -1)),
	);
	menu.addItem(item =>
		item
			.setTitle('Move down')
			.setIcon('arrow-down')
			.onClick(() => store.moveGroup(name, 1)),
	);
	menu.addSeparator();
	menu.addItem(item =>
		item
			.setTitle('Delete group')
			.setIcon('trash-2')
			.setWarning(true)
			.onClick(() => {
				store.deleteGroup(name);
				disclosure.forget(name);
			}),
	);
	menu.showAtPosition(position);
}
