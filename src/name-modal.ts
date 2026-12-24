import { App, Modal, Notice, Setting } from 'obsidian';
import { type NameProblem, cleanName } from './groups.ts';

export interface NameOptions {
	title: string;
	/** The name shown first. Empty for a new group. */
	initial: string;
	/** The label of the confirm button. */
	submit: string;
	/** Says why a typed name cannot be used, or null when it can. */
	check: (value: string) => NameProblem | null;
	onSubmit: (name: string) => void;
}

const MESSAGES: Record<NameProblem, string> = {
	empty: 'Enter a group name.',
	taken: 'That group name is already used.',
};

/** Asks for a group name. Nothing changes unless the name passes the check. */
export class NameModal extends Modal {
	private input!: HTMLInputElement;

	constructor(
		app: App,
		private readonly options: NameOptions,
	) {
		super(app);
	}

	onOpen(): void {
		this.setTitle(this.options.title);
		new Setting(this.contentEl).setName('Name').addText(text => {
			text.setValue(this.options.initial).setPlaceholder('Group name');
			text.inputEl.addEventListener('keydown', event => {
				if (event.key !== 'Enter') return;
				event.preventDefault();
				this.submit();
			});
			this.input = text.inputEl;
		});
		new Setting(this.contentEl)
			.addButton(button => button.setButtonText('Cancel').onClick(() => this.close()))
			.addButton(button =>
				button
					.setButtonText(this.options.submit)
					.setCta()
					.onClick(() => this.submit()),
			);
		this.input.focus();
		this.input.select();
	}

	private submit(): void {
		const problem = this.options.check(this.input.value);
		if (problem) {
			new Notice(MESSAGES[problem]);
			return;
		}
		this.options.onSubmit(cleanName(this.input.value));
		this.close();
	}
}
