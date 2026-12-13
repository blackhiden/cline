import { describe, expect, it } from "vitest"
import { type CompletionSoundDecisionInput, shouldPlayCompletionSound } from "../taskCompletionNotification"

const baseInput: CompletionSoundDecisionInput = {
	phase: "completed",
	previousPhase: "streaming",
	enabled: true,
	mode: "act",
	muteWhenFocused: false,
	muteInPlanMode: false,
	muteInActMode: false,
	isFocused: false,
}

describe("shouldPlayCompletionSound", () => {
	it("plays when a turn transitions from streaming to completed", () => {
		expect(shouldPlayCompletionSound(baseInput)).toBe(true)
	})

	it("plays when a plan-mode turn ends in awaiting_followup", () => {
		expect(shouldPlayCompletionSound({ ...baseInput, phase: "awaiting_followup", mode: "plan" })).toBe(true)
	})

	it("plays when a turn ends in error", () => {
		expect(shouldPlayCompletionSound({ ...baseInput, phase: "error" })).toBe(true)
	})

	it("plays when the previous phase was awaiting_approval", () => {
		expect(shouldPlayCompletionSound({ ...baseInput, previousPhase: "awaiting_approval" })).toBe(true)
	})

	it("does not play on mount when the first observed phase is already terminal", () => {
		expect(shouldPlayCompletionSound({ ...baseInput, previousPhase: undefined })).toBe(false)
	})

	it("does not play when the sound is disabled", () => {
		expect(shouldPlayCompletionSound({ ...baseInput, enabled: false })).toBe(false)
	})

	it("does not play for non-terminal phases", () => {
		expect(shouldPlayCompletionSound({ ...baseInput, phase: "streaming" })).toBe(false)
		expect(shouldPlayCompletionSound({ ...baseInput, phase: "idle" })).toBe(false)
		expect(shouldPlayCompletionSound({ ...baseInput, phase: "awaiting_approval" })).toBe(false)
	})

	it("does not play twice for the same terminal phase", () => {
		expect(shouldPlayCompletionSound({ ...baseInput, previousPhase: "completed" })).toBe(false)
	})

	it("honors the mute-when-focused condition", () => {
		expect(shouldPlayCompletionSound({ ...baseInput, muteWhenFocused: true, isFocused: true })).toBe(false)
		expect(shouldPlayCompletionSound({ ...baseInput, muteWhenFocused: true, isFocused: false })).toBe(true)
	})

	it("honors the mute-in-plan-mode condition", () => {
		expect(shouldPlayCompletionSound({ ...baseInput, mode: "plan", muteInPlanMode: true })).toBe(false)
		expect(shouldPlayCompletionSound({ ...baseInput, mode: "act", muteInPlanMode: true })).toBe(true)
	})

	it("honors the mute-in-act-mode condition", () => {
		expect(shouldPlayCompletionSound({ ...baseInput, mode: "act", muteInActMode: true })).toBe(false)
		expect(shouldPlayCompletionSound({ ...baseInput, mode: "plan", muteInActMode: true })).toBe(true)
	})
})
