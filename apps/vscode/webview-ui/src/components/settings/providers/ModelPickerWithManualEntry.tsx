import { type ModelInfo, openAiModelInfoSafeDefaults } from "@shared/api"
import { VSCodeButton, VSCodeTextField } from "@vscode/webview-ui-toolkit/react"
import { useEffect, useState } from "react"
import type { ProviderId } from "@/context/ExtensionStateContext"
import { ModelSelector } from "../common/ModelSelector"

export interface ModelPickerSelection {
	providerId: ProviderId
	modelId: string
	modelInfo: ModelInfo
}

export interface ModelPickerWithManualEntryProps {
	models: Record<string, ModelInfo>
	isLoading: boolean
	isStale: boolean
	error?: string
	allowsCustomIds: boolean
	selectedModel: ModelPickerSelection
	onSelect: (selection: ModelPickerSelection) => void
}

function customModelInfo(modelId: string): ModelInfo {
	return {
		...openAiModelInfoSafeDefaults,
		name: modelId,
	}
}

export function ModelPickerWithManualEntry({
	models,
	isLoading,
	isStale,
	error,
	allowsCustomIds,
	selectedModel,
	onSelect,
}: ModelPickerWithManualEntryProps) {
	const [isManualEntryVisible, setIsManualEntryVisible] = useState(false)
	const [customModelId, setCustomModelId] = useState(() => (selectedModel.modelId in models ? "" : selectedModel.modelId))
	const modelIds = Object.keys(models).sort((a, b) => a.localeCompare(b))
	const hasModels = modelIds.length > 0
	const selectedModelInList = selectedModel.modelId in models

	// The committed selection and the model catalog both hydrate asynchronously
	// after mount, so the lazy useState init above can capture a placeholder
	// value. Re-sync when the committed model changes or its in-list status
	// flips. Depend on the derived values rather than `models` itself, whose
	// identity can change every render while the catalog is loading.
	useEffect(() => {
		setCustomModelId(selectedModelInList ? "" : selectedModel.modelId)
	}, [selectedModel.modelId, selectedModelInList])
	const showManualEntry =
		allowsCustomIds && (isManualEntryVisible || !hasModels || isLoading || Boolean(error) || !selectedModelInList)

	const commitCustomModel = (modelId: string) => {
		const trimmed = modelId.trim()
		if (!trimmed) {
			return
		}
		onSelect({
			providerId: selectedModel.providerId,
			modelId: trimmed,
			modelInfo: models[trimmed] ?? customModelInfo(trimmed),
		})
		setIsManualEntryVisible(false)
	}

	return (
		<div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
			{isStale && <div role="status">Model list may be stale for the current provider configuration.</div>}
			{isLoading && <div role="status">Loading models…</div>}
			{error && (
				<div role="alert" style={{ color: "var(--vscode-errorForeground)", fontSize: "12px" }}>
					{error}
				</div>
			)}

			{hasModels && (
				<ModelSelector
					customOption={
						allowsCustomIds
							? { label: "Use custom model ID…", onSelect: () => setIsManualEntryVisible(true) }
							: undefined
					}
					label="Model"
					models={models}
					onChange={(event) => {
						const modelId = event.target.value
						const modelInfo = models[modelId]
						if (modelInfo) {
							setIsManualEntryVisible(false)
							onSelect({ providerId: selectedModel.providerId, modelId, modelInfo })
						}
					}}
					selectedModelId={selectedModel.modelId}
				/>
			)}

			{!selectedModelInList && selectedModel.modelId && hasModels && (
				<div role="status">Selected model “{selectedModel.modelId}” is not in the current list.</div>
			)}

			{showManualEntry && (
				<div style={{ display: "flex", gap: 6, alignItems: "flex-end" }}>
					<VSCodeTextField
						id="custom-model-id"
						onInput={(event) => {
							setCustomModelId((event.target as HTMLInputElement).value)
						}}
						onKeyDown={(event) => {
							if (event.key === "Enter") {
								commitCustomModel(customModelId)
							}
						}}
						placeholder="Enter custom model ID"
						style={{ flexGrow: 1 }}
						value={customModelId}>
						<span className="font-medium">Custom model ID</span>
					</VSCodeTextField>
					<VSCodeButton appearance="secondary" onClick={() => commitCustomModel(customModelId)}>
						Use custom model
					</VSCodeButton>
				</div>
			)}
		</div>
	)
}
