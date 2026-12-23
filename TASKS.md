# Tasks

<!-- Next available ID: #206 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## P1 — Grimoire Worlds (branch `main`)

- [x] #201 **Sheet talents miss spaces after bold labels** (S, bug): the printed sheet shows "WEAPON MASTERY:Choose" and "unnerve.Growth:At". Vue's template whitespace handling drops the `&#32;` spaces in `components/sheet/SheetTalents.vue`; add a test on the rendered text.
- [x] #194 **Dialogs opened over another lose the keyboard** (S, bug): with a dialog open over another (Manage Systems > Delete), Tab moves focus into the dialog beneath, and Escape closes both when focus was lost. Cause: `openStack` in `ui/Modal.vue` is declared inside `<script setup>`, so every Modal has its own copy and thinks it is on top; share one stack across Modals. Test both cases with two Modals. (The original report, a modal removed while opening, could not be reproduced.)
- [x] #197 **Printed sheet: printing** (M, after #196): a Print action with a choice of US Letter or A4 (boxes stretch to fit). Content too long for its box shrinks to a readable minimum, then continues on an extra page under a repeated title. A blank sheet can be printed without a character. Notes: paper size lives only in `utils/sheet-paper.ts`; measure overflow on `[data-sheet-body]`; printing must undo the preview's `transform: scale` and drop the page shadow. Black and white printer friendly, whatever the app theme.
- [ ] #198 **Grimwild's sheet** (M, after #197): a one-page landscape sheet in the default system, modeled on `references/paths/*/*_sheet.pdf`. The harm diagram is simplified to Stats, Marks and Text. Notes: replaces the sample sheet in `worlds/test-world.json`. A Grimwild logo needs a bundled image first (fixed images are built-in ids or `https://` URLs).
- [ ] #199 **Sheet editor in the Designer** (L, after #198): a Sheet tab where pages and boxes are added, dragged, resized, edited and removed. Notes: boxes snap to the format's grid (`SHEET_GRID` in `schema/sheet.ts`). Sheet problems already show in the Problems list, but with no link to jump to them.
- [ ] #200 **Half-size booklets** (M, after #199): A5 and half-letter pages, printed two to a side in folding order. Notes: a sheet page has no size field yet; half size can be an optional one.
- [ ] #202 **Templates as a simple list** (S): in the Designer's Suggestion fields, template rows drop their visible "Template N" labels: each row is just its text box, still edited in place, with the reorder and remove controls. Notes: `blocks/designer/SuggestionSourceFields.vue`, so Input Text List's templates change too; keep an accessible name on each box.
- [ ] #203 **Roomier fields in the right rail** (S): every form in the Designer's right rail spaces its fields 20px apart (`gap-8`), like the Data tab's form, instead of 12.5px (`gap-5`): all block forms, the step, path, talent, list and list item properties, and nested Suggestion fields.
- [ ] #204 **Suggestion buttons under the prompt** (S): on an Input Text with a List Suggestion, Randomize and "More options" move out of the text box into the Suggestion frame, left-aligned under the prompt text, like the name generator's Generate and Roll. They show there without a prompt too. Input Text List keeps its buttons in each entry.
- [ ] #205 **Simpler Suggestion dialog** (S): remove the "Words in {list}" toggle and the words it opens; a row is the list's name, its current word, re-roll and lock. The result has no background and no "Result" label, and is centered, italic and theme colored. Remove the unused strings.

## Notes for the next session

- **Sheet decisions (final):** paper is the sheet and play happens in pencil; the app only previews and prints it. Free grid; long content shrinks, then continues on an extra page; only owned talents print; Letter and A4, half-size booklets later.
- **In progress:** #198 (approved 2026-12-23). **Suggested next (not approved yet):** #202 to #205 as one bundle; #199 and #200 after #198, one at a time.
- **Known limit, left as is:** a shared character doesn't carry its system's sheet, so someone without that system sees a message instead. Fixing it changes the saved-character format, which needs user approval.
- **Not tasks yet:** `codebase-report/codebase-review.md` item 9 (group `utils/` into folders, split `TheDesignerPage.vue`), ESLint (a new dependency, needs approval), and its remaining small cleanups. `future-plans-report/future-plans.md` predates the paper sheet decision, so its sheet parts are out of date.
