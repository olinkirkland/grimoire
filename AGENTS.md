# Project Overview

Grimoire is a character keeper for the Grimwild TTRPG: a client-first Vue 3 SPA that stores characters in browser localStorage and exports them as printable PNG sheets or shareable links. A thin Express + Postgres service (`server/`) acts as a URL shortener, saving shared character payloads under a semantic ID.

- **Frontend:** `client/` — Vue 3 (`<script setup>` + TypeScript), Vite, Pinia, vue-router, vue-i18n, SCSS (sass-embedded), roughjs for sheet painting. Deployed to GitHub Pages via `gh-pages`.
- **Backend:** `server/` — Node + Express 5, TypeScript (CommonJS, `tsconfig-paths`), Postgres via the `postgres` client. Config from `.env` (`DATABASE_URL`, `PORT`).
- **State Files:** `TASKS.md` (active backlog; archives in `archived-tasks/`), `IDEAS.md` (raw idea inbox).

# Commands

`client/` and `server/` are separate npm packages (no root workspace; the root `package.json` is only a launcher that provides `concurrently`). Run commands from the package directory.

- **Root shortcuts:** `npm install` at the root installs root, client and server dependencies in one step (a `postinstall` script runs the per-package installs). `npm run dev` starts both dev servers with `client`/`server` prefixes; if the server exits (e.g. no `server/.env`), the client keeps running. `npm run dev` first runs `scripts/db-up.mjs`, which starts the local Postgres from `docker-compose.yml` (`docker compose up -d --wait`); with no Docker it prints a one-line skip message and carries on. `npm run db:up` / `npm run db:down` start/stop the database (down keeps the data volume; `docker compose down -v` wipes it). First-time setup: `npm install`, copy `server/.env.example` to `server/.env` (it already points at the local database), then `npm run dev`.
- **Install:** `npm install` at the root (installs everything), or per package: `cd client && npm install` / `cd server && npm install`
- **Dev:** `cd client && npm run dev` (Vite, http://localhost:5173) / `cd server && npm run dev` (nodemon + ts-node, port 3000)
- **Test:** `cd client && npm test` (Vitest, jsdom). Single test: `cd client && npx vitest run <path>`. The server has no test runner yet.
- **Verify (required before completion):** run for every package you touched:
  - `cd client && npm test && npm run build && npx prettier --check src`
  - `cd server && npm run build && npx --prefix ../client prettier --check src`
- **Build:** `cd client && npm run build` / `cd server && npm run build`
- **Deploy (user only):** `npm run deploy:staging` / `npm run deploy:production` in `client/`. Agents never deploy.

# Conventions & Hygiene

- **TypeScript:** Strict mode in `client/`. No `any` without a comment justifying it; no non-null `!` on external input. (`server/tsconfig.json` does not enable `strict` yet — enabling it is a pending decision.)
- **Formatting:** Prettier with the root `.prettierrc` (4 spaces, single quotes, semicolons, no trailing commas, 120 cols).
- **Structure:** Follow the existing folder roles in `client/src`:
  - `components/ui/` — presentational building blocks: props in, events out, no store or router access.
  - `components/steps/`, `components/modals/`, `components/tooltips/`, `components/pages/` — feature components that compose `ui/` and may use stores/controllers.
  - `store/` (Pinia), `controllers/` (modal/tooltip orchestration), `utils/` (pure helpers), `types/types.ts` (shared types).
  - Keep files under ~300 lines; split when larger. Put a new reusable visual pattern in `ui/` before duplicating it in a feature component.
- **Data/API:**
  - Client persistence goes through `store/` and `utils/storage-util.ts`; share-link calls go through `utils/shortened-url-util.ts`. Components never touch `localStorage` or `fetch` directly.
  - Server SQL lives only in `server/src/database/db-helpers.ts`; routes call helpers, never `sql` directly.
  - Game data lives in `client/src/assets/data/*.json`; don't hardcode game content in components.
- **i18n:** All user-facing UI strings go through vue-i18n (`client/src/i18n/locales/en/translations.json`).
- **Tailwind (layout only):** v4, set up in `client/src/assets/tailwind.css` (no Preflight; `reset.scss` stays the only reset). Use utilities for padding, margin (incl. negatives and auto), gap, flex (display, direction, wrap, grow/shrink/basis, items/justify/self), simple grids (`grid` and equal-column `grid-cols-N`; custom templates stay SCSS), sizing, position/inset/z-index and overflow. Never use them for fonts, colors, or anything a semantic element (`<strong>`, `<em>`, headings) should express (`font-*`, `text-*`, `leading-*`, `tracking-*`, `bg-*`, shadows). No arbitrary `[…]` classes anywhere: a value with no scale class stays in SCSS. Use the default spacing scale (1 step = 0.25rem = 2.5px here) and round off-scale values to the nearest step when converting (0.4rem→1.5, 0.8rem→3, 1.2rem→5, 1.6rem→6.5, 0.6rem→2.5, 0.2rem→1). Write mobile overrides as `max-md:` (md = 768px). `client/src/components/sheet/` stays SCSS. Beware class names that collide with a utility (`.flex`, `.table`, `.block`, `.hidden`, …): utilities are unlayered and global.
- **Validation:** Validate all external inputs at the boundary (request bodies/params, imported/shared character payloads, localStorage reads) before touching data stores.
- **Errors:** Server responds with `{ error: string }` and an appropriate status code (via `status-code-enum`); never leak stack traces. Client surfaces failures to the user via the modal controller (`InfoModal`), not silent console logs.
- **Files:** Enforce LF (`\n`) via `.gitattributes`; no CRLF (`\r`) or NUL bytes. Don't commit `.DS_Store`.

# Multi-Agent Roles

- **Repo Hub (Main Session):** Plan, orchestrate, and review only—**never write implementation code** (except approved `Fast-Path` doc/config edits). Read `.agents/ORCHESTRATION.md` before operating.
- **Worker (Worktree Session):** Edit only files assigned in your prompt. Never touch `TASKS.md`, `IDEAS.md`, or `main`. Run full verification before committing to `feat/<short-name>`.

# Guardrails

- Never commit `.env` or secrets; put template keys in `.env.example`.
- Never alter DB schemas, shared core interfaces (`client/src/types/types.ts`, the saved-character format, server routes), or dependencies without user approval.
- Never run destructive Git commands (`git reset --hard`, `git push --force`) or merge to `main` without explicit user approval.
