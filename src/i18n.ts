import {getLanguage} from 'obsidian'

export const LANGUAGES = {ko: '한국어', en: 'English', ja: '日本語', 'zh-Hans': '简体中文', 'zh-Hant': '繁體中文'} as const
export type Language = keyof typeof LANGUAGES

export function appLanguage(): Language {
	const language = getLanguage()
	if (language === 'zh') return 'zh-Hans'
	if (language.toLowerCase() === 'zh-tw') return 'zh-Hant'
	return language === 'ko' || language === 'ja' ? language : 'en'
}

const ko = {
	connectTitle: '책잇아웃과 연결할까요?',
	connectDescription: '내 서재의 책, 리뷰, 메모가 이 vault에 노트로 들어와요.',
	reconnectDescription: '지금 연결 대신 새 연결을 써요. 이미 있는 노트는 그대로 남아요.',
	connect: '연결',
	cancel: '취소',
	noteHint: '이 줄 아래에 쓴 내용은 그대로 남아요',
	token: 'API 토큰',
	tokenDescription: '책잇아웃 설정의 노트앱 연동에서 연결을 누르면 자동으로 들어와요. 직접 만든 읽기 전용 토큰을 넣어도 돼요. 토큰은 이 기기에만 저장돼요.',
	openBooksitout: '연결하러 가기',
	folder: '폴더',
	folderDescription: '새 노트를 만들 폴더예요. 이미 있는 노트는 옮겨도 계속 맞춰져요.',
	language: '노트 언어',
	languageAuto: 'Obsidian과 같게',
	interval: '동기화 간격',
	intervalDescription: 'Obsidian이 켜져 있는 동안 이 간격으로 가져와요.',
	minutes: (count: number) => `${count}분`,
	syncNow: '지금 동기화',
	syncAll: '모두 다시 가져오기',
	syncAllDescription: '지운 노트도 다시 만들고, 직접 고친 리뷰·메모·속성도 책잇아웃 내용으로 바꿔요. 안내 줄 아래에 쓴 내용은 그대로예요.',
	neverSynced: '아직 동기화하지 않았어요.',
	lastSynced: (time: string) => `마지막 동기화: ${time}`,
	edited: (count: number) => `직접 고친 노트 ${count}개는 고친 부분을 덮어쓰지 않았어요.`,
	done: (created: number, updated: number, removed: number) => `책잇아웃: 추가 ${created}, 변경 ${updated}, 삭제 ${removed}`,
	upToDate: '책잇아웃: 이미 최신이에요',
	noToken: '책잇아웃: 설정에서 API 토큰을 먼저 넣어 주세요',
	unauthorized: '책잇아웃: API 토큰이 만료됐거나 삭제됐어요. 설정에서 새 토큰을 넣어 주세요',
	failed: '책잇아웃: 동기화하지 못했어요. 잠시 후 다시 시도해 주세요',
}

const en: typeof ko = {
	connectTitle: 'Connect to Booksitout?',
	connectDescription: 'Your books, reviews and notes will be added to this vault as notes.',
	reconnectDescription: 'This replaces the current connection. Existing notes are kept.',
	connect: 'Connect',
	cancel: 'Cancel',
	noteHint: 'Anything you write below this line is kept',
	token: 'API token',
	tokenDescription: 'Filled in when you connect from Booksitout settings. You can also paste a read-only token you created. It is stored on this device only.',
	openBooksitout: 'Connect',
	folder: 'Folder',
	folderDescription: 'Where new notes are created. Existing notes keep syncing even if you move them.',
	language: 'Note language',
	languageAuto: 'Same as Obsidian',
	interval: 'Sync interval',
	intervalDescription: 'How often to sync while Obsidian is open.',
	minutes: count => count === 1 ? '1 minute' : `${count} minutes`,
	syncNow: 'Sync now',
	syncAll: 'Sync everything again',
	syncAllDescription: 'Recreates notes you deleted and replaces reviews, notes and properties you edited. Text below the marker line is kept.',
	neverSynced: 'Not synced yet.',
	lastSynced: time => `Last synced: ${time}`,
	edited: count => `Edited notes: ${count}. The parts you edited were not overwritten.`,
	done: (created, updated, removed) => `Booksitout: ${created} added, ${updated} updated, ${removed} removed`,
	upToDate: 'Booksitout: already up to date',
	noToken: 'Booksitout: add your API token in settings first',
	unauthorized: 'Booksitout: your API token has expired or was deleted. Add a new one in settings',
	failed: 'Booksitout: sync failed. Please try again later',
}

const ja: typeof ko = {
	connectTitle: 'Booksitoutと接続しますか?',
	connectDescription: '本棚の本・レビュー・メモが、このvaultにノートとして入ります。',
	reconnectDescription: '今の接続を新しい接続に置き換えます。既存のノートは残ります。',
	connect: '接続',
	cancel: 'キャンセル',
	noteHint: 'この行より下に書いた内容はそのまま残ります',
	token: 'APIトークン',
	tokenDescription: 'Booksitoutの設定で「接続」を押すと自動で入ります。自分で作成した読み取り専用トークンも使えます。トークンはこの端末にだけ保存されます。',
	openBooksitout: '接続する',
	folder: 'フォルダ',
	folderDescription: '新しいノートを作るフォルダです。既存のノートは移動しても同期されます。',
	language: 'ノートの言語',
	languageAuto: 'Obsidianと同じ',
	interval: '同期の間隔',
	intervalDescription: 'Obsidianを開いている間、この間隔で同期します。',
	minutes: count => `${count}分`,
	syncNow: '今すぐ同期',
	syncAll: 'すべて取り込み直す',
	syncAllDescription: '削除したノートも作り直し、編集したレビュー・メモ・プロパティもBooksitoutの内容に戻します。案内行より下の内容は残ります。',
	neverSynced: 'まだ同期していません。',
	lastSynced: time => `最後の同期: ${time}`,
	edited: count => `編集したノート${count}件は、編集した部分を上書きしていません。`,
	done: (created, updated, removed) => `Booksitout: 追加${created}、更新${updated}、削除${removed}`,
	upToDate: 'Booksitout: 最新の状態です',
	noToken: 'Booksitout: 先に設定でAPIトークンを入力してください',
	unauthorized: 'Booksitout: APIトークンが期限切れか削除されています。設定で新しいトークンを入力してください',
	failed: 'Booksitout: 同期できませんでした。しばらくしてからもう一度お試しください',
}

export function messages(language: Language = appLanguage()): typeof ko {
	return language === 'ko' ? ko : language === 'ja' ? ja : en
}
