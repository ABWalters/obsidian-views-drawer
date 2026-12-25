// Which groups are open on this device. Pure, with no Obsidian imports: the storage is passed in.
// It is kept apart from the plugin data, so each device remembers its own open groups.
// Groups start closed.

export interface DisclosureStorage {
	load(): unknown;
	save(names: string[]): void;
}

export class GroupDisclosure {
	private readonly storage: DisclosureStorage;
	private readonly open: Set<string>;

	constructor(storage: DisclosureStorage) {
		this.storage = storage;
		const saved = storage.load();
		const names = Array.isArray(saved) ? saved : [];
		this.open = new Set(names.filter((name): name is string => typeof name === 'string'));
	}

	isOpen(name: string): boolean {
		return this.open.has(name);
	}

	toggle(name: string): void {
		if (!this.open.delete(name)) this.open.add(name);
		this.persist();
	}

	/** Carries the open state to a group's new name. */
	rename(from: string, to: string): void {
		if (!this.open.delete(from)) return;
		this.open.add(to);
		this.persist();
	}

	/** Forgets a deleted group, so a new group with the same name starts closed. */
	forget(name: string): void {
		if (this.open.delete(name)) this.persist();
	}

	private persist(): void {
		this.storage.save([...this.open]);
	}
}
