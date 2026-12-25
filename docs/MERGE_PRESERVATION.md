# MERGE_PRESERVATION.md

**Local Feature Preservation Registry and Upstream Merge Protection Reference**

> **FINAL GOVERNING PRINCIPLE:** Document what exists today. Protect what has been documented tomorrow. Any future upstream update must respect the current project's registered features unless an authorized change explicitly approves otherwise.

---

## 1. Purpose and Governing Principles

This document is the permanent, version-controlled registry of the functionality that exists in this repository **as of the initial inspection baseline**. It exists so that future upstream synchronizations, repository updates, code replacements, rebases, and automated coding-agent modifications do **not** silently replace, remove, simplify, disable, or rewrite documented local functionality.

This repository is a fork of the upstream Cline monorepo (`https://github.com/cline/cline.git`). The fork is maintained at `ssh://github.com/blackhiden/cline.git`. The fork carries local-only features and local modifications to upstream files. Those are the primary protection targets of this document.

### Governing principles

1. The inspected working tree is the **baseline**. Everything documented here is presumed intentional and must be preserved.
2. Upstream is a source of improvements, not an authority that overrides local behavior.
3. A clean `git merge` is **not** proof that feature preservation succeeded. Behavioral verification is required.
4. Ownership is recorded honestly: `local`, `upstream`, or `shared`. Uncertain classifications are marked **Requires verification** rather than guessed.
5. This is a **living registry**. Any authorized change to a documented feature must update this document in the same task.

### How to read the inventory

- **Ownership**: `local` = introduced by this fork; `upstream` = present in upstream Cline; `shared` = upstream-derived code that this fork also relies on and may have touched.
- **Preservation status**: `Protected` = must not be removed or materially changed without authorization; `Shared` = upstream-managed but must remain compatible with protected local features; `Upstream-managed` = upstream owns it, fork only consumes it.
- **Verification**: concrete command, test, or manual check that confirms the feature still works.

---

## 2. Current Project Baseline

| Field | Value |
|---|---|
| Initial inspection date | 2026-12-25 |
| Current Git branch | `dev` |
| Current commit hash | `73f8d2d1bfd333488f83e1b72cd441508729a2b6` |
| Commit date / subject | 2026-12-14 03:29:58 +0700 — `Merge tag 'v4.1.33' into dev` |
| Origin remote | `ssh://github.com/blackhiden/cline.git` |
| Upstream remote | `https://github.com/cline/cline.git` |
| Upstream baseline (merge-base with `upstream/main`) | `df56020eed56a6f375e39f04746968d41d0b4df6` |
| Local-only commits vs `upstream/main` | 21 |
| Upstream-only commits vs `HEAD` | 0 |
| Extension version (`apps/vscode/package.json`) | `4.1.33` (bumped locally from `4.1.28`) |
| Package manager / task runner | Bun `1.4.2` |
| Runtime | Node `>=22` |
| Monorepo root package | `@cline/packages` (private workspace root) |

### Working-tree state at inspection time

The baseline includes **uncommitted** local work that is part of the current project state and must be preserved:

- `apps/vscode/webview-ui/src/components/history/HistoryPreview.tsx` — modified (front-UI session search).
- `apps/vscode/webview-ui/src/hooks/useTaskHistorySearch.ts` — added.
- `apps/vscode/webview-ui/src/hooks/useTaskHistorySearch.test.tsx` — added.

> **Note:** The baseline is the inspected working-tree snapshot at commit `73f8d2d1bf` plus the uncommitted files above. If Git history is unavailable in a future environment, treat the working-tree snapshot as the baseline and re-verify the commit hash.

### Local-only commit themes (from `git log upstream/main..HEAD`)

The 21 local-only commits cover:

- Audio notification sounds for task completion and commit-message generation (`feat(commit-message): emit notification sound after generation`, notification tests, sound assets).
- Model picker improvements (search, recent models, custom model option).
- Self-contained VS Code extension release workflow (`ext-vscode-release.yml`).
- Developer tooling and docs (antislop skills, rtk rules, `session.md` ignore, run-extension-host session rename).
- Release/version bumps (`v4.1.30`–`v4.1.33`).

---


## 3. Project Architecture and Technology Stack

### 3.1 Monorepo layout

| Path | Role | Ownership |
|---|---|---|
| `apps/vscode` | VS Code extension (`claude-dev`), the primary product surface | shared |
| `apps/vscode/webview-ui` | React webview UI for the extension | shared |
| `apps/cli` | Cline CLI + TUI | upstream |
| `apps/cline-hub` | Local hub daemon + webview | upstream |
| `apps/examples/*` | Example apps (desktop-app, cli-agent, code-review-bot, menubar, multi-agent, quickstart, vscode) | upstream |
| `apps/vscode-rollout` | Rollout tooling | upstream |
| `sdk/packages/shared` | `@cline/shared` — shared types, storage, hooks, cron, db, connectors | upstream |
| `sdk/packages/llms` | `@cline/llms` — model catalog and provider implementations | upstream |
| `sdk/packages/agents` | `@cline/agents` — agent runtime | upstream |
| `sdk/packages/core` | `@cline/core` — ClineCore, sessions, tasks, cloud, cron, hooks, extensions | upstream |
| `sdk/packages/sdk` | `@cline/sdk` — public SDK entrypoint | upstream |
| `sdk/packages/ui` | `@cline/ui` — shared UI package | upstream |
| `docs/` | Documentation site content (Mintlify) | upstream |
| `evals/` | Evaluation harness | upstream |
| `patches/` | Dependency patches | upstream |
| `scripts/` | Repo scripts | upstream |
| `.agents/skills/` | Agent skills (includes local `antislop-code`, `antislop-ui`) | shared |
| `.clinerules/` | Cline rules (includes local `rtk.md`) | shared |

### 3.2 VS Code extension architecture (`apps/vscode`)

- **Entry**: `apps/vscode/src/extension.ts`, `apps/vscode/src/common.ts`, `apps/vscode/src/registry.ts`.
- **Webview provider**: `apps/vscode/src/core/webview/WebviewProvider.ts` (CSP, HTML, message plumbing).
- **Controller**: `apps/vscode/src/core/controller/index.ts` — gRPC-style request handlers under `src/core/controller/<domain>/`.
- **SDK adapter**: `apps/vscode/src/sdk/SdkController.ts` and related `src/sdk/*` — bridges gRPC handlers to `@cline/core`/`@cline/llms`/`@cline/shared`.
- **Hosts**: `apps/vscode/src/hosts/vscode/*` (VS Code host bridge, diff provider, edit preview, commit-message generator, migrations, terminal).
- **Integrations**: `apps/vscode/src/integrations/*` (diagnostics, editor, misc, openai-codex, terminal).
- **Services**: `apps/vscode/src/services/*` (account, auth, banner, browser, cloud, error, feature-flags, glob, lg-cns-integration, logging, mcp, search, telemetry, temp, uri).
- **Standalone**: `apps/vscode/src/standalone/*` (standalone `cline-core` packaging).
- **Dev tooling**: `apps/vscode/src/dev/*` (debug harness, local cloud dev, MCP OAuth test server).
- **Protobuf**: `apps/vscode/proto/cline/*.proto` → generated into `src/shared/proto`, `src/generated/*`, `webview-ui/src/services`.
- **Webview UI**: `apps/vscode/webview-ui/src/*` (React, Vite, styled-components, Tailwind, Radix/Shadcn UI, `@vscode/webview-ui-toolkit`).

### 3.3 Technology stack

- **Language**: TypeScript (ESM), React (webview), Node runtime for extension host and standalone core.
- **Tooling**: Bun (install/run), esbuild (extension bundle), Vite (webview), Vitest (webview tests), `bun:test` (node-side unit tests), Mocha + `@vscode/test-cli` (extension-host integration tests), Biome (lint/format).
- **Protocol**: Protobuf + gRPC-style message passing between webview and extension host.
- **Storage**: file-backed JSON stores under `~/.cline/data/` via `StateManager` (`src/shared/storage/*`).
- **CI**: GitHub Actions under `.github/workflows/` (includes local `ext-vscode-release.yml`).

---


## 4. Complete Existing Feature Inventory

The inventory is split into three groups:

- **4.1 Local-only features** — introduced by this fork; highest protection priority.
- **4.2 Modified upstream features** — upstream files this fork has changed; must preserve the local delta.
- **4.3 Shared / upstream feature inventory** — the broader Cline feature set this fork depends on.

> **Inspection scope note:** This is a large monorepo. Section 4.1 and 4.2 were verified file-by-file against the working tree and `git diff upstream/main...HEAD`. Section 4.3 is a domain-level inventory verified by directory/source inspection; it is not an exhaustive per-function audit. See Section 18 for known limitations.

### 4.1 Local-only features

#### F-NOTIF-001 — Task completion audio notification

| Field | Value |
|---|---|
| Feature name | Task completion audio notification |
| Description | Plays the user's configured sound when a Cline task transitions from an active turn phase to a terminal phase (completed / awaiting follow-up / error). |
| Functionality | Detects turn-phase transitions via `turnState.phase`; fires only on `active → terminal` so a stale terminal snapshot on mount does not play; honors enabled toggle, volume, mute-when-focused, mute-in-plan-mode, mute-in-act-mode; unlocks Web Audio on first user gesture; falls back to a synthesized ping when a file cannot be decoded. |
| Source files | `apps/vscode/webview-ui/src/components/notifications/TaskCompletionSound.tsx`, `apps/vscode/webview-ui/src/utils/taskCompletionNotification.ts`, `apps/vscode/webview-ui/src/utils/notificationSound.ts`, `apps/vscode/webview-ui/src/App.tsx` (mounts `<TaskCompletionSound />`) |
| Dependencies | `useExtensionState` (turnState, mode, notification settings, notificationSounds), `UiServiceClient.getNotificationSounds`, Web Audio API / `HTMLAudioElement` |
| Integration points | `App.tsx` root; `ExtensionStateContext`; `NotificationSettingsSection`; `getStateToPostToWebview`; `updateSettings` |
| Data impact | Global settings keys `notificationSoundEnabled`, `notificationSoundFile`, `notificationSoundVolume`, `notificationSoundMuteWhenFocused`, `notificationSoundMuteInPlanMode`, `notificationSoundMuteInActMode` |
| Ownership | local |
| Preservation status | Protected |
| Verification | `bunx vitest run src/components/notifications/TaskCompletionSound.test.tsx src/utils/__tests__/taskCompletionNotification.test.ts src/utils/__tests__/notificationSound.test.ts` (in `apps/vscode/webview-ui`) |

#### F-NOTIF-002 — Commit-message generation audio notification

| Field | Value |
|---|---|
| Feature name | Commit-message generation audio notification |
| Description | Emits a notification-sound event after a commit message is successfully generated, so the webview plays the configured sound. |
| Functionality | `generateCommitMsgForRepository` / `performCommitMsgGeneration` now return `boolean` (true on success, false on cancel/error); `orchestrateWorkspaceCommitMsgGeneration` calls `sendNotificationSoundEvent()` when at least one generation succeeds. |
| Source files | `apps/vscode/src/hosts/vscode/commit-message-generator.ts`, `apps/vscode/src/core/controller/ui/subscribeToNotificationSound.ts`, `apps/vscode/webview-ui/src/components/notifications/NotificationSoundEventPlayer.tsx` |
| Dependencies | `sendNotificationSoundEvent`, `UiServiceClient.subscribeToNotificationSound`, `playNotificationSound` |
| Integration points | VS Code SCM commit-message command; `App.tsx` mounts `<NotificationSoundEventPlayer />`; `WebviewProvider` CSP `media-src` |
| Data impact | Reuses the same notification settings as F-NOTIF-001 |
| Ownership | local |
| Preservation status | Protected |
| Verification | `bunx vitest run src/hosts/vscode/__tests__/commit-message-generator.test.ts` (in `apps/vscode`); `bunx vitest run src/components/notifications/NotificationSoundEventPlayer.test.tsx` (in `apps/vscode/webview-ui`) |



#### F-NOTIF-003 — Notification sound settings UI

| Field | Value |
|---|---|
| Feature name | Audio Notifications settings section |
| Description | Settings UI to enable/disable sounds, pick a sound, preview it, set volume, and configure mute conditions. |
| Functionality | Toggle, sound dropdown (from bundled sounds + `synth`), Preview button, volume slider (debounced 300ms persist), mute-when-focused / mute-in-plan / mute-in-act switches. |
| Source files | `apps/vscode/webview-ui/src/components/settings/sections/NotificationSettingsSection.tsx`, `apps/vscode/webview-ui/src/components/settings/sections/GeneralSettingsSection.tsx` (mounts it) |
| Dependencies | `useExtensionState`, `updateSetting`, `playNotificationSound`, `SYNTH_SOUND_NAME`, UI `Select`/`Switch`/`Label` |
| Integration points | General settings tab; `updateSettings` gRPC; `getStateToPostToWebview` |
| Data impact | Same six notification settings keys |
| Ownership | local |
| Preservation status | Protected |
| Verification | Manual: Settings → General → Audio Notifications; `bunx tsc -p tsconfig.app.json --noEmit` in `apps/vscode/webview-ui` |

#### F-NOTIF-004 — Bundled notification sound assets

| Field | Value |
|---|---|
| Feature name | Bundled notification sound files |
| Description | MP3 sound files shipped with the extension and exposed to the webview as data URLs. |
| Functionality | `getNotificationSounds` lists `synth` first, then every audio file in `assets/notification/sounds` (sorted), each as a `data:<mime>;base64,...` URL. |
| Source files | `apps/vscode/assets/notification/sounds/anime-ahh.mp3`, `hidup-jokowi.mp3`, `jokowi-saya-akan-lawan.mp3`, `apps/vscode/src/core/controller/ui/getNotificationSounds.ts` |
| Dependencies | `HostProvider.get().extensionFsPath`, `fs`, `NotificationSound`/`NotificationSoundList` proto |
| Integration points | `UiService.getNotificationSounds` RPC; `ExtensionStateContext` loads sounds on mount |
| Data impact | Default `notificationSoundFile` = `anime-ahh.mp3`; legacy `.webm` selections are transformed to `.mp3` in `state-keys.ts` |
| Ownership | local |
| Preservation status | Protected |
| Verification | Manual: open Settings → General → Audio Notifications and confirm sounds list; check `getNotificationSounds` returns 4 entries (`synth` + 3 files) |

#### F-MODEL-001 — Model selector search, recent models, and custom option

| Field | Value |
|---|---|
| Feature name | Enhanced `ModelSelector` |
| Description | Reusable model dropdown with alphabetical sorting, search filtering, recent-model chips, and an optional custom-model entry. |
| Functionality | Search box filters model IDs (case-insensitive substring); current selection is always kept visible; up to 5 recently selected models shown as chips (persisted in `localStorage` key `cline.recentModelIds`); optional `customOption` renders a trailing entry that calls `onSelect` instead of `onChange`; dropdown re-keyed on selection/filter change to work around VSCodeDropdown hydration. |
| Source files | `apps/vscode/webview-ui/src/components/settings/common/ModelSelector.tsx`, `apps/vscode/webview-ui/src/components/settings/common/recentModels.ts` |
| Dependencies | `@vscode/webview-ui-toolkit` (`VSCodeDropdown`, `VSCodeOption`, `VSCodeTextField`), `localStorage` |
| Integration points | `ModelPickerWithManualEntry.tsx`, `OpenAICompatible.tsx`, other provider pickers that use `ModelSelector` |
| Data impact | `localStorage` only (`cline.recentModelIds`); no backend state |
| Ownership | local |
| Preservation status | Protected |
| Verification | `bunx vitest run src/components/settings/common/ModelSelector.test.tsx src/components/settings/common/recentModels.test.ts` (in `apps/vscode/webview-ui`) |

#### F-MODEL-002 — Fuse-based model autocomplete with recent models

| Field | Value |
|---|---|
| Feature name | `ModelAutocomplete` |
| Description | Combobox-style model picker with fuzzy search, keyboard navigation, recent-model chips, and custom model ID entry. |
| Functionality | Fuse.js fuzzy search over model IDs with match highlighting; ArrowUp/Down/Enter/Escape handling; recent-model chips; Enter on free text commits a custom model ID; ARIA combobox/listbox wiring. |
| Source files | `apps/vscode/webview-ui/src/components/settings/common/ModelAutocomplete.tsx` |
| Dependencies | `fuse.js`, `highlight` from `HistoryView`, `recentModels.ts`, `@vscode/webview-ui-toolkit` |
| Integration points | Provider settings that use `ModelAutocomplete` |
| Data impact | `localStorage` (`cline.recentModelIds`) |
| Ownership | local |
| Preservation status | Protected |
| Verification | `bunx tsc -p tsconfig.app.json --noEmit` in `apps/vscode/webview-ui`; manual search/select in settings |

#### F-MODEL-003 — OpenAI-compatible model picker uses `ModelSelector`

| Field | Value |
|---|---|
| Feature name | OpenAI-compatible provider model picker |
| Description | Replaces the plain dropdown in the OpenAI-compatible provider settings with the enhanced `ModelSelector`. |
| Functionality | Builds `openAiModelOptions` from `availableOpenAiModels` using `openAiModelInfoSafeDefaults`; renders `ModelSelector` with search/recent/custom support; shows a loading hint while refreshing models. |
| Source files | `apps/vscode/webview-ui/src/components/settings/providers/OpenAICompatible.tsx`, `apps/vscode/webview-ui/src/components/settings/providers/ModelPickerWithManualEntry.tsx` |
| Dependencies | `ModelSelector`, `openAiModelInfoSafeDefaults`, `useDynamicProviderSelection` |
| Integration points | OpenAI-compatible provider settings UI |
| Data impact | Existing API configuration fields (no new keys) |
| Ownership | local (modification of upstream file) |
| Preservation status | Protected |
| Verification | `bunx vitest run src/components/settings/providers/OpenAICompatible.test.tsx` (in `apps/vscode/webview-ui`) |



#### F-HIST-001 — Front-UI session history search (workspace-first)

| Field | Value |
|---|---|
| Feature name | Session history search in the front UI |
| Description | Adds a search bar to the "Recent" session preview on the welcome/front view so users can search all sessions without opening "View All". |
| Functionality | Debounced (200ms) search; queries `getTaskHistory` twice in parallel (`currentWorkspaceOnly: true` and `false`); shows workspace matches under "In this workspace" first, then remaining global matches under "Other workspaces"; deduplicates global results already in workspace results; guards against stale responses; shows Searching… / No matching sessions states; clicking a result opens the session. |
| Source files | `apps/vscode/webview-ui/src/components/history/HistoryPreview.tsx`, `apps/vscode/webview-ui/src/hooks/useTaskHistorySearch.ts` |
| Dependencies | `TaskServiceClient.getTaskHistory`, `GetTaskHistoryRequest`, `useResolvedCloudStatuses`, `useUsageCostVisibility`, `VSCodeTextField` |
| Integration points | `WelcomeSection.tsx` renders `<HistoryPreview showHistoryView={...} />`; `TaskServiceClient.showTaskWithId` on select |
| Data impact | None (read-only search) |
| Ownership | local |
| Preservation status | Protected |
| Verification | `bunx vitest run src/hooks/useTaskHistorySearch.test.tsx` (in `apps/vscode/webview-ui`); manual search in the front view |

> **Status note:** This feature is present in the working tree as **uncommitted** changes at baseline time. It must be committed/preserved before any upstream merge.

#### F-CI-001 — Self-contained VS Code extension release workflow

| Field | Value |
|---|---|
| Feature name | `ext-vscode-release` GitHub Actions workflow |
| Description | Builds the VS Code extension and publishes a GitHub Release with the packaged `.vsix` attached, without marketplace tokens. |
| Functionality | Triggered by `v*` tag push or manual `workflow_dispatch` (tag + prerelease inputs); resolves tag from input or `github.ref_name`; packages with `vsce package --no-dependencies`; works in forks. |
| Source files | `.github/workflows/ext-vscode-release.yml` |
| Dependencies | GitHub Actions, `vsce`, bun build scripts |
| Integration points | Release process; `apps/vscode/package.json` version |
| Data impact | None |
| Ownership | local |
| Preservation status | Protected |
| Verification | Inspect workflow YAML; dry-run via `workflow_dispatch` in a fork |

#### F-SKILL-001 — antislop agent skills

| Field | Value |
|---|---|
| Feature name | `antislop-code` and `antislop-ui` skills |
| Description | Agent skills for code-comment hygiene and UI/visual quality guidance. |
| Source files | `.agents/skills/antislop-code/SKILL.md`, `.agents/skills/antislop-code/antslop-code.md`, `.agents/skills/antislop-ui/SKILL.md` |
| Dependencies | Agent skill loader |
| Integration points | Coding-agent workflows |
| Data impact | None |
| Ownership | local |
| Preservation status | Protected |
| Verification | Files exist and are readable |

#### F-RULE-001 — rtk rules

| Field | Value |
|---|---|
| Feature name | RTK command-prefix rules |
| Description | `.clinerules/rtk.md` documents prefixing external commands with `rtk` for token-efficient output. |
| Source files | `.clinerules/rtk.md`, `.clinerules/general.md` (reference) |
| Dependencies | None |
| Integration points | Cline rules loading |
| Data impact | None |
| Ownership | local |
| Preservation status | Protected |
| Verification | Files exist |

#### F-DEV-001 — `session.md` ignored by Git

| Field | Value |
|---|---|
| Feature name | `session.md` gitignore entry |
| Description | Local AI working-context file `session.md` is ignored by Git. |
| Source files | `.gitignore` (adds `session.md`), `session.md` (working file) |
| Ownership | local |
| Preservation status | Protected |
| Verification | `git check-ignore session.md` |

#### F-DEV-002 — run-extension-host session rename

| Field | Value |
|---|---|
| Feature name | Extension-host dev session name `claude-dev` |
| Description | Dev launcher scripts use session/window title `claude-dev` instead of `cline-dev`. |
| Source files | `apps/vscode/scripts/run-extension-host.sh`, `apps/vscode/scripts/run-extension-host.ps1` |
| Ownership | local |
| Preservation status | Protected |
| Verification | Inspect scripts for `SESSION="claude-dev"` / `claude-dev:` |

#### F-DEV-003 — `.vscodeignore` excludes `.git/`

| Field | Value |
|---|---|
| Feature name | `.git/` excluded from VSIX packaging |
| Description | Adds `.git/` to `apps/vscode/.vscodeignore`. |
| Source files | `apps/vscode/.vscodeignore` |
| Ownership | local |
| Preservation status | Protected |
| Verification | Inspect `.vscodeignore` |

#### F-DEV-004 — Local audio dev artifacts

| Field | Value |
|---|---|
| Feature name | Audio test artifacts |
| Description | Local dev helpers for testing notification audio. |
| Source files | `apps/vscode/test-audio.mjs`, `apps/vscode/webview-ui/debug.html` |
| Ownership | local |
| Preservation status | Protected (dev-only; safe to exclude from production packaging) |
| Verification | Files exist |



### 4.2 Modified upstream features

These are upstream files that this fork has changed. During any upstream merge, the local delta below must be preserved (or intentionally re-applied on top of the upstream version).

| Feature ID | File | Local delta | Preservation requirement |
|---|---|---|---|
| F-MOD-001 | `apps/vscode/proto/cline/state.proto` | Added `notification_sound_*` fields (190–195) to `Settings` and (47–52) to `UpdateSettingsRequest` | Keep fields; re-run `bun run protos` after merge |
| F-MOD-002 | `apps/vscode/proto/cline/ui.proto` | Added `NotificationSound`, `NotificationSoundList`, `subscribeToNotificationSound`, `getNotificationSounds` | Keep messages/RPCs; re-run `bun run protos` |
| F-MOD-003 | `apps/vscode/src/shared/storage/state-keys.ts` | Added 6 notification settings keys; `notificationSoundFile` default `anime-ahh.mp3` with `.webm`→`.mp3` transform | Keep keys and transform |
| F-MOD-004 | `apps/vscode/src/shared/ExtensionMessage.ts` | Added 6 notification fields to `ExtensionState` | Keep fields |
| F-MOD-005 | `apps/vscode/src/core/controller/state/getStateToPostToWebview.ts` | Reads and posts the 6 notification settings | Keep posting |
| F-MOD-006 | `apps/vscode/src/core/controller/state/updateSettings.ts` | Persists the 6 notification settings | Keep persistence |
| F-MOD-007 | `apps/vscode/src/core/webview/WebviewProvider.ts` | CSP adds `media-src` for audio playback | Keep `media-src` |
| F-MOD-008 | `apps/vscode/src/hosts/vscode/commit-message-generator.ts` | Generation functions return `boolean`; emits `sendNotificationSoundEvent()` on success | Keep return contract + sound event |
| F-MOD-009 | `apps/vscode/webview-ui/src/App.tsx` | Mounts `<TaskCompletionSound />` and `<NotificationSoundEventPlayer />` | Keep mounts |
| F-MOD-010 | `apps/vscode/webview-ui/src/context/ExtensionStateContext.tsx` | Notification defaults, `notificationSounds` state, loads sounds via `getNotificationSounds` | Keep defaults + loader |
| F-MOD-011 | `apps/vscode/webview-ui/src/components/settings/sections/GeneralSettingsSection.tsx` | Mounts `<NotificationSettingsSection />` | Keep mount |
| F-MOD-012 | `apps/vscode/webview-ui/src/components/settings/common/ModelSelector.tsx` | Search, recent models, custom option, sorted IDs | Keep enhanced behavior |
| F-MOD-013 | `apps/vscode/webview-ui/src/components/settings/providers/ModelPickerWithManualEntry.tsx` | Uses `ModelSelector` instead of raw dropdown | Keep |
| F-MOD-014 | `apps/vscode/webview-ui/src/components/settings/providers/OpenAICompatible.tsx` | Uses `ModelSelector`; builds `openAiModelOptions` | Keep |
| F-MOD-015 | `apps/vscode/package.json` | Version `4.1.33` (from `4.1.28`) | Reconcile version on release; do not silently downgrade |
| F-MOD-016 | `apps/vscode/scripts/run-extension-host.sh` / `.ps1` | Session/window title `claude-dev` | Keep |
| F-MOD-017 | `.gitignore` | Adds `session.md` | Keep |
| F-MOD-018 | `apps/vscode/.vscodeignore` | Adds `.git/` | Keep |
| F-MOD-019 | `apps/vscode/webview-ui/src/components/settings/README.md` | Documents enhanced `ModelSelector` | Keep docs in sync |
| F-MOD-020 | `apps/examples/desktop-app/sidecar/remote-helper.test.ts` | Temp dir prefix `claude-dev-helpers-` | Keep |
| F-MOD-021 | `apps/vscode/src/shared/storage/__tests__/state-keys.test.ts` | Test for `.webm`→`.mp3` transform | Keep test |



### 4.3 Shared / upstream feature inventory

Domain-level inventory of the upstream-derived functionality this fork depends on. Ownership is `upstream` unless noted; preservation status is `Shared` (must remain compatible with protected local features) or `Upstream-managed`.

#### VS Code extension (`apps/vscode`)

| Feature ID | Feature | Primary source locations | Ownership | Status |
|---|---|---|---|---|
| F-VSC-001 | Extension activation, commands, registry | `src/extension.ts`, `src/common.ts`, `src/registry.ts` | upstream | Shared |
| F-VSC-002 | Webview provider, CSP, HTML, message plumbing | `src/core/webview/WebviewProvider.ts`, `src/hosts/vscode/VscodeWebviewProvider.ts` | shared (CSP modified) | Shared |
| F-VSC-003 | gRPC controller + request handlers | `src/core/controller/**` | upstream | Shared |
| F-VSC-004 | SDK adapter (`SdkController`) | `src/sdk/SdkController.ts`, `src/sdk/*` | upstream | Shared |
| F-VSC-005 | Task lifecycle, chat, streaming, tools | `src/core/controller/task/*`, `webview-ui/src/components/chat/*` | upstream | Shared |
| F-VSC-006 | Task history, favorites, export, delete | `src/core/controller/task/*`, `webview-ui/src/components/history/*` | shared (HistoryPreview modified) | Shared |
| F-VSC-007 | Checkpoints (git-based) | `src/core/controller/checkpoints/*`, `src/integrations/checkpoints/*` | upstream | Shared |
| F-VSC-008 | MCP integration | `src/core/controller/mcp/*`, `src/services/mcp/*`, `webview-ui/src/components/mcp/*` | upstream | Shared |
| F-VSC-009 | Marketplace | `src/core/controller/marketplace/*`, `webview-ui/src/components/marketplace/*` | upstream | Shared |
| F-VSC-010 | Account & provider auth | `src/core/controller/account/*`, `src/services/auth/*`, `src/services/account/*` | upstream | Shared |
| F-VSC-011 | Cloud sessions & ClinePass | `src/core/controller/cloud/*`, `src/services/cloud/*`, `webview-ui/src/components/cloud/*` | upstream | Shared |
| F-VSC-012 | Worktrees | `src/core/controller/worktree/*`, `webview-ui/src/components/worktrees/*` | upstream | Shared |
| F-VSC-013 | Browser integration | `src/core/controller/browser/*`, `src/services/browser/*` | upstream | Shared |
| F-VSC-014 | Terminal integration | `src/integrations/terminal/*`, `src/hosts/vscode/terminal/*` | upstream | Shared |
| F-VSC-015 | File/editor integrations (diff, edit preview, rules, hooks, skills) | `src/core/controller/file/*`, `src/hosts/vscode/VscodeDiffContentProvider.ts`, `VscodeEditPreview.ts`, `src/integrations/editor/*` | upstream | Shared |
| F-VSC-016 | Slash commands | `src/core/controller/slash/*`, `src/sdk/builtin-slash-commands.ts` | upstream | Shared |
| F-VSC-017 | Remote config & feature flags | `src/core/controller/remoteConfig/*`, `src/services/feature-flags/*` | upstream | Shared |
| F-VSC-018 | Telemetry & logging | `src/services/telemetry/*`, `src/services/logging/*` | upstream | Shared |
| F-VSC-019 | State management & file-backed storage | `src/shared/storage/*`, `src/core/storage/StateManager.ts`, `src/hosts/vscode/vscode-to-file-migration.ts` | shared (state-keys modified) | Shared |
| F-VSC-020 | Settings UI | `webview-ui/src/components/settings/*` | shared (ModelSelector, OpenAICompatible, GeneralSettingsSection modified) | Shared |
| F-VSC-021 | Model catalog & provider pickers | `src/core/controller/models/*`, `webview-ui/src/components/settings/providers/*` | shared (ModelSelector integration) | Shared |
| F-VSC-022 | Audio notifications | `webview-ui/src/components/notifications/*`, `webview-ui/src/utils/notificationSound.ts`, `src/core/controller/ui/getNotificationSounds.ts`, `subscribeToNotificationSound.ts` | **local** | Protected |
| F-VSC-023 | Front-UI session search | `webview-ui/src/components/history/HistoryPreview.tsx`, `webview-ui/src/hooks/useTaskHistorySearch.ts` | **local** | Protected |
| F-VSC-024 | Debug harness & dev tooling | `src/dev/*` | upstream | Upstream-managed |
| F-VSC-025 | Standalone core packaging | `src/standalone/*`, `scripts/package-standalone.mjs` | upstream | Upstream-managed |



#### SDK packages (`sdk/packages`)

| Feature ID | Feature | Primary source locations | Ownership | Status |
|---|---|---|---|---|
| F-SDK-001 | `@cline/shared` — shared types, storage, hooks, cron, db, connectors, feature flags | `sdk/packages/shared/src/*` | upstream | Upstream-managed |
| F-SDK-002 | `@cline/llms` — model catalog, providers, transcription | `sdk/packages/llms/src/*` | upstream | Upstream-managed |
| F-SDK-003 | `@cline/agents` — agent runtime | `sdk/packages/agents/src/*` | upstream | Upstream-managed |
| F-SDK-004 | `@cline/core` — ClineCore, sessions, tasks, cloud, cron, hooks, extensions | `sdk/packages/core/src/*` | upstream | Upstream-managed |
| F-SDK-005 | `@cline/sdk` — public SDK entrypoint | `sdk/packages/sdk/src/index.ts` | upstream | Upstream-managed |
| F-SDK-006 | `@cline/ui` — shared UI package | `sdk/packages/ui/*` | upstream | Upstream-managed |

#### Applications (`apps`)

| Feature ID | Feature | Primary source locations | Ownership | Status |
|---|---|---|---|---|
| F-APP-001 | Cline CLI + TUI | `apps/cli/src/*` | upstream | Upstream-managed |
| F-APP-002 | Cline Hub daemon + webview | `apps/cline-hub/src/*` | upstream | Upstream-managed |
| F-APP-003 | Example apps (desktop-app, cli-agent, code-review-bot, menubar, multi-agent, quickstart, vscode) | `apps/examples/*` | upstream | Upstream-managed |
| F-APP-004 | Rollout tooling | `apps/vscode-rollout/*` | upstream | Upstream-managed |

#### Repository-level tooling

| Feature ID | Feature | Primary source locations | Ownership | Status |
|---|---|---|---|---|
| F-REPO-001 | Root workspace scripts (build, test, lint, format, types) | `package.json`, `biome.json`, `vitest.config.ts` | upstream | Shared |
| F-REPO-002 | CI workflows | `.github/workflows/*` (includes local `ext-vscode-release.yml`) | shared | Shared |
| F-REPO-003 | Agent skills | `.agents/skills/*` (includes local `antislop-code`, `antislop-ui`) | shared | Shared |
| F-REPO-004 | Cline rules | `.clinerules/*` (includes local `rtk.md`) | shared | Shared |
| F-REPO-005 | Docs site content | `docs/*` (this registry lives in `docs/MERGE_PRESERVATION.md`) | shared | Shared |

---


## 5. Feature Dependencies and Integration Map

### 5.1 Audio notification dependency chain

```
assets/notification/sounds/*.mp3
        │
        ▼
getNotificationSounds (UiService RPC) ──► ExtensionStateContext.notificationSounds
        │
        ├──► NotificationSettingsSection (settings UI, preview)
        ├──► TaskCompletionSound (turnState.phase transitions)
        └──► NotificationSoundEventPlayer (subscribeToNotificationSound stream)
                    ▲
                    │
commit-message-generator.ts ──► sendNotificationSoundEvent()
        │
        ▼
WebviewProvider CSP media-src (allows audio playback)
```

Settings flow:

```
NotificationSettingsSection ──► updateSetting() ──► UpdateSettingsRequest
        ──► updateSettings.ts ──► StateManager global settings
        ──► getStateToPostToWebview.ts ──► ExtensionState ──► webview
```

### 5.2 Model picker dependency chain

```
recentModels.ts (localStorage: cline.recentModelIds)
        │
        ├──► ModelSelector.tsx ──► ModelPickerWithManualEntry.tsx
        │                     └──► OpenAICompatible.tsx
        └──► ModelAutocomplete.tsx (Fuse.js + highlight)
```

### 5.3 Session history search dependency chain

```
HistoryPreview.tsx (front UI)
        │
        ├──► useTaskHistorySearch.ts
        │        ├──► TaskServiceClient.getTaskHistory({ currentWorkspaceOnly: true })
        │        └──► TaskServiceClient.getTaskHistory({ currentWorkspaceOnly: false })
        ├──► useResolvedCloudStatuses.ts
        ├──► useUsageCostVisibility.ts
        └──► TaskServiceClient.showTaskWithId (open session)
```

### 5.4 Cross-cutting integration points

- **Protobuf**: any change to `proto/cline/state.proto` or `proto/cline/ui.proto` requires `bun run protos` and affects generated code in `src/shared/proto`, `src/generated/*`, and `webview-ui/src/services`.
- **State keys**: `src/shared/storage/state-keys.ts` is the single source of truth for settings; `getStateToPostToWebview.ts` and `updateSettings.ts` must both be updated for any new setting.
- **Webview mount points**: `webview-ui/src/App.tsx` mounts global players; `GeneralSettingsSection.tsx` mounts the notification settings section.
- **CSP**: `WebviewProvider.ts` must allow `media-src` for audio.

---

## 6. Local-Only Features

The following features are **local-only** (not present in upstream) and are **Protected**:

| Feature ID | Feature | Source |
|---|---|---|
| F-NOTIF-001 | Task completion audio notification | `webview-ui/src/components/notifications/TaskCompletionSound.tsx`, `webview-ui/src/utils/taskCompletionNotification.ts`, `webview-ui/src/utils/notificationSound.ts` |
| F-NOTIF-002 | Commit-message audio notification | `src/hosts/vscode/commit-message-generator.ts`, `src/core/controller/ui/subscribeToNotificationSound.ts`, `webview-ui/src/components/notifications/NotificationSoundEventPlayer.tsx` |
| F-NOTIF-003 | Notification sound settings UI | `webview-ui/src/components/settings/sections/NotificationSettingsSection.tsx` |
| F-NOTIF-004 | Bundled notification sound assets | `assets/notification/sounds/*.mp3`, `src/core/controller/ui/getNotificationSounds.ts` |
| F-MODEL-001 | Enhanced `ModelSelector` (search/recent/custom) | `webview-ui/src/components/settings/common/ModelSelector.tsx`, `recentModels.ts` |
| F-MODEL-002 | `ModelAutocomplete` (Fuse + recent) | `webview-ui/src/components/settings/common/ModelAutocomplete.tsx` |
| F-MODEL-003 | OpenAI-compatible picker uses `ModelSelector` | `webview-ui/src/components/settings/providers/OpenAICompatible.tsx`, `ModelPickerWithManualEntry.tsx` |
| F-HIST-001 | Front-UI session history search | `webview-ui/src/components/history/HistoryPreview.tsx`, `webview-ui/src/hooks/useTaskHistorySearch.ts` |
| F-CI-001 | Self-contained VS Code extension release workflow | `.github/workflows/ext-vscode-release.yml` |
| F-SKILL-001 | antislop agent skills | `.agents/skills/antislop-code/*`, `.agents/skills/antislop-ui/*` |
| F-RULE-001 | rtk rules | `.clinerules/rtk.md` |
| F-DEV-001 | `session.md` gitignore | `.gitignore` |
| F-DEV-002 | run-extension-host session rename | `apps/vscode/scripts/run-extension-host.sh`, `.ps1` |
| F-DEV-003 | `.vscodeignore` excludes `.git/` | `apps/vscode/.vscodeignore` |
| F-DEV-004 | Local audio dev artifacts | `apps/vscode/test-audio.mjs`, `apps/vscode/webview-ui/debug.html` |

---

## 7. Modified Upstream Features

See Section 4.2 for the full file-by-file delta table (F-MOD-001 … F-MOD-021). Summary of the modified upstream areas:

- **Notification settings plumbing**: proto (`state.proto`, `ui.proto`), state keys, `ExtensionMessage`, `getStateToPostToWebview`, `updateSettings`, `ExtensionStateContext`, `GeneralSettingsSection`, `App.tsx`, `WebviewProvider` CSP.
- **Commit-message generator**: return contract + sound event.
- **Model picker**: `ModelSelector`, `ModelPickerWithManualEntry`, `OpenAICompatible`, settings README.
- **Dev/release tooling**: `package.json` version, run-extension-host scripts, `.gitignore`, `.vscodeignore`, desktop-app test temp prefix, state-keys test.

---

## 8. Shared Features

All upstream-derived functionality listed in Section 4.3 is **Shared** or **Upstream-managed**. Shared features must remain compatible with the protected local features above. In particular:

- `ExtensionStateContext` must continue to expose the notification settings and `notificationSounds`.
- `getStateToPostToWebview` / `updateSettings` must continue to round-trip the notification settings.
- `WebviewProvider` CSP must continue to allow `media-src`.
- `TaskServiceClient.getTaskHistory` must continue to support `currentWorkspaceOnly` and `searchQuery`.
- `ModelSelector` must remain usable by provider pickers.

---


## 9. Protected Files and Directories

The following paths contain protected local functionality. Upstream merges must not delete or silently overwrite them.

### 9.1 Local-only files (must be preserved)

- `apps/vscode/webview-ui/src/components/notifications/TaskCompletionSound.tsx`
- `apps/vscode/webview-ui/src/components/notifications/TaskCompletionSound.test.tsx`
- `apps/vscode/webview-ui/src/components/notifications/NotificationSoundEventPlayer.tsx`
- `apps/vscode/webview-ui/src/components/notifications/NotificationSoundEventPlayer.test.tsx`
- `apps/vscode/webview-ui/src/utils/notificationSound.ts`
- `apps/vscode/webview-ui/src/utils/taskCompletionNotification.ts`
- `apps/vscode/webview-ui/src/utils/__tests__/notificationSound.test.ts`
- `apps/vscode/webview-ui/src/utils/__tests__/taskCompletionNotification.test.ts`
- `apps/vscode/webview-ui/src/components/settings/sections/NotificationSettingsSection.tsx`
- `apps/vscode/webview-ui/src/components/settings/common/recentModels.ts`
- `apps/vscode/webview-ui/src/components/settings/common/recentModels.test.ts`
- `apps/vscode/webview-ui/src/components/settings/common/ModelSelector.test.tsx`
- `apps/vscode/webview-ui/src/components/settings/common/ModelAutocomplete.tsx`
- `apps/vscode/webview-ui/src/hooks/useTaskHistorySearch.ts`
- `apps/vscode/webview-ui/src/hooks/useTaskHistorySearch.test.tsx`
- `apps/vscode/src/core/controller/ui/getNotificationSounds.ts`
- `apps/vscode/src/core/controller/ui/subscribeToNotificationSound.ts`
- `apps/vscode/assets/notification/sounds/*.mp3`
- `.github/workflows/ext-vscode-release.yml`
- `.agents/skills/antislop-code/*`
- `.agents/skills/antislop-ui/*`
- `.clinerules/rtk.md`
- `apps/vscode/test-audio.mjs`
- `apps/vscode/webview-ui/debug.html`

### 9.2 Modified upstream files (preserve local delta)

- `apps/vscode/proto/cline/state.proto`
- `apps/vscode/proto/cline/ui.proto`
- `apps/vscode/src/shared/storage/state-keys.ts`
- `apps/vscode/src/shared/storage/__tests__/state-keys.test.ts`
- `apps/vscode/src/shared/ExtensionMessage.ts`
- `apps/vscode/src/core/controller/state/getStateToPostToWebview.ts`
- `apps/vscode/src/core/controller/state/updateSettings.ts`
- `apps/vscode/src/core/webview/WebviewProvider.ts`
- `apps/vscode/src/hosts/vscode/commit-message-generator.ts`
- `apps/vscode/webview-ui/src/App.tsx`
- `apps/vscode/webview-ui/src/context/ExtensionStateContext.tsx`
- `apps/vscode/webview-ui/src/components/settings/sections/GeneralSettingsSection.tsx`
- `apps/vscode/webview-ui/src/components/settings/common/ModelSelector.tsx`
- `apps/vscode/webview-ui/src/components/settings/providers/ModelPickerWithManualEntry.tsx`
- `apps/vscode/webview-ui/src/components/settings/providers/OpenAICompatible.tsx`
- `apps/vscode/webview-ui/src/components/settings/README.md`
- `apps/vscode/webview-ui/src/components/history/HistoryPreview.tsx`
- `apps/vscode/package.json`
- `apps/vscode/scripts/run-extension-host.sh`
- `apps/vscode/scripts/run-extension-host.ps1`
- `apps/vscode/.vscodeignore`
- `.gitignore`
- `apps/examples/desktop-app/sidecar/remote-helper.test.ts`

### 9.3 Generated files (regenerate, do not hand-edit)

- `apps/vscode/src/shared/proto/**`
- `apps/vscode/src/generated/**`
- `apps/vscode/webview-ui/src/services/**` (generated gRPC clients)

---

## 10. API and Interface Contracts

### 10.1 gRPC / Protobuf contracts added locally

| Contract | Definition | Consumers |
|---|---|---|
| `UiService.getNotificationSounds(EmptyRequest) → NotificationSoundList` | `proto/cline/ui.proto` | `ExtensionStateContext` |
| `UiService.subscribeToNotificationSound(EmptyRequest) → stream Empty` | `proto/cline/ui.proto` | `NotificationSoundEventPlayer` |
| `NotificationSound { name, url }` | `proto/cline/ui.proto` | settings UI, players |
| `NotificationSoundList { sounds[] }` | `proto/cline/ui.proto` | `ExtensionStateContext` |
| `Settings.notification_sound_*` (190–195) | `proto/cline/state.proto` | state posting |
| `UpdateSettingsRequest.notification_sound_*` (47–52) | `proto/cline/state.proto` | settings updates |

### 10.2 TypeScript contracts

- `ExtensionState` (`src/shared/ExtensionMessage.ts`): `notificationSoundEnabled`, `notificationSoundFile`, `notificationSoundVolume`, `notificationSoundMuteWhenFocused`, `notificationSoundMuteInPlanMode`, `notificationSoundMuteInActMode`.
- `ExtensionStateContextType` (`webview-ui/src/context/ExtensionStateContext.tsx`): adds `notificationSounds: NotificationSound[]`.
- `ModelSelectorProps` (`ModelSelector.tsx`): adds optional `customOption?: { label: string; onSelect: () => void }`.
- `useTaskHistorySearch(searchQuery)` → `{ workspaceResults, globalResults, isLoading }`.
- `shouldPlayCompletionSound(input)` → `boolean`.
- `playNotificationSound(sound, volumePercent)` → `void`.
- `generateCommitMsgForRepository(...)` / `performCommitMsgGeneration(...)` → `Promise<boolean>`.

### 10.3 Storage contracts

- Global settings keys (defaults in `state-keys.ts`):
  - `notificationSoundEnabled` = `true`
  - `notificationSoundFile` = `"anime-ahh.mp3"` (transform `.webm` → `.mp3`)
  - `notificationSoundVolume` = `50`
  - `notificationSoundMuteWhenFocused` = `false`
  - `notificationSoundMuteInPlanMode` = `false`
  - `notificationSoundMuteInActMode` = `false`
- Webview `localStorage` key: `cline.recentModelIds` (JSON string array, max 5).

---


## 11. Database and Configuration Preservation

- **No database schema changes** were introduced by the local features. The project uses file-backed JSON storage (`~/.cline/data/globalState.json`, `secrets.json`, `workspaces/<hash>/workspaceState.json`) via `StateManager`.
- **Configuration preservation**: the six notification settings keys and the `cline.recentModelIds` localStorage key must survive merges. The `.webm` → `.mp3` transform must be retained so older persisted selections keep working.
- **CSP**: `WebviewProvider` must keep `media-src` in the content security policy.
- **Packaging**: `.vscodeignore` must keep `.git/` excluded; `assets/notification/sounds/*.mp3` must remain included in the extension package.

---

## 12. Upstream Change Protection Matrix

| Upstream change | Required preservation action |
|---|---|
| Adds a new feature | Integrate without breaking existing features; verify protected features still pass tests |
| Replaces an existing file | Check and preserve documented functionality (see Sections 4.2 and 9.2) |
| Deletes a file | Verify feature ownership and dependencies before accepting; restore protected files |
| Removes an existing feature | Preserve local functionality and flag conflict |
| Refactors existing code | Verify behavioral and interface compatibility (contracts in Section 10) |
| Changes an API | Check all dependent local features (notification RPCs, `getTaskHistory`, `ModelSelector`) |
| Changes database schema | Preserve existing data and migration compatibility (file-backed state) |
| Changes configuration | Retain required local settings (Section 10.3) |
| Rewrites a component | Reconcile upstream improvements with current behavior (e.g. `HistoryPreview`, `ModelSelector`) |
| Renames or moves files | Update references without losing feature identity |
| Changes shared functionality | Perform a three-way merge and regression checks |

---

## 13. Mandatory Pre-Merge Checklist

Before any upstream synchronization, rebase, update, or automated agent modification:

- [ ] Read `MERGE_PRESERVATION.md` (this document).
- [ ] Inspect the current feature inventory (Section 4).
- [ ] Verify the current project baseline (Section 2) — branch, commit, working-tree state.
- [ ] Identify the incoming upstream changes (`git log`, `git diff`).
- [ ] Identify affected protected features (Sections 6, 7, 9).
- [ ] Identify potential file replacements and deletions.
- [ ] Identify API, database, and dependency changes (Section 10).
- [ ] Create a recoverable checkpoint (branch/tag/commit).
- [ ] Produce a change impact report.

---

## 14. Mandatory Post-Merge Validation

After any upstream synchronization:

- [ ] Verify all protected features still exist (Section 9.1 files present).
- [ ] Verify documented functionality and behavior (Section 4.1).
- [ ] Verify routes and APIs (Section 10).
- [ ] Verify component and service integrations (Section 5).
- [ ] Verify database and configuration compatibility (Section 11).
- [ ] Run relevant regression tests (see Section 4.1 verification commands and Section 17).
- [ ] Record conflicts and unresolved issues.
- [ ] Update this preservation document if the project has legitimately changed.
- [ ] Record the new verified baseline (Section 2).

### Recommended verification commands

```bash
# Webview unit tests (notification, model picker, history search)
cd apps/vscode/webview-ui
bunx vitest run src/components/notifications src/utils/__tests__/notificationSound.test.ts \
  src/utils/__tests__/taskCompletionNotification.test.ts \
  src/components/settings/common/ModelSelector.test.tsx \
  src/components/settings/common/recentModels.test.ts \
  src/components/settings/providers/OpenAICompatible.test.tsx \
  src/hooks/useTaskHistorySearch.test.tsx

# Extension-side tests
cd apps/vscode
bunx vitest run src/hosts/vscode/__tests__/commit-message-generator.test.ts \
  src/shared/storage/__tests__/state-keys.test.ts

# Type checks
cd apps/vscode/webview-ui && bunx tsc -p tsconfig.app.json --noEmit
cd apps/vscode && bunx tsc --noEmit

# Protobuf regeneration after proto changes
cd apps/vscode && bun run protos
```

---


## 15. Conflict Resolution Rules

1. **Protected local feature vs upstream rewrite**: keep the local behavior; port upstream improvements only where they do not alter protected behavior. Flag the conflict for review.
2. **Upstream deletes a protected file**: restore the file; investigate whether upstream moved the functionality and re-apply the local delta to the new location.
3. **Upstream changes a shared contract** (proto, state keys, `ExtensionState`, `getTaskHistory`, `ModelSelector`): update the local feature to the new contract while preserving its behavior; add/adjust tests.
4. **Upstream changes CSP or packaging**: re-apply `media-src` and `.vscodeignore`/asset inclusion.
5. **Upstream changes `commit-message-generator.ts`**: preserve the `Promise<boolean>` return contract and the `sendNotificationSoundEvent()` call on success.
6. **Upstream changes `HistoryPreview.tsx`**: preserve the search bar, workspace-first ordering, and `useTaskHistorySearch` integration.
7. **Ambiguous ownership**: do not guess. Record the conflict in Section 17 and mark the feature **Requires verification**.
8. **Never resolve a conflict by deleting a protected feature** without explicit authorization (Section 16).

---

## 16. Authorization for Feature Removal

Any intentional removal or materially breaking modification of a **Protected** feature requires:

1. Explicit written authorization from the project owner (task reference, issue, or commit message).
2. A recorded entry in the Feature Change History (Section 17) with:
   - Date
   - Feature ID
   - Change description
   - Reason for the change
   - Authorization / task reference
   - Verification status
3. Migration notes for any affected data/configuration.
4. Updated tests and verification evidence.

Never silently remove an existing feature entry from this registry. Mark it as **deprecated** or **intentionally removed**, retaining its history and authorization details.

---

## 17. Feature Change History

| Date | Feature ID | Change description | Reason | Authorization / task reference | Verification status |
|---|---|---|---|---|---|
| 2026-12-25 | ALL | Initial baseline created from working tree at commit `73f8d2d1bf` (branch `dev`) plus uncommitted history-search changes | Establish preservation registry | Initial inspection task | Verified against `git diff upstream/main...HEAD` and source inspection |

> Append new rows for every authorized feature addition, removal, behavior change, rename, dependency/integration change, API contract change, schema change, or ownership change.

---

## 18. Known Limitations and Unverified Areas

- **Not an exhaustive per-function audit.** Section 4.3 is a domain-level inventory of the upstream-derived codebase. Individual upstream features were not each verified line-by-line.
- **Uncommitted baseline work.** F-HIST-001 (`HistoryPreview.tsx`, `useTaskHistorySearch.ts`, `useTaskHistorySearch.test.tsx`) is present in the working tree but not yet committed at inspection time. It must be committed before any upstream merge to avoid loss.
- **Upstream provenance.** The fork's local-only commits were identified via `git log upstream/main..HEAD` and `git diff upstream/main...HEAD`. Some commits in that range are upstream release/merge commits (e.g. `v4.1.30`–`v4.1.33`) that are not in the local `upstream/main` ref; ownership of those is **upstream**, not local.
- **`upstream/main` freshness.** The comparison used the local `upstream/main` ref (`merge-base df56020e…`). If the remote upstream has advanced, re-fetch and re-verify before merging.
- **Test coverage gaps.** Not every protected feature has dedicated automated tests (e.g. `NotificationSettingsSection` UI, `ModelAutocomplete` interactions, `getNotificationSounds` file listing). Manual verification steps are noted where tests are absent.
- **Generated code.** Protobuf-generated files were not audited individually; they are regenerated via `bun run protos`.
- **Other apps.** `apps/cli`, `apps/cline-hub`, `apps/examples/*`, and `sdk/packages/*` were inventoried at the directory/domain level only.

---

*End of MERGE_PRESERVATION.md*

