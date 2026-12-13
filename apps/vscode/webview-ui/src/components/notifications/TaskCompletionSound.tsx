import { useEffect, useRef } from "react"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { playNotificationSound } from "@/utils/notificationSound"
import { shouldPlayCompletionSound } from "@/utils/taskCompletionNotification"

/**
 * Plays the user's configured notification sound when a Cline task finishes in
 * either Plan or Act mode. Renders nothing.
 */
export function TaskCompletionSound() {
	const {
		turnState,
		mode,
		notificationSoundEnabled,
		notificationSoundFile,
		notificationSoundVolume,
		notificationSoundMuteWhenFocused,
		notificationSoundMuteInPlanMode,
		notificationSoundMuteInActMode,
		notificationSounds,
	} = useExtensionState()

	const previousPhaseRef = useRef<string | undefined>(undefined)

	useEffect(() => {
		const phase = turnState?.phase
		const previousPhase = previousPhaseRef.current
		previousPhaseRef.current = phase

		const shouldPlay = shouldPlayCompletionSound({
			phase,
			previousPhase,
			enabled: !!notificationSoundEnabled,
			mode,
			muteWhenFocused: !!notificationSoundMuteWhenFocused,
			muteInPlanMode: !!notificationSoundMuteInPlanMode,
			muteInActMode: !!notificationSoundMuteInActMode,
			isFocused: typeof document !== "undefined" && document.hasFocus(),
		})
		if (!shouldPlay) {
			return
		}

		const sound = notificationSounds.find((candidate) => candidate.name === notificationSoundFile)
		playNotificationSound(sound, notificationSoundVolume ?? 50)
	}, [
		turnState?.phase,
		mode,
		notificationSoundEnabled,
		notificationSoundFile,
		notificationSoundVolume,
		notificationSoundMuteWhenFocused,
		notificationSoundMuteInPlanMode,
		notificationSoundMuteInActMode,
		notificationSounds,
	])

	return null
}
