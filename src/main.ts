import {
	App,
	Editor,
	EditorPosition,
	EditorSuggest,
	EditorSuggestContext,
	EditorSuggestTriggerInfo,
	KeymapEventHandler,
	Plugin,
} from 'obsidian';
import { DEFAULT_SETTINGS, Settings, SettingsTab } from './settings';
import { complete, Item } from './suggest';

// 문서화되지 않은 내부 API
interface SuggestInternals {
	suggestions?: { useSelectedItem(evt: KeyboardEvent): boolean };
}
interface ScopeInternals {
	keys?: (KeymapEventHandler & { key: string | null; modifiers: string | null })[];
}

class CodeSuggest extends EditorSuggest<Item> {
	private items: Item[] = [];

	constructor(app: App, private getSettings: () => Settings) {
		super(app);

		// 기본 Enter 동작을 제거해야 설정에 따라 줄바꿈을 허용할 수 있다
		const keys = (this.scope as unknown as ScopeInternals).keys ?? [];
		for (const handler of [...keys]) {
			if (handler.key === 'Enter' && !handler.modifiers) this.scope.unregister(handler);
		}

		const accept = (evt: KeyboardEvent) => {
			(this as unknown as SuggestInternals).suggestions?.useSelectedItem(evt);
			return false;
		};
		this.scope.register([], 'Tab', accept);
		this.scope.register([], 'Enter', (evt) => {
			if (this.getSettings().acceptWithEnter) return accept(evt);
			this.close();
			return undefined; // 에디터가 줄바꿈을 처리한다
		});
	}

	onTrigger(cursor: EditorPosition, editor: Editor): EditorSuggestTriggerInfo | null {
		const match = complete((n) => editor.getLine(n), cursor.line, cursor.ch, this.getSettings());
		if (!match) return null;

		this.items = match.items;
		return {
			start: { line: cursor.line, ch: match.from },
			end: cursor,
			query: editor.getLine(cursor.line).slice(match.from, cursor.ch),
		};
	}

	getSuggestions(_context: EditorSuggestContext): Item[] {
		return this.items;
	}

	renderSuggestion(item: Item, el: HTMLElement): void {
		el.setText(item.label);
	}

	selectSuggestion(item: Item): void {
		if (!this.context) return;
		const { editor, start, end } = this.context;
		editor.replaceRange(item.insert, start, end);
		editor.setCursor({ line: start.line, ch: start.ch + item.cursor });
		this.close();
	}
}

export default class CodeBlockAutocompletePlugin extends Plugin {
	settings: Settings = DEFAULT_SETTINGS;

	async onload(): Promise<void> {
		const saved = (await this.loadData()) as Partial<Settings> | null;
		this.settings = {
			...DEFAULT_SETTINGS,
			...saved,
			disabled: [...(saved?.disabled ?? [])],
			customWords: { ...saved?.customWords },
		};
		this.addSettingTab(new SettingsTab(this.app, this));
		this.registerEditorSuggest(new CodeSuggest(this.app, () => this.settings));
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}
}
