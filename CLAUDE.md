# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A React-based chat interface for Pydantic AI that uses Vercel AI SDK and Elements. The project consists of a frontend (Vite + React + TypeScript) and a Python backend (FastAPI + Pydantic AI).

## Development Commands

**Frontend:**

```bash
npm install
npm run dev              # Start dev server (proxies /api to localhost:8000)
npm run build            # Build for production (CDN deployment via jsdelivr)
npm run build:offline    # Build offline/index.html, one self-contained file for air-gapped hosting
npm run typecheck        # Type check without emitting
npm run lint             # Run ESLint
npm run lint-fix         # Fix ESLint issues
npm run format           # Format with Prettier
```

**Backend:**

```bash
cd agent
uv run uvicorn chatbot.server:app  # Start backend on port 8000
```

Note: Stop any logfire platform instances to avoid port 8000 conflicts.

**Testing:**

```bash
pnpm test                # Headless (vitest) + deterministic E2E (playwright)
pnpm test:headless       # Vitest unit/integration against the FastAPI test server
pnpm test:e2e            # Deterministic Playwright E2E (no API keys needed)
pnpm test:e2e:llm        # Live-LLM Playwright E2E (requires provider API keys)
pnpm test:e2e:ui         # Playwright in UI mode for debugging
pnpm test:e2e:offline    # Build the offline artifact and assert it renders with the network blocked
pnpm test:server         # Just the FastAPI test server (port 38787), for iterating manually
```

Set `E2E_VIDEO=1` to record screen videos with `slowMo`. Set `E2E_TEST_DIR=<path>` to override which directory Playwright walks (defaults to `tests/e2e`; `pnpm test:e2e` narrows it to `tests/e2e/deterministic`). The offline suite ignores `E2E_TEST_DIR` — it runs off its own `playwright.offline.config.ts`, which serves the built artifact with `vite preview` instead of the dev server.

Test infrastructure lives entirely in `tests/`:

- `tests/server/server.py` — deterministic FastAPI server wired to pydantic-ai's `FunctionModel`. Its `models` mapping is the authoritative fixture registry; specs select entries via `sendMessage(page, '<name>', '...')`.
- `tests/chat-client.ts`, `tests/global-setup.ts` — Vitest helpers that spawn an ephemeral test server on an OS-assigned port.
- `tests/e2e/deterministic/*.spec.ts` — Playwright specs run on every PR against `FunctionModel`-backed fixtures.
- `tests/e2e/offline/*.spec.ts` — Playwright specs against the built `offline/index.html` with every non-loopback request aborted, so an asset that stops being inlined fails the run instead of being quietly served by the real CDN.
- `tests/e2e/llm/llm.spec.ts` — live-provider smoke tests, gated on `workflow_dispatch` in CI.
- `tests/headless/*.test.ts` — Vitest tests exercising the wire protocol directly via `TestChat` (no browser).

## Architecture

### Frontend Structure

- **src/Chat.tsx**: Main chat component handling conversation state, message sending, and persistence coordination
- **src/Part.tsx**: Renders individual message parts (text, reasoning, tools, etc.)
- **src/App.tsx**: Root component with theme provider, sidebar, and React Query setup
- **src/components/ai-elements/**: Vercel AI Elements wrappers (conversation, prompt-input, message, tool, reasoning, sources, etc.)
- **src/components/ui/**: Radix UI and shadcn/ui components

The shell is composed as sidebar → `AppHeader` → conversation → `ChatComposer`:

- **app-header.tsx**: sidebar toggle, conversation title (also the tab title), new chat, theme toggle
- **welcome-screen.tsx**: empty-conversation state with suggested prompts
- **assistant-turn.tsx** / **user-bubble.tsx**: per-role message layout. An assistant turn is one avatar-gutter column holding that turn's reasoning, tool cards and prose
- **chat-composer.tsx**: message box plus the per-run settings (model, effort, builtin tools) and the stop control
- **tool-part-header.tsx**: collapsed tool-card row, including the one-line argument preview from `lib/tool-summary.ts`

### Key Frontend Concepts

**Conversation Management:**

- Conversations and messages are stored by ID in the `chat-storage` IndexedDB database
- URL-based routing: `/` for new chat, `/{nanoid}` for existing
- Messages are persisted from the active SDK chat session on a 500ms throttle
- Access persistence through `src/lib/chat-db.ts`
- Include both stores in message-write and deletion transactions to serialize them across tabs
- `App` migrates legacy `localStorage` conversations once on startup

**Model & Tool Selection:**

- Dynamic model/tool configuration fetched from the configured API path (`/api/configure` by default)
- Models and available builtin tools configured per-model
- Tools toggled via checkboxes in prompt toolbar

**Message Parts:**

- Messages contain multiple parts: text, reasoning, tool calls, sources
- Part rendering delegated to `Part.tsx` component
- Tool calls show input/output with collapsible UI

### Backend Structure

- **agent/chatbot/server.py**: FastAPI app with Vercel AI adapter, model/tool configuration
- **agent/chatbot/agent.py**: Pydantic AI agent with documentation search tools
- **agent/chatbot/usage.py**: `ReportUsage` capability that reports each reply's token usage to the UI
- **agent/chatbot/db.py**: LanceDB vector store for documentation
- **agent/chatbot/data.py**: Documentation loading and processing

### Backend Integration

**Default endpoints:**

- `GET /api/configure`: Returns available models and builtin tools (camelCase)
- `POST /api/chat`: Handles chat messages via `VercelAIAdapter`
  - Accepts `model` and `builtinTools` in request body extra data
  - Streams responses using SSE

Set `window.PYDANTIC_AI_CHAT_CONFIG` before the UI module executes to override paths at runtime.

- Use `basePath` to control conversation navigation.
- Use `apiPath` as the complete same-origin directory containing `configure` and `chat`.
- Keep `apiPath` independent of `basePath`; its default is `/api/`.

**Token usage:**

The UI shows per-reply and per-conversation token counts, read from `UIMessage.metadata.usage` on assistant messages:

```json
{ "usage": { "inputTokens": 120, "outputTokens": 30, "totalTokens": 150, "requests": 1, "toolCalls": 0 } }
```

`snake_case` keys are accepted too. pydantic-ai sends none of this by itself: its Vercel AI adapter's message metadata is `{ "pydantic_ai": { "timestamp": ... } }` and nothing else, so a backend has to write `usage` into the final `ModelResponse.metadata`, which the adapter forwards in its `message-metadata` chunk. Two ways:

- With `Agent.to_web()`, put the `ReportUsage` capability (`agent/chatbot/usage.py`) on the agent, as the reference backend does. Its `after_run` hook writes `result.usage`, the whole run with its tool loop, and needs nothing from `to_web()`. `tests/headless/to-web-usage.test.ts` checks it through a real `to_web()` app, which the test server mounts at `/web`.
- With a custom adapter, write it in the event stream's `handle_run_result`, as `UsageEventStream` in `tests/server/server.py` does.

The figures are per-message, not per-run: when the trailing message a run receives is already an assistant message (an approval continuation), the client keeps that message and deep-merges the new metadata into it, so a backend must add its run's usage to what that message already carries rather than assign it. Both implementations do. pydantic-ai restores a message's metadata onto the first `ModelResponse` built from it, so when the reply ran a tool loop before the approval, the carried usage is not on the response the run continues from. An agent that reports nothing falls back to a locally-derived estimate, which the UI labels with `~`.

The UI also reads the shape a pydantic-ai Vercel AI adapter with `include_usage=True` sends by itself, which no release has yet: one snake_case entry per run under `pydantic_ai.run_usage`, each keyed by an id derived from its run, so the client's merge keeps every run's entry and `parseUsage` adds them up. When a message carries both shapes, `usage` wins, so a backend that also runs `ReportUsage` isn't counted twice. The test server's `run-usage` and `run-usage-approval` fixtures emulate it on the released pydantic-ai.

**Builtin Tools:**

- `web_search`, `code_execution`, `image_generation`
- Enabled per-model in AI_MODELS configuration
- Selected tools passed to agent via `VercelAIAdapter.dispatch_request`

## Frontend code structure

### One component per file

Non-trivial React components live in their own file. Trivial means: pure JSX, no state/effects, used in exactly one place, ~10 lines or fewer — those can be inline functions in the parent file. Everything else gets its own file.

File names are kebab-case (`tool-approval-prompt.tsx`); exported component names are PascalCase (`ToolApprovalPrompt`). Place files under:

- `src/components/{name}.tsx` — domain-specific compositions (`edit-message-dialog.tsx`, `tool-approval-prompt.tsx`)
- `src/components/ai-elements/{name}.tsx` — wrappers around `@ai-sdk` UI elements (`confirmation.tsx`, `tool.tsx`)
- `src/components/ui/{name}.tsx` — pure shadcn/ui primitives (`button.tsx`, `alert.tsx`)

`src/Chat.tsx` and `src/Part.tsx` are top-level composition orchestrators; the pieces they render belong in their own files.

### Vendored components are read-only

`src/components/ui/` (shadcn) and `src/components/ai-elements/` (Vercel AI Elements) are vendored from upstream registries. Treat them as read-only: never modify in place. To customize behavior, wrap the primitive in a new file under `src/components/`. To upgrade, re-run `npx shadcn@latest add <name>` (or `@ai-elements/<name>`) and review the diff.

Two normalizations are part of vendoring itself, not local modifications: files are formatted with the repo's Prettier config, and Radix imports use the granular `@radix-ui/react-<name>` package instead of the `radix-ui` umbrella the current shadcn generator emits — the umbrella pins its own copies of internal primitives (react-dismissable-layer, react-focus-scope, react-primitive), which made the single-file offline artifact ship two of each. Apply both when re-vendoring; a diff that consists only of these is not a modification.

Tool payloads are highlighted by `tool-code-block.tsx`, not the vendored `ai-elements/code-block.tsx`: it uses `PrismLight` with only the json and python grammars, and one highlighter whose token colours are the `--code-*` variables in `index.css`.

Render model markdown with `Markdown` from `markdown.tsx`. It loads `markdown-renderer.tsx` (Streamdown, KaTeX and the remark/rehype stack, about half the app's JavaScript) as a separate chunk, through `lib/markdown-loader.ts`, so a static import of the renderer or of the vendored `Response` puts all of that back in the entry bundle. Pass `mode="static"` only for text the stream marked done (`part.state === 'done'`) and that is not still arriving: static mode renders a stored reply in one pass, but skips the repair streaming mode applies to markdown cut off mid-token, so a stopped reply would show its raw `**`. `Markdown` reads `mode` once, when it mounts.

### Colour, focus and motion

Every text and icon colour pair clears WCAG AA in both themes; `src/index.css` says why each token sits where it does.

- Use the semantic tokens: `primary`, `destructive`, `warning` (pending approval), `muted-foreground`. Not raw palette colours (`amber-500`, `blue-500`), and not opacity modifiers on text or icon colours (`text-muted-foreground/70`): a fade makes contrast depend on whatever sits behind it.
- Focus is drawn once, in `index.css`: a 2px `--ring` outline for controls without their own focus style, and an opaque ring with a 2px gap for the ring-based primitives. Do not add faded rings (`ring-ring/50`) or `outline-none` without a replacement. Inside a box that clips its overflow, inset the outline with `focus-visible:-outline-offset-2`.
- Controls revealed on hover also need `pointer-coarse:opacity-100`: touch has no hover, and an invisible control still takes taps.
- On a coarse pointer every control is at least 44px on each side: `pointer-coarse:size-11` on icon buttons, `pointer-coarse:h-11` or `min-h-11` on text controls, menu items and disclosure rows, and the row grows with them rather than letting hit areas overlap. A mouse keeps the compact sizes. Controls drawn by code that takes no class from this app (Streamdown's code-block buttons, sonner's toast action, the vendored dialog's close cross) are sized in `index.css`. A dropdown trigger inside something that scrolls takes `useTapToOpenMenu`: Radix opens dropdowns on touch-down, so a swipe that starts on the trigger otherwise opens the menu instead of scrolling.
- Reduced motion is handled in `index.css`: entrances keep their fade and lose their travel, and live indicators fade instead of spinning or bouncing. New animations should follow the same split rather than switch off entirely.

## Configuration

- **TypeScript paths**: `@/*` maps to `./src/*`
- **Vite base URL**: CDN path for production (`jsdelivr.net/npm/@pydantic/pydantic-ai-chat/dist/`)
- **Runtime paths**: `window.PYDANTIC_AI_CHAT_CONFIG` supplies independent `basePath` and `apiPath` values
- **Dev proxy**: `/api` proxied to `localhost:38001`
- **Package**: Published as `@pydantic/pydantic-ai-chat` (public npm package)

## Tech Stack

- React 19, TypeScript, Vite, Tailwind CSS 4
- Vercel AI SDK (`@ai-sdk/react`, `ai`)
- Radix UI primitives
- FastAPI, Pydantic AI, LanceDB
- ESLint (neostandard), Prettier
