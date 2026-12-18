# Project Overview

Grimoire is a character keeper for the Grimwild TTRPG: a client-first Vue 3 SPA that stores characters in browser localStorage and exports them as printable sheets or shareable links. On the `grimoire-worlds` branch it is being rebuilt so that a World JSON document defines the whole character-creation flow and its content (see `design/modular-worlds.md`); the character sheet is set aside, to be rebuilt later. The new `client/` has no server and no share-link shortener for now (share links carry the whole character in the URL). The thin Express + Postgres URL-shortener service (`legacy/server/`) is legacy-only and is used only by the legacy app; it saves shared character payloads under a semantic ID.

- **Frontend (new):** `client/` — the world-driven app. Vue 3 (`<script setup>` + TypeScript), Vite, Pinia, vue-router, vue-i18n, SCSS (sass-embedded), Tailwind v4 (layout only), Vitest. Not deployed yet; it has no deploy scripts.
- **Frontend (legacy):** `legacy/client/` — the old app, kept for reference. Frozen except for fixes the user asks for. It is still the deployed app: its `deploy:*` scripts and `scripts/` run from `legacy/client/` (GitHub Pages via `gh-pages`).
- **Backend:** `legacy/server/` (legacy-only; the new client does not use it) — Node + Express 5, TypeScript (CommonJS, `tsconfig-paths`), Postgres via the `postgres` client. Config from `legacy/server/.env` (`DATABASE_URL`, `PORT`).
- **State Files:** `TASKS.md` (active backlog), `IDEAS.md` (raw idea inbox). When the tasks in `TASKS.md` exceed 20, move them into a new file in `archived-tasks/tasks_YYYY-MM-DD.md` to keep `TASKS.md` small.

# Commands

`client/`, `legacy/client/` and `legacy/server/` are separate npm packages (no root workspace; the root `package.json` is only a launcher that provides `concurrently`). Run commands from the package directory.

- **Root shortcuts:** `npm install` at the root installs root, client, legacy client and legacy server dependencies in one step (a `postinstall` script runs the per-package installs). `npm run dev` starts only the new client (no database, no server). `npm run dev:legacy` first runs `legacy/scripts/db-up.mjs`, which starts the local Postgres from `legacy/docker-compose.yml` (`docker compose up -d --wait`; with no Docker it prints a one-line skip message and carries on), then starts the legacy client and `legacy/server` with `legacy`/`server` prefixes; if the server exits (e.g. no `legacy/server/.env`), the legacy client keeps running. `npm run db:up` / `npm run db:down` start/stop the database (down keeps the data volume; `docker compose -f legacy/docker-compose.yml down -v` wipes it). `npm test` / `npm run build` cover only the new client; `npm run test:legacy` / `npm run build:legacy` cover the legacy client (build also covers the legacy server). First-time setup: `npm install`, then `npm run dev` for the new client. For the legacy app, copy `legacy/server/.env.example` to `legacy/server/.env` (it already points at the local database) and run `npm run dev:legacy`.
- **Install:** `npm install` at the root (installs everything), or per package: `cd client && npm install` / `cd legacy/client && npm install` / `cd legacy/server && npm install`
- **Dev:** `cd client && npm run dev` or `cd legacy/client && npm run dev` (Vite, http://localhost:5173/grimoire/) / `cd legacy/server && npm run dev` (nodemon + ts-node, port 3000)
- **Test:** `cd client && npm test` (Vitest, jsdom; same in `legacy/client/`). Single test: `cd client && npx vitest run <path>`. `legacy/server` has no test runner yet.
- **Verify (required before completion):** run for every package you touched:
    - `cd client && npm test && npm run build && npx prettier --check src`
    - `cd legacy/client && npm test && npm run build && npx prettier --check src` (only when legacy is touched)
    - `cd legacy/server && npm run build && npx --prefix ../client prettier --check src`
- **Build:** `cd client && npm run build` / `cd legacy/client && npm run build` / `cd legacy/server && npm run build`
- **Deploy (user only):** `npm run deploy:staging` / `npm run deploy:production` in `legacy/client/`. Agents never deploy.

# Conventions & Hygiene

- **TypeScript:** Strict mode in `client/` and `legacy/client/`. No `any` without a comment justifying it; no non-null `!` on external input. (`legacy/server/tsconfig.json` does not enable `strict` yet — enabling it is a pending decision.)
- **Formatting:** Prettier with the root `.prettierrc` (4 spaces, single quotes, semicolons, no trailing commas, 120 cols).
- **Structure:** Follow the existing folder roles in `client/src` (legacy keeps the same layout):
    - `components/ui/` — presentational building blocks: props in, events out, no store or router access.
    - `components/steps/`, `components/modals/`, `components/tooltips/`, `components/pages/` — feature components that compose `ui/` and may use stores/controllers.
    - `store/` (Pinia), `controllers/` (modal/tooltip orchestration), `utils/` (pure helpers), `types/types.ts` (shared types).
    - Keep files under ~300 lines; split when larger. Put a new reusable visual pattern in `ui/` before duplicating it in a feature component.
    - **Reuse existing components.** Build with the components that already exist in `client/src/components/ui/` (and, if a needed one was removed, restore it from git history or port it from `legacy/client/src/components/ui/`) rather than hand-rolling buttons, toggles, bars or other controls with custom styles. A custom solution (a new component or a one-off styled control) needs the user's permission first: workers stop and ask the Repo Hub, which asks the user.
- **Data/API:**
    - Client persistence goes through `store/` and `utils/storage-util.ts`; share-link calls go through `utils/shortened-url-util.ts`. Components never touch `localStorage` or `fetch` directly.
    - Server SQL lives only in `legacy/server/src/database/db-helpers.ts`; routes call helpers, never `sql` directly.
    - Game data lives in world JSON files under `client/src/` (see `design/modular-worlds.md`); don't hardcode game content in components. (Legacy: `legacy/client/src/assets/data/*.json`.)
- **Game text and i18n:** All game content (step labels and instructions, talent names and text, table entries, sheet labels) lives as plain English in world JSON. vue-i18n (`client/src/i18n/locales/en/translations.json`) holds only the app's own interface text (buttons, menus, errors, designer UI). Translating a world is a later, world-level concern. (Legacy keeps its old rule: every user-facing string, game text included, goes through its `translations.json`.)
- **Tailwind (layout only):** v4, set up in `client/src/assets/tailwind.css` (no Preflight; `reset.scss` stays the only reset). Use utilities for padding, margin (incl. negatives and auto), gap, flex (display, direction, wrap, grow/shrink/basis, items/justify/self), simple grids (`grid` and equal-column `grid-cols-N`; custom templates stay SCSS), sizing, position/inset/z-index and overflow. Never use them for fonts, colors, or anything a semantic element (`<strong>`, `<em>`, headings) should express (`font-*`, `text-*`, `leading-*`, `tracking-*`, `bg-*`, shadows). No arbitrary `[…]` classes anywhere: a value with no scale class stays in SCSS. Use the default spacing scale (1 step = 0.25rem = 2.5px here) and round off-scale values to the nearest step when converting (0.4rem→1.5, 0.8rem→3, 1.2rem→5, 1.6rem→6.5, 0.6rem→2.5, 0.2rem→1). Write mobile overrides as `max-md:` (md = 768px). `legacy/client/src/components/sheet/` stays SCSS. Beware class names that collide with a utility (`.flex`, `.table`, `.block`, `.hidden`, …): utilities are unlayered and global.
- **Validation:** Validate all external inputs at the boundary (request bodies/params, imported/shared character payloads, localStorage reads) before touching data stores.
- **Errors:** (Legacy server only.) `legacy/server/` responds with `{ error: string }` and an appropriate status code (via `status-code-enum`); never leak stack traces. Client surfaces failures to the user via the modal controller (`InfoModal`), not silent console logs.
- **Files:** Enforce LF (`\n`) via `.gitattributes`; no CRLF (`\r`) or NUL bytes. Don't commit `.DS_Store`.

# Multi-Agent Roles

- **Repo Hub (Main Session):** Plan, orchestrate, and review only—**never write implementation code** (except approved `Fast-Path` doc/config edits). Read `.agents/ORCHESTRATION.md` before operating.
- **Worker (Worktree Session):** Edit only files assigned in your prompt. Never touch `TASKS.md`, `IDEAS.md`, or `main`. Run full verification before committing to `feat/<id>-<slug>` (see Branch naming), then push it and open a pull request into the integration branch (`grimoire-worlds` during the rebuild). Never merge it yourself: the Repo Hub merges pull requests on GitHub after user approval.
- **Branch naming:** Worker branches are `feat/<id>-<slug>`: the task ID without `#`, and a short kebab-case slug (e.g. `feat/58-world-schema`). For a bundle, join the IDs with hyphens (`feat/60-61-player-sheet`). The app creates worktree branches as `claude/<slug>-<random>`, so a worker's first command is `git branch -m feat/<id>-<slug>`. No `claude/…` branches are kept.

# Guardrails

- Never commit `.env` or secrets; put template keys in `.env.example`.
- Never alter DB schemas, shared core interfaces (`client/src/types/types.ts`, the saved-character format, `legacy/server/` routes), or dependencies without user approval.
- Never run destructive Git commands (`git reset --hard`, `git push --force`) or merge to `main` without explicit user approval.
