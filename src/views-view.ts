import { ItemView, WorkspaceLeaf, setIcon } from 'obsidian';
import { EMPTY_TEXT, VIEW_ICON, VIEW_TITLE, VIEW_TYPE } from './constants';
import { type BaseIndex, INDEX_CHANGED } from './base-index';
import { type DrawerStore, STATE_CHANGED } from './drawer-store';
import {
	type BaseRow,
	type DrawerLayout,
	type ItemRow,
	type ViewRow,
	buildLayout,
	iconForViewType,
	shownViews,
} from './layout';
import { type MenuTarget, showItemMenu } from './item-menu';
import { bindRow } from './row-press';

/** What the view needs from the plugin. Keeps the view free of plugin wiring. */
export interface ViewsHost {
	readonly index: BaseIndex;
	readonly store: DrawerStore;
	/** Opens a link such as "Folder/Tasks.base" or "Folder/Tasks.base#View name". */
	openLink(linktext: string, newTab?: boolean): Promise<void>;
}

interface RowOptions {
	name: string;
	/** Text shown on the right. */
	flair?: string;
	/** An icon shown before the name. */
	icon?: string;
	active?: boolean;
	target: MenuTarget;
	onTap: () => void;
}

/** A Base's menu heading, with its folder hint when two Bases share the name. */
function menuTitle(base: BaseRow): string {
	return base.hint ? `${base.name} · ${base.hint}` : base.name;
}

/** The sidebar panel that lists Bases and, one level down, their named views. */
export class ViewsView extends ItemView {
	private activePath: string | null = null;
	/** The Base shown on the drill-in page, or null for the list. */
	private drillPath: string | null = null;
	private hiddenOpen = false;
	/** Scroll position to apply after the next render. Null keeps the current one. */
	private pendingScroll: number | null = null;
	/** Scroll position of the list, saved when the drill-in page opens. */
	private listScroll = 0;
	private renderToken = 0;

	constructor(
		leaf: WorkspaceLeaf,
		private readonly host: ViewsHost,
	) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE;
	}

	getDisplayText(): string {
		return VIEW_TITLE;
	}

	getIcon(): string {
		return VIEW_ICON;
	}

	async onOpen(): Promise<void> {
		this.contentEl.addClass('views-drawer');
		this.activePath = this.app.workspace.getActiveFile()?.path ?? null;
		this.registerEvent(this.host.index.on(INDEX_CHANGED, () => void this.render()));
		this.registerEvent(this.host.store.on(STATE_CHANGED, () => void this.render()));
		this.registerEvent(
			this.app.workspace.on('file-open', file => {
				// Keep the last base highlighted when a non-file view takes focus.
				this.activePath = file?.path ?? this.activePath;
				void this.render();
			}),
		);
		await this.render();
	}

	private async render(): Promise<void> {
		const token = ++this.renderToken;
		const entries = await this.host.index.entries();
		if (token !== this.renderToken) return; // A newer render has started.

		const scroll = this.pendingScroll ?? this.contentEl.scrollTop;
		this.pendingScroll = null;
		this.contentEl.empty();
		if (entries.length === 0) {
			this.contentEl.createDiv({ cls: 'views-drawer-empty', text: EMPTY_TEXT });
			return;
		}

		const layout = buildLayout(entries, this.host.store.state);
		const drilled = layout.bases.find(base => base.path === this.drillPath);
		// Back to the list if the Base was deleted, renamed or hidden while open.
		if (drilled && drilled.placement !== 'hidden') {
			this.renderDrill(drilled);
		} else {
			this.drillPath = null;
			this.renderList(layout);
		}
		this.contentEl.scrollTop = scroll;
	}

	private openDrill(path: string): void {
		this.listScroll = this.contentEl.scrollTop;
		this.drillPath = path;
		this.pendingScroll = 0;
		void this.render();
	}

	private closeDrill(): void {
		this.drillPath = null;
		this.pendingScroll = this.listScroll;
		void this.render();
	}

	private toggleHidden(): void {
		this.hiddenOpen = !this.hiddenOpen;
		void this.render();
	}

	private renderList(layout: DrawerLayout): void {
		const list = this.contentEl.createDiv({ cls: 'views-drawer-list' });
		if (layout.pinned.length > 0) {
			this.createLabel(list, 'views-drawer-heading', 'Pinned');
			for (const row of layout.pinned) this.renderItem(list, row);
			if (layout.all.length > 0) {
				this.createLabel(list, 'views-drawer-heading', 'All Bases');
			}
		}
		for (const base of layout.all) this.renderBase(list, base);
		if (layout.hidden.length > 0) this.renderHidden(list, layout.hidden);
	}

	private renderItem(parent: HTMLElement, row: ItemRow): void {
		if (row.kind === 'base') this.renderBase(parent, row);
		else this.renderView(parent, row);
	}

	private renderBase(parent: HTMLElement, base: BaseRow): void {
		const row = this.createRow(parent, {
			name: base.name,
			flair: base.hint,
			active: base.path === this.activePath,
			target: {
				key: base.key,
				kind: 'base',
				placement: base.placement,
				title: menuTitle(base),
			},
			onTap: () => void this.host.openLink(base.key),
		});
		// A Base with one view opens straight away. Hidden Bases are not drilled into.
		if (base.views.length > 1 && base.placement !== 'hidden') {
			this.appendCount(row, base.path, shownViews(base).length);
		}
	}

	private renderView(parent: HTMLElement, view: ViewRow): void {
		this.createRow(parent, {
			name: view.view,
			flair: view.baseLabel,
			target: {
				key: view.key,
				kind: 'view',
				placement: view.placement,
				title: `${view.view}, in ${view.baseLabel}`,
			},
			onTap: () => void this.host.openLink(view.key),
		});
	}

	private renderHidden(parent: HTMLElement, items: ItemRow[]): void {
		const group = parent.createDiv({ cls: 'tree-item nav-folder views-drawer-hidden' });
		const header = group.createDiv({
			cls: 'tree-item-self is-clickable mod-collapsible nav-folder-title',
		});
		const chevronCls = 'tree-item-icon collapse-icon nav-folder-collapse-indicator';
		const chevron = header.createDiv({
			cls: this.hiddenOpen ? chevronCls : `${chevronCls} is-collapsed`,
		});
		setIcon(chevron, 'right-triangle');
		header.createDiv({ cls: 'tree-item-inner nav-folder-title-content', text: 'Hidden' });
		header
			.createDiv({ cls: 'tree-item-flair-outer' })
			.createSpan({ cls: 'tree-item-flair', text: String(items.length) });
		header.addEventListener('click', () => this.toggleHidden());

		if (!this.hiddenOpen) return;
		const children = group.createDiv({ cls: 'tree-item-children nav-folder-children' });
		for (const item of items) this.renderItem(children, item);
	}

	/** The drill-in page for one Base: a back control, the Base, then its visible views. */
	private renderDrill(base: BaseRow): void {
		const page = this.contentEl.createDiv({ cls: 'views-drawer-drill' });

		const back = page.createDiv({
			cls: 'tree-item-self is-clickable mod-collapsible views-drawer-back',
		});
		setIcon(back.createDiv({ cls: 'tree-item-icon' }), 'chevron-left');
		back.createDiv({ cls: 'tree-item-inner', text: 'All Bases' });
		back.addEventListener('click', () => this.closeDrill());

		const title = this.createLabel(page, 'views-drawer-title', base.name);
		if (base.hint) title.createSpan({ cls: 'views-drawer-title-hint', text: base.hint });

		const list = page.createDiv({ cls: 'views-drawer-list' });
		this.createRow(list, {
			name: 'Open base',
			icon: VIEW_ICON,
			active: base.path === this.activePath,
			target: { key: base.key, kind: 'base', placement: base.placement, title: menuTitle(base) },
			onTap: () => void this.host.openLink(base.key),
		});
		const views = shownViews(base);
		for (const view of views) {
			this.createRow(list, {
				name: view.view,
				icon: iconForViewType(view.type),
				target: {
					key: view.key,
					kind: 'view',
					placement: view.placement,
					title: `${view.view}, in ${view.baseLabel}`,
				},
				onTap: () => void this.host.openLink(view.key),
			});
		}
		if (views.length === 0) {
			page.createDiv({
				cls: 'views-drawer-empty',
				text: 'All views in this Base are hidden. Unhide them under Hidden.',
			});
		}
	}

	/** A heading or title. It is a tree row, so its text lines up with the rows' text. */
	private createLabel(parent: HTMLElement, cls: string, text: string): HTMLElement {
		const label = parent.createDiv({ cls: `tree-item-self ${cls}` });
		return label.createDiv({ cls: 'tree-item-inner', text });
	}

	/** Creates one row. Tap and long-press (or right-click) are wired here. */
	private createRow(parent: HTMLElement, options: RowOptions): HTMLElement {
		const item = parent.createDiv({ cls: 'tree-item nav-file' });
		const row = item.createDiv({
			cls: 'tree-item-self is-clickable nav-file-title views-drawer-row',
		});
		if (options.target.placement === 'hidden') row.addClass('views-drawer-muted');
		if (options.active) row.addClass('is-active');
		if (options.icon) setIcon(row.createDiv({ cls: 'tree-item-icon' }), options.icon);
		row.createDiv({ cls: 'tree-item-inner nav-file-title-content', text: options.name });
		if (options.flair) {
			row
				.createDiv({ cls: 'tree-item-flair-outer' })
				.createSpan({ cls: 'tree-item-flair', text: options.flair });
		}
		bindRow(row, {
			onTap: options.onTap,
			onMenu: (x, y) => showItemMenu({ x, y }, options.target, this.host),
		});
		return row;
	}

	/** The wide count button. Its tap drills in and does not open the Base. */
	private appendCount(row: HTMLElement, path: string, count: number): void {
		const button = row.createDiv({ cls: 'views-drawer-count is-clickable' });
		button.setAttribute('aria-label', `Show ${count} views`);
		button.createSpan({ text: String(count) });
		setIcon(button.createSpan({ cls: 'views-drawer-count-icon' }), 'chevron-right');
		button.addEventListener('click', event => {
			event.stopPropagation();
			this.openDrill(path);
		});
	}
}
