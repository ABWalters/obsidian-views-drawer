// Pure helpers with no Obsidian imports, so they can be tested directly.

export interface BaseEntry {
	/** Vault path, for example "Projects/Tasks.base". */
	path: string;
	/** File name without the .base extension. */
	name: string;
	/** Parent folder path, or "" for the vault root. */
	folder: string;
	/** Named views defined in the file, in file order. */
	views: BaseView[];
}

export interface BaseView {
	/** The view name, as used in the "path#name" link. */
	name: string;
	/** The YAML `type`, such as "table", "list", "cards" or "map". "" when missing. */
	type: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Returns the named views from parsed `.base` YAML.
 * A view needs a non-empty `name` to be linked, so unnamed views are skipped.
 * Anything malformed yields an empty list.
 */
export function viewsFrom(data: unknown): BaseView[] {
	if (!isRecord(data) || !Array.isArray(data.views)) return [];
	return data.views.flatMap((view: unknown): BaseView[] => {
		if (!isRecord(view) || typeof view.name !== 'string') return [];
		const name = view.name.trim();
		if (!name) return [];
		const type = typeof view.type === 'string' ? view.type.trim() : '';
		return [{ name, type }];
	});
}

/** Sorts by name, ignoring case. Files with the same name are ordered by path. */
export function sortBases(entries: BaseEntry[]): BaseEntry[] {
	return [...entries].sort(
		(a, b) =>
			a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true }) ||
			a.path.localeCompare(b.path),
	);
}
