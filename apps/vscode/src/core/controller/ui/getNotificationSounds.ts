import * as fs from "node:fs"
import * as path from "node:path"
import { EmptyRequest } from "@shared/proto/cline/common"
import { NotificationSound, NotificationSoundList } from "@shared/proto/cline/ui"
import { HostProvider } from "@/hosts/host-provider"
import { Logger } from "@/shared/services/Logger"
import type { Controller } from ".."

/** Directory (relative to the extension root) that holds bundled notification sounds. */
const SOUNDS_DIR = path.join("assets", "notification", "sounds")

/**
 * Audio file extensions we expose as selectable notification sounds.
 *
 * NOTE: VS Code's Electron ffmpeg build only decodes MP3 and WAV (it has no
 * Matroska/WebM demuxer and no Opus/AAC decoder), so bundled sounds must be
 * MP3 or WAV. Other hosts may support more formats.
 */
const SOUND_EXTENSIONS = new Set([".webm", ".mp3", ".wav", ".ogg", ".m4a"])

/** MIME type per extension, used to build the data URL. */
const SOUND_MIME_TYPES: Record<string, string> = {
	".webm": "audio/webm",
	".mp3": "audio/mpeg",
	".wav": "audio/wav",
	".ogg": "audio/ogg",
	".m4a": "audio/mp4",
}

/** Special sound name that the webview renders with the Web Audio API instead of a file. */
const SYNTH_SOUND_NAME = "synth"

/**
 * Lists the notification sounds bundled with the extension.
 *
 * Returns the built-in "synth" ping first (no URL — the webview synthesizes it),
 * followed by every audio file in `assets/notification/sounds`. Each file is
 * returned as a self-contained `data:` URL so the webview can play it with an
 * `<audio>` element without depending on webview resource-URL/CSP origin matching.
 */
export async function getNotificationSounds(_controller: Controller, _request: EmptyRequest): Promise<NotificationSoundList> {
	const sounds: NotificationSound[] = [NotificationSound.create({ name: SYNTH_SOUND_NAME, url: "" })]

	const soundsDir = path.join(HostProvider.get().extensionFsPath, SOUNDS_DIR)
	let fileNames: string[] = []
	try {
		fileNames = fs
			.readdirSync(soundsDir)
			.filter((name) => SOUND_EXTENSIONS.has(path.extname(name).toLowerCase()))
			.sort((a, b) => a.localeCompare(b))
	} catch (error) {
		Logger.error("[getNotificationSounds] Failed to read notification sounds directory:", error)
		return NotificationSoundList.create({ sounds })
	}

	for (const name of fileNames) {
		let url = ""
		try {
			const extension = path.extname(name).toLowerCase()
			const mimeType = SOUND_MIME_TYPES[extension] ?? "application/octet-stream"
			const base64 = fs.readFileSync(path.join(soundsDir, name)).toString("base64")
			url = `data:${mimeType};base64,${base64}`
		} catch (error) {
			Logger.error(`[getNotificationSounds] Failed to read sound file ${name}:`, error)
		}
		sounds.push(NotificationSound.create({ name, url }))
	}

	return NotificationSoundList.create({ sounds })
}
