import {type App, PluginSettingTab, Setting} from 'obsidian'
import {LANGUAGES, messages, type Language} from './i18n'
import type BooksitoutPlugin from './main'

const CONNECT_PAGE = 'https://booksitout.com/settings/obsidian'
const INTERVALS = [1, 5, 15, 30, 60]

export interface BooksitoutSettings {
	folder: string
	language: Language | 'auto'
	intervalInMinutes: number
}

export const DEFAULT_SETTINGS: BooksitoutSettings = {folder: '', language: 'auto', intervalInMinutes: 5}

export class BooksitoutSettingTab extends PluginSettingTab {
	constructor(app: App, private readonly plugin: BooksitoutPlugin) {
		super(app, plugin)
	}

	display(): void {
		const {containerEl, plugin} = this
		const {settings} = plugin
		const t = messages()
		containerEl.empty()

		new Setting(containerEl)
			.setName(t.token)
			.setDesc(t.tokenDescription)
			.addButton(button => button.setButtonText(t.openBooksitout).onClick(() => { window.open(CONNECT_PAGE) }))
			.addText(text => {
				text.inputEl.type = 'password'
				text.setPlaceholder('booksitout_…').setValue(plugin.token).onChange(value => { plugin.token = value })
			})

		new Setting(containerEl)
			.setName(t.folder)
			.setDesc(t.folderDescription)
			.addText(text => text.setPlaceholder(messages(plugin.noteLanguage) === messages('ko') ? '책잇아웃' : 'Booksitout').setValue(settings.folder).onChange(async value => {
				settings.folder = value
				await plugin.save()
			}))

		new Setting(containerEl)
			.setName(t.language)
			.addDropdown(dropdown => dropdown.addOptions({auto: t.languageAuto, ...LANGUAGES}).setValue(settings.language).onChange(async value => {
				settings.language = value as BooksitoutSettings['language']
				await plugin.save()
			}))

		new Setting(containerEl)
			.setName(t.interval)
			.setDesc(t.intervalDescription)
			.addDropdown(dropdown => dropdown.addOptions(Object.fromEntries(INTERVALS.map(count => [String(count), t.minutes(count)]))).setValue(String(settings.intervalInMinutes)).onChange(async value => {
				settings.intervalInMinutes = Number(value)
				await plugin.save()
			}))

		const editedCount = plugin.state.editedBookIds.length
		const status = plugin.lastSyncedAt ? t.lastSynced(new Date(plugin.lastSyncedAt).toLocaleString()) : t.neverSynced
		new Setting(containerEl)
			.setName(t.syncNow)
			.setDesc(editedCount ? `${status} ${t.edited(editedCount)}` : status)
			.addButton(button => button.setButtonText(t.syncNow).setCta().onClick(() => this.run(false)))

		new Setting(containerEl)
			.setName(t.syncAll)
			.setDesc(t.syncAllDescription)
			.addButton(button => button.setButtonText(t.syncAll).onClick(() => this.run(true)))
	}

	private async run(isForced: boolean): Promise<void> {
		await this.plugin.sync({isManual: true, isForced})
		this.display()
	}
}
