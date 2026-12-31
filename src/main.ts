import {Notice, Plugin} from 'obsidian'
import {BooksitoutApi, UnauthorizedError} from './api'
import {ConnectModal} from './connectModal'
import {appLanguage, messages, type Language} from './i18n'
import {BooksitoutSettingTab, DEFAULT_SETTINGS, type BooksitoutSettings} from './settings'
import {sync, type SyncState} from './sync'

const TOKEN_SECRET_ID = 'booksitout-api-token'
const TOKEN_PATTERN = /^booksitout_[0-9A-Za-z]+$/
const LAST_SYNCED_KEY = 'booksitout-last-synced-at'
const TICK_IN_MS = 30_000

interface PluginData {
	settings?: Partial<BooksitoutSettings>
	state?: Partial<SyncState>
}

export default class BooksitoutPlugin extends Plugin {
	settings: BooksitoutSettings = {...DEFAULT_SETTINGS}
	state: SyncState = {hashes: {}, editedBookIds: []}
	private lastTriedAt = 0
	private isSyncing = false
	private rejectedToken: string | null = null // 거절된 토큰으로 계속 요청하지 않게

	async onload(): Promise<void> {
		await this.loadAll()
		this.addSettingTab(new BooksitoutSettingTab(this.app, this))
		this.addCommand({id: 'sync', name: messages().syncNow, callback: () => this.sync({isManual: true, isForced: false})})
		this.addCommand({id: 'sync-all', name: messages().syncAll, callback: () => this.sync({isManual: true, isForced: true})})

		// 책잇아웃 설정의 연결 버튼이 여는 주소: obsidian://booksitout?token=…
		this.registerObsidianProtocolHandler('booksitout', ({token}) => {
			if (!token || !TOKEN_PATTERN.test(token)) return
			new ConnectModal(this.app, this.token !== '', () => {
				this.token = token
				void this.sync({isManual: true, isForced: false})
			}).open()
		})

		this.app.workspace.onLayoutReady(() => {
			void this.syncIfDue()
			this.registerInterval(window.setInterval(() => void this.syncIfDue(), TICK_IN_MS))
			// 휴대폰은 뒤에 있는 동안 타이머가 멈추므로 다시 열 때 확인
			this.registerDomEvent(document, 'visibilitychange', () => void this.syncIfDue())
		})
	}

	get token(): string {
		return this.app.secretStorage.getSecret(TOKEN_SECRET_ID) ?? ''
	}

	set token(value: string) {
		this.app.secretStorage.setSecret(TOKEN_SECRET_ID, value.trim())
	}

	get noteLanguage(): Language {
		return this.settings.language === 'auto' ? appLanguage() : this.settings.language
	}

	/** data.json 에 두면 동기화할 때마다 파일이 바뀌어 git 이나 Obsidian Sync 에 계속 잡힘 */
	get lastSyncedAt(): number {
		return Number(this.app.loadLocalStorage(LAST_SYNCED_KEY) ?? 0)
	}

	async save(): Promise<void> {
		const data: PluginData = {settings: this.settings, state: this.state}
		await this.saveData(data)
	}

	/** 다른 기기가 바꾼 data.json 이 vault 동기화로 들어왔을 때 */
	async onExternalSettingsChange(): Promise<void> {
		if (!this.isSyncing) await this.loadAll()
	}

	async sync({isManual, isForced}: {isManual: boolean, isForced: boolean}): Promise<void> {
		const t = messages()
		const token = this.token
		if (!token) {
			if (isManual) new Notice(t.noToken)
			return
		}
		if (this.isSyncing) return
		this.isSyncing = true
		this.lastTriedAt = Date.now()
		const stateBefore = JSON.stringify(this.state)
		try {
			const {created, updated, removed} = await sync(this.app, new BooksitoutApi(token, this.noteLanguage), this.state, {
				folder: this.settings.folder,
				hint: messages(this.noteLanguage).noteHint,
				isForced,
			})
			this.app.saveLocalStorage(LAST_SYNCED_KEY, Date.now())
			this.rejectedToken = null
			if (isManual) new Notice(created + updated + removed ? t.done(created, updated, removed) : t.upToDate)
		} catch (error) {
			if (error instanceof UnauthorizedError) {
				if (isManual || this.rejectedToken !== token) new Notice(t.unauthorized)
				this.rejectedToken = token
			} else {
				console.error('Booksitout sync failed', error)
				if (isManual) new Notice(t.failed)
			}
		} finally {
			if (JSON.stringify(this.state) !== stateBefore) await this.save() // 실패해도 중간까지 맞춘 노트는 기억
			this.isSyncing = false
		}
	}

	private async syncIfDue(): Promise<void> {
		if (document.visibilityState === 'hidden' || this.token === this.rejectedToken) return
		if (Date.now() - this.lastTriedAt < this.settings.intervalInMinutes * 60_000) return
		await this.sync({isManual: false, isForced: false})
	}

	private async loadAll(): Promise<void> {
		const data = await this.loadData() as PluginData | null
		this.settings = {...DEFAULT_SETTINGS, ...data?.settings}
		this.state = {hashes: {...data?.state?.hashes}, editedBookIds: [...data?.state?.editedBookIds ?? []]}
	}
}
