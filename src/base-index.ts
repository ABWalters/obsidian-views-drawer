import { App, Component, Events, TAbstractFile, TFile, TFolder, parseYaml } from 'obsidian';
import { BASE_EXTENSION } from './constants';
import { type BaseEntry, type BaseView, sortBases, viewsFrom } from './parse';

/** Event name fired whenever the set of Bases, or their view names, may have changed. */
export const INDEX_CHANGED = 'change';

interface CachedViews {
	mtime: number;
	views: BaseView[];
}

export function isBaseFile(file: TAbstractFile): file is TFile {
	return file instanceof TFile && file.extension === BASE_EXTENSION;
}

/** Lists the vault's Bases and caches each file's views until it changes. */
export class BaseIndex extends Events {
	private readonly cache = new Map<string, CachedViews>();

	constructor(private readonly app: App) {
		super();
	}

	async entries(): Promise<BaseEntry[]> {
		const files = this.app.vault.getFiles().filter(isBaseFile);
		const entries = await Promise.all(files.map(file => this.describe(file)));
		return sortBases(entries);
	}

	/** Keeps the index in step with vault changes. Registration ends with `owner`. */
	attach(owner: Component): void {
		const { vault } = this.app;
		const notifiesFor = (file: TAbstractFile) => isBaseFile(file) || file instanceof TFolder;

		owner.registerEvent(
			vault.on('create', file => {
				if (notifiesFor(file)) this.trigger(INDEX_CHANGED);
			}),
		);
		owner.registerEvent(
			vault.on('modify', file => {
				if (isBaseFile(file)) this.trigger(INDEX_CHANGED);
			}),
		);
		owner.registerEvent(
			vault.on('delete', file => {
				this.cache.delete(file.path);
				if (notifiesFor(file)) this.trigger(INDEX_CHANGED);
			}),
		);
		owner.registerEvent(
			vault.on('rename', (file, oldPath) => {
				this.cache.delete(oldPath);
				if (notifiesFor(file)) this.trigger(INDEX_CHANGED);
			}),
		);
	}

	private async describe(file: TFile): Promise<BaseEntry> {
		return {
			path: file.path,
			name: file.basename,
			folder: file.parent && !file.parent.isRoot() ? file.parent.path : '',
			views: await this.viewsOf(file),
		};
	}

	private async viewsOf(file: TFile): Promise<BaseView[]> {
		const cached = this.cache.get(file.path);
		if (cached && cached.mtime === file.stat.mtime) return cached.views;

		let views: BaseView[] = [];
		try {
			views = viewsFrom(parseYaml(await this.app.vault.cachedRead(file)));
		} catch {
			// Malformed YAML or an unreadable file: still list the base, with no views.
			views = [];
		}
		this.cache.set(file.path, { mtime: file.stat.mtime, views });
		return views;
	}
}
