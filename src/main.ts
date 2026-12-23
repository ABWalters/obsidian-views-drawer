import { Platform, Plugin, WorkspaceMobileDrawer } from 'obsidian';
import { VIEW_TYPE } from './constants';
import { BaseIndex } from './base-index';
import { ViewsView, type ViewsHost } from './views-view';

interface SavedData {
	expanded?: unknown;
}

export default class ViewsDrawerPlugin extends Plugin implements ViewsHost {
	readonly index = new BaseIndex(this.app);
	private readonly expanded = new Set<string>();

	async onload(): Promise<void> {
		const saved = (await this.loadData()) as SavedData | null;
		if (Array.isArray(saved?.expanded)) {
			for (const path of saved.expanded) {
				if (typeof path === 'string') this.expanded.add(path);
			}
		}

		this.registerView(VIEW_TYPE, leaf => new ViewsView(leaf, this));

		this.addCommand({
			id: 'open-views',
			name: 'Open Views',
			callback: () => void this.revealViews(),
		});

		this.app.workspace.onLayoutReady(() => void this.placeViewsLeaf());
	}

	isExpanded(path: string): boolean {
		return this.expanded.has(path);
	}

	setExpanded(path: string, expanded: boolean): void {
		if (expanded) this.expanded.add(path);
		else this.expanded.delete(path);
		void this.saveData({ expanded: [...this.expanded] });
	}

	async openLink(linktext: string): Promise<void> {
		// `false` reuses the main-area leaf. The drawer is not a target.
		await this.app.workspace.openLinkText(linktext, '', false);
		// On mobile the drawer covers the base. Close it so the base is visible.
		if (Platform.isMobile) this.mobileDrawer()?.collapse();
	}

	/** Adds the Views tab to the left sidebar once, without taking focus. */
	private async placeViewsLeaf(): Promise<void> {
		// ensureSideLeaf returns the existing leaf after a reload, so nothing is duplicated.
		await this.app.workspace.ensureSideLeaf(VIEW_TYPE, 'left', { active: false, reveal: false });
		// Register vault listeners after layout is ready, so startup creates do not flood them.
		this.index.attach(this);
	}

	private async revealViews(): Promise<void> {
		await this.app.workspace.ensureSideLeaf(VIEW_TYPE, 'left', { active: true, reveal: true });
		if (Platform.isMobile) this.mobileDrawer()?.expand();
	}

	/**
	 * The left split is a collapsible drawer only on mobile. On desktop, the sidebar is left alone.
	 */
	private mobileDrawer(): WorkspaceMobileDrawer | null {
		if (!Platform.isMobile) return null;
		return this.app.workspace.leftSplit as WorkspaceMobileDrawer;
	}
}
