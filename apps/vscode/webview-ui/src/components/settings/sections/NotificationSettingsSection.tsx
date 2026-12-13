import { useEffect, useRef, useState } from "react"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { playNotificationSound, SYNTH_SOUND_NAME } from "@/utils/notificationSound"
import Section from "../Section"
import { updateSetting } from "../utils/settingsHandlers"

const soundLabel = (name: string) => (name === SYNTH_SOUND_NAME ? "Synth ping" : name)

/** Delay before persisting a slider change so dragging doesn't spam the backend. */
const VOLUME_COMMIT_DELAY_MS = 300

/**
 * Settings for the audio alert played when a Cline task finishes.
 */
const NotificationSettingsSection = () => {
	const {
		notificationSoundEnabled,
		notificationSoundFile,
		notificationSoundVolume,
		notificationSoundMuteWhenFocused,
		notificationSoundMuteInPlanMode,
		notificationSoundMuteInActMode,
		notificationSounds,
	} = useExtensionState()

	const selectedSound = notificationSounds.find((sound) => sound.name === notificationSoundFile)

	// Local slider value so dragging is smooth; the backend is updated on a debounce.
	const [volume, setVolume] = useState(notificationSoundVolume ?? 50)
	const volumeCommitRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

	useEffect(() => {
		setVolume(notificationSoundVolume ?? 50)
	}, [notificationSoundVolume])

	useEffect(() => {
		return () => {
			if (volumeCommitRef.current) {
				clearTimeout(volumeCommitRef.current)
			}
		}
	}, [])

	const handleVolumeChange = (value: number) => {
		setVolume(value)
		if (volumeCommitRef.current) {
			clearTimeout(volumeCommitRef.current)
		}
		volumeCommitRef.current = setTimeout(() => updateSetting("notificationSoundVolume", value), VOLUME_COMMIT_DELAY_MS)
	}

	const previewSound = () => {
		playNotificationSound(selectedSound, volume)
	}

	return (
		<Section>
			<div className="text-xs font-medium text-foreground/80 uppercase tracking-wider">Audio Notifications</div>

			<div className="flex items-center justify-between w-full">
				<label htmlFor="notification-sound-enabled">Play a sound when Cline finishes</label>
				<Switch
					checked={!!notificationSoundEnabled}
					id="notification-sound-enabled"
					onCheckedChange={(checked) => updateSetting("notificationSoundEnabled", checked)}
					size="lg"
				/>
			</div>
			<p className="text-xs text-description">
				Plays an audio alert when Cline finishes a task or generates a commit message, so you can step away while it
				works.
			</p>

			{notificationSoundEnabled && (
				<>
					<div className="space-y-2">
						<Label className="text-sm font-medium text-foreground">Sound</Label>
						<div className="flex items-center gap-2">
							<Select
								onValueChange={(value) => updateSetting("notificationSoundFile", value)}
								value={notificationSoundFile ?? "anime-ahh.mp3"}>
								<SelectTrigger className="flex-1">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{notificationSounds.map((sound) => (
										<SelectItem key={sound.name} value={sound.name}>
											{soundLabel(sound.name)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							<button
								className="shrink-0 rounded-xs border border-editor-widget-border/50 px-3 py-1.5 text-sm hover:bg-list-hover"
								onClick={previewSound}
								type="button">
								Preview
							</button>
						</div>
					</div>

					<div className="space-y-2">
						<div className="flex items-center justify-between">
							<Label className="text-sm font-medium text-foreground">Volume</Label>
							<span className="text-xs text-description">{volume}%</span>
						</div>
						<input
							aria-label="Notification sound volume"
							className="w-full accent-[var(--vscode-button-background)]"
							max={100}
							min={0}
							onChange={(event) => handleVolumeChange(Number(event.target.value))}
							step={5}
							type="range"
							value={volume}
						/>
					</div>

					<div className="space-y-2">
						<Label className="text-sm font-medium text-foreground">Mute when</Label>
						<div className="flex items-center justify-between w-full">
							<label htmlFor="notification-mute-focused">Cline panel is focused</label>
							<Switch
								checked={!!notificationSoundMuteWhenFocused}
								id="notification-mute-focused"
								onCheckedChange={(checked) => updateSetting("notificationSoundMuteWhenFocused", checked)}
								size="lg"
							/>
						</div>
						<div className="flex items-center justify-between w-full">
							<label htmlFor="notification-mute-plan">Task finishes in Plan mode</label>
							<Switch
								checked={!!notificationSoundMuteInPlanMode}
								id="notification-mute-plan"
								onCheckedChange={(checked) => updateSetting("notificationSoundMuteInPlanMode", checked)}
								size="lg"
							/>
						</div>
						<div className="flex items-center justify-between w-full">
							<label htmlFor="notification-mute-act">Task finishes in Act mode</label>
							<Switch
								checked={!!notificationSoundMuteInActMode}
								id="notification-mute-act"
								onCheckedChange={(checked) => updateSetting("notificationSoundMuteInActMode", checked)}
								size="lg"
							/>
						</div>
					</div>
				</>
			)}
		</Section>
	)
}

export default NotificationSettingsSection
