import type { ApiConfiguration } from "@shared/api"
import { describe, expect, it } from "vitest"
import { getModeSpecificFields, syncModeConfigurations } from "../providerUtils"

describe("getModeSpecificFields", () => {
	it("returns undefined provider-specific fields when apiConfiguration is undefined", () => {
		const fields = getModeSpecificFields(undefined, "plan")
		expect(fields.apiProvider).toBeUndefined()
		expect(fields.openRouterModelId).toBeUndefined()
		expect(fields.clineModelId).toBeUndefined()
	})

	it("isolates each provider's saved fields so cross-provider state does not leak", () => {
		// Reproduces the original cline/openrouter conflation guard: even when
		// the user has stale OpenRouter selection state and is now configured
		// for Cline, Cline-specific fields stay undefined until the user
		// commits a Cline selection.
		const apiConfiguration: ApiConfiguration = {
			planModeApiProvider: "cline",
			planModeOpenRouterModelId: "openrouter/some-model",
			planModeOpenRouterModelInfo: { description: "stale OpenRouter model" },
		} as ApiConfiguration

		const fields = getModeSpecificFields(apiConfiguration, "plan")

		expect(fields.apiProvider).toBe("cline")
		expect(fields.openRouterModelId).toBe("openrouter/some-model")
		expect(fields.clineModelId).toBeUndefined()
		expect(fields.clineModelInfo).toBeUndefined()
	})

	it("reads the independent commit-mode configuration for the commit mode", () => {
		const apiConfiguration: ApiConfiguration = {
			planModeApiProvider: "anthropic",
			planModeApiModelId: "plan-model",
			actModeApiProvider: "openai",
			actModeApiModelId: "act-model",
			commitModeApiProvider: "cline",
			commitModeApiModelId: "commit-model",
		} as ApiConfiguration

		const fields = getModeSpecificFields(apiConfiguration, "commit")

		expect(fields.apiProvider).toBe("cline")
		expect(fields.apiModelId).toBe("commit-model")
	})
})

describe("syncModeConfigurations", () => {
	it("only syncs Plan and Act, leaving Generate Commit independent", async () => {
		const apiConfiguration: ApiConfiguration = {
			planModeApiProvider: "anthropic",
			planModeApiModelId: "plan-model",
			actModeApiProvider: "openai",
			actModeApiModelId: "act-model",
			commitModeApiProvider: "cline",
			commitModeApiModelId: "commit-model",
		} as ApiConfiguration

		let updates: Partial<ApiConfiguration> | undefined
		await syncModeConfigurations(apiConfiguration, "plan", async (u) => {
			updates = u
		})

		expect(updates?.planModeApiProvider).toBe("anthropic")
		expect(updates?.actModeApiProvider).toBe("anthropic")
		expect(Object.keys(updates ?? {}).some((key) => key.startsWith("commitMode"))).toBe(false)
	})
})
