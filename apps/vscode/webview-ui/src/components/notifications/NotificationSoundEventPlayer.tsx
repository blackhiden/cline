import { EmptyRequest } from "@shared/proto/cline/common"
import { useEffect } from "react"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { UiServiceClient } from "@/services/grpc-client"
import { playNotificationSound } from "@/utils/notificationSound"

/**
 * Plays the configured notification sound when the extension emits a
 * notification event outside the normal task lifecycle (for example, after
 * generating a commit message). Renders nothing.
 */
export function NotificationSoundEventPlayer() {
	const {
		notificationSoundEnabled,
		notificationSoundFile,
		notificationSoundVolume,
		notificationSoundMuteWhenFocused,
		notificationSounds,
	} = useExtensionState()

	useEffect(() => {
		const cleanup = UiServiceClient.subscribeToNotificationSound(EmptyRequest.create({}), {
			onResponse: () => {
				if (!notificationSoundEnabled) {
					return
				}
				if (notificationSoundMuteWhenFocused && typeof document !== "undefined" && document.hasFocus()) {
					return
				}
				const sound = notificationSounds.find((candidate) => candidate.name === notificationSoundFile)
				playNotificationSound(sound, notificationSoundVolume ?? 50)
			},
			onError: (error: unknown) => {
				console.error("Error in notification sound subscription:", error)
			},
			onComplete: () => {},
		})
		return cleanup
	}, [
		notificationSoundEnabled,
		notificationSoundFile,
		notificationSoundVolume,
		notificationSoundMuteWhenFocused,
		notificationSounds,
	])

	return null
}
