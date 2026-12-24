// Tap and menu gestures for one row. The menu opens on `contextmenu`, which is a right-click on
// desktop and a long press on touch devices. The tap that a touch long press can still produce
// is suppressed, so the Base is not opened as well.

export interface RowActions {
	onTap: () => void;
	/** Opens the item menu at a screen position. Omit it for a row with no menu. */
	onMenu?: (x: number, y: number) => void;
}

/** Binds a tap and a menu gesture to a row. */
export function bindRow(row: HTMLElement, actions: RowActions): void {
	// True from touchstart until touchend or touchcancel.
	let touching = false;
	// Set when a touch-started contextmenu opened the menu. The click that may follow is ignored.
	let suppress = false;

	row.addEventListener('touchstart', () => {
		touching = true;
		suppress = false;
	}, { passive: true });

	row.addEventListener('contextmenu', event => {
		const onMenu = actions.onMenu;
		if (!onMenu) return;
		event.preventDefault(); // Stop the native callout or menu.
		if (touching) suppress = true;
		onMenu(event.clientX, event.clientY);
	});

	row.addEventListener('touchend', event => {
		touching = false;
		if (suppress) event.preventDefault(); // Stop the synthetic click after a long press.
	});

	row.addEventListener('touchcancel', () => {
		touching = false;
		suppress = false;
	});

	row.addEventListener('click', () => {
		if (suppress) {
			suppress = false;
			return;
		}
		actions.onTap();
	});
}
