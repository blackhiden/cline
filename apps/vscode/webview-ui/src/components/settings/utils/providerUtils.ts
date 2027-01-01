import type { ApiConfiguration, ApiProvider, ModelInfo } from "@shared/api"
import type { Mode } from "@shared/storage/types"
import * as reasoningSupport from "@shared/utils/reasoning-support"

/**
 * Picks the value for the given mode from the plan/act/commit variants.
 */
function modeValue<T>(mode: Mode, plan: T, act: T, commit: T): T {
	return mode === "plan" ? plan : mode === "act" ? act : commit
}

export function supportsReasoningEffortForModelId(modelId?: string, _allowShortOpenAiIds = false): boolean {
	return reasoningSupport.supportsReasoningEffortForModel(modelId)
}

// Webview components must source provider models via
// `useProviderModels(providerId)`, which talks to the extension over
// gRPC and ultimately reads from `@cline/llms`. Do not add a static
// catalog here — it would silently bypass the SDK. If a new caller
// needs model lists synchronously, derive them from the catalog hook
// instead.

/**
 * Interface for normalized API configuration
 */
export interface NormalizedApiConfig {
	selectedProvider: ApiProvider
	selectedModelId: string
	selectedModelInfo: ModelInfo
}

/**
 * Gets mode-specific field values from API configuration
 * @param apiConfiguration The API configuration object
 * @param mode The current mode ("plan" or "act")
 * @returns Object containing mode-specific field values for clean destructuring
 */
export function getModeSpecificFields(apiConfiguration: ApiConfiguration | undefined, mode: Mode) {
	if (!apiConfiguration) {
		return {
			// Core fields
			apiProvider: undefined,
			apiModelId: undefined,

			// Provider-specific model IDs
			togetherModelId: undefined,
			fireworksModelId: undefined,
			lmStudioModelId: undefined,
			ollamaModelId: undefined,
			liteLlmModelId: undefined,
			requestyModelId: undefined,
			openAiModelId: undefined,
			openRouterModelId: undefined,
			clineModelId: undefined,
			clinePassModelId: undefined,
			groqModelId: undefined,
			basetenModelId: undefined,
			huggingFaceModelId: undefined,
			huaweiCloudMaasModelId: undefined,
			hicapModelId: undefined,
			aihubmixModelId: undefined,
			nousResearchModelId: undefined,
			vercelAiGatewayModelId: undefined,

			// Model info objects
			openAiModelInfo: undefined,
			liteLlmModelInfo: undefined,
			openRouterModelInfo: undefined,
			clineModelInfo: undefined,
			requestyModelInfo: undefined,
			groqModelInfo: undefined,
			basetenModelInfo: undefined,
			huggingFaceModelInfo: undefined,
			vsCodeLmModelSelector: undefined,
			aihubmixModelInfo: undefined,

			// AWS Bedrock fields
			awsBedrockCustomSelected: undefined,
			awsBedrockCustomModelBaseId: undefined,

			// Huawei Cloud Maas Model Info
			huaweiCloudMaasModelInfo: undefined,

			// Other mode-specific fields
			thinkingBudgetTokens: undefined,
			reasoningEffort: undefined,
		}
	}

	const openRouterModelId = modeValue(
		mode,
		apiConfiguration.planModeOpenRouterModelId,
		apiConfiguration.actModeOpenRouterModelId,
		apiConfiguration.commitModeOpenRouterModelId,
	)
	const openRouterModelInfo = modeValue(
		mode,
		apiConfiguration.planModeOpenRouterModelInfo,
		apiConfiguration.actModeOpenRouterModelInfo,
		apiConfiguration.commitModeOpenRouterModelInfo,
	)

	const clineModelId = modeValue(
		mode,
		apiConfiguration.planModeClineModelId,
		apiConfiguration.actModeClineModelId,
		apiConfiguration.commitModeClineModelId,
	)
	const clineModelInfo = modeValue(
		mode,
		apiConfiguration.planModeClineModelInfo,
		apiConfiguration.actModeClineModelInfo,
		apiConfiguration.commitModeClineModelInfo,
	)
	const clinePassModelId = modeValue(
		mode,
		apiConfiguration.planModeClinePassModelId,
		apiConfiguration.actModeClinePassModelId,
		apiConfiguration.commitModeClinePassModelId,
	)
	const clinePassModelInfo = modeValue(
		mode,
		apiConfiguration.planModeClinePassModelInfo,
		apiConfiguration.actModeClinePassModelInfo,
		apiConfiguration.commitModeClinePassModelInfo,
	)

	return {
		// Core fields
		apiProvider: modeValue(
			mode,
			apiConfiguration.planModeApiProvider,
			apiConfiguration.actModeApiProvider,
			apiConfiguration.commitModeApiProvider,
		),
		apiModelId: modeValue(
			mode,
			apiConfiguration.planModeApiModelId,
			apiConfiguration.actModeApiModelId,
			apiConfiguration.commitModeApiModelId,
		),

		// Provider-specific model IDs
		togetherModelId: modeValue(
			mode,
			apiConfiguration.planModeTogetherModelId,
			apiConfiguration.actModeTogetherModelId,
			apiConfiguration.commitModeTogetherModelId,
		),
		fireworksModelId: modeValue(
			mode,
			apiConfiguration.planModeFireworksModelId,
			apiConfiguration.actModeFireworksModelId,
			apiConfiguration.commitModeFireworksModelId,
		),
		lmStudioModelId: modeValue(
			mode,
			apiConfiguration.planModeLmStudioModelId,
			apiConfiguration.actModeLmStudioModelId,
			apiConfiguration.commitModeLmStudioModelId,
		),
		ollamaModelId: modeValue(
			mode,
			apiConfiguration.planModeOllamaModelId,
			apiConfiguration.actModeOllamaModelId,
			apiConfiguration.commitModeOllamaModelId,
		),
		liteLlmModelId: modeValue(
			mode,
			apiConfiguration.planModeLiteLlmModelId,
			apiConfiguration.actModeLiteLlmModelId,
			apiConfiguration.commitModeLiteLlmModelId,
		),
		requestyModelId: modeValue(
			mode,
			apiConfiguration.planModeRequestyModelId,
			apiConfiguration.actModeRequestyModelId,
			apiConfiguration.commitModeRequestyModelId,
		),
		openAiModelId: modeValue(
			mode,
			apiConfiguration.planModeOpenAiModelId,
			apiConfiguration.actModeOpenAiModelId,
			apiConfiguration.commitModeOpenAiModelId,
		),
		openRouterModelId,
		clineModelId,
		clinePassModelId,
		groqModelId: modeValue(
			mode,
			apiConfiguration.planModeGroqModelId,
			apiConfiguration.actModeGroqModelId,
			apiConfiguration.commitModeGroqModelId,
		),
		basetenModelId: modeValue(
			mode,
			apiConfiguration.planModeBasetenModelId,
			apiConfiguration.actModeBasetenModelId,
			apiConfiguration.commitModeBasetenModelId,
		),
		huggingFaceModelId: modeValue(
			mode,
			apiConfiguration.planModeHuggingFaceModelId,
			apiConfiguration.actModeHuggingFaceModelId,
			apiConfiguration.commitModeHuggingFaceModelId,
		),
		huaweiCloudMaasModelId: modeValue(
			mode,
			apiConfiguration.planModeHuaweiCloudMaasModelId,
			apiConfiguration.actModeHuaweiCloudMaasModelId,
			apiConfiguration.commitModeHuaweiCloudMaasModelId,
		),
		ocaModelId: modeValue(
			mode,
			apiConfiguration.planModeOcaModelId,
			apiConfiguration.actModeOcaModelId,
			apiConfiguration.commitModeOcaModelId,
		),
		hicapModelId: modeValue(
			mode,
			apiConfiguration.planModeHicapModelId,
			apiConfiguration.actModeHicapModelId,
			apiConfiguration.commitModeHicapModelId,
		),
		aihubmixModelId: modeValue(
			mode,
			apiConfiguration.planModeAihubmixModelId,
			apiConfiguration.actModeAihubmixModelId,
			apiConfiguration.commitModeAihubmixModelId,
		),
		nousResearchModelId: modeValue(
			mode,
			apiConfiguration.planModeNousResearchModelId,
			apiConfiguration.actModeNousResearchModelId,
			apiConfiguration.commitModeNousResearchModelId,
		),
		vercelAiGatewayModelId: modeValue(
			mode,
			apiConfiguration.planModeVercelAiGatewayModelId,
			apiConfiguration.actModeVercelAiGatewayModelId,
			apiConfiguration.commitModeVercelAiGatewayModelId,
		),

		// Model info objects
		openAiModelInfo: modeValue(
			mode,
			apiConfiguration.planModeOpenAiModelInfo,
			apiConfiguration.actModeOpenAiModelInfo,
			apiConfiguration.commitModeOpenAiModelInfo,
		),
		liteLlmModelInfo: modeValue(
			mode,
			apiConfiguration.planModeLiteLlmModelInfo,
			apiConfiguration.actModeLiteLlmModelInfo,
			apiConfiguration.commitModeLiteLlmModelInfo,
		),
		openRouterModelInfo,
		clineModelInfo,
		clinePassModelInfo,
		requestyModelInfo: modeValue(
			mode,
			apiConfiguration.planModeRequestyModelInfo,
			apiConfiguration.actModeRequestyModelInfo,
			apiConfiguration.commitModeRequestyModelInfo,
		),
		groqModelInfo: modeValue(
			mode,
			apiConfiguration.planModeGroqModelInfo,
			apiConfiguration.actModeGroqModelInfo,
			apiConfiguration.commitModeGroqModelInfo,
		),
		basetenModelInfo: modeValue(
			mode,
			apiConfiguration.planModeBasetenModelInfo,
			apiConfiguration.actModeBasetenModelInfo,
			apiConfiguration.commitModeBasetenModelInfo,
		),
		huggingFaceModelInfo: modeValue(
			mode,
			apiConfiguration.planModeHuggingFaceModelInfo,
			apiConfiguration.actModeHuggingFaceModelInfo,
			apiConfiguration.commitModeHuggingFaceModelInfo,
		),
		vsCodeLmModelSelector: modeValue(
			mode,
			apiConfiguration.planModeVsCodeLmModelSelector,
			apiConfiguration.actModeVsCodeLmModelSelector,
			apiConfiguration.commitModeVsCodeLmModelSelector,
		),
		hicapModelInfo: modeValue(
			mode,
			apiConfiguration.planModeHicapModelInfo,
			apiConfiguration.actModeHicapModelInfo,
			apiConfiguration.commitModeHicapModelInfo,
		),
		aihubmixModelInfo: modeValue(
			mode,
			apiConfiguration.planModeAihubmixModelInfo,
			apiConfiguration.actModeAihubmixModelInfo,
			apiConfiguration.commitModeAihubmixModelInfo,
		),
		vercelAiGatewayModelInfo: modeValue(
			mode,
			apiConfiguration.planModeVercelAiGatewayModelInfo,
			apiConfiguration.actModeVercelAiGatewayModelInfo,
			apiConfiguration.commitModeVercelAiGatewayModelInfo,
		),

		// AWS Bedrock fields
		awsBedrockCustomSelected: modeValue(
			mode,
			apiConfiguration.planModeAwsBedrockCustomSelected,
			apiConfiguration.actModeAwsBedrockCustomSelected,
			apiConfiguration.commitModeAwsBedrockCustomSelected,
		),
		awsBedrockCustomModelBaseId: modeValue(
			mode,
			apiConfiguration.planModeAwsBedrockCustomModelBaseId,
			apiConfiguration.actModeAwsBedrockCustomModelBaseId,
			apiConfiguration.commitModeAwsBedrockCustomModelBaseId,
		),

		// Huawei Cloud Maas Model Info
		huaweiCloudMaasModelInfo: modeValue(
			mode,
			apiConfiguration.planModeHuaweiCloudMaasModelInfo,
			apiConfiguration.actModeHuaweiCloudMaasModelInfo,
			apiConfiguration.commitModeHuaweiCloudMaasModelInfo,
		),

		// Other mode-specific fields
		thinkingBudgetTokens: modeValue(
			mode,
			apiConfiguration.planModeThinkingBudgetTokens,
			apiConfiguration.actModeThinkingBudgetTokens,
			apiConfiguration.commitModeThinkingBudgetTokens,
		),
		reasoningEffort: modeValue(
			mode,
			apiConfiguration.planModeReasoningEffort,
			apiConfiguration.actModeReasoningEffort,
			apiConfiguration.commitModeReasoningEffort,
		),
		// Oracle Code Assist
		ocaModelInfo: modeValue(
			mode,
			apiConfiguration.planModeOcaModelInfo,
			apiConfiguration.actModeOcaModelInfo,
			apiConfiguration.commitModeOcaModelInfo,
		),
	}
}

/**
 * Synchronizes mode configurations by copying the source mode's settings to both modes
 * This is used when the "Use different models for Plan and Act modes" toggle is unchecked
 */
export async function syncModeConfigurations(
	apiConfiguration: ApiConfiguration | undefined,
	sourceMode: Mode,
	handleFieldsChange: (updates: Partial<ApiConfiguration>) => Promise<void>,
): Promise<void> {
	if (!apiConfiguration) {
		return
	}

	const sourceFields = getModeSpecificFields(apiConfiguration, sourceMode)
	const { apiProvider } = sourceFields

	if (!apiProvider) {
		return
	}

	// Build the complete update object with both plan and act mode fields
	const updates: Partial<ApiConfiguration> = {
		// Always sync common fields
		planModeApiProvider: sourceFields.apiProvider,
		actModeApiProvider: sourceFields.apiProvider,
		planModeThinkingBudgetTokens: sourceFields.thinkingBudgetTokens,
		actModeThinkingBudgetTokens: sourceFields.thinkingBudgetTokens,
		planModeReasoningEffort: sourceFields.reasoningEffort,
		actModeReasoningEffort: sourceFields.reasoningEffort,
	}

	// Handle provider-specific fields
	switch (apiProvider) {
		case "openrouter":
			updates.planModeOpenRouterModelId = sourceFields.openRouterModelId
			updates.actModeOpenRouterModelId = sourceFields.openRouterModelId
			updates.planModeOpenRouterModelInfo = sourceFields.openRouterModelInfo
			updates.actModeOpenRouterModelInfo = sourceFields.openRouterModelInfo
			break

		case "cline":
			updates.planModeClineModelId = sourceFields.clineModelId
			updates.actModeClineModelId = sourceFields.clineModelId
			updates.planModeClineModelInfo = sourceFields.clineModelInfo
			updates.actModeClineModelInfo = sourceFields.clineModelInfo
			break

		case "cline-pass":
			updates.planModeClinePassModelId = sourceFields.clinePassModelId
			updates.actModeClinePassModelId = sourceFields.clinePassModelId
			updates.planModeClinePassModelInfo = sourceFields.clinePassModelInfo
			updates.actModeClinePassModelInfo = sourceFields.clinePassModelInfo
			break

		case "requesty":
			updates.planModeRequestyModelId = sourceFields.requestyModelId
			updates.actModeRequestyModelId = sourceFields.requestyModelId
			updates.planModeRequestyModelInfo = sourceFields.requestyModelInfo
			updates.actModeRequestyModelInfo = sourceFields.requestyModelInfo
			break

		case "openai":
			updates.planModeOpenAiModelId = sourceFields.openAiModelId
			updates.actModeOpenAiModelId = sourceFields.openAiModelId
			updates.planModeOpenAiModelInfo = sourceFields.openAiModelInfo
			updates.actModeOpenAiModelInfo = sourceFields.openAiModelInfo
			break

		case "ollama":
			updates.planModeOllamaModelId = sourceFields.ollamaModelId
			updates.actModeOllamaModelId = sourceFields.ollamaModelId
			break

		case "lmstudio":
			updates.planModeLmStudioModelId = sourceFields.lmStudioModelId
			updates.actModeLmStudioModelId = sourceFields.lmStudioModelId
			break

		case "vscode-lm":
			updates.planModeVsCodeLmModelSelector = sourceFields.vsCodeLmModelSelector
			updates.actModeVsCodeLmModelSelector = sourceFields.vsCodeLmModelSelector
			break

		case "litellm":
			updates.planModeLiteLlmModelId = sourceFields.liteLlmModelId
			updates.actModeLiteLlmModelId = sourceFields.liteLlmModelId
			updates.planModeLiteLlmModelInfo = sourceFields.liteLlmModelInfo
			updates.actModeLiteLlmModelInfo = sourceFields.liteLlmModelInfo
			break

		case "groq":
			updates.planModeGroqModelId = sourceFields.groqModelId
			updates.actModeGroqModelId = sourceFields.groqModelId
			updates.planModeGroqModelInfo = sourceFields.groqModelInfo
			updates.actModeGroqModelInfo = sourceFields.groqModelInfo
			break

		case "huggingface":
			updates.planModeHuggingFaceModelId = sourceFields.huggingFaceModelId
			updates.actModeHuggingFaceModelId = sourceFields.huggingFaceModelId
			updates.planModeHuggingFaceModelInfo = sourceFields.huggingFaceModelInfo
			updates.actModeHuggingFaceModelInfo = sourceFields.huggingFaceModelInfo
			break

		case "baseten":
			updates.planModeBasetenModelId = sourceFields.basetenModelId
			updates.actModeBasetenModelId = sourceFields.basetenModelId
			updates.planModeBasetenModelInfo = sourceFields.basetenModelInfo
			updates.actModeBasetenModelInfo = sourceFields.basetenModelInfo
			break

		case "together":
			updates.planModeTogetherModelId = sourceFields.togetherModelId
			updates.actModeTogetherModelId = sourceFields.togetherModelId
			break

		case "fireworks":
			updates.planModeFireworksModelId = sourceFields.fireworksModelId
			updates.actModeFireworksModelId = sourceFields.fireworksModelId
			break

		case "bedrock":
			updates.planModeApiModelId = sourceFields.apiModelId
			updates.actModeApiModelId = sourceFields.apiModelId
			updates.planModeAwsBedrockCustomSelected = sourceFields.awsBedrockCustomSelected
			updates.actModeAwsBedrockCustomSelected = sourceFields.awsBedrockCustomSelected
			updates.planModeAwsBedrockCustomModelBaseId = sourceFields.awsBedrockCustomModelBaseId
			updates.actModeAwsBedrockCustomModelBaseId = sourceFields.awsBedrockCustomModelBaseId
			break
		case "huawei-cloud-maas":
			updates.planModeHuaweiCloudMaasModelId = sourceFields.huaweiCloudMaasModelId
			updates.actModeHuaweiCloudMaasModelId = sourceFields.huaweiCloudMaasModelId
			updates.planModeHuaweiCloudMaasModelInfo = sourceFields.huaweiCloudMaasModelInfo
			updates.actModeHuaweiCloudMaasModelInfo = sourceFields.huaweiCloudMaasModelInfo
			break

		case "dify":
			// Dify doesn't have mode-specific model configurations
			// The model is configured in the Dify application itself
			break

		case "hicap":
			updates.planModeHicapModelId = sourceFields.hicapModelId
			updates.actModeHicapModelId = sourceFields.hicapModelId
			updates.planModeHicapModelInfo = sourceFields.hicapModelInfo
			updates.actModeHicapModelInfo = sourceFields.hicapModelInfo
			break

		case "vercel-ai-gateway":
			// Vercel AI Gateway uses its own model fields
			updates.planModeVercelAiGatewayModelId = sourceFields.vercelAiGatewayModelId
			updates.actModeVercelAiGatewayModelId = sourceFields.vercelAiGatewayModelId
			updates.planModeVercelAiGatewayModelInfo = sourceFields.vercelAiGatewayModelInfo
			updates.actModeVercelAiGatewayModelInfo = sourceFields.vercelAiGatewayModelInfo
			break
		case "oca":
			updates.planModeOcaModelId = sourceFields.ocaModelId
			updates.actModeOcaModelId = sourceFields.ocaModelId
			updates.planModeOcaModelInfo = sourceFields.ocaModelInfo
			updates.actModeOcaModelInfo = sourceFields.ocaModelInfo
			break
		case "nousResearch":
			updates.planModeNousResearchModelId = sourceFields.nousResearchModelId
			updates.actModeNousResearchModelId = sourceFields.nousResearchModelId
			break

		case "aihubmix":
			updates.planModeAihubmixModelId = sourceFields.aihubmixModelId
			updates.planModeAihubmixModelInfo = sourceFields.aihubmixModelInfo
			updates.actModeAihubmixModelId = sourceFields.aihubmixModelId
			updates.actModeAihubmixModelInfo = sourceFields.aihubmixModelInfo
			break

		// Default branch: providers that use the common `apiProvider` +
		// `apiModelId` ApiConfiguration field pair (anthropic, claude-code,
		// vertex, gemini, openai-native, openai-codex, deepseek, qwen,
		// doubao, mistral, asksage, xai, nebius, wandb, sambanova,
		// cerebras, sapaicore, zai, minimax).
		default:
			updates.planModeApiModelId = sourceFields.apiModelId
			updates.actModeApiModelId = sourceFields.apiModelId
			break
	}

	// Make the atomic update
	await handleFieldsChange(updates)
}

export { filterOpenRouterModelIds } from "@shared/utils/model-filters"
