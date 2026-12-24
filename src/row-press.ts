// Tap and menu gestures for one row. Obsidian's typings have no long-press event, and
// iOS WKWebView may not send `contextmenu` on a long press, so touch uses its own timer.

/** How long a finger must rest before the menu opens. */
export const LONG_PRESS_MS = 500;
/**
 * Ignores a second open within this window. A browser's own `contextmenu` can follow
 * our long-press timer for the same press, and that must not open a second menu.
 */
const REOPEN_GUARD_MS = 800;

export interface RowActions {
	onTap: () => void;
	/** Opens the item menu at a screen position. */
	onMenu: (x: number, y: number) => void;
}

/**
 * Binds a tap and a menu gesture to a row. A right-click (desktop) or a long press (touch)
 * opens the menu. A long press never also counts as a tap.
 */
export function bindRow(row: HTMLElement, actions: RowActions): void {
	let timer: number | undefined;
	// Set when a long press opened the menu. The tap that may follow is ignored.
	let pressed = false;
	let lastOpen = 0;

	const open = (x: number, y: number) => {
		const now = Date.now();
		if (now - lastOpen < REOPEN_GUARD_MS) return;
		lastOpen = now;
		actions.onMenu(x, y);
	};
	const cancel = () => {
		window.clearTimeout(timer);
		timer = undefined;
	};

	row.addEventListener(
		'touchstart',
		event => {
			cancel();
			pressed = false;
			const touch = event.touches[0];
			if (!touch || event.touches.length > 1) return;
			timer = window.setTimeout(() => {
				timer = undefined;
				pressed = true;
				open(touch.clientX, touch.clientY);
			}, LONG_PRESS_MS);
		},
		{ passive: true },
	);
	// Moving the finger is a scroll, not a press.
	row.addEventListener('touchmove', cancel, { passive: true });
	row.addEventListener('touchcancel', () => {
		cancel();
		pressed = false;
	});
	row.addEventListener('touchend', event => {
		cancel();
		// Stop the synthetic click that would follow a long press.
		if (pressed) event.preventDefault();
	});

	row.addEventListener('contextmenu', event => {
		event.preventDefault();
		open(event.clientX, event.clientY);
	});

	row.addEventListener('click', () => {
		if (pressed) {
			pressed = false;
			return;
		}
		actions.onTap();
	});
}
