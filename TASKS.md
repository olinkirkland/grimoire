# Tasks

<!-- Next available ID: #22 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## P1 — Bugs & foundations

- [x] #1 **Fix share-link server** (M) — `server/src/**`, `client/src/utils/shortened-url-util.ts`, `client/.env.example`, `server/.env.example`
  - Generate a semantic ID on insert (`utils/semantic-id-util.ts`); `await` all DB helpers in routes.
  - `CREATE TABLE IF NOT EXISTS` only — no `DROP` on boot. Stop logging `DATABASE_URL`.
  - Validate `POST /` body (`{ body: string }`, non-empty, size limit); errors as `{ error }` JSON with proper status codes.
  - `POST /` returns `201 { semanticId }`; `GET /:semanticId` returns `{ data }` or `404 { error }`.
  - Client API host from a Vite env var (`VITE_SHORTENER_URL`), not hardcoded.
  - Enable `strict` in `server/tsconfig.json` and fix resulting errors.
  - Done: the Review step's short-link button produces a URL that opens the character.
- [x] #2 **Cap Markov name generator attempts** (S) — `client/src/utils/adventurer-util.ts`, `client/src/components/ui/NamePicker.vue`
  - Bound total attempts; return the best name found or `null`; NamePicker handles `null` with a user-facing message.
  - Done: name tables with 1–2 entries never hang the tab.
- [x] #3 **Add Vitest to client** (S) — `client/package.json`, `client/package-lock.json`, `client/vite.config.ts` (or `vitest.config.ts`), `client/src/**/*.test.ts`, `client/test/fixtures/**`, `AGENTS.md` (Commands)
  - `npm test` script; fixtures of real current saved characters.
  - First tests: encode/decode round-trip and name generator termination.
  - Update AGENTS.md Single test + Verify commands.
- [x] #4 **Versioned saved-character schema** (M) — `client/src/adventurer.ts`, `client/src/store/adventurers-store.ts`, `client/src/components/pages/TheImportPage.vue`, `client/src/utils/adventurer-util.ts`, new `client/src/schema/**`, tests. _Depends on #3._
  - Add `schemaVersion`; `validate()` + `migrate()` run on localStorage load and on import.
  - Migration fills missing defaults, including per-talent `talentsData` (fixes fragile reads such as Mastered Theorem).
  - Invalid imports show the import-error modal; existing saves load unchanged.
  - Replace the `Adventurer` class with a type + `createAdventurer()` factory; move `saveToFile` into a util.
  - Done: fixture saves from #3 migrate and validate in tests.
- [x] #12 **Repo-wide Prettier pass** (S) — `client/src/**`, `server/src/**` (formatting only). _Run alone, before #4 and #11 branch off._
  - `prettier --write` on `client/src` and `server/src` with the root `.prettierrc`; no logic changes.
  - Done: `npx prettier --check src` passes in both packages; `npm test` and both builds still pass.
- [x] #11 **Short-link client flow** (M) — `client/src/components/steps/regular/ReviewStep.vue`, `client/src/router/index.ts`, new `client/src/components/pages/TheShortLinkPage.vue`, `client/src/components/pages/TheImportPage.vue`, `client/src/utils/shortened-url-util.ts`, new `client/src/utils/import-util.ts`, `client/src/i18n/locales/en/translations.json`, `server/src/index.ts` (cors order only), tests. _Depends on #12 and #4 (shares `TheImportPage.vue`); never parallel with #4._
  - Review step sends only the encoded character (base64), not the full URL; server unchanged.
  - Button shows a loading state, then the short URL with a copy-to-clipboard button; failures show `InfoModal`.
  - New `/s/:id` route: loading state, fetches `GET /:id`, then runs the same import as `/i/:data` (extract a shared import function); unknown/invalid IDs show the import-error modal.
  - Move `cors()` before `express.json()` so parser errors carry CORS headers.
  - All strings via i18n.
  - Done: a short link created on the Review step opens and imports the character in a fresh browser.
- [x] #13 **Core talent in `talents` crashes the Talents step** (S) — `client/src/schema/migrate.ts`, `client/src/components/steps/regular/TalentsStep.vue`, `client/test/fixtures/wizard.json`, schema tests.
  - `migrate()` drops core talents (any path's) from `talents` on load and import; their `talentsData` stays.
  - `TalentsStep` skips ids it can't find in the talent data instead of throwing.
  - Remove `spellcraft` from the wizard fixture's `talents`; add a test for the stripped case.
  - Done: a save listing its core talent in `talents` opens the Talents step without errors.

- [x] #15 **Schema v2: fix talent data keys + string theorems** (M) — `client/src/schema/**`, `client/src/adventurer.ts` (`CURRENT_SCHEMA_VERSION` only), `client/src/talents/core-talents.ts`, `client/src/talents/path-talents.ts`, `client/src/talents/data-types.ts`, `client/src/talents/core-summaries.ts`, `client/src/talents/path-summaries.ts`, `client/src/talents/__snapshots__/**`, `client/test/fixtures/**`, related tests. _User approved the saved-format change._
  - v1 → v2 migration: Pact `patron.followerSize` → `followers` (keep a chosen value); `spellCrucibles.focus` → `form` for Spellcraft, Arcane Training and Alchemist; theorem strings → `{ name, magicSchool: '' }`.
  - Defaults and sheet notes use the new keys, so the Pact's Following choice reaches the sheet.
  - Done: a v1 save with `followers: 'many'` exports "followers? many"; old saves keep every choice; the wizard fixture's theorem renders by name.

## P2 — Quality & architecture

- [x] #5 **`encodeURI` encodes its copy** (S) — `client/src/utils/adventurer-util.ts`
  - Stringify the copy with the fresh id, not the original.
- [x] #6 **Analytics consent prompt** (M) — `client/src/router/index.ts`, `client/src/tracker.ts`, `client/src/components/modals/templates/AppSettingsModal.vue`, new consent component, `client/src/i18n/locales/en/translations.json`
  - Tracking defaults to off; first-visit prompt with Allow/Decline stored in localStorage; Settings toggle still works.
  - Done: Mixpanel is never initialized before consent.
- [x] #7 **Talent registry + typed `talentsData`** (L) — `client/src/step.ts`, `client/src/utils/adventurer-util.ts` (`getTalentTemplate`), new `client/src/talents/**`, `client/src/adventurer.ts` types, `client/src/schema/migrate.ts`, `client/src/components/modals/templates/TalentModal.vue`, step components in `components/steps/talents/`, `components/steps/core-talents/`, plus `TalentsStep.vue`, `PathStep.vue`, `StatsStep.vue` (type fixes only), tests. _Depends on #4. Resized M → L: typing `talentsData` reaches ~228 uses in ~35 step components._
  - One registry entry per talent: id, path, step component, default data, (later) sheet summary and tracker spec.
  - `talentsData` typed as a map keyed by talent id; step map and templates derived from the registry.
  - Saved-character shape unchanged (existing schema tests must still pass); `sheet-painter.ts` stays out of scope (#8).
- [x] #8 **Port sheet-painter talent switch into the registry** (M) — `client/src/sheet-painter.ts`, `client/src/talents/**`, tests. _Depends on #7._
  - Each talent provides `summarize(adventurer)` for the notes section; painter iterates the registry.
  - Done: PNG output unchanged for all fixtures (snapshot of notes text per fixture).
- [x] #9 **Remove dead talent code** (S) — files touched by #7/#8. _Depends on #8._
  - Delete now-unused enums, switches and imports.
- [x] #14 **Import page shows debug text** (S) — `client/src/components/pages/TheImportPage.vue`, `client/src/components/pages/TheShortLinkPage.vue` (only if extracting shared markup), new `client/src/components/ui/` loading component if extracted, `client/src/i18n/locales/en/translations.json`.
  - Remove the hardcoded `IMPORT PAGE` heading and the raw encoded data.
  - Show the same localized loading state as `/s/:id` (reuse or extract it into `ui/`).
  - Done: opening an `/i/` link never shows raw data on screen.

- [x] #16 **Short sheet wording for talents** (M) — `client/src/i18n/locales/en/translations.json` (new `Talents.<id>.sheet` keys), `client/src/components/sheet/TalentEntry.vue`, `client/src/components/sheet/CharacterSheet.test.ts`.
  - Transcribe each talent's condensed wording from the official sheet PNGs in `client/public/assets/sheets/` (user confirmed copying the official sheet under CC-BY).
  - `TalentEntry` prints the short wording at a readable size; talents with no sheet wording fall back to the full rules text.
  - Done: the Wizard sheet fits one page with talent text noticeably larger than ~6.75pt.
- [x] #17 **Dynamic sheet for all 15 paths** (L) — `client/src/components/sheet/**`, `client/src/talents/types.ts` + registry entries (`tracker` field), remove `client/src/components/sheet/trackers.ts`, tests. _Depends on #16 (shares sheet files)._
  - Path panels and trackers for every path, driven by the registry; trackers move from `trackers.ts` into each talent's `tracker` field.
  - Page-overflow rules: long characters flow onto a second landscape page cleanly, nothing cut off.
  - Done: `/dev/sheet/<id>` renders a fixture for each of the 15 paths; user compares with the PNG sheets.
- [x] #18 **Print/PDF export from the dynamic sheet** (M) — `client/src/components/steps/regular/ReviewStep.vue`, new user-facing sheet route/page, `client/src/router/index.ts`, `client/src/i18n/locales/en/translations.json`. _Depends on #17._
  - Review step opens the dynamic sheet and offers Print / Save as PDF via the browser print dialog (no new dependency). User chose PDF/print only: PNG export goes away.
  - Done: printing gives a clean landscape PDF for any path.
- [x] #19 **Remove the PNG sheet painter** (S) — `client/src/sheet-painter.ts`, `client/public/assets/sheets/*.png`, `client/src/assets/data/sheet-data.json`, `DevSheetPage.vue`'s PNG comparison, related tests and the `any` it carries. _Depends on #18 and the user approving the switch._
  - Done: no code references the painter, templates or `sheet-data.json`; build and tests pass.

- [x] #20 **Root `npm run dev` starts client and server** (S) — new root `package.json` + `package-lock.json`, root `.gitignore` (`node_modules/`), `AGENTS.md` (Commands). _User approved `concurrently` as the root's only devDependency._
  - `npm run dev` at the root runs both package dev scripts with prefixed output; Ctrl+C stops both. If the server exits (e.g. no `server/.env`), the client keeps running and the failure is clearly printed.
  - `npm run install:all` installs root, client and server.
  - Done: one command from the root serves http://localhost:5173 and the API on port 3000.
- [~] #21 **Root `npm install` installs client and server** (S) _(in progress: `feat/root-install`)_ — root `package.json` (`postinstall` runs `npm --prefix client install` and `npm --prefix server install`; drop or simplify `install:all`), `AGENTS.md` Commands. _User request._
  - Done: a fresh clone + `npm install` at the root leaves `node_modules` in root, `client/` and `server/`; `npm run dev` then works.

## P3 — Features

- [x] #10 **Dynamic sheet prototype (Wizard)** (M) — new `client/src/components/sheet/**`, a dev-only route in `client/src/router/index.ts`. _Depends on #8. User confirmed: mirror the official v1.4 layout; use the app fonts (Arvo + Oleo Script Swash Caps)._
  - Render the Wizard sheet as Vue/HTML blocks with roughjs SVG marks and a landscape print stylesheet, driven by the registry.
  - Lives beside the existing PNG export; no user-facing change.
  - Done: user reviews the prototype side by side with the PNG sheet.
