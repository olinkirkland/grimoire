# Manual Review

Things for the user to check by hand: guesses workers made, open questions, and possible future fixes. The Repo Hub adds to this file after each review. When an item is settled, delete it (or move it to `IDEAS.md`/`TASKS.md` if it becomes work).

## Guesses to check against the CE

### Summoner (#44)

- [ ] Vassal has 4 aspect slots: 2 at start, plus one each at Level 3 and Level 6. Empty slots are left off the sheet.
- [ ] Monster Menagerie's "3 different creatures" counts the core vassal, so the step asks for 2 more creatures (form + free-text aspects).
- [ ] The crucible is three tables of 12 in the rules' column order. A random form reads like "gangly frog-like creature that leaps"; the movement table shows "-ing" forms.
- [ ] Mark, Harm and Use trackers are square boxes with the label beside them (as on the Swashbuckler).
- [ ] The sheet uses the sheet's Growth wording ("it gains +1 aspect"); the step uses the rules' wording ("you gain").
- [ ] The step shows the rules' italic tips for Fierce Protector and Shared Soul and the "Fallout" box as its own card; the sheet leaves them out.
- [ ] Binding Word's _contracts_ wise is not added to the character's wises; it only appears in the talent text.
- [ ] Portal Network got its own step to choose how you travel (shadows, trees, doorways, dreams, or custom).

### Earlier paths

- [ ] Tracker box counts the #38 (Fighter, Monk, Paladin, Ranger) and #41 (Psion) workers had to guess.
- [ ] Psion instability counts.
- [ ] Fighter (#38) weapon-origin table has only 18 entries but is called a d66.
- [ ] Ranger: Quarry takes 2 traps, but the CE says 3.
- [ ] Witch: the sheet heading says "Hidden Magic" where the CE sheet says "Words of Power".

### Community Edition core content (see `analysis/ce-core-content.md`)

- [ ] Crafter wise: the CE prints "trade contracts"; the app has "trade contacts". A CE typo, or a real change?
- [ ] Arcs: the CE lists 6 extra arcs (spread the word … take charge) in a 4th column whose heading didn't extract. Check its heading on p.27.

### Grimoire Worlds shell (#57)

- [ ] `CrucibleCard` no longer opens a modal or uses the clipboard; it emits `choose` and `copy(label)`, and its copy button is disabled with no value.
- [ ] `ReferenceCard` shows "Page N" as a native `title` tooltip (no tooltip controller) and hides it when `page` is 0.
- [ ] `InputGroup` keeps the legacy slot filter that never removes anything: it compares against the DOM `Comment`/`Text` classes, not Vue's.
- [ ] Copied `reset.scss`, `variables.scss` and `styles.scss` whole (Google Fonts imports, Font Awesome CDN link, favicons included). The `/grimoire` base path is kept.
- [ ] Locale is fixed to `en` (no localStorage read); the tagline drops the legacy affiliate link.
- [ ] AGENTS.md still says client errors go through the `InfoModal` modal controller, but the new client has no controllers yet.

### Server move to legacy (#65)

- [ ] `legacy/docker-compose.yml` has `name: grimoire` so the existing `grimoire-db-data` volume is still found. Untested: Docker wasn't running. Check with `npm run db:up` that your old local data is still there.
- [ ] `db-up.mjs` with Docker running (the `-f` compose path) is untested; only the no-Docker skip path was checked.

### World model + inspector (#58, #59)

- [ ] The test world adds a `heritage.folk` choice so the background table has something to filter by. The background tags (Crafter, Hunter, Mariner) are invented.
- [ ] Reserved names: a `bind` can't be `paths` or start with `tables.` (they would clash with `source` lookups).
- [ ] Stored value shapes: choice is an id when `pick` is 1, otherwise a list of ids; plus-minus is `{ plus, minus }`; stats is a map; talent-picker stores ids including the core talent; a tracker is a number, stored only when it has a `bind`. The crucible stores nothing itself and writes into its `target`.
- [ ] World text uses `**bold**` and `_italic_` markup. #60 needs a safe renderer for it (no `v-html`).
- [ ] Sheet region names are invented, and the Spark and Story trackers (2 boxes each) are guesses.
- [ ] `worldSnapshot` is only loosely validated until #62.
- [ ] Talents: the sentence "You start with your path's core talent" was added; the Mastered Theorem "Use" box comes from the design doc; the Spellcraft spell list caps at 7; paths have no page numbers.
- [ ] Trimmed tables: folk, land and mood 8 entries each; backgrounds 6 of 17; look tables 8 each; weapon origins 8; spell style, essence and form 8 each. Traits, desires and weapon styles are complete. The magic-school field and the Combat maneuvers text were left out.
- [ ] The `~` inspector key uses `event.code === 'Backquote'`, checked only with a synthetic event. Try it with a real keyboard in `npm run dev` (a non-US layout may differ).

### Sheet renderer (#61)

Checked only through component tests; never opened in a browser or print preview (it has no route until #62).

- [ ] Layout is invented: a fixed A4 page in two columns (Identity, Stats, Conditions, Background on the left; a tall Path panel on the right; Experience and Notes along the bottom). No Letter size.
- [ ] Region headings, "Growth", "Page N" and the footer "Grimwild character sheet" come from i18n, though they are arguably game text that belongs in the world.
- [ ] A block with no `label` prints its step's label, then its bind. A plus-minus with no `plusLabel`/`minusLabel` prints "<label> +" and "<label> −".
- [ ] A text-list prints `max(count, values)` lines so empty slots stay blank. Empty regions still print as blank boxes.
- [ ] Chosen talents come from the first `talent-picker` in the steps. Each prints name, page, text, the values of its bound blocks (text and crucible skipped), growth text and trackers.
- [ ] Trackers always print empty, ignoring any stored value.

### Creation flow (#60)

- [ ] Routes: `/create` goes to the first step; `/create/step/:stepId`, `/create/talent/:talentId`, `/create/done`. A side rail (a scrolling strip on mobile), Back/Next (Finish on the last step).
- [ ] Missing picks show as a hint under each block, a count in the rail and a list with links on the Done page; they never block. Text inputs never count as missing; only choices, plus/minus, stat points and talent picks do.
- [ ] Talent scope `any` means every non-core talent; core talents can never be picked; picks fill the pick groups first-fit. The core talent swaps when the path changes.
- [ ] `filterBy` shows every option until the field it depends on has a value.
- [ ] Changing a choice clears the old payload's fields only if you haven't edited them since.
- [ ] "Your own" custom answers are offered only on pick-1 choices.
- [ ] Crucible on screen: rolled words are chips you toggle, then "Use '…'" writes the phrase (into a text field, or the first empty slot of a text list).
- [ ] The draft is saved as `grimoire-worlds.draft-character`, validated on load, and cleaned of invalid answers on each save; an invalid save is dropped with a notice on the home and create pages. "Start a new character" confirms with a second click.
- [ ] Text-block badges ("Optional", "Talent") come from i18n.
- [ ] The weapon-origin text says "roll twice", but its crucible has one table: fix the world data or the text.
- [ ] Walk the flow yourself as a Fighter and as a Wizard (`npm run dev`, then Create). The worker did, in the browser pane.

### Home page (#66)

- Card summary binds (all in `SUMMARY_BINDS`, `client/src/utils/character-summary.ts`): name `identity.name`; path `path`; heritage `heritage.name`, else the `heritage.folk` label; wises `heritage.wises` then `background.wises`, cut to 3; chips are the plus side of `personality.traits`.
- Badge reads "II • Wizard": the numeral is the path's position in `world.paths`, with no "The".
- Untitled characters show "Unnamed" (app text, in i18n).
- The button says "Open", not "Open Sheet", because it goes to `/create` until #62.
- A new character joins the list only with its first answer; an untouched one leaves no card.
- Cards are oldest first, New Character last. Delete asks inside the card ("Keep" / "Delete"), no modal.
- Emblem is a monogram; cards are 24rem wide; the last page is pulled back so it is full; no swipe paging.
- The old single draft (`grimoire-worlds.draft-character`) moves into the list once; if a list already exists, a leftover draft is discarded.

### Save / export / share (#62)

- Snapshot shape: world id, name and version; steps with only the blocks the character fills or the sheet prints; the full talents taken; the paths and table entries its answers name; the world's sheet layout. Text blocks are left out. Documented in the design doc's character section.
- A character of another world is read through its snapshot: viewable from a share link, but Import and Save refuse it, because the saved list keeps only live-world characters.
- The snapshot world is checked with zod only, not `parseWorld`'s cross-references (a partial world would fail them).
- Finish still leads to the Done page, which gets an "Open Sheet" button once the character is saved; it doesn't jump straight to the sheet.
- If the clipboard write fails, a read-only field shows the link to copy by hand.
- Export file name comes from `identity.name` (`SUMMARY_BINDS.name`), else `character.grimoire.json`.
- Errors show in the existing `Notice`; details also go to `console.warn`.
- Share links are about 2.9k characters (Wizard 2,905, Fighter 2,840); about 670 of that is the character, the rest the snapshot.

### Stale talent answers (#68)

- Held talents are each `talent-picker`'s synced value (core talent plus picks that still fit), via `syncTalentPicks`, so a path switch prunes at once.
- A world with no `talent-picker` gets no pruning.
- A bind shared with a held talent's block is kept.
- Pruning runs in `validFields`, and the store now runs `validFields` on every field write, so memory and storage agree and a re-picked talent starts empty.
- An answer picked from a dropped answer goes too (Mastered Theorem after the theorems are gone); this applies to any block with a `source` bind.
- [ ] Because every write is validated at once, an answer that turns invalid (e.g. a background after its folk filter changes) now disappears immediately instead of at save. Partial values (a half-filled list, unspent stat points) are valid and stay; check by hand that nothing you're mid-way through vanishes.

### Test world content (#67)

- Ported from legacy data: folk, land and mood 36 each; 17 backgrounds, each with its 3 wises; traits 12, desires 12; six look tables of 36 (eyes, hair and voice are new); weapon styles 5, weapon origins 18 (now rolled twice); spell style, essence and form 36 each; 8 magic schools; 16 real talents (Fighter: Weapon Mastery + 7; Wizard: Spellcraft + 7) with text, growth, trackers and pages; legacy step text and pages.
- Decided 2026-12-17: drop the background folk tags and the Heritage folk choice (in #69).
- Still invented: the "Spell" crucible label and "Magic Schools" list labels; pool sizes taken from talent text (Bulwark 2, Potions 4, Components 2, Counter 2).
- Sheet region names still come from client i18n (`Sheet.Regions`); legacy names them "Conditions & Notes", "Character Details", etc.
- Guesses: talent text is the legacy sheet text (flavor paragraphs for Control, Tactician and Alchemist dropped); tracker labels spelled out ("Components", "Counter", "Potent spells"); Mastered Theorem keeps a Use box; schools are a separate list beside the theorems; Alchemist has 2 recipe slots; Arcane Training 3 theorem slots, up to 7; background ids are the first legacy name; Spellcraft keeps "(below)", which reads oddly on the sheet.
- Story then Spark, 2 boxes each, is confirmed by legacy.

### Sheet removed for now (#70)

- Removed: `components/sheet/`, `components/blocks/sheet/` (9 views), `utils/sheet-lookup.ts`, the world `sheet` schema and section, its cross-ref check, the `Sheet` i18n group and Print. The snapshot keeps only blocks the character fills.
- Old saved characters and share links with a `sheet` key in their snapshot still load (key ignored, tested); it disappears the next time they're saved, exported or shared.
- The character page shows the name ("Unnamed character" if none) and "The character sheet is coming later." with Home, Edit, Export, Copy share link and Save to my characters.
- Share link for the sample full Wizard: 3,306 characters (618 without the snapshot); the design doc's figure is updated.
- A session started from a proposal card was cut from `main`; the worker reset its branch to `origin/grimoire-worlds` before starting. Briefs for card-started workers should say so.

### Talent rules (#69)

- Format: the talent picker has `mode` (`path-only`, `open`, `open-with-prerequisites`) and `picks` (a count), replacing the old pick groups. Talents and paths may carry `tags`; talents may carry `prerequisites`, each `{kind: path|talent|tag}` with optional `not` and `message`. No prerequisites means always available. Generated messages live in translations.json.
- Test world: Spellcraft and Arcane Training give `spellcaster`; Arcane Training is "not spellcaster" ("Not for spellcasters: you already cast spells."); Mastered Theorem, Specialty School and Component Pouch need `spellcaster`. The picker is `open-with-prerequisites`, 1 pick.
- Mastered Theorem now offers both Spellcraft's and Arcane Training's theorems (`choice.source` takes several sources). Folk choice and background folk tags are gone.
- Guesses: `open` ignores prerequisites; every rule kind can take `not`; a talent that would break one you hold can't be added (rather than dropping the held one); Component Pouch needs `spellcaster`, Countermagic and Alchemist don't; the checkbox sits above the list (no search field yet); a new `ui/LockPopover.vue` is the popover on desktop and the modal on mobile; the home card's heritage line no longer falls back to folk.
- Follow-ups: the picker still asks for picks when nothing left can be taken; tags have no display labels ("Needs spellcaster"); with several pickers, prerequisites only count the same picker's talents; stale talent picks are cleaned up only in the creation flow, not on load; the `heritage-folk` table is still used by the heritage crucible.
- Not checked in the browser (skipped at your request): the dimmed rows, lock popover and mobile modal.

### Resume + cleanup (#71)

- Reopening a saved character lands on the page it was last on, stored in its own key `grimoire-worlds.last-pages` (validated on read, pruned for unknown characters on load, removed on delete). A missing page falls back to the first step; a new character starts at step 1.
- Guess: a finished character remembers the Done page, so Edit on it reopens Done rather than the last step.
- `ButtonBar.vue` and `PickList.vue` removed; a test fails if anything mentions them again. Crucible tables keyed by position. Share links capped at 256 KB (payload and decompressed).
- Not checked in the browser (skipped at your request): resume after Edit, and after unpicking the talent whose page was remembered.

### Bold font report (#72)

- Code-only, no browser measurements. Client and legacy load fonts the same way (Google Fonts `@import`, static Arvo 400/700, 62.5% root, `* { font-size: 1.6rem }`), so no size difference is authored in CSS.
- Likely causes, unconfirmed: Arvo Bold's own wider, taller-looking glyphs; per-face pixel rounding at fractional zoom sizes (best fit for "only at some zooms"); less likely, late-loading bold files or faux bold.
- Fix options (not applied): self-host the fonts; avoid bold for emphasis or use a variable font (decide in the restyle); `font-synthesis: none` and rendering tweaks. Section 5 of `design/bold-font-report.md` lists the browser checks.
- Follow-up: the new client imports Alegreya SC but never uses it (only the legacy sheet did).

### Self-hosted fonts (#73)

- Measured by the Hub (Chromium, Windows): Google's hinted Arvo Bold drew taller than regular at small sizes (16px: H 13 vs 11). With hinting removed, both match at 12.8–28px. Bold no longer paints in a fallback font: Arvo 400/700 are preloaded.
- Arvo is served from hint-free woff2 files in `client/src/assets/fonts/` (made with fonttools from `@fontsource/arvo` 5.3.1; command in its README, OFL alongside). Oleo Script Swash Caps comes from `@fontsource/oleo-script-swash-caps`. Alegreya SC is dropped.
- Guess: subsetting with `--unicodes='*'` kept kerning and all glyphs; not checked glyph by glyph.
- Not checked: the dev-mode preload hrefs (`/grimoire/src/assets/fonts/…`) and other browsers (Firefox, macOS Safari).
- Follow-ups: only latin is served, so accented/extended characters in world text would fall back; add `*.woff2 binary` to `.gitattributes`; Font Awesome still loads from cdnjs; `legacy/` still uses Google Fonts.

### Restyle foundations (#74)

- Checked by the Hub in the browser (built app, desktop and 375px mobile): floral background, Guide ribbons, chapter-tab step row with "Path of the Wizard" and a core-talent tab (◈ Spellcraft icon), footer with home + next-step button, no console errors.
- Guesses: text blocks marked advice/optional/example/growth show that word in the ribbon instead of "Guide"; step pages no longer show a title (the tab names the step), talent pages do; the Back button is gone (tabs replace it); `Create.back` and `Create.talent-page` i18n keys removed.
- Follow-ups: on mobile the step row doesn't scroll the active tab into view (on Path it still shows Heritage first); the XL home call-to-action has no place yet (the create action sits in a deck card); `licensing/` badge images were copied but nothing uses them (~140 KB); `TalentCard.vue` still shows a page number and the talent list doesn't use TalentIcon yet (#75); there's no settings action, so the footer has no settings button.

- Scroll fix (d3cf254): on a 375px screen the current tab is centred on load. After a step change the target position is right, but the smooth scroll couldn't be seen animating in the hidden preview pane; check it on a real phone.

### To do by hand after #65 merges

- [ ] Move your untracked `server/.env` to `legacy/server/.env`, then delete the leftover `server/` folder (`node_modules`, `dist`).
- [ ] Before `grimoire-worlds` is ever merged into `main`: change the production shortener's host to build from `legacy/server/`.

## Not yet checked in the app

- [ ] Summoner: the Monster Menagerie and Portal Network steps were never opened in the browser (they pass type check, build and tests).
- [ ] Reported bug, not confirmed: steps start blank until you scroll back to the top.

## Possible future fixes

- A list block pairing each theorem with its school would replace the separate lists (#67).
- Talents have no field for flavor text (#67).
- Share links could shrink by trimming talent text and step labels from the snapshot (#62).
- When a world changes, the snapshot could rescue saved characters that fail the live world instead of dropping them (#62).
- The sheet's Edit button shows only on saved sheets, not shared ones (#62).
- `SheetText` now only wraps `RichText` and could be inlined (#62).
- Decoding a share link has no size cap on the decompressed JSON (#62).
- Several worlds: characters from another world fail the check against the current world and are deleted on load; skip them by `worldId` instead (#66).
- The character schema has no timestamps, so the home deck can't sort by "last edited" (#66).
- A world could name its own card summary fields instead of the guesses in `SUMMARY_BINDS` (#66).
- Opening a saved character starts at the first creation step, not where the player left off (#66).
- [ ] Stale `familiar`/`herbalism` entries in saves that are already v3 are kept. Only local data is affected (gh-pages was last deployed Nov 2025, before schema v3).
- [ ] `npx prettier --check src test` flags `client/test/fixtures/bard.json` and `fresh.json` (the required `src` check passes).
- [ ] One old worktree is left, `.claude/worktrees/ce-paths-1-5d5bbb` (branch `feat/ce-paths-1`, merged into `main`). It holds only an untracked `.claude/launch.json`, so it wasn't removed.
- [ ] Legacy `TheSheetPage.test.ts` is flaky under load: the `print` spy call count varies. This predates #57.
- [ ] `legacy/client/scripts/deploy-staging.mjs` runs `git subtree split --prefix=dist`, but subtree paths are relative to the repo root, so staging deploys were probably already broken before #57.
- [ ] `--on-surface` is used in `styles.scss` but never defined, in both clients.
- [ ] esbuild's postinstall script is blocked by npm's install-scripts warning in both clients. Builds still work.
- [ ] `AGENTS.md` already fails `prettier --check`.
- [ ] Adding a block type needs a module plus two lines in `client/src/blocks/registry.ts` (a test keeps them in sync).
- [ ] The world validator doesn't check step order (e.g. a `filterBy` pointing at a later step).
- [ ] Character payload checks don't know options that come from a `bind` source.
- [ ] No minimum-pick or all-points-spent checks yet; they belong in the #60 player flow.
- [ ] The #58/#59 worker wrote hand-over notes to `58-59-world-model.md` in a "shared notes folder" outside the repo; location unconfirmed.
- [ ] After a path switch, answers from talents you no longer have stay saved (e.g. Spellcraft theorems on a Fighter). They pass the schema.
- [ ] `worldSnapshot` is never filled in yet (#62).
- [ ] The copied `PickList` still uses `v-html`.
- [ ] Selected text on `ToggleCard` is low-contrast.
- [ ] The invalid-save notice could live in `App.vue` to show on every page. A failed clipboard copy gives no message.

### Restyle: Personality & Look + talents (#75)

Hub browser check (built app, desktop and 375px, Wizard): talents list has chosen talents on top (core first), zebra rows, SVG icons, locked Arcane Training dimmed with the lock left of a disabled "+ Add", lock popover not clipped; Personality & Look questions in cards with inset option grids, Features #1–#3 above the crucibles; no horizontal overflow, no console errors.

Worker guesses:
- No modal exists, so the info button opens a talent's rules and growth inline.
- Trackers always show on chosen talents; on list rows only when info is open.
- Every text field and text list on every step gets a card (Heritage and Background too).
- The existing three-way trait click (picked → "not this one" → unpicked) is kept; the test world asks for one "not" trait/desire. (The Hub's earlier "two states" note was wrong: the new app already had the third state.)
- One zebra list with own path first; the "{path} talents" / "Talents of other paths" headings are gone.

Follow-ups:
- Trait and desire options still show in Title Case ("Brave"); the design system says lowercase. A test-world content fix.
- The design puts each question's instructions inside its card and traits beside desires; both need block grouping in the world format.
- The talent search field from the design isn't built.
- The crucible "Use" button still points down, though Features now sit above it (crucible restyle).
- On Heritage, the crucible still sits above the name field.
- The "N picks left" note sits outside the cards, between them.

### New typography (#76)

- **Browser check (built app):** Grenze Gotisch 900 logo is ink (#3a3228) at 64px after fix 6eb427c (a scoped h1 rule in TheHomePage.vue had made it olive). Piazzolla 700 h2 with the bronze gradient, ink monograms with the shadow, no console errors. Not checked: dev-mode preload path for Grenze, other browsers.
- **Guesses:** every h2 is styled globally (fit-content width, gradient text); TableCard titles take the full title style and are centred with `mx-auto`.
- **Follow-ups:**
  - monogram box / olive emblem fill is left to #77;
  - consider `text-align: center` on multi-line character names;
  - decide whether TableCard titles should keep the full title style;
  - npm warned about install scripts of existing packages (not new).

### Home page update (#77)

- **Browser check (built app, desktop and 375px):** empty home shows the big centred New Character button; with a character, New Character and Load Character (folder icon) sit under the card. Clicking anywhere on the card resumed at Personality (the last step). The card's open button fills the card, has a 2px focus ring, and contains no other button; the trash button opens the Keep/Delete confirm and hides the open button meanwhile. No overflow at 375px, no console errors. Not checked: paging with many cards, Load Character with a real file.
- **Guesses:** "the path line" = the heritage • path subtitle, so heritage no longer shows on the card; New Character is primary in both states (extra-large only when empty); Load Character stays on the empty home; a loaded file still opens its sheet, not the editor; card button labelled "Open {name}"; the monogram circle is on the shared `.monogram` style.
- **Follow-ups:**
  - on an empty desktop home, Load Character sits at the bottom of the page, far from the big button;
  - card text can't be selected (the open button covers it);
  - an unnamed character with no path shows only a monogram and "Unnamed", so the card is mostly empty;
  - test-world step ids are hardcoded in the home page tests.
