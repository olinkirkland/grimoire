# Tasks

<!-- Next available ID: #57 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## P2 — Features & polish

- [x] #26 **Small UI fixes: version, consent buttons, one Share button** (S) — `client/package.json` (+ lockfile version field), `client/src/components/TheConsentBanner.vue`, `client/src/components/steps/regular/ReviewStep.vue`, `client/src/i18n/locales/en/translations.json`.
  - Client version → 2.0.0 (server stays 1.0.0).
  - Consent banner: two standalone buttons (Allow primary, Decline) instead of a `ButtonBar`.
  - Review step: "Share as URL" and "Create Short Link" become one Share button. It creates a short link and copies it; if the server call fails it copies the full `/i/` link instead. A short note says which kind was copied. No error modal on fallback.
  - Done: tests/build/Prettier pass; screenshots of the banner and the Review step; short-link success and fallback both checked (server down → full URL copied).
- [x] #27 **Printable sheet in a new tab, no UI** (S) — `client/src/components/pages/TheSheetPage.vue`, `client/src/components/steps/regular/ReviewStep.vue`, translations. _Bundle with #26 (same Review step)._
  - Review step: "Open Sheet" and "Print" become one "Print sheet" button that opens the sheet page in a new tab (`target=_blank` / `window.open` with the router-resolved URL).
  - The sheet page shows only the sheet: no back button, no print button, no header, footer, consent banner or other app UI on screen or in print. The print dialog opens automatically once fonts have loaded (current `?print=1` behaviour, now always).
  - Done: new tab shows only sheet pages at full size; the print PDF is unchanged (1 page per sheet page); remove now-unused strings.
- [x] #28 **Home page rework** (M) — `client/src/components/pages/TheHomePage.vue`, App Settings and a new Attribution modal under `client/src/components/modals/templates/`, `client/src/controllers/` as needed, translations.
  - Rename "New Adventurer" → "New Character" everywhere in the UI; App Settings text "Adventurers are stored locally…" → "Data is stored locally…".
  - New Character becomes a large XL call-to-action button with no "+" icon.
  - A "Settings" button (icon + word) floats bottom right on desktop; on mobile it sits in the flow at the bottom, under the character list.
  - An "Attribution" button under Settings opens a new Attribution modal holding the current attribution block (moved, not duplicated). _Extra Community Edition attribution text: waits for the user to supply it; leave a clearly marked spot._
  - Done: screenshots at 1280 and 375; tests/build/Prettier pass.
- [x] #29 **Sheet heading font comparison** (S) — `client/src/components/sheet/DevSheetPage.vue` (dev-only), sheet font variables, font imports.
  - On the dev sheet page, render the Wizard sheet with 4 open-licence heading fonts replacing Oleo Script Swash Caps (e.g. Cinzel, Alegreya SC, IM Fell English SC, Spectral SC); body stays Arvo. Screenshot each.
  - Done: four screenshots for the user to choose from; no change to the production sheet yet. _Then the user picks one for #30._
- [x] #30 **Sheet rework: chosen talents, legibility, chosen font** (M) — `client/src/components/sheet/**`, its tests and fixtures. _After #29 (done)._
  - Print only the core talent and the talents the character has, with their trackers (not every talent in the path). Use the freed space for larger type.
  - Small caps noticeably larger; increase line height for legibility. Heading font: **Alegreya SC** (user choice from #29; it fit the Wizard stat-name row with 5px+ gaps). Load it for the sheet, replace `--sheet-heading`, and remove the Swash font from the sheet; check every path's stat-name row and title still fit. Remove the dev font picker from `DevSheetPage.vue` once the font is wired in.
  - Done: every path's fixture still fits its pages; before/after screenshots and print PDFs; tests updated.
- [x] #31 **Sheet Bubble component** (M) — `client/src/components/sheet/**`. _After #30 (same files; same worker)._
  - One `Bubble.vue` in `components/sheet/` with `shape: round | square | diamond` and `state: empty | filled | marked` (filled = solid black; marked = an X inside). Modelled on `references/ui-components/bubble.astro` and `xp-box.astro` (diamond = xp-box). Clean, not hand-drawn.
  - Replace `RoughMark` and every hand-drawn bubble/box on the sheet; delete `RoughMark` (the hand-drawn style is reserved for a later Play Mode).
  - Done: screenshots of all three shapes × three states and of every path's sheet; print PDFs still fit.
- [x] #32 **Retire the global .flex, .center and .page helpers** (M) — `client/src/assets/scss/styles.scss` and every component using `flex`, `center` or `page` classes (incl. `ui/Card.vue`). _After #28; run alone (touches many components)._
  - Replace those helper classes with Tailwind utilities (per the AGENTS.md rules), delete the helpers, and remove all important-suffix utilities (`items-center!`, `gap-0!`, …) added in #23. Move page-level gap/align/justify left in SCSS by #25 to utilities.
  - Done: no `.flex`/`.center`/`.page` helper and no `!` utility left; before/after screenshots of every page and step show only sub-pixel changes.

- [x] #35 **Badge ribbon style** (S) — `client/src/assets/scss/styles.scss` (the global `h5` badge rule), plus a new SVG asset under `client/src/assets/` if used.
  - All 23 badges (`<h5>` inside i18n instruction strings: Advice, Optional, Name Generator, Example) get a ribbon background like `references/graphics/badge.png`: a horizontal band with a V notch cut into **both** ends.
  - The shape is SVG-based (e.g. SVG `mask-image` over `background-color`), so its colour is one CSS variable (default: today's `--surface-alt`); the notches keep their shape at any label width (no stretching).
  - Text stays centred and clear of the notches; height and baseline offset next to the following text stay as now. Leave `ui/Badge.vue` (unused) and `components/sheet/` alone; no translation changes.
  - Done: before/after screenshots of the 4 badge kinds at desktop and mobile; verify passes.

## P1 — Community Edition

Decisions: the app replaces v1.4 with the Community Edition (CE) — no edition choice. Source text is in the untracked `references/paths/{path}/{path}_rules.pdf` and `_sheet.pdf` (main checkout; the user confirmed the CE text may be copied). Old saves: renamed talents keep their data under the new id, removed talents are dropped (approved saved-format change, schema v3). The CE adds "Growth" lines to core talents and uses new terms (e.g. "thread" for story). Path tasks edit `translations.json` and `talents.json`, so they run one at a time unless the Hub confirms the edits don't overlap.

- [x] #36 **Schema v3: CE talent id mapping** (M) — `client/src/schema/**`, talent ids in `client/src/talents/**`, `client/src/assets/data/talents.json`, translation keys and step components/routes of renamed talents, tests.
  - Bump `schemaVersion` to 3; `migrate()` maps renamed ids (core: `bardsong`→`inspiration`, `hunters-mark`→`quarry`, `ingenuity`→`infusion`; path-talent renames from a table the worker builds from the PDFs) and moves their `talentsData`. Any talent id not registered for the character's path is dropped on load (with its data), so later path tasks drop removed talents just by removing them from the registry.
  - Renamed ids change everywhere in the app (registry, data, translation keys, steps, routes); wording stays v1.4 until the path tasks.
  - Done: a fixture per path with v1.4 talents loads without errors; tests cover every rename and the drop rule. Old v1/v2 saves still load.
- [x] #37 **CE text: Bard, Berserker, Cleric, Druid** (M) — talent data, translations, talent steps and sheet summaries for these paths. _After #36._
  - Core talent and all path talents match the CE wording and talent list (new talents added with any choices they need, removed ones deleted, Growth lines, page numbers). Sheet wording updated.
  - Done: each path's steps and sheet screenshot checked; tests and print still fit one page.
- [x] #38 **CE text: Fighter, Monk, Paladin, Ranger** (M) — same as #37 for these paths. _After #37._
- [x] #39 **CE text: Rogue, Sorcerer, Warlock, Wizard** (M) — same as #37 for these paths (Wizard loses Familiar to the Witch). _After #38._
- [x] #40 **CE Artificer rework** (M) — Infusion core talent and the rewritten talent list (6 of 7 change), steps, sheet. Unhide the Artificer in the path picker (`PathStep.vue`). _After #36._
- [x] #41 **CE Psion rework** (M) — Awakened Mind and the rewritten talent list (4 of 7 change), steps, sheet. Unhide the Psion in the path picker (`PathStep.vue`). _After #36._
- [x] #42 **New path: Witch** (L) — Hidden Magic core talent, 7 path talents (incl. Familiar and Herbalism, reusing the existing step code), path data, steps, sheet panel, tests. _After #39 (Familiar/Herbalism move)._
- [x] #43 **New path: Swashbuckler** (M) — Panache core talent, path talents, data, steps, sheet panel, tests. _After #36._
- [x] #44 **New path: Summoner** (L) — Vassal core talent, path talents, data, steps, sheet panel, tests. _After #36._
- [ ] #45 **CE wording pass and attribution** (S) — remaining general UI text with old terms (e.g. story → thread), `Attribution.community-edition` text (the user supplies it), any leftover v1.4 page numbers. _Last._

## P2 — Worlds

Decisions (2026-12-16): V1 = core + one preset (High Fantasy); the Builder (WYSIWYG, as in `_prompts/world-builder-wysiwyg.md`) and themes come after V1. A character stores its world id **plus a snapshot** of the world-specific text it uses (approved saved-format change, schema v4). The Home page follows the mockups in `_prompts/home-page-redesign*.png` **without portraits**. Custom talent building blocks stay in IDEAS.md. Design inputs: `_prompts/worlds-design.md`, `_prompts/world-builder-wysiwyg.md`, `_prompts/builder-theme.md`, `worlds-data/high-fantasy/`. Built-in world content keeps i18n keys; user worlds hold plain strings; one resolver handles both.

- [~] #46 **World model and Default world** (M) — new `client/src/worlds/` (WorldConfig type, validator, registry, `useWorld()`), `HeritageStep.vue`, `BackgroundStep.vue`, `PersonalityStep.vue`, `PathStep.vue`, tests. _Runs first, alone._ _(in progress)_
  - `WorldConfig` covers: id, name, description, heritage (crucible tables and/or curated heritages with subraces, description, 3 wises), backgrounds (rows with optional heritage filter), `strictSelection` (free-text fallback on/off), traits/desires, look crucibles, name tables, path allowlist + renames/flavor, label overrides, primer text. Every field optional except id/name; missing fields fall back to Default.
  - The Default world is built from today's `assets/data/*.json`. Steps read their content through `useWorld()` instead of importing JSON.
  - Done: no visible change anywhere (before/after screenshots of steps 1–5); validator rejects bad configs with clear errors; tests for validation and fallback; verify passes.
- [ ] #47 **Characters belong to a World (schema v4)** (M) — `client/src/schema/**`, `client/src/adventurer.ts`, Review step and sheet where world text shows, tests. _After #46; can run beside #48 and #52._
  - Add `worldId` and `worldSnapshot` (the world-specific names/text the character uses). `migrate()` sets old saves to Default. Imported/shared characters validate the new fields; an unknown world id falls back to the snapshot.
  - Done: v1–v3 fixtures load as Default; a character whose world was deleted still shows its world wording on Review and the sheet; tests.
- [ ] #48 **Worlds store and manager** (M) — new `client/src/store/worlds-store.ts`, `utils/storage-util.ts`, a Worlds modal under `components/modals/templates/`, translations. _After #46._
  - Worlds saved in localStorage (validated on read). Import from a JSON file, export to JSON, clone, delete (Default can't be deleted; deleting asks first). A selected world persists; New Character uses it.
  - Done: import → select → create → export round trip; bad JSON shows an InfoModal; tests.
- [ ] #49 **Home page redesign** (M) — `TheHomePage.vue`, new `ui/` card components, translations. _After #48._
  - Per the mockups, no portraits: title + subtitle; World dropdown top left; World Builder (hidden until #53), Settings, Worlds (n) top right; horizontal card deck of the selected world's characters (path badge, name, heritage • path, wises, trait chips, Open Sheet) with pager and arrows; a dashed New Character card; footer "Selected World: X (n Characters)". Mobile stacks cards.
  - Done: screenshots at 1280 and 375 with 0, 1 and 5+ characters; verify passes.
- [ ] #50 **Curated heritages, backgrounds and labels** (M) — `HeritageStep.vue`, `BackgroundStep.vue`, new `ui/` tile/pill components, `useWorld()`, translations. _After #47._
  - Heritage step: when a world has curated heritages, show tiles (name, 1-sentence description, subrace pills) that fill 3 wises; crucible mode otherwise. Background step filters rows by the chosen heritage/subrace. `strictSelection` off keeps free-text inputs. World label overrides (e.g. Heritage → Species) and a primer banner at the start of creation.
  - Done: screenshots in Default and High Fantasy; Default unchanged; tests.
- [ ] #51 **Path allowlist and reflavoring** (S) — `PathStep.vue`, `TalentsStep.vue`, `useWorld()`, snapshot fields. _After #47._
  - A world can hide paths and rename them with its own flavor text; renamed paths show on Review and the sheet via the snapshot.
  - Done: screenshots; tests.
- [ ] #52 **High Fantasy preset** (M) — new `client/src/worlds/presets/high-fantasy.json` (+ a test). _After #46; content only, can run beside #47/#48._
  - The 12 heritages × 3 subraces and descriptions from `worlds-data/high-fantasy/heritages.md`; 3 wises per heritage/subrace; a background table (professions and social roles) with heritage filters; any path renames. No copyrighted franchise names.
  - Done: preset passes the validator; a content table in the report for the user to review.
- [ ] #53 **World Builder shell** (L) — new `components/pages/TheWorldBuilderPage.vue` + `components/world-builder/` (TopBar, StepRail, LiveCanvas, PropertiesDrawer), route, draft state. _After V1 (#46–#52)._
  - Desktop ≥1024px 3-pane layout per `_prompts/world-builder-wysiwyg.md`: `Worlds / [Name]`, Edit/Test toggle, Export JSON, Save World, Exit; step rail with World Settings (name, description, `strictSelection`); live canvas renders the real step components from the draft world; edit outlines + Edit badges in Edit mode.
- [ ] #54 **Builder: Heritage and Background editing** (L) — properties drawer forms for crucibles, curated heritages, background table (add/reorder/edit/delete, heritage filters), bulk paste. _After #53._
- [ ] #55 **Builder: Personality and Look editing** (M) — name tables, traits/desires lists, look crucibles and slot labels. _After #54._
- [ ] #56 **World themes** (M) — `WorldConfig.theme` on CSS variables (from `assets/scss/variables.scss`), 5 presets per `_prompts/builder-theme.md`, Theme button + drawer editor in the Builder, theme applied when playing in a world. _After #53._

## P2 — Tooling & server

- [x] #33 **Local Postgres via Docker Compose** (S) — new root `docker-compose.yml`, root `package.json` scripts, `server/.env.example`, `AGENTS.md` Commands.
  - Compose file with a Postgres service and a named volume; root `npm run dev` runs `docker compose up -d` first when Docker is available (skips with a clear message when it isn't), then starts client and server. `server/.env.example` gets the matching local `DATABASE_URL`. The table already creates itself on server start.
  - Done: fresh clone + `npm install` + copy `.env.example` → `npm run dev` gives a working short link end to end; AGENTS.md documents it.
- [x] #34 **Community Edition PDF split (analysis prep)** (S) — writes only to the untracked `references/paths/` in the main checkout; nothing committed.
  - Scratch Python script (pypdf installed outside the repo) finds each path's pages in `references/Character Sheets.pdf` and writes `references/paths/{path-name}/{path-name}_sheet.pdf` (lower-case, hyphen-separated). From `references/Grimwild Community Edition (Pages).pdf` (Paths & Talents start on p.53; Artificer 55–56, Bard 57–58, …) writes `references/paths/{path-name}/{path-name}_rules.pdf`.
  - Done: a table of path → sheet pages → rules pages for the user to check. The CE implementation itself stays in IDEAS.md.
