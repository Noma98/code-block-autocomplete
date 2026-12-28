import { App, PluginSettingTab, Setting } from 'obsidian';
import type CodeBlockAutocompletePlugin from './main';
import { DEFAULT_OPTIONS, LANGUAGES, Options } from './suggest';

export interface Settings extends Options {
	acceptWithEnter: boolean;
}

export const DEFAULT_SETTINGS: Settings = { ...DEFAULT_OPTIONS, acceptWithEnter: true };

export class SettingsTab extends PluginSettingTab {
	constructor(app: App, private plugin: CodeBlockAutocompletePlugin) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		const settings = this.plugin.settings;
		containerEl.empty();

		new Setting(containerEl)
			.setName('Accept with enter')
			.setDesc('When off, only tab or click accepts a suggestion and enter adds a new line.')
			.addToggle((toggle) =>
				toggle.setValue(settings.acceptWithEnter).onChange(async (value) => {
					settings.acceptWithEnter = value;
					await this.plugin.saveSettings();
				})
			);

		new Setting(containerEl)
			.setName('Characters before suggesting')
			.setDesc('How many letters to type before keywords appear.')
			.addDropdown((dropdown) =>
				dropdown
					.addOptions({ '1': '1', '2': '2', '3': '3' })
					.setValue(String(settings.minChars))
					.onChange(async (value) => {
						settings.minChars = Number(value);
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName('Suggest inside comments')
			.setDesc('When on, keywords also appear while you write comments.')
			.addToggle((toggle) =>
				toggle.setValue(settings.suggestInComments).onChange(async (value) => {
					settings.suggestInComments = value;
					await this.plugin.saveSettings();
				})
			);

		new Setting(containerEl).setName('Languages').setHeading();

		for (const lang of LANGUAGES) {
			new Setting(containerEl)
				.setName(lang)
				.setDesc('Turn suggestions on or off, and add your own words separated by spaces.')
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
		}
	}
}
