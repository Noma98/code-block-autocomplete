import { App, PluginSettingTab, Setting, SettingDefinitionGroup, SettingDefinitionRender } from 'obsidian';
import type CodeBlockAutocompletePlugin from './main';
import { DEFAULT_OPTIONS, LANGUAGES, Options } from './suggest';

export interface Settings extends Options {
	acceptWithEnter: boolean;
}

export const DEFAULT_SETTINGS: Settings = { ...DEFAULT_OPTIONS, acceptWithEnter: true };

interface SettingRow {
	name: string;
	desc: string;
	render: (setting: Setting) => void;
}

export class SettingsTab extends PluginSettingTab {
	constructor(app: App, private plugin: CodeBlockAutocompletePlugin) {
		super(app, plugin);
	}

	// Obsidian 1.13.0 이상: 설정 검색에 노출되고 이 정의로 화면이 그려진다
	getSettingDefinitions(): (SettingDefinitionRender | SettingDefinitionGroup)[] {
		return [
			...this.generalSettings(),
			{ type: 'group', heading: 'Languages', items: this.languageSettings() },
		];
	}

	// Obsidian 1.13.0 미만에서만 호출된다
	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		const addRow = ({ name, desc, render }: SettingRow) =>
			render(new Setting(containerEl).setName(name).setDesc(desc));

		this.generalSettings().forEach(addRow);
		new Setting(containerEl).setName('Languages').setHeading();
		this.languageSettings().forEach(addRow);
	}

	private generalSettings(): SettingRow[] {
		const settings = this.plugin.settings;
		return [
			{
				name: 'Accept with enter',
				desc: 'When off, only tab or click accepts a suggestion and enter adds a new line.',
				render: (setting) => {
					setting.addToggle((toggle) =>
						toggle.setValue(settings.acceptWithEnter).onChange(async (value) => {
							settings.acceptWithEnter = value;
							await this.plugin.saveSettings();
						})
					);
				},
			},
			{
				name: 'Characters before suggesting',
				desc: 'How many letters to type before keywords appear.',
				render: (setting) => {
					setting.addDropdown((dropdown) =>
						dropdown
							.addOptions({ '1': '1', '2': '2', '3': '3' })
							.setValue(String(settings.minChars))
							.onChange(async (value) => {
								settings.minChars = Number(value);
								await this.plugin.saveSettings();
							})
					);
				},
			},
			{
				name: 'Suggest inside comments',
				desc: 'When on, keywords also appear while you write comments.',
				render: (setting) => {
					setting.addToggle((toggle) =>
						toggle.setValue(settings.suggestInComments).onChange(async (value) => {
							settings.suggestInComments = value;
							await this.plugin.saveSettings();
						})
					);
				},
			},
			{
				name: 'Suggest inside strings',
				desc: 'When on, suggestions also appear while you write text in quotes.',
				render: (setting) => {
					setting.addToggle((toggle) =>
						toggle.setValue(settings.suggestInStrings).onChange(async (value) => {
							settings.suggestInStrings = value;
							await this.plugin.saveSettings();
						})
					);
				},
			},
		];
	}

	private languageSettings(): SettingRow[] {
		const settings = this.plugin.settings;
		return LANGUAGES.map((lang) => ({
			name: lang,
			desc: 'Turn suggestions on or off, and add your own words separated by spaces.',
			render: (setting) => {
				setting
					.addText((text) =>
						text
							.setPlaceholder('Extra words')
							.setValue(settings.customWords[lang] ?? '')
							.onChange(async (value) => {
								settings.customWords[lang] = value;
								await this.plugin.saveSettings();
							})
					)
					.addToggle((toggle) =>
						toggle.setValue(!settings.disabled.includes(lang)).onChange(async (on) => {
							settings.disabled = settings.disabled.filter((l) => l !== lang);
							if (!on) settings.disabled.push(lang);
							await this.plugin.saveSettings();
						})
					);
			},
		}));
	}
}
