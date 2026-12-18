# Manual Review

Things for the user to check by hand: guesses workers made, open questions, and possible future fixes. The Repo Hub adds to this file after each review. When an item is settled, delete it (or move it to `IDEAS.md`/`TASKS.md` if it becomes work).

## To do by hand

- [ ] Move your untracked `server/.env` to `legacy/server/.env`, then delete the leftover `server/` folder (`node_modules`, `dist`).
- [ ] Before `grimoire-worlds` is ever merged into `main`: change the production shortener's host to build from `legacy/server/`.
- [ ] One old worktree is left, `.claude/worktrees/ce-paths-1-5d5bbb` (branch `feat/ce-paths-1`, merged into `main`). It holds only an untracked `.claude/launch.json`, so it wasn't removed.

## Manual test findings (2026-12-17)

- Test 1 (home): h2 titles should be one solid color, no gradient. Remove the monogram from character cards: the logo font is for the logo only.
- Tests 2, 4, 5, 6, 8, 9 passed (Fighter flow, locked talents, path switch, resume, export/load/share, bold fonts).
- Test 3 (Wizard): "more or less fine"; the user will list the Wizard issues in a later pass.
- Test 7 (step row on a phone): skipped; the user checks phone layouts on their own devices.
- Test 10 (home with characters): no delete button on the cards; the card row's container must leave room so card shadows aren't cut off left and right.
- Decided: colour tokens are named `-light` / base / `-dark`: every `-alt` becomes `-dark`, and secondary's two values swap (`--secondary` #7d643f, `--secondary-dark` #5e4b2e). h2 uses `--secondary-dark`.
- Decided: delete moves to a Settings button in the editor footer that opens a modal; Delete there opens a second confirmation modal.
- All of this is task #78.

## Guesses to check (vertical slice)

### Grimoire Worlds shell (#57)

- [ ] `CrucibleCard` no longer opens a modal or uses the clipboard; it emits `choose` and `copy(label)`, and its copy button is disabled with no value.
- [ ] `InputGroup` keeps the legacy slot filter that never removes anything: it compares against the DOM `Comment`/`Text` classes, not Vue's.
- [ ] Locale is fixed to `en` (no localStorage read); the tagline drops the legacy affiliate link.
- [ ] AGENTS.md still says client errors go through the `InfoModal` modal controller, but the new client has no controllers yet.

### Server move to legacy (#65)

- [ ] `legacy/docker-compose.yml` has `name: grimoire` so the existing `grimoire-db-data` volume is still found. Untested: Docker wasn't running. Check with `npm run db:up` that your old local data is still there.
- [ ] `db-up.mjs` with Docker running (the `-f` compose path) is untested; only the no-Docker skip path was checked.

### World model + inspector (#58, #59)

- [ ] Reserved names: a `bind` can't be `paths` or start with `tables.` (they would clash with `source` lookups).
- [ ] Stored value shapes: choice is an id when `pick` is 1, otherwise a list of ids; plus-minus is `{ plus, minus }`; stats is a map; talent-picker stores ids including the core talent; a tracker is a number, stored only when it has a `bind`. The crucible stores nothing itself and writes into its `target`.
- [ ] Talents: the sentence "You start with your path's core talent" was added; the Mastered Theorem "Use" box comes from the design doc; the Spellcraft spell list caps at 7; paths have no page numbers.
- [ ] The `~` inspector key uses `event.code === 'Backquote'`, checked only with a synthetic event. Try it with a real keyboard in `npm run dev` (a non-US layout may differ).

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
- [ ] Walk the flow yourself as a Fighter and as a Wizard (`npm run dev`, then Create). The worker did, in the browser pane.

### Home page (#66)

- Card summary binds (all in `SUMMARY_BINDS`, `client/src/utils/character-summary.ts`): name `identity.name`; path `path`; heritage `heritage.name`, else the `heritage.folk` label; wises `heritage.wises` then `background.wises`, cut to 3; chips are the plus side of `personality.traits`.
- Badge reads "II • Wizard": the numeral is the path's position in `world.paths`, with no "The".
- Untitled characters show "Unnamed" (app text, in i18n).
- A new character joins the list only with its first answer; an untouched one leaves no card.
- Cards are oldest first. Delete asks inside the card ("Keep" / "Delete"), no modal.
- Emblem is a monogram; cards are 24rem wide; the last page is pulled back so it is full; no swipe paging.
- The old single draft (`grimoire-worlds.draft-character`) moves into the list once; if a list already exists, a leftover draft is discarded.

### Save / export / share (#62)

- Snapshot shape: world id, name and version; steps with only the blocks the character fills or the sheet prints; the full talents taken; the paths and table entries its answers name; the world's sheet layout. Text blocks are left out. Documented in the design doc's character section.
- A character of another world is read through its snapshot: viewable from a share link, but Import and Save refuse it, because the saved list keeps only live-world characters.
- The snapshot world is checked with zod only, not `parseWorld`'s cross-references (a partial world would fail them).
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
- Still invented: the "Spell" crucible label and "Magic Schools" list labels; pool sizes taken from talent text (Bulwark 2, Potions 4, Components 2, Counter 2).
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

### Self-hosted fonts (#73)

- Measured by the Hub (Chromium, Windows): Google's hinted Arvo Bold drew taller than regular at small sizes (16px: H 13 vs 11). With hinting removed, both match at 12.8–28px. Bold no longer paints in a fallback font: Arvo 400/700 are preloaded.
- Arvo is served from hint-free woff2 files in `client/src/assets/fonts/` (made with fonttools from `@fontsource/arvo` 5.3.1; command in its README, OFL alongside). Oleo Script Swash Caps comes from `@fontsource/oleo-script-swash-caps`. Alegreya SC is dropped.
- Guess: subsetting with `--unicodes='*'` kept kerning and all glyphs; not checked glyph by glyph.
- Not checked: the dev-mode preload hrefs (`/grimoire/src/assets/fonts/…`) and other browsers (Firefox, macOS Safari).
- Follow-ups: only latin is served, so accented/extended characters in world text would fall back; add `*.woff2 binary` to `.gitattributes`; Font Awesome still loads from cdnjs; `legacy/` still uses Google Fonts.

### Restyle foundations (#74)

- Checked by the Hub in the browser (built app, desktop and 375px mobile): floral background, Guide ribbons, chapter-tab step row with "Path of the Wizard" and a core-talent tab (◈ Spellcraft icon), footer with home + next-step button, no console errors.
- Guesses: text blocks marked advice/optional/example/growth show that word in the ribbon instead of "Guide"; step pages no longer show a title (the tab names the step), talent pages do; the Back button is gone (tabs replace it); `Create.back` and `Create.talent-page` i18n keys removed.
- Follow-ups: `licensing/` badge images were copied but nothing uses them (~140 KB); there's no settings action, so the footer has no settings button.

- Scroll fix (d3cf254): on a 375px screen the current tab is centred on load. After a step change the target position is right, but the smooth scroll couldn't be seen animating in the hidden preview pane; check it on a real phone.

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

### Manual-test fixes (#78)

- **Browser check (built app, desktop and 375px):** with 7 characters, cards show no trash button and no monogram; hover shadows (12px blur) fit inside the deck's 16px clip margin, so nothing is hard-cut; h2 is solid #5e4b2e (Piazzolla), no gradient. Settings (gear, footer) → Delete character → confirm "Delete Unnamed for good? This can't be undone." → Cancel returns focus to Delete; Escape closes and focus returns to the gear; confirming goes Home and removes the character. No overflow at 375px, no console errors. Not checked: Tab wrapping and backdrop click by hand (covered by tests).
- **Guesses:** h2 keeps its soft drop shadow; modal title is a small primary-dark h3, backdrop 40% black; the confirm opens on top of Settings; the editor leaves for Home before deleting; `CharacterSummary.emblem` removed (utils, not types.ts); a "Modal (interim)" entry in the design-system component list; focus lands on the danger Delete button when Settings opens.
- **Follow-ups:**
  - Settings is only in the editor, not on the character page;
  - JsonInspector and the modal both use `z-50`; the modal wins only by DOM order;
  - on a 375px phone the cards are only about half the screen wide, with a lot of empty card below the name (probably from #77);
  - an unnamed character reads "Delete Unnamed for good?".

### World library + switcher (#79)

- **Browser check (built app, desktop and 375px):** the world panel sits at the bottom of Home; Manage worlds lists the default (Read-only, Use/Duplicate only) and library worlds (Use, Duplicate, Edit, Delete) and fits at 375px. New world → "Untitled World"; using it gives a flow of "Step 1" then Done. A hand-made broken world (bad block, choice on a missing table, step without id) loads with the good step and block, and the notice "This world has 3 problems…". Opening a default-world character from another world asks "Switch worlds?"; Switch makes it active and opens the editor with its answers. Deleting a world with a character warns "1 character was made in this world; it stays but can't be edited", makes the default active, and that character then opens on its page with Export and Share but no Edit. Edit opens the designer placeholder. No overflow, no console errors. Not checked: Import with a real file (covered by tests).
- **Found:** after clicking "Use this world" the clicked button disappears and focus falls to the page, so Escape no longer closes the modal and Tab isn't kept inside.
- **Guesses:** default named "Grimwild (Default)" with id `test-world`; new ids `world-xxxxxxxx`, new step `step-1`/"Step 1"; an import with a taken id gets a new id; `saveWorld` keeps the library id; characters that no longer fit their world are kept if they fit their snapshot; snapshots are refreshed only for characters edited this session; the delete warning only when n > 0; the problems notice returns whenever the active world changes; mini buttons, Use primary, Delete danger; globe and book icons.
- **Follow-ups:**
  - a duplicate of the default is named "Grimwild (Default) (copy)";
  - on desktop the default row keeps its buttons on the right while other rows wrap them under the name;
  - importing a character file or saving a shared link from another library world is still refused;
  - Home cards don't say which world a character is from;
  - an edited character in a half-finished world loses answers to broken blocks on save;
  - `SheetPage.no-world` and `Inspector.no-world` texts are unused;
  - every library world is re-parsed on each library change (may need caching for the designer);
  - a never-active broken world keeps its broken parts in storage (by design, for the designer).

### Designer shell (#63)

Hub browser check (1280px and 800px, on a copy of the default world): add, rename (double-click, Enter), move up and remove a step (with its confirm) all work. Save survives a reload. Exit with unsaved changes asks Save / Discard / Cancel, and Discard leaves the stored world unchanged. Edit mode selects a block and the drawer shows its JSON; Test mode picks a path like the player flow. The default world and an unknown id show a message with a link Home. No console errors. First review found the narrow-screen switch broken both ways (a `flex` vs `lg:hidden` utility clash), a flaky "Edit opens the designer" test, a "WORLDS" label and an unclear Edit/Test toggle; all fixed in 3f086e9 and re-checked.

Guesses to check:
- World Settings opens in the right drawer; its entry sits at the top of the rail (the prompt file puts it at the bottom).
- "New step" is world content, a constant in `utils/designer-draft.ts`, not i18n; new step ids are `step-N`. Renaming changes only the label, never the id; an empty name keeps the old one.
- An empty description is removed from the world; an empty name is kept and shows as a problem.
- In Edit mode blocks render without "pick N more" warnings and can't be used. Test-mode answers start empty and reset when leaving Test.
- Below 1024px the designer is hidden with CSS only, so widening the window brings it back with its state.
- Save is greyed out with no changes; a failed save suggests Export JSON. The export file is `<worldId>.json`.

Follow-ups:
- No talent pages on the canvas yet, and no "Paths & Talents" rail entry (in the design doc).
- Drag to reorder steps.
- The problem list doesn't link to the step or block a problem is in.
- Two tabs editing the same world: the last Save wins silently.
- `design/modular-worlds.md` doesn't mention `provideFieldContext` (how the designer feeds player blocks).
- Once #64 gives every block type a form, test that the designer forms list is complete, like the player views.

### Designer block forms + palette (#64)

Hub check: in a clean copy, tests (261, twice), build and Prettier pass; LF only. **Not checked in a browser** (the Browser pane was unavailable); merged at the user's request. To check by hand: each of the 9 forms updates the canvas live; emptying an optional field removes its key (see the JSON section); reference selects list the draft's tables and binds, with "Other…" for free text; a choice with one source stores a string, several a list; the palette adds each type and selects it; move/remove with the confirm, selection following the block; an invalid block shows its form and problems, and fixing it clears the canvas note; an unknown type shows the "no form" note; the look of the inputs and palette cards.

Guesses to check:
- Default blocks' English text (e.g. "Tell the player what to do here.") is world content in code, like `NEW_STEP_LABEL`. Crucible and talent-picker defaults point at the draft's first bind (or `path`/`name`), so they may show a cross-reference problem until set.
- The palette only shows when no block is selected, so the UI always adds at the end (the store can insert after the selected block, unused).
- Choice `pick` shows as optional ("1 when empty") because of the schema's `.default(1)`.
- `bind` and `id` are plain text inputs. The block id field is last in every form ("Rarely needed").
- Emptying a list (placeholders, tables, stats) removes the key; a required one then shows a problem. Unticking `growable` / `allowCustom` removes the key rather than storing `false`.
- Problems show under the form in the drawer; the drawer header shows the friendly type name ("Text list").

Follow-ups:
- A block of unknown type can't change its type, only be removed.
- Cross-reference problems (missing table, duplicate bind) aren't shown per block in the drawer, only in the top bar list.
- No drag-and-drop for blocks; move/remove only in the drawer header, not on the canvas frame.
- `RefSelect`'s "Other…" mode follows a list row's position (keyed by index), so reordering can leave it on the wrong row. Cosmetic.

### Designer: Paths & Talents (#80)

Checked in the browser at 1280px (PR #19): the Paths & Talents overview (core talents first, "No path" group), selecting a path or a talent, the talent form with prerequisites and trackers, a talent page with its blocks and the palette, adding a block to a page, removing a path (the confirm counts 8 talents, they move to "No path", 8 problems), Test mode (overview read-only). No console errors. The first full test run had 6 timeouts in the designer page tests; two more full runs passed all 284.

Found in review:
- The "Players see" hint under a prerequisite always shows the generated message, even when the rule has its own `message`, which is what players actually see.
- Path and talent forms have a "Page" field (book page numbers), though the new app won't show book pages.
- The designer page tests time out now and then on a cold run.

Guesses to check:
- Default text for new items: "New path" / "What following this path means." and "New talent" / "What this talent lets the character do."
- Talent pages are listed under the first step with a talent picker, in overview order; with none, under Paths & Talents.
- A new talent is core only when its path has no core talent yet; it goes after that path's last talent.
- A talent's problem list leaves out its page's blocks (each block shows its own).
- The core-count warning sits under the checkbox and is also in the problem list.
- "Add a page" creates an empty block list; trackers use the existing tracker form.

Follow-ups left alone:
- Renaming a path or talent id doesn't update what points to it; those show as problems.
- Moving a talent may not visibly change the overview (core always first).
- No "remove page" action.
- Problem checks re-run in each form; may be slow with big worlds.
- A talent too broken to pass the schema isn't counted in the core-count check.

### Button and designer polish (#81)

Hub check at 1280x720 (PR #20): primary/danger buttons now show light text on bare slotted text ("Use this world", "Delete", "New Character"); no `mini` left in `client/src`; canvas Edit badge is pen-only with a pointer cursor and an aria-label; block frame border stays 2px on hover (no size jump); remove-step confirm buttons fit at full size. No console errors. Designer tests flaky on a cold first run again (7 timeouts), green on reruns.

- **Guess:** made no layout changes for buttons that grew when `mini` was removed. Check the designer top bar, Manage worlds rows and the confirm modals look balanced.

### Edit/Test toggle uses ButtonBar (#82)

Hub check at 1280x720 (PR #21): the toggle is `ButtonBar` + two `Button`s, joined with rounded outer corners; the active mode sits pressed in (lower, slightly darker), as in legacy. `aria-pressed` and `data-mode` follow the mode. No console errors. `ui/ButtonBar.vue` restored unchanged from before #71; `removed-files.test.ts` now guards only `PickList`. Designer tests flaky on the cold first run again (7 timeouts), green on two reruns.

- **Guess:** the pressed look is legacy's (subtle); the olive fill is gone on purpose, since using existing components means taking their look.
- **Follow-up (grep only, not checked):** raw `<button>`s that might duplicate `ui/` components: top bar problems button; `designer/ItemActions.vue`, `StepRailItem.vue`, `StepRail.vue`, `TalentPageRailItem.vue`, `BlockPalette.vue`, `DrawerCloseButton.vue`, `CanvasBlockFrame.vue`, `fields/ListEditor.vue`; `JsonInspector.vue` close; `blocks/player/CrucibleView.vue`, `TalentCard.vue`; and in `ui/` itself `PlusMinusList.vue`, `Notice.vue`, `JsonTree.vue`, `InputGroup.vue` (some may be legitimate primitives).

### Replace hand-rolled buttons (#83)

Hub check at 1280x720 (PR #22): top bar problems button, drawer close and move/remove, ListEditor rows, World Settings / Paths & Talents rows, canvas Edit badges (now `Button primary square`, still on the frame's top-right corner), crucible chips (on = pressed, off = raised) all work; no console errors. Didn't open the JSON inspector (couldn't find its key at 1280x720). Designer tests flaky on the cold first run again, green on rerun.

- **Regression:** step rail tools are now full-size `Button icon`s (4 per row), so step names truncate ("Backgro…", "Persona…"). **Fixed** in `08e4905` (user's choice): tools show only on the selected row; other names show in full. The selected row's own long name still truncates ("Persona…").
- **Ask (not built):** `BlockPalette` items (two-line card) and `PlusMinusList` rows (three-state, left-aligned) would need a new `Button` variant or a clickable-card component.
- **Guesses:** icon buttons lost their hover tint (incl. danger-red on remove); the problems button now looks like Export, with only its icon showing problems vs none; the two top rail rows are centred.
- **Kept:** rail rows (StepRailItem select, TalentPageRailItem), crucible table pick rows, InputGroup clear, JsonTree copy-path, whole-card click targets.

### Clickable row/card component (#84)

PR #23, `feat/84-clickable-row`. New `ui/ListButton.vue` (full-width, left-aligned button row; `state` plus/minus/none, `flat`), used by `designer/BlockPalette.vue` and `ui/PlusMinusList.vue`.

- Checks: 291 tests pass (twice), build and Prettier pass, LF only.
- Browser at 1280x720: the block palette shows bordered rows with title and description; clicking "Text list" adds the block and opens its form. In Test mode on Personality & Look, traits cycle none → plus → minus: plus is bold with a filled dot, minus is faded and struck through with the ban icon, and the counters update. No app errors in the console.
- Guess confirmed: the minus strikethrough reaches the label through `:deep` (seen rendered).
- Guesses to check: ListButton knows the plus/minus states by name (fine while PlusMinusList is its only stateful user); the flat hover uses a transparent border so rows don't shift.
- Not checked: long-label ellipsis (no long labels in the default world); the hover border colour was too faint to judge in a screenshot.

### Remove page fields + stop name autofill (#85)

PR #24, `feat/85-page-autofill`. Drops the book `page` field from paths, talents and `text` blocks (schema, forms, default world, design doc); `utils/strip-book-pages.ts` removes it from old documents at every load boundary (`loadDocument`, stored library, imported world files, character snapshots). `utils/no-autofill.ts` gives every shared text input `autocomplete="grimoire-no-autofill"`, `autocorrect="off"` and the 1Password/LastPass/Bitwarden opt-outs.

- Checks: 300 tests pass (one designer timeout on the cold first run, clean on the rerun), build and Prettier pass, LF only.
- Browser at 1280x720: a world stored before this change (still holding `page` in localStorage) opens in the designer with No problems. Path, talent and text-block forms have no Page field. Designer inputs and the player Name/Look inputs carry the new attributes. No app console errors.
- **Not checked (user):** whether Chrome/Edge really stop suggesting on Name fields. The made-up `autocomplete` token is the worker's recollection, not researched, and the built-in browser shows no autofill dropdown to test with.
- Guess: stored worlds are cleaned only in memory and lose `page` on their next save.
- Note: the catalog's "Page" badge on talents means "has a talent page" (blocks), not a book page, so it stays.

### Designer rail list item (#86)

PR #25, `feat/86-rail-item`. New `designer/RailListItem.vue`, shared by step rows (`StepRailItem`) and talent-page rows (`TalentPageRailItem`); `StepRail.vue` puts them in one `TransitionGroup`.

- Checks: 291 tests pass (one designer timeout on the cold first run, clean on the rerun), build and Prettier pass, LF only.
- Browser at 1280x720: no step numbers; every row is 37px with a 1px border (transparent, olive when selected); selected text is normal weight; no inner rectangle (the select button is transparent). The selected step grows to 73px with the four tools spread under the name; mid-transition heights (53/57px) confirm it animates, and the old row shrinks back. Moving Background down slid both rows (transforms seen mid-move). No app console errors.
- Small flaw (fixed in `1809201`, re-checked: the row stays 73px during rename): starting an inline rename made the selected row 75px. The merge with #85 moved `NO_AUTOFILL` onto the rename input in `RailListItem.vue` (checked).
- Guesses: the selected name wraps instead of ellipsis; tools stay in the DOM for every step, made `inert` when not selected; added/removed rows appear and vanish instantly (`:css="false"` on enter/leave).
- Merge note: PR #24 adds `NO_AUTOFILL` to the old rename input in `StepRailItem.vue`; the input now lives in `RailListItem.vue`, so the conflict fix moves it there.

### Transitions (#87)

Checked at 1280x720: route, step (by direction), modal, new-tab fade and designer canvas transitions all apply the right classes; no console errors. The Browser pane was in the background, so animation frames were throttled: classes were checked, but smoothness was not watched.

- **Check:** watch the transitions yourself, at normal speed (pages, steps forward/back, Manage worlds modal, picking a path adds the core-talent tab, designer rail).
- **Guess:** desktop modals fade (0.2s). Legacy had no desktop modal animation; below 768px the dialog also slides up 2rem.
- **Guess:** the lock popover uses the legacy "slide in from below" (5px) and has no leave animation, like legacy tooltips.
- **Guess:** when a tab is removed it fades in place, then the tabs after it snap left (no slide).
- **Guess:** the designer canvas doesn't slide when a step is moved up/down (keyed by step id).
- **Note:** `client/vitest.setup.ts` stubs `Transition`/`TransitionGroup` for all tests (no Vue Test Utils dependency); `Modal.test.ts` opts out with `vi.unmock('vue')`.
- **Note:** a leaving page gets `position: absolute` with full size (legacy's `.page` values), so it doesn't shrink while fading.

### Form fields to ui/ (#88)

- Pure move: the nine field components went from `designer/fields/` to `components/ui/` with imports updated. No behaviour or style change.
- Guess: TextInput and InputGroup stay separate (the worker judged their purposes different). Check whether you want them folded together later.
- Follow-up: some moved `ui/` fields still lean on designer pieces (`utils/block-fields`, the `designer-fields` SCSS partial, and RefSelect on the designer's reference data shape). They are still props-in, events-out; renaming the SCSS partial is optional.

### Designer polish (#89)

- Top-bar overlap: World Settings covered the Edit/Test toggle at 1280 and 1024. Fixed in 1d5085f: World Settings now sits after the world name, and the name shortens with an ellipsis; checked at 1280 and 1024.
- Follow-up: the Edit/Test toggle is no longer exactly centred in the top bar.
- Guess: side panels are `min(36rem, 28vw)` each (360px at 1280px, about 287px at 1024px).
- Guess: Escape does nothing to the block selection while a modal is open (it closes the modal instead); presses inside the properties drawer keep the selection.

### Designer: Steps/Data modes + drag (#90)

- Guess: Step Properties sits above the block palette instead of replacing it.
- Guess: Add data is an always-visible ButtonBar (+ Path / + Talent / + Table). + Talent goes to the selected path, else the selected talent's path, else the first path.
- Guess: the crucible tag also counts crucible blocks on talent pages.
- Guess: with no talent picker step, talent-page rows go at the top of the Steps list. Adding a talent page from Data switches to Steps.
- Guess: a path previews from stored data (a plain Card, not the new PathCard); talents and tables preview from the checked world.
- Guess: the drop line is the dragged row shrunk; the see-through copy is an inserted clone. Hub check at 1280x720: step drag and block drag both work.
- Follow-up: no table form yet (read-only, no remove).
- Follow-up: PathForm/TalentForm still have up/down arrows.
- Follow-up: `store/designer-store.ts` is 312 lines.
- Follow-up: filter chips may be tight at 1024px.
- Follow-up: npm audit reports 6 vulnerabilities (2 critical) in existing dependencies.
- Follow-up (Hub): Data mode path preview should use PathCard once #92 is in.

### Global popover, Ink style (#91)

- Guess: the anchor slot exposes `attrs`; clicks are caught on the wrapper span.
- Guess: 32rem default width with a `width` prop; the talent lock uses 26rem.
- Guess: placement is measured after render, so a flip may flash for one frame.
- Guess: on phones the modal uses `label` as its title and the content keeps the ink styling.
- Guess: `.title`, `.muted`, `.facts` are class conventions for slotted sections.
- Follow-up: designer tooltips are not converted (folder was off limits).
- Follow-up: no reposition on scroll or resize.
- Follow-up (Hub): `Popover.test.ts` mounts Modal without i18n, which fails once #94 is in.

### Path cards, Book plate style (#92)

- Guess: path options are marked by a `path` flag on the option, not by the block's source.
- Guess: description and also-known-as are plain text, not RichText.
- Hub check: cards rendered 184px wide because `.choice__options` sets fixed grid columns that override `grid-cols-2`. Sent back; fixed with a `.choice__options--paths` modifier (two 475px columns at 1280x720).

### Fix base tests after summary change (#95)

- Guess: path labels Wizard/Fighter in the tests come from `test-world.json`.
- Removed the unused `HomeDeck.wises` key and `.wises` style.
- Hub check: 336 tests, build and Prettier pass with #92, #94 and #95 together.

### Modals, Tab style (#94)

- Guess: no icon prop; an `<i>` in the title is only styled.
- Guess: new i18n key `Modal.close`.
- Guess: Close is last in the DOM, so it is last in Tab order.
- Guess: long titles wrap inside the tab.
- Hub check: the title showed uppercase small ("WORLDS") from the global h3; the user chose sentence case and the worker fixed it.
- Follow-up: comment in `TheDesignerPage.vue` still says "Discard"; a test title still says "Discard leaves".

### Toggle cards, Ledger style (#93)

- Guess: "long" means any option in the list has `text` (same rule as the old wide variant); a subtitle alone stays short.
- Guess: a single-pick choice counts as "at the limit" once one is chosen, so the rest dim while you can still click one to switch.
- Guess: focus ring is a 2px `--primary` outline inset on the cell; subtitle in a chosen cell is `--primary-dark` at 70%.
- Follow-up: `.toggle-card` now assumes it sits in a ledger `li`; reusing it outside `ChoiceView` needs its own rules.
- Hub check: no short-option Choice exists in the default world (traits/desires use Plus and minus), so the 4-column variant was only checked by its tests.

### Designer and step bar polish (#96)

- Guess: Save, Mode, Problems and Exit keep their icons; only World Settings and Export JSON lost theirs.
- Guess: the Delete label is the existing "Remove block" text.
- Follow-up: path and talent forms share `ItemActions`, so they still have the trash icon in the drawer header.
- Follow-up: an empty "JSON" label shows above the red Remove block button in the block drawer.
- Follow-up: both workers saw one flaky first `npm test` run (19 failures, errors from `ManageWorldsModal.test.ts`); reruns, and two Hub runs, all passed. Cause not found.

### Home page: world panel + card carousel (#98)

PR #36, branch `feat/98-home-carousel`. Reviewed 2026-12-18 at 1280x720 with 7 characters.

- Works: fanned, tilted cards; arrows, mouse wheel (one card per flick), drag (a drag never opens a card), clicking a side card centres it, clicking the centred card opens it; reduced-motion turns the animation off.
- Bug: at 1280x720 the page is 753px tall but `.app-layout` hides overflow and the home `main` doesn't scroll, so the Manage worlds button is cut off below the window and can't be reached.
- Bug: the world panel reads "World:Grimwild (Default)" with no space after the colon.
- 4 tests fail on `grimoire-worlds` itself, before this PR: PathCard, ChoiceView, TheDesignerPage, and TheHomePage (expects "Load Character", the button now says "Import Character"). Not caused by #98; needs its own fix.
- Worker guess: up to 2 neighbours show on each side; further cards wait, invisible, behind the outer ones.
- Follow-up: cards with only a path show mostly empty space; worth a look when cards get more content.

### Base test fixes + home scroll (#106)

PR #38, branch `feat/106-base-fixes`. Hub review 2026-12-18: 341/341 tests, build and Prettier pass, LF only.

- Fixed tests: PathCard and ChoiceView query `h1` (PathCard's name is an `h1` now); TheDesignerPage checks `[data-properties-drawer]` instead of the removed `[data-drawer-hint]`; TheHomePage says "Import Character".
- Home `main` is now `grow overflow-y-auto` (as on the sheet page); `App.vue` untouched. The space after "World:" is `&#32;`, since Vue drops a plain space there.
- Worker guess: several `h1`s per page (one per PathCard) is an accessibility oddity; left as is.
- User test: "World: " space approved. The user doesn't want Home to scroll: revert it, make the cards a little smaller so all fits at 1280x720, chevrons left/right of the centre card. Fix: cards 22x27rem (were 24x30), stage 35rem, step 14.5rem; chevrons absolute at the centre card's middle (`top: 17.5rem`). User approved; merged.

### Modals + Manage Worlds, popover and talent filter (#97, #99)

PR #37, branch `feat/97-99-modals-popover`. Hub review 2026-12-18. Merges cleanly after #38, and #39 merges cleanly after both.

- Guess: the X is first in the DOM now, so a new `firstControl()` gives first focus to the first control that isn't the X; Tab wraps through the X.
- Guess: World Settings closes while the delete confirmation is open (so Cancel doesn't land back on the form); deleting skips the unsaved-changes prompt and goes Home. It reuses the `Worlds.Delete.*` strings.
- Guess: the narrow (phone) Popover lost its Close footer too; the unused `closeLabel` prop and `Create.Talents.close`, `Designer.close`, `Settings.close` keys are gone.
- Guess: go-to targets: a step block selects the step and block; a talent-page block opens that page; a path, talent or table switches to Data and selects it; a problem with no target (e.g. a world setting) has no arrow.
- Guess: "Show unavailable talents (N)" counts every locked talent, shown or not.
- Guess: Manage Worlds is 64rem wide through a `:global` rule (the modal is teleported).
- Left alone: the `.modal__actions` tray style; the Inspector's close button (a header toggle, not a modal).
- User test: modal header, Problems go-to and delete flow approved. Fixes sent back: more padding in Manage Worlds rows; the popover's lock icon is still dark; deleting a world made its character disappear although the warning says it stays (user: keep them, read from the snapshot).
- Fix: the cause was `save()` in `character-store.ts` (fresh snapshots only for characters edited this session, kept out of memory). New `keepWorld(worldId)` attaches the snapshot before the designer deletes the world. Guess: it re-snapshots every character of that world. Not covered: any other delete route (there is none today). User approved; merged.

### World format: core talents on paths + badge (#100)

PR #39, branch `feat/100-world-format`. Hub review 2026-12-18.

- Guess: a document is "old" if any talent has `path` or any text block has `title`/`variant`. An old world with no talents and only plain text blocks isn't detected and loses its Guide ribbons. `schemaVersion` stays 1.
- Guess: migrated badges: no variant or `plain` → "Guide"; others keep their name ("Optional", "Advice"…). A title becomes a bold first line of the body.
- Guess: growth blocks lost their dashed border.
- Guess: a core talent listed in a path's `talents` is a problem; a bad `coreTalent` drops the whole path when loading leniently, a bad `talents` entry only drops that entry.
- Guess: in the designer catalog a talent no path lists goes under no path, core talents first. Chip label "Core"; colour labels "Primary (green)", "Secondary (bronze)", "Surface (grey, the default)". The talent form keeps the core checkbox.
- Guess: a new path's core talent starts as the world's first core talent; new talents go at the end, not linked to the selected path; new text blocks start with badge "Guide".
- Follow-up: the Data canvas path preview doesn't show the core talent (it didn't before either).
- Follow-up: snapshots keep only the path talents the character holds.
- User test: ribbons, Fighter/Wizard talents, path and text forms approved. Data chips and Add buttons are cramped at 1280: left to #101. User decision: drop the migration (no backwards compatibility on `grimoire-worlds`); migration removed (`migrate-world.ts` gone, `stripBookPages` back at the read sites). Merged 2026-12-18 after #37/#38, 357/357 tests.

### Add-a-Block skeleton previews (#104)

PR #40, branch `feat/104-block-skeletons`. User approved at 1280x720; merged 2026-12-18.

- Guess: previews are 9rem wide, left of the text, dashed border, no animation. Chips darker grey; stats shows rows of 4 dots; tracker 5 boxes.
- Guess: a block type the registry doesn't list gets an empty box. Tests iterate the registry, so a new block type (e.g. #105's `frame`) needs a sketch.

### Designer Data mode polish (#101)

PR #41 (`feat/101-data-mode`). Hub check: 376/376 tests, build and Prettier pass, LF only, no forbidden Tailwind.

Worker guesses / changes beyond the brief:
- The Id field in the path and talent forms is now read-only text ("Id: …"), since ids are fixed after creation.
- Move up/down buttons for paths and talents are gone (the list always sorts by name).
- New Data offers path, talent or table; a core talent is made by ticking "core" on a talent, which moves it to Core and keeps it selected.
- An empty Data category or empty Steps list shows an add button in place of the list; in Data the properties panel is then hidden.
- Renaming a table edits its label; the id stays.
- Category chips are a 2x2 grid, with New Data on its own row above.
- The selected category now lives in the store (`dataFilter` / `setDataFilter`). `freshId`, `freshStepId` and the `NEW_*` name constants are gone.
- Ids: `utils/slug-id.ts` (`newId`): slug (max 32 chars, accents dropped, `item` if empty) + 4 random chars, collision-safe.

Follow-ups:
- Talent pages can no longer be opened from Data (canvas gone); maybe an "open page" link in `TalentForm`.
- Unused i18n keys remain (e.g. `Designer.Path.id`).

User test (1280x720): no canvas + wide panel, New Data create/rename/sort, delete/empty states, page icon and Add step dialog approved. Fixes sent: chips back to one ButtonBar row with New Data at the bottom of the left panel; an "Open page" button in TalentForm (user chose to add it now); remove unused i18n keys.
Fix result: chips in one row + New Data at the bottom approved; the existing page button was relabelled "Open page" (no duplicate) and approved. Merged 2026-12-18, 377/377 tests.

## Possible future fixes

- A list block pairing each theorem with its school would replace the separate lists (#67).
- Talents have no field for flavor text (#67).
- Share links could shrink by trimming talent text and step labels from the snapshot (#62).
- When a world changes, the snapshot could rescue saved characters that fail the live world instead of dropping them (#62).
- Several worlds: characters from another world fail the check against the current world and are deleted on load; skip them by `worldId` instead (#66).
- The character schema has no timestamps, so the home deck can't sort by "last edited" (#66).
- A world could name its own card summary fields instead of the guesses in `SUMMARY_BINDS` (#66).
- [ ] `--on-surface` is used in `styles.scss` but never defined, in both clients.
- [ ] esbuild's postinstall script is blocked by npm's install-scripts warning in both clients. Builds still work.
- [ ] `AGENTS.md` already fails `prettier --check`.
- [ ] Adding a block type needs a module plus two lines in `client/src/blocks/registry.ts` (a test keeps them in sync).
- [ ] The world validator doesn't check step order (e.g. a `filterBy` pointing at a later step).
- [ ] Character payload checks don't know options that come from a `bind` source.
- [ ] The invalid-save notice could live in `App.vue` to show on every page.
