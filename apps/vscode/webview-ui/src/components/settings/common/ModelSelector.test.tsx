import { fireEvent, render, screen } from "@testing-library/react"
import type { ChangeEventHandler, FormEventHandler, ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ModelSelector } from "./ModelSelector"

vi.mock("@vscode/webview-ui-toolkit/react", () => ({
	VSCodeDropdown: ({
		children,
		id,
		onChange,
		value,
	}: {
		children?: ReactNode
		id?: string
		onChange?: ChangeEventHandler<HTMLSelectElement>
		value?: string
	}) => (
		<select id={id} onChange={onChange} value={value}>
			{children}
		</select>
	),
	VSCodeOption: ({ children, value }: { children?: ReactNode; value?: string }) => <option value={value}>{children}</option>,
	VSCodeTextField: ({
		children,
		id,
		onInput,
		placeholder,
		value,
	}: {
		children?: ReactNode
		id?: string
		onInput?: FormEventHandler<HTMLInputElement>
		placeholder?: string
		value?: string
	}) => (
		<div>
			<label htmlFor={id}>{children}</label>
			<input id={id} onChange={onInput} placeholder={placeholder} value={value} />
		</div>
	),
}))

const models = {
	"gpt-4o": { name: "GPT-4o", supportsPromptCache: false, contextWindow: 128_000 },
	"claude-sonnet": { name: "Claude Sonnet", supportsPromptCache: false, contextWindow: 200_000 },
	"gpt-4o-mini": { name: "GPT-4o Mini", supportsPromptCache: false, contextWindow: 128_000 },
}

function optionValues(): string[] {
	return screen
		.getAllByRole("option")
		.map((option) => option.getAttribute("value") ?? "")
		.filter((value) => value !== "")
}

describe("ModelSelector", () => {
	beforeEach(() => {
		localStorage.clear()
	})

	it("sorts model ids alphabetically", () => {
		render(<ModelSelector models={models} onChange={vi.fn()} selectedModelId="gpt-4o" />)

		expect(optionValues()).toEqual(["claude-sonnet", "gpt-4o", "gpt-4o-mini"])
	})

	it("filters the list by the search box", () => {
		render(<ModelSelector models={models} onChange={vi.fn()} selectedModelId="gpt-4o-mini" />)

		fireEvent.change(screen.getByPlaceholderText("Search models..."), { target: { value: "mini" } })

		expect(optionValues()).toEqual(["gpt-4o-mini"])
	})

	it("keeps the current selection visible while filtering", () => {
		render(<ModelSelector models={models} onChange={vi.fn()} selectedModelId="gpt-4o" />)

		fireEvent.change(screen.getByPlaceholderText("Search models..."), { target: { value: "mini" } })

		expect(optionValues()).toEqual(["gpt-4o", "gpt-4o-mini"])
	})

	it("records a selection and surfaces it as a recent model", () => {
		const onChange = vi.fn()
		render(<ModelSelector models={models} onChange={onChange} selectedModelId="gpt-4o" />)

		fireEvent.change(screen.getByRole("combobox"), { target: { value: "claude-sonnet" } })

		expect(onChange).toHaveBeenCalledWith({ target: { value: "claude-sonnet" } })
		expect(screen.getByText("Recent models")).toBeInTheDocument()
		expect(screen.getByRole("button", { name: "claude-sonnet" })).toBeInTheDocument()
	})

	it("selects a recent model when its chip is clicked", () => {
		const onChange = vi.fn()
		render(<ModelSelector models={models} onChange={onChange} selectedModelId="gpt-4o" />)

		fireEvent.change(screen.getByRole("combobox"), { target: { value: "gpt-4o-mini" } })
		onChange.mockClear()

		fireEvent.click(screen.getByRole("button", { name: "gpt-4o-mini" }))

		expect(onChange).toHaveBeenCalledWith({ target: { value: "gpt-4o-mini" } })
	})

	it("calls the custom option handler instead of onChange", () => {
		const onChange = vi.fn()
		const onSelect = vi.fn()
		render(
			<ModelSelector
				customOption={{ label: "Use custom model ID…", onSelect }}
				models={models}
				onChange={onChange}
				selectedModelId="gpt-4o"
			/>,
		)

		fireEvent.change(screen.getByRole("combobox"), { target: { value: "__custom__" } })

		expect(onSelect).toHaveBeenCalledTimes(1)
		expect(onChange).not.toHaveBeenCalled()
	})
})
