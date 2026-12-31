import {requestUrl} from 'obsidian'
import type {Language} from './i18n'

declare const API_URL: string // esbuild.config.mjs 에서 넣음

export interface RemoteNote {
	bookId: number
	name: string
	hash: string
}

export interface RemoteNotes {
	folder: string
	notes: RemoteNote[]
}

export interface RemoteContent {
	bookId: number
	hash: string
	content: string
}

export class UnauthorizedError extends Error {}

// 서버는 X-Region 이 있어야 Accept-Language 를 본다
const REGIONS: Record<Language, string> = {ko: 'KR', en: 'US', ja: 'JP', 'zh-Hans': 'CN', 'zh-Hant': 'TW'}

export class BooksitoutApi {
	constructor(
		private readonly token: string,
		private readonly language: Language,
	) {}

	async getNotes(): Promise<RemoteNotes> {
		const result = await this.get<RemoteNotes>('/v1/obsidian/notes')
		if (typeof result?.folder !== 'string' || !Array.isArray(result.notes)) throw new Error('Unexpected response')
		return result
	}

	getContents(bookIds: number[]): Promise<RemoteContent[]> {
		return this.get(`/v1/obsidian/notes/contents?bookIds=${bookIds.join(',')}`)
	}

	private async get<T>(path: string): Promise<T> {
		const response = await requestUrl({
			url: API_URL + path,
			headers: {
				Authorization: `Bearer ${this.token}`,
				'Accept-Language': this.language,
				'X-Region': REGIONS[this.language],
			},
			throw: false,
		})
		if (response.status === 401 || response.status === 403) throw new UnauthorizedError()
		if (response.status !== 200) throw new Error(`HTTP ${response.status}`)
		return response.json as T
	}
}
