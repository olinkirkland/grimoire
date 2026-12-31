# Tasks

<!-- Next available ID: #245 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## P1 — Grimoire Worlds (branch `main`)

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
- **Suggested next:** no open tasks; check `IDEAS.md`. #200 is in `longterm-ideas.md`.
- **Known limit, left as is:** a shared character doesn't carry its system's sheet, so someone without that system sees a message instead. Fixing it changes the saved-character format, which needs user approval.
- **Not tasks yet:** the remaining small cleanups in `codebase-report/codebase-review.md`. `future-plans-report/future-plans.md` predates the paper sheet decision, so its sheet parts are out of date.
