import type { TurnState } from "@shared/ExtensionMessage"
import { render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { TaskCompletionSound } from "./TaskCompletionSound"

const mockPlayNotificationSound = vi.fn()
const mockUnlockNotificationAudio = vi.fn()
vi.mock("@/utils/notificationSound", () => ({
	playNotificationSound: (...args: unknown[]) => mockPlayNotificationSound(...args),
	unlockNotificationAudio: () => mockUnlockNotificationAudio(),
}))

// A mutable state object the mocked hook reads on every render, so a test can
// drive phase transitions by mutating it and re-rendering.
const mockState: {
	turnState: TurnState | undefined
	mode: "plan" | "act"
	notificationSoundEnabled: boolean
	notificationSoundFile: string
	notificationSoundVolume: number
	notificationSoundMuteWhenFocused: boolean
	notificationSoundMuteInPlanMode: boolean
	notificationSoundMuteInActMode: boolean
	notificationSounds: Array<{ name: string; url: string }>
} = {
	turnState: undefined,
	mode: "act",
	notificationSoundEnabled: true,
	notificationSoundFile: "anime-ahh.mp3",
	notificationSoundVolume: 50,
	notificationSoundMuteWhenFocused: false,
	notificationSoundMuteInPlanMode: false,
	notificationSoundMuteInActMode: false,
	notificationSounds: [{ name: "anime-ahh.mp3", url: "data:audio/mpeg;base64,AAAA" }],
}

vi.mock("@/context/ExtensionStateContext", () => ({
	useExtensionState: () => mockState,
}))

function setPhase(phase: TurnState["phase"], seq = 1) {
	mockState.turnState = { phase, seq }
}

describe("TaskCompletionSound", () => {
	beforeEach(() => {
		mockPlayNotificationSound.mockClear()
		mockUnlockNotificationAudio.mockClear()
		mockState.turnState = undefined
		mockState.mode = "act"
		mockState.notificationSoundEnabled = true
		mockState.notificationSoundMuteWhenFocused = false
		mockState.notificationSoundMuteInPlanMode = false
		mockState.notificationSoundMuteInActMode = false
	})

	afterEach(() => {
		vi.clearAllMocks()
	})

	it("plays the sound when a turn transitions from streaming to completed", () => {
		setPhase("streaming", 1)
		const { rerender } = render(<TaskCompletionSound />)
		expect(mockPlayNotificationSound).not.toHaveBeenCalled()

		setPhase("completed", 2)
		rerender(<TaskCompletionSound />)

		expect(mockPlayNotificationSound).toHaveBeenCalledTimes(1)
	})

	it("plays the sound when a plan-mode turn ends in awaiting_followup", () => {
		mockState.mode = "plan"
		setPhase("streaming", 1)
		const { rerender } = render(<TaskCompletionSound />)

		setPhase("awaiting_followup", 2)
		rerender(<TaskCompletionSound />)

		expect(mockPlayNotificationSound).toHaveBeenCalledTimes(1)
	})

	it("unlocks Web Audio from the first user interaction", () => {
		render(<TaskCompletionSound />)

		window.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true }))
		window.dispatchEvent(new Event("pointerdown"))

		expect(mockUnlockNotificationAudio).toHaveBeenCalledTimes(1)
	})

	it("does not play on mount when the first observed phase is already terminal", () => {
		setPhase("completed", 1)
		render(<TaskCompletionSound />)
		expect(mockPlayNotificationSound).not.toHaveBeenCalled()
	})
})
