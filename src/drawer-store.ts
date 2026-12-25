import { Events } from 'obsidian';
import {
	type DrawerState,
	type Placement,
	dropPath,
	renamePath,
	sameState,
	withPlacement,
} from './drawer-state';
import {
	addToGroup,
	deleteGroup,
	moveGroup,
	removeFromGroup,
	renameGroup,
} from './groups';

/** Event name fired after the saved placements change. */
export const STATE_CHANGED = 'change';

/**
 * Holds the placements and groups in memory, saves them to plugin data, and tells the view to
 * redraw. The rules live in drawer-state.ts and groups.ts. This class only wires them to storage.
 */
export class DrawerStore extends Events {
	state: DrawerState;

	constructor(
		private readonly save: (data: DrawerState) => Promise<void>,
		initial: DrawerState,
	) {
		super();
		this.state = initial;
	}

	setPlacement(key: string, placement: Placement): void {
		this.update(withPlacement(this.state, key, placement));
	}

	addToGroup(key: string, name: string): void {
		this.update(addToGroup(this.state, key, name));
	}

	removeFromGroup(key: string): void {
		this.update(removeFromGroup(this.state, key));
	}

	renameGroup(from: string, to: string): void {
		this.update(renameGroup(this.state, from, to));
	}

	deleteGroup(name: string): void {
		this.update(deleteGroup(this.state, name));
	}

	moveGroup(name: string, step: -1 | 1): void {
		this.update(moveGroup(this.state, name, step));
	}

	renamePath(oldPath: string, newPath: string): void {
		this.update(renamePath(this.state, oldPath, newPath));
	}

	dropPath(path: string): void {
		this.update(dropPath(this.state, path));
	}

	/**
	 * Replaces the state with data saved elsewhere, such as by sync. Does not save, so the
	 * file that changed is not written back.
	 */
	reload(state: DrawerState): void {
		if (sameState(state, this.state)) return;
		this.state = state;
		this.trigger(STATE_CHANGED);
	}

	private update(next: DrawerState): void {
		if (next === this.state) return;
		this.state = next;
		void this.save(next);
		this.trigger(STATE_CHANGED);
	}
}
