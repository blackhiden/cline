import { beforeEach, describe, expect, it } from "vitest"
import { filterRecentModelIds, MAX_RECENT_MODELS, readRecentModelIds, recordRecentModelId } from "./recentModels"

describe("recentModels", () => {
	beforeEach(() => {
		localStorage.clear()
	})

	it("returns an empty list when nothing is stored", () => {
		expect(readRecentModelIds()).toEqual([])
	})

	it("records the newest selection first and de-duplicates", () => {
		recordRecentModelId("a")
		recordRecentModelId("b")
		recordRecentModelId("a")

		expect(readRecentModelIds()).toEqual(["a", "b"])
	})

	it("caps the list at MAX_RECENT_MODELS", () => {
		for (let i = 0; i < MAX_RECENT_MODELS + 3; i++) {
			recordRecentModelId(`model-${i}`)
		}

		const recent = readRecentModelIds()
		expect(recent).toHaveLength(MAX_RECENT_MODELS)
		expect(recent[0]).toBe(`model-${MAX_RECENT_MODELS + 2}`)
	})

	it("ignores blank ids", () => {
		recordRecentModelId("   ")
		expect(readRecentModelIds()).toEqual([])
	})

	it("filters out ids that are no longer available", () => {
		recordRecentModelId("a")
		recordRecentModelId("b")
		recordRecentModelId("c")

		expect(filterRecentModelIds(readRecentModelIds(), ["a", "c"])).toEqual(["c", "a"])
	})

	it("survives malformed stored data", () => {
		localStorage.setItem("cline.recentModelIds", "not json")
		expect(readRecentModelIds()).toEqual([])
	})
})
