import { Events } from 'obsidian';
import {
	type DrawerState,
	type Placement,
	dropPath,
	renamePath,
	sameState,
	withPlacement,
} from './drawer-state';

/** Event name fired after the saved placements change. */
export const STATE_CHANGED = 'change';

/**
 * Holds the placements in memory, saves them to plugin data, and tells the view to redraw.
 * The rules live in drawer-state.ts. This class only wires them to storage and events.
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
		void this.save({ pinned: [...next.pinned], hidden: [...next.hidden] });
		this.trigger(STATE_CHANGED);
	}
}
