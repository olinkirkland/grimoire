# Ideas

- Restyle the Character Editor: Consider how the legacy app was laid out. I want some things carried over:
    - Colors, weights, capitalization, and other typography have clear purpose behind the system in the legacy app, and I want you to create a standalone HTML document illustrating the design system of the legacy app. Then, create a .md file alongside it. Both in design/design-system. Apply that design system. Ask me clarifying questions, this should be a back-and-forth of maybe 3 or 4 rounds of edits to get the design system looking right in the HTML document. I will refer to the HTML document and you will update it, then update the .md as well to reflect the HTML file.
    - Patterned background
    - top horizontal row for navigating steps
    - Path cards should appear the same way they did in the legacy app
    - Talents and Core talents should use the diamond unicode icons I picked in legacy to identify them
    - Personality and Look should appear identical to the legacy app. I don't like the formatting differences that occurred as a result of you recreating it.
    
- Toggle card style update: the user will share a reference image; ask multiple-choice questions to clarify before designing it.
- Path card style update: path cards are big, fancy toggle cards, restyled with the toggle cards plus extras of their own.
- Crucible rework: details to be specified by the user.
- Popover / tooltip redesign: the current popover (e.g. the talent lock's `LockPopover`) needs work. Build one global popover that opens as a popover on desktop views and as a modal on mobile views, used everywhere the app shows a tooltip or popover. For later; don't implement yet.

- Bold font issue: Bold font appears larger than the rest of the font at certain zoom levels. Why is this? Don't implement a fix, but investigate.

- Worlds: being rebuilt on the `grimoire-worlds` branch (modular, data-driven); the earlier plan #46–#56 is on hold below. Not yet covered: **custom talent building blocks** (Identity, trackers such as checkboxes/diminishing pools/counters, rule-hook badges, advancement checkboxes) so users can create or clone/edit talents inside a World; more presets (Low-Fantasy Hearth, Grimdark Renaissance, Blighted Realm, Woodland Critters)

## Long-term (on hold — do not implement)

Put on hold 2026-12-16 when the app rebuild on the `grimoire-worlds` branch began (modular, data-driven worlds; the old app moves to a legacy folder). Kept for reference only; they will be re-planned against the new architecture, if at all. Design inputs stay in `_prompts/`, `worlds-data/` and `analysis/ce-core-content.md`.

- Server hosting (local DB groomed as #33; hosting deferred by the user): Discuss: I want to spin up a database with a table, do it in a straightforward way, so setup happens automatically when I'm running it locally. What's the easiest way to implement this so that I can also later deploy it somewhere for free/cheap? Alternatives to Railway?

- Community Edition: #36–#44 done; #45 and the core-content follow-ups are on hold below. Not yet covered: CE changes outside Paths & Talents (rulebook chapters before p.53, heritage/background talents pp.89–90, the shared sheet pages). - Start with analysis (what's different overall? Any structural changes that affect everything?) - Create a list of text that needs changing, and page numbers that need updating. (Not Path or Talent stuff, only ui). - Once that analysis is complete, we'll go path by path, and determine what needs to be changed. One path at a time.

### From TASKS.md P1 — Community Edition

- #45 **CE wording pass and attribution** (S) — remaining general UI text with old terms (e.g. story → thread), `Attribution.community-edition` text (the user supplies it), any leftover v1.4 page numbers. _Last._

### From TASKS.md P2 — Worlds

- #46 **World model and Default world** (M) — new `client/src/worlds/` (WorldConfig type, validator, registry, `useWorld()`), `HeritageStep.vue`, `BackgroundStep.vue`, `PersonalityStep.vue`, `PathStep.vue`, tests. _Runs first, alone._
    - `WorldConfig` covers: id, name, description, heritage (crucible tables and/or curated heritages with subraces, description, 3 wises), backgrounds (rows with optional heritage filter), `strictSelection` (free-text fallback on/off), traits/desires, look crucibles, name tables, path allowlist + renames/flavor, label overrides, primer text. Every field optional except id/name; missing fields fall back to Default.
    - The Default world is built from today's `assets/data/*.json`. Steps read their content through `useWorld()` instead of importing JSON.
    - Done: no visible change anywhere (before/after screenshots of steps 1–5); validator rejects bad configs with clear errors; tests for validation and fallback; verify passes.
- #47 **Characters belong to a World (schema v4)** (M) — `client/src/schema/**`, `client/src/adventurer.ts`, Review step and sheet where world text shows, tests. _After #46; can run beside #48 and #52._
    - Add `worldId` and `worldSnapshot` (the world-specific names/text the character uses). `migrate()` sets old saves to Default. Imported/shared characters validate the new fields; an unknown world id falls back to the snapshot.
    - Done: v1–v3 fixtures load as Default; a character whose world was deleted still shows its world wording on Review and the sheet; tests.
- #48 **Worlds store and manager** (M) — new `client/src/store/worlds-store.ts`, `utils/storage-util.ts`, a Worlds modal under `components/modals/templates/`, translations. _After #46._
    - Worlds saved in localStorage (validated on read). Import from a JSON file, export to JSON, clone, delete (Default can't be deleted; deleting asks first). A selected world persists; New Character uses it.
    - Done: import → select → create → export round trip; bad JSON shows an InfoModal; tests.
- #49 **Home page redesign** (M) — `TheHomePage.vue`, new `ui/` card components, translations. _After #48._
    - Per the mockups, no portraits: title + subtitle; World dropdown top left; World Builder (hidden until #53), Settings, Worlds (n) top right; horizontal card deck of the selected world's characters (path badge, name, heritage • path, wises, trait chips, Open Sheet) with pager and arrows; a dashed New Character card; footer "Selected World: X (n Characters)". Mobile stacks cards.
    - Done: screenshots at 1280 and 375 with 0, 1 and 5+ characters; verify passes.
- #50 **Curated heritages, backgrounds and labels** (M) — `HeritageStep.vue`, `BackgroundStep.vue`, new `ui/` tile/pill components, `useWorld()`, translations. _After #47._
    - Heritage step: when a world has curated heritages, show tiles (name, 1-sentence description, subrace pills) that fill 3 wises; crucible mode otherwise. Background step filters rows by the chosen heritage/subrace. `strictSelection` off keeps free-text inputs. World label overrides (e.g. Heritage → Species) and a primer banner at the start of creation.
    - Done: screenshots in Default and High Fantasy; Default unchanged; tests.
- #51 **Path allowlist and reflavoring** (S) — `PathStep.vue`, `TalentsStep.vue`, `useWorld()`, snapshot fields. _After #47._
    - A world can hide paths and rename them with its own flavor text; renamed paths show on Review and the sheet via the snapshot.
    - Done: screenshots; tests.
- #52 **High Fantasy preset** (M) — new `client/src/worlds/presets/high-fantasy.json` (+ a test). _After #46; content only, can run beside #47/#48._
    - The 12 heritages × 3 subraces and descriptions from `worlds-data/high-fantasy/heritages.md`; 3 wises per heritage/subrace; a background table (professions and social roles) with heritage filters; any path renames. No copyrighted franchise names.
    - Done: preset passes the validator; a content table in the report for the user to review.
- #53 **World Builder shell** (L) — new `components/pages/TheWorldBuilderPage.vue` + `components/world-builder/` (TopBar, StepRail, LiveCanvas, PropertiesDrawer), route, draft state. _After V1 (#46–#52)._
    - Desktop ≥1024px 3-pane layout per `_prompts/world-builder-wysiwyg.md`: `Worlds / [Name]`, Edit/Test toggle, Export JSON, Save World, Exit; step rail with World Settings (name, description, `strictSelection`); live canvas renders the real step components from the draft world; edit outlines + Edit badges in Edit mode.
- #54 **Builder: Heritage and Background editing** (L) — properties drawer forms for crucibles, curated heritages, background table (add/reorder/edit/delete, heritage filters), bulk paste. _After #53._
- #55 **Builder: Personality and Look editing** (M) — name tables, traits/desires lists, look crucibles and slot labels. _After #54._
- #56 **World themes** (M) — `WorldConfig.theme` on CSS variables (from `assets/scss/variables.scss`), 5 presets per `_prompts/builder-theme.md`, Theme button + drawer editor in the Builder, theme applied when playing in a world. _After #53._

### CE core content follow-ups (from `analysis/ce-core-content.md`)

- CE character-creation data: backgrounds (+Investigator, AKA/wise fixes), Giants, 6 new arcs, Expanded Wises crucible, features "2–3".
- CE look crucibles: 5 tables (new Personality, merged Body; no Age/Hair); saved-format change.
- Background talents: 11 talents, "background talent" option on the Talents step, heritage suggestions.
- Shared sheet to CE: Desperate harm ladder, mark/harm/critical text, Conditions/Spark/Thread boxes, CE logo/footer.
- Optional: Adventurer pseudo-path; session-zero page (party concepts, group-building questions, montage).
