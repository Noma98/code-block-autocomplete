import {
	App,
	Editor,
	EditorPosition,
	EditorSuggest,
	EditorSuggestContext,
	EditorSuggestTriggerInfo,
	Plugin,
} from 'obsidian';
import { findLanguage, getMatch, Item } from './suggest';

// 문서화되지 않은 내부 API: 현재 선택된 항목을 확정한다
interface SuggestInternals {
	suggestions?: { useSelectedItem(evt: KeyboardEvent): boolean };
}

class CodeSuggest extends EditorSuggest<Item> {
	private items: Item[] = [];

	constructor(app: App) {
		super(app);
		this.scope.register([], 'Tab', (evt) => {
			(this as unknown as SuggestInternals).suggestions?.useSelectedItem(evt);
			return false;
		});
	}

	onTrigger(cursor: EditorPosition, editor: Editor): EditorSuggestTriggerInfo | null {
		const lang = findLanguage((n) => editor.getLine(n), cursor.line);
		if (lang === null) return null;

		const line = editor.getLine(cursor.line);
		const before = line.slice(0, cursor.ch);
		const match = getMatch(lang, before, line.slice(cursor.ch));
		if (!match) return null;

		this.items = match.items;
		return {
			start: { line: cursor.line, ch: match.from },
			end: cursor,
			query: before.slice(match.from),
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

export default class CodeFenceAutocompletePlugin extends Plugin {
	onload(): void {
		this.registerEditorSuggest(new CodeSuggest(this.app));
	}
}
