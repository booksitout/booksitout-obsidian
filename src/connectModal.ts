import {type App, ButtonComponent, Modal} from 'obsidian'
import {messages} from './i18n'

/** 책잇아웃에서 연결을 눌러 열렸을 때의 확인. 링크만으로 남의 서재가 들어오지 않게 한 번 묻는다 */
export class ConnectModal extends Modal {
	constructor(app: App, private readonly hasToken: boolean, private readonly onConnect: () => void) {
		super(app)
	}

	onOpen(): void {
		const t = messages()
		this.setTitle(t.connectTitle)
		this.contentEl.createEl('p', {text: this.hasToken ? t.reconnectDescription : t.connectDescription})
		const buttons = this.contentEl.createDiv({cls: 'modal-button-container'})
		new ButtonComponent(buttons).setButtonText(t.connect).setCta().onClick(() => {
			this.close()
			this.onConnect()
		})
		new ButtonComponent(buttons).setButtonText(t.cancel).onClick(() => this.close())
	}

	onClose(): void {
		this.contentEl.empty()
	}
}
