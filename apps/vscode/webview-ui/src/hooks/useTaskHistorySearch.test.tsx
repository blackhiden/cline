import { act, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useTaskHistorySearch } from "./useTaskHistorySearch"

const mocks = vi.hoisted(() => ({ getTaskHistory: vi.fn() }))

vi.mock("@/services/grpc-client", () => ({
	TaskServiceClient: { getTaskHistory: mocks.getTaskHistory },
}))

const makeTask = (id: string, task = `Task ${id}`) => ({
	id,
	task,
	ts: 1,
	isFavorited: false,
	size: 0,
	totalCost: 0,
	tokensIn: 0,
	tokensOut: 0,
	cacheWrites: 0,
	cacheReads: 0,
	modelId: "",
	isLegacy: false,
	apiProvider: "",
	executionTarget: "",
	cloudStatus: "",
	cloudRepoUrl: "",
	cloudBranch: "",
	cloudUsageAvailable: false,
})

describe("useTaskHistorySearch", () => {
	beforeEach(() => {
		vi.clearAllMocks()
	})

	afterEach(() => {
		vi.useRealTimers()
	})

	it("does not query when the search query is empty", () => {
		const { result } = renderHook(() => useTaskHistorySearch(""))
		expect(result.current.workspaceResults).toEqual([])
		expect(result.current.globalResults).toEqual([])
		expect(result.current.isLoading).toBe(false)
		expect(mocks.getTaskHistory).not.toHaveBeenCalled()
	})

	it("searches the current workspace first and then global, removing duplicates", async () => {
		const workspaceTask = makeTask("workspace-1")
		const globalOnlyTask = makeTask("global-1")
		mocks.getTaskHistory.mockImplementation(async (request: { currentWorkspaceOnly: boolean }) => {
			if (request.currentWorkspaceOnly) {
				return { tasks: [workspaceTask], hasMore: false }
			}
			return { tasks: [workspaceTask, globalOnlyTask], hasMore: false }
		})

		const { result } = renderHook(() => useTaskHistorySearch("fix"))

		await waitFor(() => expect(result.current.workspaceResults).toHaveLength(1))

		expect(result.current.workspaceResults.map((task) => task.id)).toEqual(["workspace-1"])
		expect(result.current.globalResults.map((task) => task.id)).toEqual(["global-1"])
		expect(result.current.isLoading).toBe(false)
		expect(mocks.getTaskHistory).toHaveBeenCalledTimes(2)
		expect(mocks.getTaskHistory).toHaveBeenCalledWith(
			expect.objectContaining({ searchQuery: "fix", currentWorkspaceOnly: true }),
		)
		expect(mocks.getTaskHistory).toHaveBeenCalledWith(
			expect.objectContaining({ searchQuery: "fix", currentWorkspaceOnly: false }),
		)
	})

	it("debounces rapid query changes and ignores stale responses", async () => {
		vi.useFakeTimers()
		const firstResolvers: Array<(value: { tasks: unknown[]; hasMore: boolean }) => void> = []
		mocks.getTaskHistory.mockImplementation((request: { searchQuery: string }) => {
			if (request.searchQuery === "first") {
				return new Promise((resolve) => {
					firstResolvers.push(resolve)
				})
			}
			return Promise.resolve({ tasks: [makeTask("second-result")], hasMore: false })
		})

		const { result, rerender } = renderHook(({ query }) => useTaskHistorySearch(query), {
			initialProps: { query: "first" },
		})

		await act(async () => {
			await vi.advanceTimersByTimeAsync(200)
		})

		rerender({ query: "second" })
		await act(async () => {
			await vi.advanceTimersByTimeAsync(200)
		})
		await act(async () => {})

		expect(result.current.workspaceResults.map((task) => task.id)).toEqual(["second-result"])

		// Resolve the stale first requests; they must not overwrite the newer results.
		await act(async () => {
			firstResolvers.forEach((resolve) => resolve({ tasks: [makeTask("first-result")], hasMore: false }))
			await Promise.resolve()
		})

		expect(result.current.workspaceResults.map((task) => task.id)).toEqual(["second-result"])
	})
})
