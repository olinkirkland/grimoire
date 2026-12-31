# Tasks

<!-- Next available ID: #258 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## P1 — Grimoire Worlds (branch `main`)

- [x] **[S]** #245 Frames accept blocks again after being emptied — to reproduce: new frame, drag two blocks in, drag them out to the page, drag them back in; the frame then acts like a non-frame block until a reload. Causes: `finishDrop` put a dragged last row back after Vue's end marker of the list, and the outer list swapped places with a frame before the pointer got inside it. Done when any block that fits shows its preview and drops into a frame, empty or not, from the palette, the page or another frame, with a test that acts out these drags.
- [x] **[S]** #246 Rename Input Text to Text Input — and Input Text List to Text Input List, wherever the app shows the names. The saved types (`text-field`, `text-list`) stay.
- [x] **[S]** #247 Right rail block groups — in order, with a padded `<hr>` between groups: Frame / Text / Text Input, Text Input List / Choice, Pick and Reject, Image Picker, Talent Picker / Stats, Tracker. After #246.
- [x] **[M]** #248 32px heights — every single-line input and dropdown, in the designer and on the player's pages, and the Data Tree items, to match the buttons. Multi-line text areas keep their own height.
- [x] **[M]** #249 Blocks without cards — Text, Text Input, Image Picker, Pick and Reject, Stats and Talent Picker lose the card behind the whole block; each stat's tile and the scrollable talent list keep theirs. The logic that hides cards in frames (`bare`) goes, so a Plain or Glass frame inside another frame shows its own panel.
- [~] **[L]** #250 Rich text editing — the text toolbar works, on Tiptap (new dependency, approved by the user) and still saving the same markdown: Undo, Redo, Bold, Italic, Variable (a popover with a bind field) and a Rich Text/Markdown toggle. The "Supports **bold**…" hint goes. Clicking a button never deselects the component, and selects it if it isn't selected. The toolbar keeps the user's design.
- [x] **[M]** #251 `ui/` consolidation list — analyze `components/ui/` for near-duplicates and bring the user a list of proposed merges, with no code changes. Each approved merge becomes its own task.
- [ ] **[S]** #252 One image tile — build `ImageTile` (image picker) and `ImageCheckTile` (image checklist) on one shared component. No visible change.
- [ ] **[S]** #253 World Settings uses `TextInput` — replace the hand-made name and description fields in `WorldSettingsForm.vue`. The name's label moves inside its box, like other one-line fields. After #250.
- [ ] **[M]** #254 Merge `InputGroup` into `TextInput` — both draw a label and an input in one box. Small spacing differences are fine. After #250.
- [ ] **[S]** #255 Fold `Hint` into `FieldShell` — its only user. No visible change. After #250.
- [ ] **[S]** #256 Trim `ListButton` — remove the `flat` and `state` props and their styles, which the app no longer uses. No visible change.
- [ ] **[S]** #257 Rename `ReferenceCard` to `RibbonText` — it no longer draws a card. No visible change.
- [x] #244 **Repair main** (S): dialogs and drawers share one close button (`ui/CloseButton`), so the X shows again; the block JSON section is gone; tests, build, lint and formatting pass.
- [x] #243 **Dotted grid on the sheet canvas** (M): in Edit mode the sheet's page shows a dotted grid (every 5th cell, 40 x 40 per page), behind the boxes and never in Test mode, the preview or print. Dragging and resizing snap to the dots; holding Alt gives the fine steps (one cell), and the arrow keys still go one cell. With a mouse, any box can be dragged without selecting it first. Boxes already off the dots stay put until they are dragged. The sheet format doesn't change.
- [x] #242 **Vitest and vue-tsc updates** (M): Vitest 3 to 5 and vue-tsc 2 to 3, which clears the 6 `npm audit` warnings in the development tools. Development dependencies only, approved by the user.
- [x] #241 **ESLint** (M): `npm run verify` also lints `client/` with ESLint (`typescript-eslint` and `eslint-plugin-vue`, rules that catch mistakes only; Prettier keeps formatting). Everything it finds is fixed. Development dependencies only, approved by the user.
- [x] #240 **Folders for `utils/`, smaller Designer page** (M): `client/src/utils/` is split into `character/`, `designer/`, `sheet/`, `storage/`, `ui/` and `world/`, with the generic helpers left at the top; test helpers and the convention scans move to `client/src/test/`. `TheDesignerPage.vue` hands its dialogs and leave guard to their own files. Nothing changes for players or designers.
- [x] #238 **List Suggestion without its panel** (S): an Input Text and an Input Text List no longer show the badge-and-prompt panel for a List Suggestion; only Randomize and, when there is something to build, the dialog button remain, both inside the input. The designer's prompt moves to the top of the Suggestion dialog (with one list and no templates there is no dialog, so it doesn't show; the Prompt field's hint says so). The Name Generator keeps its panel.
- [x] #239 **Suggestion dialog redesign** (M, after #238): in order, the prompt, the lists as boxes side by side (one fixed width, wrapping when there are many), the template dropdown (with 2+ templates), and the result with a dice button beside it ("Roll All", skips locked words). Each box: the word in the theme's primary color (green in Grimwild Light), italic and not bold, cut with "..." when too long; a line; then a small lock button and the list's name, muted and in `<small>`. The word is the reroll button: it darkens on hover, with the tooltip "Click to Reroll". A locked word can't be rerolled.

## Notes for the next session

- **Sheet decisions (final):** paper is the sheet and play happens in pencil; the app only previews and prints it. Free grid; long content shrinks, then continues on an extra page; only owned talents print; Letter and A4, half-size booklets later.
- **Style exceptions (approved 2026-12-23):** only these may set their own text size or opacity in a component: the printed sheet (`components/sheet/`), animations and overlays (fades, the background pattern), icon and picture sizes in `components/ui/`, and large display numbers (stat values). Any other exception needs the user's approval. Moving all styles into `components/ui/` was offered and not chosen.
- **Suggested next:** #252, #256 and #257 while #250 is in progress, then #253 to #255. #200 is in `longterm-ideas.md`.
- **Known limit, left as is:** a shared character doesn't carry its system's sheet, so someone without that system sees a message instead. Fixing it changes the saved-character format, which needs user approval.
- **Not tasks yet:** the remaining small cleanups in `codebase-report/codebase-review.md`. `future-plans-report/future-plans.md` predates the paper sheet decision, so its sheet parts are out of date.
