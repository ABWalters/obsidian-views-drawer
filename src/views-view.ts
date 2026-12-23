import { ItemView, WorkspaceLeaf, setIcon } from 'obsidian';
import { EMPTY_TEXT, VIEW_ICON, VIEW_TITLE, VIEW_TYPE } from './constants';
import type { BaseIndex } from './base-index';
import type { BaseEntry } from './parse';

/** What the view needs from the plugin. Keeps the view free of plugin wiring. */
export interface ViewsHost {
	readonly index: BaseIndex;
	isExpanded(path: string): boolean;
	setExpanded(path: string, expanded: boolean): void;
	/** Opens a link such as "Folder/Tasks.base" or "Folder/Tasks.base#View name". */
	openLink(linktext: string): Promise<void>;
}

/** The sidebar panel that lists Bases and their named views. */
export class ViewsView extends ItemView {
	private activePath: string | null = null;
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
		this.registerEvent(this.host.index.on('change', () => void this.render()));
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

		this.contentEl.empty();
		if (entries.length === 0) {
			this.contentEl.createDiv({ cls: 'views-drawer-empty', text: EMPTY_TEXT });
			return;
		}
		const list = this.contentEl.createDiv({ cls: 'nav-files-container views-drawer-list' });
		for (const entry of entries) this.renderEntry(list, entry);
	}

	private renderEntry(parent: HTMLElement, entry: BaseEntry): void {
		const expandable = entry.views.length > 1;
		const expanded = expandable && this.host.isExpanded(entry.path);
		const item = parent.createDiv({ cls: expandable ? 'tree-item nav-folder' : 'tree-item nav-file' });

		const row = item.createDiv({
			cls: expandable
				? 'tree-item-self is-clickable mod-collapsible nav-folder-title'
				: 'tree-item-self is-clickable nav-file-title',
		});
		if (entry.path === this.activePath) row.addClass('is-active');
		row.addEventListener('click', () => void this.host.openLink(entry.path));

		if (expandable) {
			const toggle = row.createDiv({
				cls: expanded
					? 'tree-item-icon collapse-icon nav-folder-collapse-indicator'
					: 'tree-item-icon collapse-icon nav-folder-collapse-indicator is-collapsed',
			});
			setIcon(toggle, 'right-triangle');
			toggle.addEventListener('click', event => {
				// Toggle expansion without also opening the base.
				event.stopPropagation();
				this.host.setExpanded(entry.path, !expanded);
				void this.render();
			});
		}

		row.createDiv({
			cls: expandable ? 'tree-item-inner nav-folder-title-content' : 'tree-item-inner nav-file-title-content',
			text: entry.name,
		});
		if (entry.folder) {
			row
				.createDiv({ cls: 'tree-item-flair-outer' })
				.createSpan({ cls: 'tree-item-flair', text: entry.folder });
		}

		if (expanded) this.renderViews(item, entry);
	}

	private renderViews(item: HTMLElement, entry: BaseEntry): void {
		const children = item.createDiv({ cls: 'tree-item-children nav-folder-children' });
		for (const view of entry.views) {
			const child = children.createDiv({ cls: 'tree-item nav-file' });
			const row = child.createDiv({ cls: 'tree-item-self is-clickable nav-file-title' });
			row.createDiv({ cls: 'tree-item-inner nav-file-title-content', text: view });
			row.addEventListener('click', () => void this.host.openLink(`${entry.path}#${view}`));
		}
	}
}
