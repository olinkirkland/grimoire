# Legacy App Guidelines (`legacy/`)

`legacy/client/` and `legacy/server/` are **frozen** except for explicit bug fixes requested by the user. Do not modify them during normal `client/` feature work.

## Architecture

- **Frontend (`legacy/client/`):** Vue 3 + TypeScript SPA. Still the live deployed app (`gh-pages` via `deploy:*` scripts).
- **Backend (`legacy/server/`):** Node + Express 5, TypeScript (CommonJS, `tsconfig-paths`), Postgres (`postgres` client), configured via `legacy/server/.env` (`DATABASE_URL`, `PORT`). Provides the semantic-ID URL shortener for shared characters.

## Commands

- **First-Time Setup:** `npm install` at repo root; copy `legacy/server/.env.example` to `legacy/server/.env`.
- **Dev (Full Stack):** `npm run dev:legacy` at root (starts Postgres via `legacy/scripts/db-up.mjs`, `legacy/client/`, and `legacy/server/`).
- **Dev (Individual):** `cd legacy/client && npm run dev` (Vite, `http://localhost:5173/grimoire/`) | `cd legacy/server && npm run dev` (nodemon + ts-node, port `3000`).
- **Database:** `npm run db:up` / `npm run db:down` at root (`docker compose -f legacy/docker-compose.yml down -v` wipes volume).
- **Test & Build:** `npm run test:legacy` / `npm run build:legacy` at root, or run `npm test` / `npm run build` inside `legacy/client/` and `npm run build` inside `legacy/server/` (server has no test runner).
- **Verify (required before completion if touched):**
    - `cd legacy/client && npm test && npm run build && npx prettier --check src`
    - `cd legacy/server && npm run build && npx --prefix ../client prettier --check src`
- **Deploy (user only):** `npm run deploy:staging` / `npm run deploy:production` in `legacy/client/`. Agents never deploy.

## Legacy-Specific Conventions

- **TypeScript:** Strict mode in `legacy/client/`. `legacy/server/tsconfig.json` does not enable `strict` yet—do not change it without user approval.
- **Data & SQL:**
    - Share-link calls go through `utils/shortened-url-util.ts`.
    - Server SQL lives **only** in `legacy/server/src/database/db-helpers.ts`; routes call helpers, never `sql` directly.
    - Game data lives in `legacy/client/src/assets/data/*.json`.
- **i18n:** Every user-facing string—including game text—goes through `legacy/client/src/i18n/locales/en/translations.json`.
- **Styling:** `legacy/client/src/components/sheet/` uses SCSS.
- **Server Errors:** Respond with `{ error: string }` and an appropriate HTTP status code via `status-code-enum`; never leak stack traces.
- **Guardrails:** Never alter `legacy/server/` routes or DB schemas without explicit user approval.
