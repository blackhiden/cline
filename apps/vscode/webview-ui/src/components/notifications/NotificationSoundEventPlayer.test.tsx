import { render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { NotificationSoundEventPlayer } from "./NotificationSoundEventPlayer"

const mockPlayNotificationSound = vi.fn()
const mockSubscribe = vi.fn()

vi.mock("@/utils/notificationSound", () => ({
	playNotificationSound: (...args: unknown[]) => mockPlayNotificationSound(...args),
}))

vi.mock("@/services/grpc-client", () => ({
	UiServiceClient: {
		subscribeToNotificationSound: (...args: unknown[]) => mockSubscribe(...args),
	},
}))

const mockState = {
	notificationSoundEnabled: true,
	notificationSoundFile: "anime-ahh.mp3",
	notificationSoundVolume: 65,
	notificationSoundMuteWhenFocused: false,
	notificationSounds: [{ name: "anime-ahh.mp3", url: "data:audio/mpeg;base64,AAAA" }],
}

vi.mock("@/context/ExtensionStateContext", () => ({
	useExtensionState: () => mockState,
}))

let onResponse: (() => void) | undefined

describe("NotificationSoundEventPlayer", () => {
	beforeEach(() => {
		mockPlayNotificationSound.mockClear()
		mockSubscribe.mockReset()
		onResponse = undefined
		mockSubscribe.mockImplementation((_request: unknown, callbacks: { onResponse: () => void }) => {
			onResponse = callbacks.onResponse
			return vi.fn()
		})
		mockState.notificationSoundEnabled = true
		mockState.notificationSoundMuteWhenFocused = false
	})

	afterEach(() => {
		vi.restoreAllMocks()
	})

	it("plays the configured sound when the extension emits a notification event", () => {
		render(<NotificationSoundEventPlayer />)

		onResponse?.()

		expect(mockPlayNotificationSound).toHaveBeenCalledWith(mockState.notificationSounds[0], 65)
	})

	it("does not play when notifications are disabled", () => {
		mockState.notificationSoundEnabled = false
		render(<NotificationSoundEventPlayer />)

		onResponse?.()

		expect(mockPlayNotificationSound).not.toHaveBeenCalled()
	})

	it("does not play when focused and mute-when-focused is enabled", () => {
		mockState.notificationSoundMuteWhenFocused = true
		vi.spyOn(document, "hasFocus").mockReturnValue(true)
		render(<NotificationSoundEventPlayer />)

		onResponse?.()

		expect(mockPlayNotificationSound).not.toHaveBeenCalled()
	})
})
