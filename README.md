<img src="https://raw.githubusercontent.com/booksitout/booksitout-obsidian/main/logo.png" alt="Booksitout logo" width="96">

# Booksitout for Obsidian

[책잇아웃(Booksitout)](https://booksitout.com) 서재를 Obsidian 노트로 자동 동기화하는 plugin. 책 1권이 노트 1개가 되고 상태, 별점, 날짜, 리뷰, 메모가 담겨요.

Keeps your [Booksitout](https://booksitout.com) library in your vault: one note per book, with status, rating, dates, your review and your reading notes.

## 사용법

1. Obsidian의 설정 > 커뮤니티 플러그인에서 **Booksitout**을 찾아 설치하고 켜요.
2. 책잇아웃 웹이나 앱의 [설정 > 노트앱 연동 > Obsidian](https://booksitout.com/settings/obsidian)에서 **연결**을 눌러요.
3. Obsidian이 열리면 **연결**을 눌러요. 기기마다 한 번씩 해요.
4. 그 뒤로는 Obsidian을 켤 때와 켜져 있는 동안 5분마다(1~60분으로 변경 가능) 바뀐 책만 가져와요.

## Usage

1. Install and enable **Booksitout** from Settings > Community plugins.
2. Open [Settings > Obsidian](https://booksitout.com/settings/obsidian) on Booksitout and press **Connect**, once per device.
3. Changed books sync when Obsidian opens and every 5 minutes while it is open (1 to 60 minutes).

Sync is one-way, from Booksitout to Obsidian. Anything you write below the `%% booksitout … %%` line, and any property or tag you add, is never touched. If you edit a part that Booksitout wrote, that part of the note stops being updated.

## 동기화 규칙

책잇아웃 → Obsidian 한 방향이에요. Obsidian에서 고친 내용은 책잇아웃에 저장되지 않아요.

| 노트에서 한 일 | 결과 |
|---|---|
| `%% booksitout … %%` 줄 아래에 글쓰기 | 항상 그대로 |
| 속성이나 태그 추가 | 항상 그대로 |
| 책잇아웃이 쓴 리뷰·메모 고치기 | 그 노트의 리뷰·메모는 더 이상 덮어쓰지 않음 (속성은 계속 갱신) |
| 책잇아웃이 쓴 속성 고치기 | 그 노트의 속성은 더 이상 덮어쓰지 않음 (리뷰·메모는 계속 갱신) |
| 노트 옮기기, 이름 바꾸기 | 계속 갱신 (`booksitout` 속성으로 찾음) |
| 노트 지우기 | 다시 만들지 않음 |

- 책잇아웃에서 책을 지우면, 손대지 않은 노트만 휴지통으로 가요. 직접 쓴 내용이 있으면 남아요.
- **모두 다시 가져오기**는 지운 노트를 되살리고 고친 리뷰·메모·속성을 책잇아웃 내용으로 바꿔요. 줄 아래에 쓴 글은 그대로예요.

## Disclosures

- **Account:** a Booksitout account and an API token are required.
- **Network use:** the plugin only contacts `https://api.booksitout.com`, to read your library. It sends your API token and the note language, and nothing from your vault. Cover images in the notes are loaded from the sites that host them.
- **Token storage:** the token is kept in Obsidian's secret storage on each device, not in the vault.
- **Server-side data:** Booksitout records when each API token was last used, and logs failed requests (path, IP address, app version). See the [privacy policy](https://booksitout.com/en/privacy/2027-01-04).

## 직접 설치

[Releases](https://github.com/booksitout/booksitout-obsidian/releases)에서 받은 `manifest.json`과 `main.js`를 `<vault>/.obsidian/plugins/booksitout/`에 넣고 설정 > 커뮤니티 플러그인에서 켜요.

## 개발

```sh
npm install
npm run dev    # 바뀔 때마다 main.js 빌드
npm run build  # 타입 검사 + 배포용 빌드
BOOKSITOUT_API_URL=http://localhost:18080 npm run build  # 로컬 서버로
```

배포: `manifest.json`, `package.json`, `versions.json`의 버전을 올리고 같은 이름의 태그(`1.0.1`, `v` 없이)를 push하면 release가 만들어져요.
