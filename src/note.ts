import {parseYaml, stringifyYaml} from 'obsidian'

/*
 * 노트 하나의 구조. 표시 줄 위는 책잇아웃이, 아래는 사용자가 쓴다.
 *
 *   ---
 *   속성 (사용자가 더한 속성은 그대로 둠)
 *   ---
 *   책잇아웃 리뷰·메모
 *   %% booksitout v=<서버 hash> b=<본문 hash> p=<속성 hash> | 안내 문구 %%
 *   사용자가 쓴 내용
 *
 * b, p 가 지금 내용과 다르면 사용자가 직접 고친 것이므로 그 부분은 덮어쓰지 않는다.
 * 노트 안에 적어 두므로 vault 를 여러 기기에서 써도 판단이 같다.
 */

const MARKER = /^%% booksitout v=(\w*) b=(\w+) p=(\w+)[^\n]*%%[ \t]*$/m
const FRONTMATTER = /^---\n([\s\S]*?)\n?---[ \t]*(?:\n|$)/
const LINK = /^https:\/\/(?:www\.)?booksitout\.com\/book\/mine\/(\d+)$/

export const LINK_KEY = 'booksitout'
const OWNED_KEYS = ['title', 'author', 'status', 'rating', 'start_date', 'done_date', 'pages', 'isbn', 'cover', LINK_KEY]

type Properties = Record<string, unknown>

export interface MergeResult {
	text: string
	isEdited: boolean // 사용자가 고쳐서 덮어쓰지 않은 부분이 있음
}

export function bookIdOf(link: unknown): number | null {
	const id = typeof link === 'string' ? LINK.exec(link)?.[1] : undefined
	return id ? Number(id) : null
}

export function bookIdOfText(text: string): number | null {
	return bookIdOf(parse(text).properties?.[LINK_KEY])
}

export function versionOf(text: string): string | null {
	return parse(text).marker?.version ?? null
}

export function create(content: string, hash: string, hint: string): string {
	const remote = parse(content)
	return build(remote.yaml, remote.body, hash, hint, bodyHash(remote.body), propertiesHash(remote.properties), '')
}

export function merge(current: string, content: string, hash: string, hint: string, isForced: boolean): MergeResult {
	const local = parse(current)
	const remote = parse(content)
	const remoteBodyHash = bodyHash(remote.body)
	const remotePropertiesHash = propertiesHash(remote.properties)

	// 표시 줄이 없으면(zip 으로 받은 노트) 서버 내용과 같을 때만 안 고친 것으로 본다
	const base = local.marker ?? {version: '', body: remoteBodyHash, properties: remotePropertiesHash}
	const isBodyEdited = !isForced && bodyHash(local.body) !== base.body
	const isPropertiesEdited = !isForced && propertiesHash(local.properties) !== base.properties
	const isEdited = isBodyEdited || isPropertiesEdited
	if (!local.marker && isEdited) return {text: current, isEdited}

	const text = build(
		isPropertiesEdited || propertiesHash(local.properties) === remotePropertiesHash ? local.yaml : mergeProperties(local.properties, remote),
		isBodyEdited ? local.body : remote.body,
		isEdited ? base.version : hash,
		hint,
		isBodyEdited ? base.body : remoteBodyHash,
		isPropertiesEdited ? base.properties : remotePropertiesHash,
		local.own,
	)
	return {text, isEdited}
}

/** 책잇아웃이 쓴 그대로라 지워도 잃는 게 없는 노트인지 */
export function isUntouched(text: string): boolean {
	const {marker, body, properties, own} = parse(text)
	if (!marker || own.trim() || bodyHash(body) !== marker.body || propertiesHash(properties) !== marker.properties) return false
	return Object.keys(properties ?? {}).every(key => key === 'tags' || OWNED_KEYS.includes(key))
}

interface ParsedNote {
	yaml: string
	properties: Properties | null // 읽을 수 없는 YAML 이면 null
	body: string
	marker: {version: string, body: string, properties: string} | null
	own: string
}

function parse(raw: string): ParsedNote {
	const text = raw.replace(/\r\n/g, '\n')
	const frontmatter = FRONTMATTER.exec(text)
	const yaml = frontmatter?.[1] ?? ''
	const rest = frontmatter ? text.slice(frontmatter[0].length) : text
	const marker = MARKER.exec(rest)
	return {
		yaml,
		properties: parseProperties(yaml),
		body: marker ? rest.slice(0, marker.index) : rest,
		marker: marker ? {version: marker[1] ?? '', body: marker[2] ?? '', properties: marker[3] ?? ''} : null,
		own: marker ? rest.slice(marker.index + marker[0].length) : '',
	}
}

function parseProperties(yaml: string): Properties | null {
	try {
		const value: unknown = parseYaml(yaml)
		if (value === null || value === undefined) return {}
		return typeof value === 'object' && !Array.isArray(value) ? value as Properties : null
	} catch {
		return null
	}
}

function mergeProperties(local: Properties | null, remote: ParsedNote): string {
	if (!local || !remote.properties) return remote.yaml
	const own = Object.entries(local).filter(([key]) => !OWNED_KEYS.includes(key) && key !== 'tags')
	const merged: Properties = {...remote.properties, ...Object.fromEntries(own)}
	if (local.tags !== undefined) merged.tags = local.tags // 태그는 처음 만들 때만 넣고 그 뒤로는 사용자의 것
	return stringifyYaml(merged).trimEnd()
}

function build(yaml: string, body: string, version: string, hint: string, bodyHash: string, propertiesHash: string, own: string): string {
	const trimmed = body.trim()
	return `---\n${yaml}\n---\n\n${trimmed ? `${trimmed}\n\n` : ''}%% booksitout v=${version} b=${bodyHash} p=${propertiesHash} | ${hint} %%${own || '\n'}`
}

function bodyHash(body: string): string {
	return digest(body.split('\n').map(line => line.trimEnd()).join('\n').trim())
}

/** Obsidian 이 속성을 다시 써도(따옴표, 순서) 같은 값이면 같게 */
function propertiesHash(properties: Properties | null): string {
	if (!properties) return 'invalid'
	return digest(JSON.stringify(OWNED_KEYS.map(key => {
		const value = properties[key]
		if (value === null || value === undefined) return ''
		return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : JSON.stringify(value)
	})))
}

/** 바뀌었는지만 보는 짧은 hash (cyrb53) */
function digest(text: string): string {
	let a = 0xdeadbeef
	let b = 0x41c6ce57
	for (let i = 0; i < text.length; i++) {
		const code = text.charCodeAt(i)
		a = Math.imul(a ^ code, 2654435761)
		b = Math.imul(b ^ code, 1597334677)
	}
	a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
	b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
	return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}
