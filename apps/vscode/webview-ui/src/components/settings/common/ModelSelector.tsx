import { ModelInfo } from "@shared/api"
import { VSCodeDropdown, VSCodeOption, VSCodeTextField } from "@vscode/webview-ui-toolkit/react"
import { useId, useMemo, useState } from "react"
import styled from "styled-components"
import { filterRecentModelIds, readRecentModelIds, recordRecentModelId } from "./recentModels"

/**
 * Container for dropdowns that ensures proper z-index handling
 * This is necessary to ensure dropdown opens downward
 */
export const DropdownContainer = styled.div.attrs<{ zIndex?: number }>(({ zIndex }) => ({
	style: {
		zIndex: zIndex || 1000,
	},
}))`
	position: relative;

	// Force dropdowns to open downward
	& vscode-dropdown::part(listbox) {
		position: absolute !important;
		top: 100% !important;
		bottom: auto !important;
	}
`

/**
 * Props for the ModelSelector component
 */
interface ModelSelectorProps {
	models: Record<string, ModelInfo>
	selectedModelId: string | undefined
	onChange: (e: any) => void
	zIndex?: number
	label?: string
	/**
	 * Optional extra entry rendered at the end of the list (e.g. "Use custom
	 * model ID…"). Selecting it calls `onSelect` instead of `onChange`.
	 */
	customOption?: { label: string; onSelect: () => void }
}

const CUSTOM_OPTION_VALUE = "__custom__"

/*
OG Saoud Note:

	VSCodeDropdown has an open bug where dynamically rendered options don't auto select the provided value prop. You can see this for yourself by comparing  it with normal select/option elements, which work as expected.
	https://github.com/microsoft/vscode-webview-ui-toolkit/issues/433

	In our case, when the user switches between providers, we recalculate the selectedModelId depending on the provider, the default model for that provider, and a modelId that the user may have selected. Unfortunately, the VSCodeDropdown component wouldn't select this calculated value, and would default to the first "Select a model..." option instead, which makes it seem like the model was cleared out when it wasn't.

	As a workaround, we create separate instances of the dropdown for each provider, and then conditionally render the one that matches the current provider.
	*/

/**
 * A reusable component for selecting models from a dropdown.
 *
 * Model IDs are sorted alphabetically, a search box filters the list, and the
 * five most recently selected models are surfaced above the dropdown so users
 * do not have to scroll through a long list to find a model they just used.
 */
export const ModelSelector = ({
	models,
	selectedModelId,
	onChange,
	zIndex,
	label = "Model",
	customOption,
}: ModelSelectorProps) => {
	const [searchTerm, setSearchTerm] = useState("")
	const [recentModelIds, setRecentModelIds] = useState<string[]>(() => readRecentModelIds())
	const uniqueId = useId()
	const inputId = `model-search-${uniqueId}`
	const selectId = `model-id-${uniqueId}`

	const modelIds = useMemo(() => Object.keys(models).sort((a, b) => a.localeCompare(b)), [models])

	const selectedNotInList = Boolean(selectedModelId) && !modelIds.includes(selectedModelId as string)

	// Filter by the search term, but always keep the current selection visible
	// so the dropdown never loses the value it is displaying.
	const filteredModelIds = useMemo(() => {
		const query = searchTerm.trim().toLowerCase()
		if (!query) {
			return modelIds
		}
		const matches = modelIds.filter((modelId) => modelId.toLowerCase().includes(query))
		if (selectedModelId && modelIds.includes(selectedModelId) && !matches.includes(selectedModelId)) {
			return [selectedModelId, ...matches]
		}
		return matches
	}, [modelIds, searchTerm, selectedModelId])

	const visibleRecentModelIds = useMemo(() => filterRecentModelIds(recentModelIds, modelIds), [recentModelIds, modelIds])

	const handleSelect = (modelId: string) => {
		if (!modelId) {
			return
		}
		setRecentModelIds(recordRecentModelId(modelId))
		setSearchTerm("")
		onChange({ target: { value: modelId } })
	}

	const handleDropdownChange = (event: any) => {
		const value = (event.target as HTMLSelectElement).value
		if (value === CUSTOM_OPTION_VALUE) {
			customOption?.onSelect()
			return
		}
		handleSelect(value)
	}

	// Force VSCodeDropdown to re-initialize after async catalog/selection hydration.
	const dropdownKey = `${selectedModelId ?? ""}:${filteredModelIds.join("\u0000")}`

	return (
		<DropdownContainer className="dropdown-container" zIndex={zIndex}>
			<label htmlFor={selectId}>
				<span className="font-medium">{label}</span>
			</label>

			{visibleRecentModelIds.length > 0 && (
				<div className="mb-2 rounded border border-(--vscode-panel-border) p-2">
					<div className="mb-1 text-xs text-(--vscode-descriptionForeground)">Recent models</div>
					<div className="flex flex-wrap gap-1">
						{visibleRecentModelIds.map((modelId) => (
							<button
								className="cursor-pointer rounded border border-(--vscode-panel-border) bg-(--vscode-button-secondaryBackground) px-2 py-0.5 text-xs text-(--vscode-button-secondaryForeground) hover:bg-(--vscode-button-secondaryHoverBackground)"
								key={modelId}
								onClick={() => handleSelect(modelId)}
								title={modelId}
								type="button">
								{modelId}
							</button>
						))}
					</div>
				</div>
			)}

			<VSCodeTextField
				aria-label={`Search ${label}`}
				id={inputId}
				onInput={(event) => setSearchTerm((event.target as HTMLInputElement)?.value || "")}
				placeholder="Search models..."
				style={{ width: "100%", marginBottom: 6 }}
				value={searchTerm}>
				{searchTerm && (
					<div
						aria-label="Clear search"
						className="input-icon-button codicon codicon-close"
						onClick={() => setSearchTerm("")}
						slot="end"
						style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%" }}
					/>
				)}
			</VSCodeTextField>

			<VSCodeDropdown
				className="w-full"
				id={selectId}
				key={dropdownKey}
				onChange={handleDropdownChange}
				value={selectedModelId}>
				<VSCodeOption value="">Select a model...</VSCodeOption>
				{selectedNotInList && (
					<VSCodeOption className="break-words whitespace-normal max-w-full" value={selectedModelId ?? ""}>
						{selectedModelId} (not in current list)
					</VSCodeOption>
				)}
				{filteredModelIds.map((modelId) => (
					<VSCodeOption className="break-words whitespace-normal max-w-full" key={modelId} value={modelId}>
						{modelId}
					</VSCodeOption>
				))}
				{customOption && <VSCodeOption value={CUSTOM_OPTION_VALUE}>{customOption.label}</VSCodeOption>}
			</VSCodeDropdown>
		</DropdownContainer>
	)
}
