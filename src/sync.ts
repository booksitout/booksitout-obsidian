import {normalizePath, TFile, type App} from 'obsidian'
import type {BooksitoutApi, RemoteContent, RemoteNote} from './api'
import {bookIdOf, bookIdOfText, create, isUntouched, LINK_KEY, merge, versionOf} from './note'

const CONTENT_CHUNK_SIZE = 50
const SUSPICIOUS_REMOVE_COUNT = 20

export interface SyncState {
	hashes: Record<string, string> // bookId → 마지막으로 맞춘 서버 hash
	editedBookIds: number[] // 사용자가 직접 고쳐서 일부를 덮어쓰지 않은 노트
}

export interface SyncResult {
	created: number
	updated: number
	removed: number
}

export interface SyncOptions {
	folder: string // 비어 있으면 서버가 정한 이름
	hint: string
	isForced: boolean // 지운 노트도 다시 만들고, 직접 고친 부분도 덮어씀
}

export async function sync(app: App, api: BooksitoutApi, state: SyncState, options: SyncOptions): Promise<SyncResult> {
	const result: SyncResult = {created: 0, updated: 0, removed: 0}
	const remote = await api.getNotes()
	const folder = normalizePath(options.folder.trim() || remote.folder)
	const files = await findNotes(app, folder)
	const editedBookIds = new Set(state.editedBookIds)

	const changed: RemoteNote[] = []
	for (const note of remote.notes) {
		const file = files.get(note.bookId)
		const syncedHash = state.hashes[note.bookId]
		if (options.isForced) {
			changed.push(note)
		} else if (!file) {
			if (syncedHash === undefined) changed.push(note) // 맞춘 적이 있는데 파일이 없으면 사용자가 지운 것
		} else if (syncedHash !== note.hash) {
			if (versionOf(await app.vault.cachedRead(file)) === note.hash) state.hashes[note.bookId] = note.hash // 다른 기기가 이미 맞춤
			else changed.push(note)
		}
	}

	for (let i = 0; i < changed.length; i += CONTENT_CHUNK_SIZE) {
		const chunk = changed.slice(i, i + CONTENT_CHUNK_SIZE)
		const contents = new Map((await api.getContents(chunk.map(note => note.bookId))).map(content => [content.bookId, content]))
		for (const note of chunk) {
			const content = contents.get(note.bookId)
			if (!content) continue // 목록을 받은 뒤에 지워진 책
			const file = files.get(note.bookId)
			if (file) {
				const {isChanged, isEdited} = await updateNote(app, file, content, options)
				if (isChanged) result.updated++
				if (isEdited) editedBookIds.add(note.bookId)
				else editedBookIds.delete(note.bookId)
			} else {
				await createNote(app, folder, note, content, options.hint)
				editedBookIds.delete(note.bookId)
				result.created++
			}
			state.hashes[note.bookId] = content.hash
		}
	}

	const remoteIds = new Set(remote.notes.map(note => note.bookId))
	const removedFiles = [...files].filter(([bookId]) => !remoteIds.has(bookId))
	if (!isSuspicious(removedFiles.length, files.size, remote.notes.length)) {
		for (const [, file] of removedFiles) {
			if (!isUntouched(await app.vault.read(file))) continue
			await app.fileManager.trashFile(file)
			result.removed++
		}
		// 삭제를 되돌린 책은 다시 만들 수 있게
		for (const id of Object.keys(state.hashes)) if (!remoteIds.has(Number(id))) delete state.hashes[id]
	}
	state.editedBookIds = [...editedBookIds].filter(id => remoteIds.has(id) && files.has(id))
	return result
}

/** 다른 계정의 토큰이나 서버 문제로 서재가 통째로 빈 것처럼 보일 때 노트를 지우지 않게 */
function isSuspicious(removedCount: number, fileCount: number, remoteCount: number): boolean {
	return remoteCount === 0 || (removedCount > SUSPICIOUS_REMOVE_COUNT && removedCount > fileCount / 2)
}

/** 노트를 옮기거나 이름을 바꿔도 찾도록, vault 전체에서 책잇아웃 링크 속성으로 찾는다 */
async function findNotes(app: App, folder: string): Promise<Map<number, TFile>> {
	const files = new Map<number, TFile>()
	for (const file of app.vault.getMarkdownFiles()) {
		const cache = app.metadataCache.getFileCache(file)
		let bookId = bookIdOf(cache?.frontmatter?.[LINK_KEY])
		if (!cache && file.path.startsWith(`${folder}/`)) bookId = bookIdOfText(await app.vault.cachedRead(file)) // 아직 색인 전
		if (bookId !== null && !files.has(bookId)) files.set(bookId, file)
	}
	return files
}

async function updateNote(app: App, file: TFile, content: RemoteContent, options: SyncOptions): Promise<{isChanged: boolean, isEdited: boolean}> {
	let isChanged = false
	let isEdited = false
	await app.vault.process(file, current => {
		const merged = merge(current, content.content, content.hash, options.hint, options.isForced)
		isChanged = merged.text !== current
		isEdited = merged.isEdited
		return merged.text
	})
	return {isChanged, isEdited}
}

async function createNote(app: App, folder: string, note: RemoteNote, content: RemoteContent, hint: string): Promise<void> {
	if (!app.vault.getFolderByPath(folder) && !await app.vault.adapter.exists(folder)) await app.vault.createFolder(folder)
	const text = create(content.content, content.hash, hint)
	const path = normalizePath(`${folder}/${note.name}.md`)
	const isTaken = await app.vault.adapter.exists(path)
	await app.vault.create(isTaken ? normalizePath(`${folder}/${note.name} (${note.bookId}).md`) : path, text)
}
