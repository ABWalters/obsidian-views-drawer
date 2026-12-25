import { Menu } from 'obsidian';
import type { Placement } from './drawer-state';
import { showGroupPicker } from './group-menu';
import type { ViewsHost } from './views-view';

export interface MenuTarget {
	/** The item's key, which is also its link text. */
	key: string;
	kind: 'base' | 'view';
	placement: Placement;
	/** Name of the user group that holds the item, or null. */
	group: string | null;
	/** Heading that says which item the menu acts on. */
	title: string;
}

/** Shows Obsidian's own menu for one Base or view, at a screen position. */
export function showItemMenu(
	position: { x: number; y: number },
	target: MenuTarget,
	host: ViewsHost,
): void {
	const pinned = target.placement === 'pinned';
	const hidden = target.placement === 'hidden';
	const menu = new Menu();

	menu.addItem(item => item.setTitle(target.title).setIsLabel(true));

	menu.addItem(item =>
		item
			.setTitle('Open in new tab')
			.setIcon('file-plus')
			.onClick(() => void host.openLink(target.key, true)),
	);
	menu.addSeparator();
	menu.addItem(item =>
		item
			.setTitle('Move to group…')
			.setIcon('folder-input')
			.onClick(() => showGroupPicker(position, target, host)),
	);
	menu.addItem(item =>
		item
			.setTitle(pinned ? 'Unpin' : 'Pin to top')
			.setIcon(pinned ? 'pin-off' : 'pin')
			.onClick(() => host.store.setPlacement(target.key, pinned ? 'none' : 'pinned')),
	);
	menu.addItem(item =>
		item
			.setTitle(hidden ? `Unhide ${target.kind}` : `Hide ${target.kind}`)
			.setIcon(hidden ? 'eye' : 'eye-off')
			.onClick(() => host.store.setPlacement(target.key, hidden ? 'none' : 'hidden')),
	);
	menu.showAtPosition(position);
}
