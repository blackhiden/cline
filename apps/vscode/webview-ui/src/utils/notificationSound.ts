import type { NotificationSound } from "@shared/proto/cline/ui"

/** Special sound name that is synthesized with the Web Audio API instead of a file. */
export const SYNTH_SOUND_NAME = "synth"

let sharedAudioContext: AudioContext | undefined

/** Audio elements currently playing, kept referenced so they aren't GC'd mid-playback. */
const activeAudioElements = new Set<HTMLAudioElement>()

function getAudioContext(): AudioContext | undefined {
	if (typeof window === "undefined") {
		return undefined
	}
	const AudioContextCtor =
		window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
	if (!AudioContextCtor) {
		return undefined
	}
	if (!sharedAudioContext) {
		sharedAudioContext = new AudioContextCtor()
	}
	return sharedAudioContext
}

function clampVolume(volumePercent: number): number {
	if (!Number.isFinite(volumePercent)) {
		return 0.5
	}
	return Math.max(0, Math.min(1, volumePercent / 100))
}

/** Plays a short two-tone chime using the Web Audio API. */
function playSynthPing(volume: number): void {
	const context = getAudioContext()
	if (!context) {
		return
	}
	// Browsers start the context suspended until a user gesture; resume it.
	if (context.state === "suspended") {
		context.resume().catch(() => {})
	}

	const now = context.currentTime
	const masterGain = context.createGain()
	masterGain.gain.setValueAtTime(0, now)
	masterGain.gain.linearRampToValueAtTime(volume, now + 0.01)
	masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45)
	masterGain.connect(context.destination)

	// Two quick notes (a rising perfect fifth) for a pleasant "done" chime.
	const notes = [
		{ frequency: 880, start: 0, duration: 0.18 },
		{ frequency: 1318.5, start: 0.12, duration: 0.3 },
	]
	for (const note of notes) {
		const oscillator = context.createOscillator()
		oscillator.type = "sine"
		oscillator.frequency.setValueAtTime(note.frequency, now + note.start)
		oscillator.connect(masterGain)
		oscillator.start(now + note.start)
		oscillator.stop(now + note.start + note.duration)
	}
}

/** Plays a bundled sound file at the given volume (0..1). */
function playSoundFile(url: string, volume: number): void {
	const audio = new Audio(url)
	audio.volume = volume
	// Keep a reference until playback ends so the element isn't garbage-collected
	// mid-playback (a detached, unreferenced media element can be collected).
	activeAudioElements.add(audio)
	const cleanup = () => {
		activeAudioElements.delete(audio)
	}
	audio.addEventListener("ended", cleanup)
	audio.addEventListener("error", cleanup)
	audio.play().catch((error) => {
		console.error("Failed to play notification sound:", error)
		cleanup()
		// The host's media stack may not decode the selected file (e.g. VS Code's
		// Electron ffmpeg build has no WebM/Opus support). Fall back to the
		// synthesized ping so the user still gets an audible alert.
		playSynthPing(volume)
	})
}

/**
 * Plays the selected notification sound.
 *
 * Falls back to the synthesized ping when the sound is the "synth" option, has no
 * URL, the selected file is not in the loaded sound list, or the file cannot be
 * decoded by the host's media stack.
 */
export function playNotificationSound(sound: NotificationSound | undefined, volumePercent: number): void {
	const volume = clampVolume(volumePercent)
	if (!sound || sound.name === SYNTH_SOUND_NAME || !sound.url) {
		playSynthPing(volume)
		return
	}
	playSoundFile(sound.url, volume)
}
