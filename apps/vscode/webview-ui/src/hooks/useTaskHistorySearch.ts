import { GetTaskHistoryRequest, type TaskItem } from "@shared/proto/cline/task"
import { useEffect, useMemo, useRef, useState } from "react"
import { TaskServiceClient } from "@/services/grpc-client"

const SEARCH_DEBOUNCE_MS = 200
const SEARCH_LIMIT = 50

export interface TaskHistorySearchResults {
	/** Sessions matching the query in the current workspace. */
	workspaceResults: TaskItem[]
	/** Sessions matching the query in other workspaces (excludes workspace results). */
	globalResults: TaskItem[]
	isLoading: boolean
}

/**
 * Searches task history for the given query, prioritizing sessions in the
 * current workspace and then sessions from other workspaces.
 *
 * The workspace and global queries run in parallel; global results that are
 * already present in the workspace results are removed so each session is
 * shown once, under the workspace section.
 */
export function useTaskHistorySearch(searchQuery: string): TaskHistorySearchResults {
	const [workspaceResults, setWorkspaceResults] = useState<TaskItem[]>([])
	const [globalResults, setGlobalResults] = useState<TaskItem[]>([])
	const [isLoading, setIsLoading] = useState(false)
	const requestIdRef = useRef(0)

	useEffect(() => {
		const query = searchQuery.trim()
		const requestId = ++requestIdRef.current

		if (!query) {
			setWorkspaceResults([])
			setGlobalResults([])
			setIsLoading(false)
			return
		}

		setIsLoading(true)
		const timer = window.setTimeout(async () => {
			try {
				const [workspaceResponse, globalResponse] = await Promise.all([
					TaskServiceClient.getTaskHistory(
						GetTaskHistoryRequest.create({
							searchQuery: query,
							currentWorkspaceOnly: true,
							sortBy: "newest",
							limit: SEARCH_LIMIT,
						}),
					),
					TaskServiceClient.getTaskHistory(
						GetTaskHistoryRequest.create({
							searchQuery: query,
							currentWorkspaceOnly: false,
							sortBy: "newest",
							limit: SEARCH_LIMIT,
						}),
					),
				])
				if (requestId !== requestIdRef.current) {
					return
				}
				const workspaceTasks = workspaceResponse.tasks ?? []
				const workspaceIds = new Set(workspaceTasks.map((task) => task.id))
				const otherTasks = (globalResponse.tasks ?? []).filter((task) => !workspaceIds.has(task.id))
				setWorkspaceResults(workspaceTasks)
				setGlobalResults(otherTasks)
			} catch (error) {
				console.error("Error searching task history:", error)
				if (requestId === requestIdRef.current) {
					setWorkspaceResults([])
					setGlobalResults([])
				}
			} finally {
				if (requestId === requestIdRef.current) {
					setIsLoading(false)
				}
			}
		}, SEARCH_DEBOUNCE_MS)

		return () => window.clearTimeout(timer)
	}, [searchQuery])

	return useMemo(() => ({ workspaceResults, globalResults, isLoading }), [workspaceResults, globalResults, isLoading])
}
