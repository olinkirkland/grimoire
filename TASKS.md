# Tasks

<!-- Next available ID: #78 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## P1 — Grimoire Worlds (branch `grimoire-worlds`)

Design: `design/modular-worlds.md`. Workers branch from `grimoire-worlds` (not `main`) and are reviewed into it. Thin slice: Fighter + Wizard, no Arcs/Bonds/Review step.

- [x] #57 **Legacy move + fresh client shell** (M) — move `client/` to `legacy/client/` (still builds); scaffold a new `client/` (Vite, Vue, Pinia, router, Tailwind, Prettier, Vitest), copy reusable `ui/` pieces, empty Home page; update root scripts, `AGENTS.md` paths and verify commands. _Runs first, alone._
- [x] #65 **Move the server to legacy** (S) — `server/` → `legacy/server/` with the local-Postgres compose file and `db-up` script; root scripts, `AGENTS.md` and the design doc updated. The new app has no server for now. _Alongside #58._
- [x] #58 **World schema + validator + block registry** (M) — types and validators for World, Step, Block, Talent, Sheet, Character; registry interface (config, player view, designer form, sheet view); `test-world.json` with Fighter and Wizard. _After #57._
- [x] #59 **JSON inspector overlay** (S) — `~` toggles a full-screen read-only tree of world / character / current step (expand/collapse, search, copy path); ignored in text inputs; Esc closes. _After #58._
- [x] #60 **Player renderer + creation flow** (L) — step renderer, block player views (listed in `components/blocks/player/index.ts`), `bind`/`source`/`filterBy`, talent pages, `ui/RichText.vue` for world markup, `/create` route, character store (new localStorage key). _After #59; alongside #61._
- [x] #61 **Sheet renderer** (M) — frame + regions, block sheet views (listed in `components/blocks/sheet/index.ts`), trackers, print; a sheet component with no route yet. _After #59; alongside #60._
- [x] #66 **New home page** (M) — trimmed old #49 plan (`_prompts/home-page-redesign*.png`): title + subtitle, a deck of character cards (path badge, name, heritage • path, wises, trait chips, Open Sheet), a dashed New Character card, pager and arrows on desktop, stacked on mobile; no portraits, world dropdown, Worlds or World Builder buttons yet. Phase 1 (alongside #60): presentational `ui/` cards and deck, props only. Phase 2 (after #60 merges): wire into `TheHomePage.vue` with a saved-characters list in the character store (New / Open / Delete). _Alongside #60, then after it._
- [x] #62 **Save / export / share** (M) — JSON export/import (local saving of the character list comes with #66), character snapshot; a share link carries the character in the URL itself. No shortener or server in the new app for now. Also adds the `/sheet` page and route, the Finish → sheet link, and switches the sheet's talent text to `RichText`. The home card's Open goes to the sheet, and its label goes back to "Open Sheet". _After #60 and #61._
- [x] #67 **Complete the test world from legacy data** (M) — content only, in `client/src/worlds/test-world.json` (plus world tests). Port the full tables the legacy app already ships (`legacy/client/src/assets/data/`: heritages, backgrounds, weapon-origin, spellcraft, talents and the look tables) in place of the trimmed ones: folk, land and mood; all 17 backgrounds; weapon origins; spell style, essence and form. Use the real Fighter and Wizard talent text and page numbers. Replace or flag invented content: background tags (Crafter, Hunter, Mariner), sheet region names, Spark/Story tracker sizes, the "core talent" sentence. Fix the weapon-origin text that says "roll twice" while its crucible has one table. Report what still has no legacy source. _Finish the slice; alongside #68._
- [x] #68 **Path switch clears stale talent answers** (S) — when the path (and so the core talent) changes, or a talent is unpicked, drop the saved answers of talents the character no longer has (e.g. Spellcraft theorems on a Fighter), in the character store / `utils/character-fields.ts`, with tests. Keep the existing rule that edited payload fields aren't cleared silently. _Finish the slice; alongside #67._
- [x] #70 **Remove the sheet for now** (M) — decided 2026-12-17: the sheet comes back later, from scratch. Delete the sheet renderer (`components/sheet/`), the sheet block views (`components/blocks/sheet/`), `utils/sheet-lookup.ts` and their tests, and the world's `sheet` section from the schema, cross-refs, world index, test world and snapshot. The `/sheet/:characterId` and `/sheet/shared` page keeps Home, Edit, Export, Copy share link and "Save to my characters", drops Print, and shows a short "Character sheet coming later" message. Design doc: mark the sheet parts as removed for now. _Before #69._
- [x] #69 **Talent rules + creation fixes** (L) — decided 2026-12-17: a world picks how its talent list works: (1) path only: only your path's talents; (2) open: anyone takes any talent, only the core talent is path-unique; (3) open with requirements: talents can require other talents or tags (e.g. spell boosters need a spellcaster) and can be excluded by them (Arcane Training's "[Prohibited: Wizard]"). Unmet talents show disabled with the reason. Optional talent fields (tags, requires, excludes) in the world schema (approved). The test world uses mode 3. Also: Mastered Theorem offers Arcane Training's theorems too; drop the background folk tags and the Heritage folk choice (`filterBy` stays in the engine). _Alongside #71 and #72._
- [x] #71 **Resume + cleanup** (M) — reopening a saved character resumes at the page you left (without changing the character format); remove unused `ui/ButtonBar.vue` and `ui/PickList.vue`; crucible tables keyed by position; cap the decoded share-link size. _Alongside #69 and #72._
- [x] #72 **Bold font investigation** (S) — report only, no fix: why bold text looks larger than regular text at some zoom levels. _Alongside #69 and #71._
- [x] #73 **Self-host fonts, fix bold size** (M) — measured 2026-12-17: Google's Arvo Bold renders taller than regular at small sizes (16px: caps 13px vs 11px; equal at 32px+), and the bold file loads lazily so bold text first shows in a fallback font. Serve Arvo, Oleo Script Swash Caps from the app (`@fontsource` packages, approved), preload regular and bold, drop the unused Alegreya SC and the Google `@import`s; prefer unhinted files if they close the size gap. Hub measures in the browser at review; if the gap remains, fall back to dropping Arvo Bold for emphasis.
- [x] Design system (Repo Hub with the user) — approved 2026-12-17: `design/design-system/design-system.html` + `.md`.
- [x] #74 **Restyle: foundations + step row** (M) — apply the design system's tokens and typography; patterned background (from legacy's images); Button, InputGroup, Card, Badge, Notice; ReferenceCard with the automatic "Guide" ribbon (no book icon, no page numbers); new `ui/TalentIcon.vue` (SVG outline diamond / diamond with filled inset); the create page's step row as a top horizontal row of chapter tabs (talent and core-talent pages as their own tabs, scrolling sideways on mobile) and the footer (home, settings, primary "next step" button). Leaves ToggleCard, path cards and crucibles as they are (restyles to come).
- [x] #75 **Restyle: Personality & Look + talents** (M, after #74) — Personality and Look laid out as in legacy (one card per question, inset option grid, features as numbered input groups above crucible cards); talents list as in the design system (chosen talents on top, zebra list, SVG icons from #74, locked rows dimmed with the lock to the left of a disabled "+ Add", "Show unavailable talents" beside the list).
- [~] #76 **New typography: logo, monograms, titles** (M) — approved 2026-12-17 (design system round 5): add tokens `--logo` (Grenze Gotisch), `--title` (Piazzolla), `--secondary-light` #e6ddd0, `--secondary` #5e4b2e, `--secondary-alt` #7d643f, `--ink` #3a3228; self-host via `@fontsource/grenze-gotisch` (900, latin) and `@fontsource/piazzolla` (700, latin) (dependencies approved); logo and home monograms in Grenze Gotisch 900 uppercase, 0.06em, ink, olive shadow; h2 in Piazzolla 700 with the bronze gradient and drop shadow (1.55rem in a 16px root = 2.5rem here); retire Oleo Script (`@fontsource/oleo-script-swash-caps` removed). Hub measures bold/regular sizes in the browser as for #73. _(in progress: feat/76-new-typography)_
- [ ] #77 **Home page update** (M, after #76) — character cards have no buttons: the whole card is a button that opens the character at its last step; the h5 moves below the h2 and the path line goes; no New Character card: with no characters a big centred "New Character" button, with characters a normal button at the bottom next to Import; Import becomes "Load Character" with an open-folder icon.
- [ ] Manual tests with the user (one question at a time, multiple choice), then the World Designer.
- [ ] #63 **Designer shell** (L) — three panes, Edit/Test, step rail (add/reorder/rename/remove), save/export world. _After the restyle and manual tests._
- [ ] #64 **Designer block forms** (L) — designer form per block type, block palette, Paths & Talents editing. _After #63._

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

## P2 — Tooling & server

- [x] #33 **Local Postgres via Docker Compose** (S) — new root `docker-compose.yml`, root `package.json` scripts, `server/.env.example`, `AGENTS.md` Commands.
  - Compose file with a Postgres service and a named volume; root `npm run dev` runs `docker compose up -d` first when Docker is available (skips with a clear message when it isn't), then starts client and server. `server/.env.example` gets the matching local `DATABASE_URL`. The table already creates itself on server start.
  - Done: fresh clone + `npm install` + copy `.env.example` → `npm run dev` gives a working short link end to end; AGENTS.md documents it.
- [x] #34 **Community Edition PDF split (analysis prep)** (S) — writes only to the untracked `references/paths/` in the main checkout; nothing committed.
  - Scratch Python script (pypdf installed outside the repo) finds each path's pages in `references/Character Sheets.pdf` and writes `references/paths/{path-name}/{path-name}_sheet.pdf` (lower-case, hyphen-separated). From `references/Grimwild Community Edition (Pages).pdf` (Paths & Talents start on p.53; Artificer 55–56, Bard 57–58, …) writes `references/paths/{path-name}/{path-name}_rules.pdf`.
  - Done: a table of path → sheet pages → rules pages for the user to check. The CE implementation itself stays in IDEAS.md.
