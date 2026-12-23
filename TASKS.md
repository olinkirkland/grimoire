# Tasks

<!-- Next available ID: #222 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## P1 — Grimoire Worlds (branch `main`)

- [ ] #200 **Half-size booklets** (M): A5 and half-letter pages, printed two to a side in folding order. Notes: a sheet page has no size field yet; half size can be an optional one.
- [ ] #209 **List picker** (M): wherever the Designer picks a list, a button opens a dialog that shows the lists as Data > Lists does: search, dot-grouped headers, sorted by name, the list icon. Suggestion fields (Input Text, Input Text List and the name generator): the chips stay, the type-to-find box goes, and "Pick lists" opens the dialog, where several are ticked and confirmed. Choice and Pick and Reject "Options from": the dropdown picks the kind of source (a list, the paths or an earlier answer), and a list is picked, one, in the same dialog and shown by name. Notes: pull the list of lists out of `DataPanel.vue` so both share it. A stored id that no longer exists still shows and can be removed. Order of picked lists is kept, and chips still reorder.
- [ ] #219 **Effects: stats** (M): paths and talents get an optional `effects` list, edited in their forms; the first kind is "Add N to a stat" (N can be negative). Effects are worked out live from the path followed and talents held, on top of the player's answers, and never saved into the character, so changing path drops them. A bonus costs no points and can pass the block's maximum; the Stats block shows the total with a small "+1 from Fighter" note, and the sheet and text variables show the total. Notes: a schema union on `kind`, so new kinds can be added later; one pure helper gives the answers with effects applied, used by every reader; an effect on a missing stat is reported as a problem and skipped; renaming a bind follows (`utils/data-refs.ts`). The saved-character format does not change.
- [ ] #220 **Effects: list entries** (M, after #219): a second kind, "Add entries to a list answer", such as an extra wise. The entries show on the block marked with where they come from, can't be edited there, don't count against its entries, and print on the sheet.
- [ ] #221 **Inline labels in the Designer** (M): one-line fields (text, number, dropdown) in the right rail, the Data tab's forms and the system Properties dialog show their label in a tinted segment at the left inside the field, as Input Text does for players, instead of bold capitals above. Multi-line text, chips and lists keep a label above, in plain text instead of bold capitals. "optional" is written small underneath the field. Notes: `ui/FieldShell.vue`, `TextInput`, `NumberInput`, `SelectInput`, `RefInput`, `RefSelect`, matching the look of `ui/InputGroup.vue`; long labels must not squeeze the value out in the right rail; hidden labels stay for screen readers.

## Notes for the next session

- **Sheet decisions (final):** paper is the sheet and play happens in pencil; the app only previews and prints it. Free grid; long content shrinks, then continues on an extra page; only owned talents print; Letter and A4, half-size booklets later.
- **Suggested next:** not approved yet: #221, then #219 and #220, #209, and #200.
- **Known limit, left as is:** a shared character doesn't carry its system's sheet, so someone without that system sees a message instead. Fixing it changes the saved-character format, which needs user approval.
- **Not tasks yet:** `codebase-report/codebase-review.md` item 9 (group `utils/` into folders, split `TheDesignerPage.vue`), ESLint (a new dependency, needs approval), and its remaining small cleanups. `future-plans-report/future-plans.md` predates the paper sheet decision, so its sheet parts are out of date.
