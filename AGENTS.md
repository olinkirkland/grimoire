> **Temporary rules:** Check [`.agents/TEMPORARY-RULES.md`](.agents/TEMPORARY-RULES.md) first. Active, unexpired rules there override all other docs.

# Project Overview

Grimoire is a client-first Vue 3 SPA character keeper for the Grimwild TTRPG (IndexedDB persistence, `localStorage` for small UI prefs, printable sheets, full-state share links). On `main`, it is being rebuilt around a World JSON document defining character creation (`client/src/schema/` and `client/src/blocks/`); the character sheet is set aside for later.

- **Active App (`client/`):** Vue 3 (`<script setup>` + TS), Vite, Pinia, vue-router, vue-i18n, SCSS (`sass-embedded`), Tailwind v4 (layout only), Vitest. No backend.
- **Legacy (`legacy/`):** Frozen `legacy/client/` and `legacy/server/`. Do not touch unless asked; if touched, read `legacy/AGENTS.md` first.
- **State Files:** `IDEAS.md` (raw idea inbox), `TASKS.md` (active backlog; archived at 20+ `[x]` tasks to `archived-tasks/tasks_YYYY-MM-DD.md`).

# Domain Rule Files

Read these only when your task touches their domain:
- **Vue Components, Templates, or SCSS:** Read [`.agents/UI-STYLING.md`](.agents/UI-STYLING.md) before writing UI code.
- **Grooming, Planning, Branching, PRs, or Workers:** Read [`.agents/ORCHESTRATION.md`](.agents/ORCHESTRATION.md) before starting.

# Commands

Run from root or `client/`:
- **Install / Dev:** `npm install` | `npm run dev` (`http://localhost:5173/grimoire/`)
- **Test:** `cd client && npm test` (single file: `npx vitest run <path>`)
- **Verify (required before completion):** `cd client && npm run verify` (runs tests, build, ESLint, and Prettier) | lint only: `npm run lint`

# Ideas to Tasks Workflow

1. **Intake (`IDEAS.md`):** The user writes unformatted, rough ideas directly into `IDEAS.md`.
2. **Refine & Clarify:** When processing `IDEAS.md`, use the `AskUserQuestion` tool (or numbered multiple-choice questions if unavailable) to discuss the ideas, clarify scope, and lock acceptance criteria.
3. **Repackage (`TASKS.md`):** Convert confirmed ideas into tasks in `TASKS.md` with permanent IDs (`#1`, `#2`, ...) and a t-shirt size (`S`, `M`, or `L`):
    - `- [ ] **[S]** #1 Task title — brief scope/notes` (unfinished)
    - `- [~] **[M]** #2 Task title — brief scope/notes` (in progress)
    - `- [x] **[L]** #3 Task title — brief scope/notes` (completed)
4. **Clear Inbox:** Once discussion is complete, wipe `IDEAS.md` completely empty (0 bytes—no `# Ideas` header or placeholder text) because all ideas have been moved to `TASKS.md`.
5. **Execute:** Perform tasks directly in the main session by default, or delegate to worker sessions when parallelizing independent bundles or tackling large cross-file changes (see `.agents/ORCHESTRATION.md`).

# Core Conventions & Guardrails

- **Architecture (`client/src/`):** Keep files under ~300 lines. `components/ui/` must remain presentational only (props in, events out; no store/router access). Route persistence through `store/` and `utils/storage/storage-util.ts`—never call `localStorage`, IndexedDB, or `fetch` inside components.
- **TypeScript & Hygiene:** Strict mode. No `any` without a justifying comment; no `!` non-null assertions on external input. Validate external inputs (shared URLs, imports, `localStorage`) at the boundary and surface errors via `InfoModal`.
- **Style & Spelling:** American English everywhere (`color`, `gray`, `center`, `labeled`, `catalog`). Game content lives in English inside World JSON files; `client/src/i18n/locales/en/translations.json` holds only app UI strings. Prettier uses 4 spaces, single quotes, semicolons, no trailing commas, 120 cols, LF line endings. Never commit `.DS_Store`.
- **No Headless Browsers:** Never launch Playwright, Puppeteer, or browser/screenshot MCP tools in any session.
- **Safety:** Never commit `.env` or secrets (use `.env.example`). Never alter shared core interfaces (`client/src/types/types.ts`, saved-character format) or dependencies without user approval. Never run `git reset --hard`, `git push --force`, or merge to `main` without explicit user approval (except via the PR flow in `.agents/ORCHESTRATION.md`).
