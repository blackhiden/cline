/**
 * Turn phases that mean "Cline is done and waiting for you": a completed task,
 * a plan/follow-up response, or an error that needs attention.
 */
export const TERMINAL_TURN_PHASES = new Set(["completed", "awaiting_followup", "error"])

/**
 * Phases that precede a terminal phase within the same turn. Requiring one of
 * these as the previous phase prevents a stale terminal snapshot (e.g. a
 * completed task restored on webview reload) from firing the sound on mount.
 */
export const ACTIVE_TURN_PHASES = new Set(["streaming", "awaiting_approval"])

export interface CompletionSoundDecisionInput {
	/** Current authoritative turn phase. */
	phase: string | undefined
	/** Turn phase observed on the previous render. */
	previousPhase: string | undefined
	/** Master on/off toggle. */
	enabled: boolean
	/** Current Plan/Act mode. */
	mode: "plan" | "act"
	/** Mute when the Cline panel has focus. */
	muteWhenFocused: boolean
	/** Mute when the task finishes in Plan mode. */
	muteInPlanMode: boolean
	/** Mute when the task finishes in Act mode. */
	muteInActMode: boolean
	/** Whether the Cline panel currently has focus. */
	isFocused: boolean
}

/**
 * Decides whether the completion sound should play for a turn-phase transition.
 *
 * Fires only when the turn transitions from an active phase into a terminal phase
 * (so a stale terminal snapshot on mount does not fire), and honors the user's
 * mute conditions.
 */
export function shouldPlayCompletionSound(input: CompletionSoundDecisionInput): boolean {
	const { phase, previousPhase, enabled, mode, muteWhenFocused, muteInPlanMode, muteInActMode, isFocused } = input
	if (!phase || !enabled) {
		return false
	}
	if (!TERMINAL_TURN_PHASES.has(phase) || !previousPhase || !ACTIVE_TURN_PHASES.has(previousPhase)) {
		return false
	}
	if (muteWhenFocused && isFocused) {
		return false
	}
	if (muteInPlanMode && mode === "plan") {
		return false
	}
	if (muteInActMode && mode === "act") {
		return false
	}
	return true
}
