> **Temporary rules:** check [`.agents/TEMPORARY-RULES.md`](.agents/TEMPORARY-RULES.md) first. Active, unexpired rules there override this file.

# Project Overview

Grimoire is a client-first Vue 3 SPA character keeper for the Grimwild TTRPG (IndexedDB persistence, `localStorage` for small UI prefs, printable sheets, full-state share links). On `main`, it is being rebuilt so a World JSON document defines the character-creation flow and content (schemas in `client/src/schema/` and `client/src/blocks/`); the character sheet is set aside for later.

- **Active App (`client/`):** Vue 3 (`<script setup>` + TS), Vite, Pinia, vue-router, vue-i18n, SCSS (`sass-embedded`), Tailwind v4 (layout only), Vitest. No backend or deploy scripts.
- **Legacy (`legacy/`):** Frozen `legacy/client/` (deployed via `gh-pages`) and `legacy/server/` (Express + Postgres URL shortener). Do not touch unless asked; if touched, read `legacy/AGENTS.md` first.
- **State Files (on `main`):** `TASKS.md` (active backlog; if >20 tasks, archive overflow to `archived-tasks/tasks_YYYY-MM-DD.md`), `IDEAS.md` (raw idea inbox).

# Commands

Run from root or `client/`:

- **Install / Dev:** `npm install` (root installs all packages) | `npm run dev` (starts `client/` at `http://localhost:5173/grimoire/`)
- **Test:** `cd client && npm test` (single file: `npx vitest run <path>`)
- **Verify (required before completion):** `cd client && npm run verify` (runs tests, build, ESLint and Prettier; GitHub runs it on every PR) | lint only: `npm run lint`

# Conventions & Hygiene

- **TypeScript:** Strict mode. No `any` without a justifying comment; no `!` non-null assertions on external input.
- **Spelling:** Always use American English spelling (color, gray, center, labeled, catalog), in UI strings, code, comments and docs.
- **Linting:** ESLint (`client/eslint.config.js`) catches mistakes, not style. Fix what it reports; an `eslint-disable` comment needs a reason after `--`.
- **Formatting:** Prettier via root `.prettierrc` (4 spaces, single quotes, semicolons, no trailing commas, 120 cols). LF (`\n`) line endings only; never commit `.DS_Store`.
- **Structure (`client/src/`):**
    - `components/ui/` — presentational only (props in, events out; no store/router access).
    - `components/steps/`, `modals/`, `tooltips/`, `pages/` — feature components composing `ui/`.
    - `store/` (Pinia), `controllers/` (modal/tooltip orchestration), `directives/` (Vue directives, e.g. `v-tooltip`), `composables/` (shared `use-*` logic), `utils/` (helpers without components: `character/`, `designer/`, `sheet/`, `storage/`, `ui/`, `world/`; generic ones at the top), `types/types.ts`, `test/` (test helpers and the scans that enforce these conventions).
    - Keep files under ~300 lines. Extract repeated visual patterns into `ui/`.
- **Reuse UI Components:** Always use existing `client/src/components/ui/` components (or restore/port from git / `legacy/client/src/components/ui/`). Never hand-roll custom buttons, toggles, bars, or controls without user approval (workers ask Repo Hub -> Repo Hub asks user).
- **No Autofill:** Every text input uses `ui/TextInput` or `v-bind="NO_AUTOFILL"` from `utils/ui/no-autofill.ts`, so password managers and browsers don't autofill game content (enforced by `test/no-autofill-scan.test.ts`).
- **Tooltips:** Never use the native `title` attribute (except on `<img>`); give controls `v-tooltip="text"` (`directives/tooltip.ts`, drawn by `ui/Tooltip`) and keep an `aria-label` (enforced by `test/native-title-scan.test.ts`).
- **Text Styles:** Text inherits its size and color from `body`. Components never set `font-size` or `opacity` in `<style>`; use `<small>` (12px), `.secondary` (14px), `.muted`, `.disabled`, `.small-heading` or `ui/EmptyMessage`; for a larger size use `.h2` / `.size-h2` or the heading elements (enforced by `test/text-style-scan.test.ts`, which lists the approved exceptions: fades, icon sizes in `ui/`, large display numbers; `components/sheet/` is exempt).
- **Boxes and States:** The focus ring, the bordered box and the hover looks are each defined once in `assets/scss/styles.scss`. Keyboard focus gets the global `:focus-visible` ring; never write `outline` in a component `<style>` unless the ring is inset, drawn on a parent (use `@include focus-ring` from `assets/scss/_focus-ring.scss`) or hidden on a script-focused element (enforced by `test/text-style-scan.test.ts`, which lists the exceptions). A box with the thin `--surface-border` edge, `--radius` corners and `--background` fill takes `class="panel"`; override only what differs in scoped styles. An item whose edge turns `--primary` on hover takes `hover-edge`, one whose fill turns `--overlay` takes `hover-fill`; both skip disabled items, and a selected or current item leaves the class off. Token-driven hovers (`Button`, option and input tokens) stay in the component.
- **Disabled States:** Never use `cursor: not-allowed`. Disabled controls keep the default cursor and show no hover or active styles (enforced by `test/not-allowed-scan.test.ts`).
- **Data & Boundary Validation:** Components never call `localStorage`, IndexedDB or `fetch` directly; route persistence through `store/` and `utils/storage/storage-util.ts` (which loads saved data before the app shows pages). Validate all external inputs (shared URLs, imports, `localStorage`) at the boundary. Surface errors via `InfoModal`, not silent console logs.
- **Game Data & i18n:** Game content lives in plain English inside World JSON files. `client/src/i18n/locales/en/translations.json` holds only app UI strings.
- **Tailwind v4 (layout only):** Configured in `client/src/assets/tailwind.css` (`reset.scss` is the only reset).
    - _Allowed:_ padding, margin, gap, flex, simple grids (`grid`, `grid-cols-N`), sizing, position/inset/z-index, overflow, and `max-md:` (`768px`) breakpoints.
    - _Forbidden:_ `font-*`, `text-*`, `leading-*`, `tracking-*`, `bg-*`, shadows, arbitrary `[...]` values, or custom grid templates (keep these in SCSS).
    - _Spacing:_ components never set `padding`, `margin` or `gap` in `<style>`; use these classes in the template (enforced by `test/text-style-scan.test.ts`, which lists the exceptions: calculated or theme-set values and elements the template can't reach; `components/sheet/` is exempt).
    - _Scale:_ 1 step = `0.25rem` (`2.5px` at `10px` root font-size); round off-scale values to the nearest step. Avoid utility-colliding class names (`.flex`, `.table`, `.block`, `.hidden`).

# Multi-Agent Roles & Manual Verification

- **Repo Hub (Main Session):** Plan, review, and **do smaller tasks itself** (`Hub` execution: small tasks, and medium ones in a few known files) on a `feat/<id>-<slug>` branch with a PR. To save tokens, use workers only for independent bundles that can run at the same time, or for one large task or one touching many files. Read `.agents/ORCHESTRATION.md` before operating.
- **Worker (Worktree Session):** Edit only assigned files (plus new non-overlapping files under `components/ui/` or `utils/` if extracting helpers). Never touch `TASKS.md`, `IDEAS.md`, or `main` directly. Rename branch to `feat/<id>-<slug>` (`feat/60-61-slug` for bundles), run full verification, commit, push, and open a PR into `main`. Never merge PRs.
- **Manual Feedback (Required for UI/flow changes):** Workers must never run browsers or screenshot tools. When a task introduces or alters visual layouts, responsiveness, or interactive user flows (skip for copy-only or non-visual refactors):
    1. Tell the user the exact command (`npm run dev`) and URL/steps to open the feature in their browser.
    2. Present a short numbered list of **multiple-choice questions** (A/B/C/D, always including an "Other / Describe issue" option) checking layout, spacing, responsiveness, and interactive states.
    3. The Repo Hub merges the PR first (standing user approval, once review and verification pass), then asks the questions; fixes from the answers go in a follow-up PR.

# Guardrails

- **No Headless Browsers/MCP Tools:** Never launch Playwright, Puppeteer, or external browser/screenshot MCP tools. This includes the Repo Hub: no browser, preview pane or screenshots for anyone; visual checks go to the user as Manual Feedback questions.
- Never commit `.env` or secrets; put template keys in `.env.example`.
- Never alter shared core interfaces (`client/src/types/types.ts`, saved-character format) or dependencies without user approval.
- Never run `git reset --hard`, `git push --force`, or merge to `main` without explicit user approval.
