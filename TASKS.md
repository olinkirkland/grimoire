# Tasks

<!-- Next available ID: #11 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## P1 — Bugs & foundations

- [~] #1 **Fix share-link server** _(in progress: `feat/share-link-server`)_ (M) — `server/src/**`, `client/src/utils/shortened-url-util.ts`, `client/.env.example`, `server/.env.example`
  - Generate a semantic ID on insert (`utils/semantic-id-util.ts`); `await` all DB helpers in routes.
  - `CREATE TABLE IF NOT EXISTS` only — no `DROP` on boot. Stop logging `DATABASE_URL`.
  - Validate `POST /` body (`{ body: string }`, non-empty, size limit); errors as `{ error }` JSON with proper status codes.
  - `POST /` returns `201 { semanticId }`; `GET /:semanticId` returns `{ data }` or `404 { error }`.
  - Client API host from a Vite env var (`VITE_SHORTENER_URL`), not hardcoded.
  - Enable `strict` in `server/tsconfig.json` and fix resulting errors.
  - Done: the Review step's short-link button produces a URL that opens the character.
- [~] #2 **Cap Markov name generator attempts** _(in progress: `feat/client-fixes-vitest`)_ (S) — `client/src/utils/adventurer-util.ts`, `client/src/components/ui/NamePicker.vue`
  - Bound total attempts; return the best name found or `null`; NamePicker handles `null` with a user-facing message.
  - Done: name tables with 1–2 entries never hang the tab.
- [~] #3 **Add Vitest to client** _(in progress: `feat/client-fixes-vitest`)_ (S) — `client/package.json`, `client/package-lock.json`, `client/vite.config.ts` (or `vitest.config.ts`), `client/src/**/*.test.ts`, `client/test/fixtures/**`, `AGENTS.md` (Commands)
  - `npm test` script; fixtures of real current saved characters.
  - First tests: encode/decode round-trip and name generator termination.
  - Update AGENTS.md Single test + Verify commands.
- [ ] #4 **Versioned saved-character schema** (M) — `client/src/adventurer.ts`, `client/src/store/adventurers-store.ts`, `client/src/components/pages/TheImportPage.vue`, `client/src/utils/adventurer-util.ts`, new `client/src/schema/**`, tests. _Depends on #3._
  - Add `schemaVersion`; `validate()` + `migrate()` run on localStorage load and on import.
  - Migration fills missing defaults, including per-talent `talentsData` (fixes fragile reads such as Mastered Theorem).
  - Invalid imports show the import-error modal; existing saves load unchanged.
  - Replace the `Adventurer` class with a type + `createAdventurer()` factory; move `saveToFile` into a util.
  - Done: fixture saves from #3 migrate and validate in tests.

## P2 — Quality & architecture

- [~] #5 **`encodeURI` encodes its copy** _(in progress: `feat/client-fixes-vitest`)_ (S) — `client/src/utils/adventurer-util.ts`
  - Stringify the copy with the fresh id, not the original.
- [ ] #6 **Analytics consent prompt** (M) — `client/src/router/index.ts`, `client/src/tracker.ts`, `client/src/components/modals/templates/AppSettingsModal.vue`, new consent component, `client/src/i18n/locales/en/translations.json`
  - Tracking defaults to off; first-visit prompt with Allow/Decline stored in localStorage; Settings toggle still works.
  - Done: Mixpanel is never initialized before consent.
- [ ] #7 **Talent registry + typed `talentsData`** (M) — `client/src/step.ts`, `client/src/utils/adventurer-util.ts` (`getTalentTemplate`), new `client/src/talents/**`, `client/src/adventurer.ts` types. _Depends on #4._
  - One registry entry per talent: id, path, step component, default data, (later) sheet summary and tracker spec.
  - `talentsData` typed as a map keyed by talent id; step map and templates derived from the registry.
- [ ] #8 **Port sheet-painter talent switch into the registry** (M) — `client/src/sheet-painter.ts`, `client/src/talents/**`, tests. _Depends on #7._
  - Each talent provides `summarize(adventurer)` for the notes section; painter iterates the registry.
  - Done: PNG output unchanged for all fixtures (snapshot of notes text per fixture).
- [ ] #9 **Remove dead talent code** (S) — files touched by #7/#8. _Depends on #8._
  - Delete now-unused enums, switches and imports.

## P3 — Features

- [ ] #10 **Dynamic sheet prototype (Wizard)** (M) — new `client/src/components/sheet/**`, a dev-only route in `client/src/router/index.ts`. _Depends on #8. Blocked on user checking Grimwild + font licensing._
  - Render the Wizard sheet as Vue/HTML blocks with roughjs SVG marks and a landscape print stylesheet, driven by the registry.
  - Lives beside the existing PNG export; no user-facing change.
  - Done: user reviews the prototype side by side with the PNG sheet.
