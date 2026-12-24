import { Notice, Platform, Plugin, WorkspaceMobileDrawer } from 'obsidian';
import { BASE_EXTENSION, UNREADABLE_TEXT, VIEW_TYPE } from './constants';
import { BaseIndex } from './base-index';
import { DrawerStore } from './drawer-store';
import { type DrawerState, stateFrom } from './drawer-state';
import { PendingDrops } from './pending-drops';
import { reloadOutcome, startupOutcome } from './load-outcome';
import { ViewsView, type ViewsHost } from './views-view';

export default class ViewsDrawerPlugin extends Plugin implements ViewsHost {
	readonly index = new BaseIndex(this.app);
	store!: DrawerStore;
	private pendingDrops!: PendingDrops;
	/** True while data.json exists but could not be read. Saving would erase it, so it stops. */
	private saveBlocked = false;

	async onload(): Promise<void> {
		const loaded: unknown = await this.loadData();
		const dataPath = `${this.manifest.dir ?? ''}/data.json`;
		const fileExists = await this.app.vault.adapter.exists(dataPath);
		this.saveBlocked = startupOutcome(loaded, fileExists) === 'unreadable';
		if (this.saveBlocked) new Notice(UNREADABLE_TEXT);
		this.store = new DrawerStore(data => this.save(data), stateFrom(loaded));
		this.pendingDrops = new PendingDrops(
			path => this.app.vault.getAbstractFileByPath(path) !== null,
			path => this.store.dropPath(path),
		);

		// Registered here, not after layout, so no early rename or delete is missed.
		this.followRenames();

		this.registerView(VIEW_TYPE, leaf => new ViewsView(leaf, this));

		this.addCommand({
			id: 'open-views',
			name: 'Open Views',
			callback: () => void this.revealViews(),
		});

		this.app.workspace.onLayoutReady(() => void this.placeViewsLeaf());
	}

	onunload(): void {
		this.pendingDrops.clear();
	}

	/**
	 * Called when data.json changes outside this plugin, such as by sync. Adopts the new data.
	 * A file that cannot be read is ignored, so the plugin keeps its state.
	 */
	onExternalSettingsChange(): void {
		void this.loadData().then(data => {
			if (reloadOutcome(data) === 'ignore') return;
			this.saveBlocked = false;
			this.store.reload(stateFrom(data));
		});
	}

	private async save(data: DrawerState): Promise<void> {
		if (!this.saveBlocked) await this.saveData(data);
	}

	/** Opens a link in the main area, or in a new tab. The drawer is not a target. */
	async openLink(linktext: string, newTab = false): Promise<void> {
		// `false` reuses the main-area leaf.
		await this.app.workspace.openLinkText(linktext, '', newTab ? 'tab' : false);
		// On mobile the drawer covers the base. Close it so the base is visible.
		if (Platform.isMobile) this.mobileDrawer()?.collapse();
	}

	/** Adds the Views tab to the left sidebar once, without taking focus. */
	private async placeViewsLeaf(): Promise<void> {
		// ensureSideLeaf returns the existing leaf after a reload, so nothing is duplicated.
		await this.app.workspace.ensureSideLeaf(VIEW_TYPE, 'left', { active: false, reveal: false });
		// Register index listeners after layout is ready, so startup creates do not flood them.
		this.index.attach(this);
	}

	/** Moves saved keys on rename. Drops them on delete, once the path stays missing. */
	private followRenames(): void {
		const { vault } = this.app;
		this.registerEvent(
			vault.on('rename', (file, oldPath) => this.store.renamePath(oldPath, file.path)),
		);
		this.registerEvent(
			vault.on('delete', file => {
				if (file.path.endsWith(`.${BASE_EXTENSION}`)) this.pendingDrops.schedule(file.path);
			}),
		);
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
