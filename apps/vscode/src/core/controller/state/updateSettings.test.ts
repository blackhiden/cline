import assert from "node:assert/strict"
import { PlanActMode, UpdateSettingsRequest } from "@shared/proto/cline/state"
import { describe, it, vi } from "vitest"
import type { Controller } from ".."
import { updateSettings } from "./updateSettings"

function makeController() {
	const controller = {
		stateManager: {
			setGlobalState: vi.fn(),
			getGlobalSettingsKey: vi.fn(),
		},
		setMode: vi.fn(async () => undefined),
		postStateToWebview: vi.fn(async () => undefined),
	}

	return controller as unknown as Controller & {
		setMode: ReturnType<typeof vi.fn>
		postStateToWebview: ReturnType<typeof vi.fn>
		stateManager: {
			setGlobalState: ReturnType<typeof vi.fn>
			getGlobalSettingsKey: ReturnType<typeof vi.fn>
		}
	}
}

describe("updateSettings mode", () => {
	it("applies an Act mode update through the mode coordinator instead of only writing state", async () => {
		const controller = makeController()

		await updateSettings(controller, UpdateSettingsRequest.create({ mode: PlanActMode.ACT }))

		// Mode decides the session's system prompt, tools, and command guard:
		// only flipping the setting left the running session read-only in Act mode.
		assert.deepEqual(controller.setMode.mock.calls, [["act"]])
		assert.equal(controller.stateManager.setGlobalState.mock.calls.length, 0)
		assert.equal(controller.postStateToWebview.mock.calls.length, 1)
	})

	it("applies a Plan mode update through the mode coordinator", async () => {
		const controller = makeController()

		await updateSettings(controller, UpdateSettingsRequest.create({ mode: PlanActMode.PLAN }))

		assert.deepEqual(controller.setMode.mock.calls, [["plan"]])
		assert.equal(controller.stateManager.setGlobalState.mock.calls.length, 0)
	})
})
