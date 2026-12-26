import type { AgentSideConnection } from "@agentclientprotocol/sdk";
import type { MessageWithMetadata } from "@cline/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	createCliCore: vi.fn(),
	createSessionCompactionState: vi.fn(
		(input: {
			sourceMessages: unknown[];
			compactedMessages: unknown[];
			systemPrompt?: string;
		}) => ({
			source_message_count: input.sourceMessages.length,
			messages: input.compactedMessages,
			system_prompt: input.systemPrompt,
		}),
	),
	projectSessionCompactionState: vi.fn(
		(_state: unknown, messages: unknown[]) => messages,
	),
	resolveSystemPrompt: vi.fn(
		async ({ mode }: { mode: "plan" | "act" }) => `system-${mode}`,
	),
	randomSessionId: vi.fn(() => "acp-session"),
	sendConfigOptionUpdate: vi.fn(),
	sendCurrentModeUpdate: vi.fn(),
	sendSessionInfoUpdate: vi.fn(),
	subscribeToAgentEvents: vi.fn(() => vi.fn()),
}));

vi.mock("@agentclientprotocol/sdk", () => ({
	PROTOCOL_VERSION: 1,
	RequestError: {
		authRequired: vi.fn(
			(_data?: unknown, message?: string) =>
				new Error(message ?? "auth required"),
		),
		internalError: vi.fn(
			(_data?: unknown, message?: string) =>
				new Error(message ?? "internal error"),
		),
		invalidParams: vi.fn(
			(_data?: unknown, message?: string) =>
				new Error(message ?? "invalid params"),
		),
		resourceNotFound: vi.fn(
			(_data?: unknown, message?: string) =>
				new Error(message ?? "not found"),
		),
	},
}));

vi.mock("@cline/core", () => ({
	createSessionCompactionState: mocks.createSessionCompactionState,
	Llms: {
		getModelsForProvider: vi.fn(async () => ({
			"model-1": { name: "Model 1" },
		})),
		getProvider: vi.fn(async () => ({
			defaultModelId: "model-1",
			name: "Cline",
		})),
	},
	projectSessionCompactionState: mocks.projectSessionCompactionState,
	ProviderSettingsManager: class {
		getProviderSettings() {
			return undefined;
		}
	},
	SessionSource: { CLI: "cli" },
}));

vi.mock("@cline/shared", () => ({
	isLikelyAuthError: vi.fn(() => false),
}));

vi.mock("../commands/auth", () => ({
	getPersistedProviderApiKey: vi.fn(),
}));

vi.mock("../runtime/prompt", () => ({
	resolveSystemPrompt: mocks.resolveSystemPrompt,
}));

vi.mock("../runtime/session-events", () => ({
	subscribeToAgentEvents: mocks.subscribeToAgentEvents,
}));

vi.mock("../session/session", () => ({
	createCliCore: mocks.createCliCore,
}));

vi.mock("../utils/cline-pass-errors", () => ({
	isClineOrgIndividualInferenceSubscriptionErrorMessage: vi.fn(() => false),
}));

vi.mock("../utils/cline-provider-stage", () => ({
	assertClineProviderAvailable: vi.fn(),
}));

vi.mock("../utils/common", () => ({
	getCliBuildInfo: vi.fn(() => ({ name: "cline", version: "test" })),
}));

vi.mock("../utils/helpers", () => ({
	randomSessionId: mocks.randomSessionId,
	resolveWorkspaceRoot: vi.fn((cwd: string) => cwd),
}));

vi.mock("./auth", () => ({
	ACP_AUTH_METHODS: [],
	authenticateAcpProvider: vi.fn(),
	getAcpAuthMethods: vi.fn(() => []),
	isAcpAuthMethodId: vi.fn(() => false),
}));

vi.mock("./organizations", () => ({
	ORGANIZATION_CONFIG_ID: "organization",
	PERSONAL_ACCOUNT_VALUE: "personal",
	buildOrganizationConfigOption: vi.fn(),
	fetchClineOrganizations: vi.fn(),
	getAcpOrgSubscriptionMessage: vi.fn(),
	switchClineOrganization: vi.fn(),
	usesClineAccount: vi.fn(() => false),
}));

vi.mock("./permissions", () => ({
	requestAcpToolApproval: vi.fn(),
}));

vi.mock("./session-load", () => ({
	replaySessionHistory: vi.fn(),
}));

vi.mock("./session-updates", () => ({
	describeAgentError: vi.fn((error: unknown) => String(error)),
	forwardAgentEvent: vi.fn(),
	sendConfigOptionUpdate: mocks.sendConfigOptionUpdate,
	sendCurrentModeUpdate: mocks.sendCurrentModeUpdate,
	sendSessionInfoUpdate: mocks.sendSessionInfoUpdate,
}));

import { AcpAgent } from "./acpAgent";

const envSnapshot = {
	CLINE_API_KEY: process.env.CLINE_API_KEY,
	CLINE_MODEL: process.env.CLINE_MODEL,
	CLINE_PROVIDER: process.env.CLINE_PROVIDER,
};

function makeSessionManager(sessionId = "core-1") {
	return {
		abort: vi.fn().mockResolvedValue(undefined),
		dispose: vi.fn().mockResolvedValue(undefined),
		readMessages: vi.fn().mockResolvedValue([]),
		readSessionCompactionState: vi.fn().mockResolvedValue(undefined),
		send: vi.fn().mockResolvedValue({ finishReason: "completed" }),
		start: vi.fn().mockResolvedValue({ sessionId }),
	};
}

type StartInput = {
	config: {
		mode?: string;
		sessionId?: string;
		systemPrompt?: string;
	};
	initialMessages?: MessageWithMetadata[];
	initialCompactionState?: unknown;
};

describe("AcpAgent session modes", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.createCliCore.mockReset();
		process.env.CLINE_API_KEY = "test-key";
		delete process.env.CLINE_MODEL;
		delete process.env.CLINE_PROVIDER;
	});

	afterEach(() => {
		for (const [key, value] of Object.entries(envSnapshot)) {
			if (value === undefined) {
				delete process.env[key];
			} else {
				process.env[key] = value;
			}
		}
	});

	it("rebuilds the runtime under the new mode and preserves the conversation", async () => {
		const manager = makeSessionManager();
		const history: MessageWithMetadata[] = [
			{ role: "user", content: "Plan the change" },
		];
		const compactionState = {
			version: 1,
			updated_at: "2026-01-01T00:00:00.000Z",
			source_message_count: 1,
			messages: [{ role: "user", content: "summary" }],
			system_prompt: "compacted system prompt",
		};
		manager.readMessages.mockResolvedValue(history);
		manager.readSessionCompactionState.mockResolvedValue(compactionState);
		manager.start
			.mockResolvedValueOnce({ sessionId: "core-plan" })
			.mockResolvedValueOnce({ sessionId: "core-act" });
		mocks.createCliCore.mockResolvedValue(manager);

		const agent = new AcpAgent({} as AgentSideConnection);
		const { sessionId } = await agent.newSession({
			cwd: "/workspace",
			mcpServers: [],
		});

		await agent.setSessionMode({ sessionId, modeId: "plan" });
		await agent.prompt({
			sessionId,
			prompt: [{ type: "text", text: "Plan the change" }],
		});

		const firstStart = manager.start.mock.calls[0]?.[0] as StartInput;
		expect(firstStart.config.mode).toBe("plan");
		expect(firstStart.config.systemPrompt).toBe("system-plan");
		expect(firstStart.config.sessionId).toBe(sessionId);
		expect(firstStart.initialMessages).toBeUndefined();

		await agent.setSessionMode({ sessionId, modeId: "act" });

		expect(manager.readMessages).toHaveBeenCalledWith("core-plan");
		expect(manager.readSessionCompactionState).toHaveBeenCalledWith(
			"core-plan",
		);
		expect(manager.abort).toHaveBeenCalledWith("core-plan");
		expect(manager.dispose).toHaveBeenCalledTimes(1);
		expect(manager.dispose).toHaveBeenCalledWith("session_manager_dispose");
		expect(mocks.sendCurrentModeUpdate).toHaveBeenCalledWith(
			expect.anything(),
			sessionId,
			"act",
		);

		await agent.prompt({
			sessionId,
			prompt: [{ type: "text", text: "Implement the plan" }],
		});

		expect(manager.start).toHaveBeenCalledTimes(2);
		const secondStart = manager.start.mock.calls[1]?.[0] as StartInput;
		expect(secondStart.config.mode).toBe("act");
		expect(secondStart.config.systemPrompt).toBe("system-act");
		expect(secondStart.config.sessionId).toBe(sessionId);
		expect(secondStart.initialMessages).toEqual(history);
		expect(secondStart.initialCompactionState).toEqual({
			source_message_count: 1,
			messages: history,
			system_prompt: "compacted system prompt",
		});
		expect(manager.send).toHaveBeenLastCalledWith({
			sessionId: "core-act",
			prompt: "Implement the plan",
		});
	});

	it("uses the same transition for the mode config option", async () => {
		const manager = makeSessionManager("core-act");
		const history: MessageWithMetadata[] = [
			{ role: "user", content: "Start in act mode" },
		];
		manager.readMessages.mockResolvedValue(history);
		mocks.createCliCore.mockResolvedValue(manager);

		const agent = new AcpAgent({} as AgentSideConnection);
		const { sessionId } = await agent.newSession({
			cwd: "/workspace",
			mcpServers: [],
		});
		await agent.prompt({
			sessionId,
			prompt: [{ type: "text", text: "Start in act mode" }],
		});

		const response = await agent.setSessionConfigOption({
			sessionId,
			configId: "mode",
			value: "plan",
		});

		expect(manager.readMessages).toHaveBeenCalledWith("core-act");
		expect(manager.dispose).toHaveBeenCalledTimes(1);
		expect(response.configOptions).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ id: "mode", currentValue: "plan" }),
			]),
		);
		expect(mocks.sendCurrentModeUpdate).toHaveBeenCalledWith(
			expect.anything(),
			sessionId,
			"plan",
		);
	});

	it("does not restart the runtime when the requested mode is already active", async () => {
		const manager = makeSessionManager("core-act");
		mocks.createCliCore.mockResolvedValue(manager);

		const agent = new AcpAgent({} as AgentSideConnection);
		const { sessionId } = await agent.newSession({
			cwd: "/workspace",
			mcpServers: [],
		});
		await agent.prompt({
			sessionId,
			prompt: [{ type: "text", text: "Work" }],
		});

		await agent.setSessionMode({ sessionId, modeId: "act" });

		expect(manager.start).toHaveBeenCalledTimes(1);
		expect(manager.readMessages).not.toHaveBeenCalled();
		expect(manager.dispose).not.toHaveBeenCalled();
		expect(mocks.sendCurrentModeUpdate).toHaveBeenCalledWith(
			expect.anything(),
			sessionId,
			"act",
		);
	});

	it("rejects mode changes while a turn is in progress", async () => {
		const manager = makeSessionManager("core-act");
		mocks.createCliCore.mockResolvedValue(manager);

		const agent = new AcpAgent({} as AgentSideConnection);
		const { sessionId } = await agent.newSession({
			cwd: "/workspace",
			mcpServers: [],
		});

		const turn = agent.prompt({
			sessionId,
			prompt: [{ type: "text", text: "Work" }],
		});
		await expect(
			agent.setSessionMode({ sessionId, modeId: "plan" }),
		).rejects.toThrow("Cannot change mode while a turn is in progress");
		await turn;

		expect(manager.dispose).not.toHaveBeenCalled();
		expect(mocks.sendCurrentModeUpdate).not.toHaveBeenCalled();
	});
});

