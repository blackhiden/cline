import { HistoryItem } from "@shared/HistoryItem"
import { StringRequest } from "@shared/proto/cline/common"
import type { TaskItem } from "@shared/proto/cline/task"
import { VSCodeTextField } from "@vscode/webview-ui-toolkit/react"
import { memo, useCallback, useMemo, useState } from "react"
import { CloudStatusPill } from "@/components/cloud/CloudStatusPill"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { useResolvedCloudStatuses } from "@/hooks/useResolvedCloudStatuses"
import { useTaskHistorySearch } from "@/hooks/useTaskHistorySearch"
import { useUsageCostVisibility } from "@/hooks/useUsageCostVisibility"
import { TaskServiceClient } from "@/services/grpc-client"

type HistoryPreviewProps = {
	showHistoryView: () => void
}

type PreviewItem = HistoryItem | TaskItem

const formatDate = (timestamp: number) => {
	const date = new Date(timestamp)
	return date?.toLocaleString("en-US", {
		month: "short",
		day: "numeric",
	})
}

type HistoryPreviewItemProps = {
	item: PreviewItem
	onSelect: (id: string) => void
	resolvedCloudStatus?: string
	isCostVisible: (providerId: string | undefined) => boolean
}

const HistoryPreviewItem = ({ item, onSelect, resolvedCloudStatus, isCostVisible }: HistoryPreviewItemProps) => (
	<div className="history-preview-item" onClick={() => onSelect(item.id)}>
		<div className="history-task-content">
			{item.isFavorited && (
				<span
					aria-label="Favorited"
					className="codicon codicon-star-full"
					style={{
						color: "var(--vscode-button-background)",
						flexShrink: 0,
					}}
				/>
			)}
			<div className="history-task-description ph-no-capture">{item.task}</div>
			{item.isLegacy && <span className="history-cost-chip">Legacy</span>}
			{item.executionTarget === "cloud" && <CloudStatusPill status={resolvedCloudStatus ?? item.cloudStatus} />}
		</div>
		<div className="history-meta-stack">
			<span className="history-date">{formatDate(item.ts)}</span>
			{item.totalCost != null && item.executionTarget !== "cloud" && isCostVisible(item.apiProvider) && (
				<span className="history-cost-chip">${item.totalCost.toFixed(2)}</span>
			)}
		</div>
	</div>
)

const HistoryPreview = ({ showHistoryView }: HistoryPreviewProps) => {
	const { taskHistory } = useExtensionState()
	const [searchQuery, setSearchQuery] = useState("")
	const isSearching = searchQuery.trim().length > 0
	const { workspaceResults, globalResults, isLoading } = useTaskHistorySearch(searchQuery)

	const previewItems = useMemo(() => taskHistory.filter((item) => item.ts && item.task).slice(0, 3), [taskHistory])
	const resolvedCloudStatuses = useResolvedCloudStatuses(previewItems)
	const searchCloudStatuses = useResolvedCloudStatuses([...workspaceResults, ...globalResults])
	const isCostVisible = useUsageCostVisibility()

	const handleHistorySelect = useCallback((id: string) => {
		TaskServiceClient.showTaskWithId(StringRequest.create({ value: id })).catch((error) =>
			console.error("Error showing task:", error),
		)
	}, [])

	const hasSearchResults = workspaceResults.length > 0 || globalResults.length > 0

	return (
		<div style={{ flexShrink: 0 }}>
			<style>
				{`
					.history-preview-item {
						background-color: color-mix(in srgb, var(--vscode-toolbar-hoverBackground) 65%, transparent);
						border-radius: 4px;
						position: relative;
						overflow: hidden;
						cursor: pointer;
						margin-bottom: 8px;
						padding: 10px 12px;
						display: flex;
						align-items: flex-start;
						gap: 12px;
					}
					.history-preview-item:hover {
						background-color: color-mix(in srgb, var(--vscode-toolbar-hoverBackground) 100%, transparent);
						pointer-events: auto;
					}
					.history-task-content {
						flex: 1;
						display: flex;
						align-items: flex-start;
						gap: 8px;
						min-width: 0;
					}
					.history-task-description {
						flex: 1;
						overflow: hidden;
						display: -webkit-box;
						-webkit-line-clamp: 2;
						-webkit-box-orient: vertical;
						color: var(--vscode-foreground);
						font-size: var(--vscode-font-size);
						line-height: 1.4;
					}
					.history-meta-stack {
						display: flex;
						flex-direction: column;
						align-items: center;
						gap: 4px;
						flex-shrink: 0;
					}
					.history-date {
						color: var(--vscode-descriptionForeground);
						font-size: 0.85em;
						white-space: nowrap;
					}
					.history-cost-chip {
						background-color: var(--vscode-badge-background);
						color: var(--vscode-badge-foreground);
						padding: 2px 8px;
						border-radius: 12px;
						font-size: 0.85em;
						font-weight: 500;
						white-space: nowrap;
					}
					.history-view-all-btn {
						background: none;
						border: none;
						padding: 4px 0 4px 8px;
						cursor: pointer;
						font-size: 0.85em;
						font-weight: 500;
						color: var(--vscode-descriptionForeground);
						white-space: nowrap;
						display: flex;
						align-items: center;
						gap: 2px;
					}
					.history-view-all-btn .codicon {
						font-size: 1.2em;
					}
					.history-view-all-btn:hover {
						color: var(--vscode-foreground);
					}
					.history-section-label {
						color: var(--vscode-descriptionForeground);
						font-size: 0.75em;
						font-weight: 600;
						text-transform: uppercase;
						letter-spacing: 0.04em;
						margin: 8px 0 6px;
					}
					.history-empty-state {
						text-align: center;
						color: var(--vscode-descriptionForeground);
						font-size: var(--vscode-font-size);
						padding: 10px 0;
					}
				`}
			</style>

			{/* Search bar */}
			<div className="px-4 pt-2">
				<VSCodeTextField
					className="w-full"
					onInput={(e) => setSearchQuery((e.target as HTMLInputElement)?.value)}
					placeholder="Search sessions..."
					value={searchQuery}>
					<div className="codicon codicon-search opacity-80 mt-0.5 !text-sm" slot="start" />
					{searchQuery && (
						<div
							aria-label="Clear search"
							className="input-icon-button codicon codicon-close flex justify-center items-center h-full"
							onClick={() => setSearchQuery("")}
							slot="end"
						/>
					)}
				</VSCodeTextField>
			</div>

			<div
				className="history-header"
				style={{
					color: "var(--vscode-descriptionForeground)",
					margin: "10px 16px 10px 16px",
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
				}}>
				<div style={{ display: "flex", alignItems: "center" }}>
					<span
						className="codicon codicon-comment-discussion"
						style={{
							marginRight: "4px",
							transform: "scale(0.9)",
						}}
					/>
					<span
						style={{
							fontWeight: 500,
							fontSize: "0.85em",
							textTransform: "uppercase",
						}}>
						{isSearching ? "Search Results" : "Recent"}
					</span>
				</div>
				{taskHistory.filter((item) => item.ts && item.task).length > 0 && (
					<button
						aria-label="View all history"
						className="history-view-all-btn"
						onClick={() => showHistoryView()}
						type="button">
						View All
						<span className="codicon codicon-chevron-right" />
					</button>
				)}
			</div>

			<div className="px-4">
				{isSearching ? (
					isLoading && !hasSearchResults ? (
						<div className="history-empty-state">Searching...</div>
					) : !hasSearchResults ? (
						<div className="history-empty-state">No matching sessions</div>
					) : (
						<>
							{workspaceResults.length > 0 && (
								<>
									<div className="history-section-label">In this workspace</div>
									{workspaceResults.map((item) => (
										<HistoryPreviewItem
											isCostVisible={isCostVisible}
											item={item}
											key={item.id}
											onSelect={handleHistorySelect}
											resolvedCloudStatus={searchCloudStatuses.get(item.id)}
										/>
									))}
								</>
							)}
							{globalResults.length > 0 && (
								<>
									<div className="history-section-label">Other workspaces</div>
									{globalResults.map((item) => (
										<HistoryPreviewItem
											isCostVisible={isCostVisible}
											item={item}
											key={item.id}
											onSelect={handleHistorySelect}
											resolvedCloudStatus={searchCloudStatuses.get(item.id)}
										/>
									))}
								</>
							)}
						</>
					)
				) : previewItems.length > 0 ? (
					previewItems.map((item) => (
						<HistoryPreviewItem
							isCostVisible={isCostVisible}
							item={item}
							key={item.id}
							onSelect={handleHistorySelect}
							resolvedCloudStatus={resolvedCloudStatuses.get(item.id)}
						/>
					))
				) : (
					<div className="history-empty-state">No recent tasks</div>
				)}
			</div>
		</div>
	)
}

export default memo(HistoryPreview)
