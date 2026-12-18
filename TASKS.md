# Tasks

<!-- Next available ID: #85 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## P1 — Grimoire Worlds (branch `grimoire-worlds`)

Design: `design/modular-worlds.md`. Workers branch from `grimoire-worlds` (not `main`) and are reviewed into it. Thin slice: Fighter + Wizard, no Arcs/Bonds/Review step.

- [x] Manual tests with the user — done 2026-12-17 (findings in `REVIEW.md`); the step row on a real phone is still to check.
- [x] #78 **Manual-test fixes** (L) _(done 2026-12-17, PR #15)_ — colour tokens renamed `-light` / base / `-dark` (every `-alt` → `-dark` in `client/src` and the design system docs; `--secondary` and `--secondary-dark` swap values); h2 a solid `--secondary-dark`, no gradient; no monogram on character cards (the logo font is for the logo only); no delete button on the cards, and the card row leaves room for the card shadows; a Settings button in the editor footer opens a modal with Delete, which opens a second confirmation modal and then goes Home.
- [x] #79 **World library + switcher** (L) _(done 2026-12-17, PR #16)_ — worlds live in a browser library, no bundled world; a read-only default world; any world (even half-finished) can be active, with warnings; a current-world panel at the bottom of Home opens a Manage worlds modal (Use, Duplicate, Edit → designer, Delete; New world, Import). See "World library" in `design/modular-worlds.md`.
- [x] #63 **Designer shell** (L) _(done 2026-12-18, PR #17)_ — three panes, Edit/Test, step rail (add/reorder/rename/remove), save/export world. _After #79; opened from the Manage worlds modal's Edit._
- [x] #64 **Designer block forms + palette** (L) _(done 2026-12-18, PR #18)_ — a properties-drawer form for every block type (fills `designerForms`, with a completeness test like `playerViews`); a block palette to add blocks to a step; move up/down and remove blocks.
- [x] #80 **Designer: Paths & Talents** (L) _(done 2026-12-18, PR #19)_ — a "Paths & Talents" rail entry to add, edit and remove paths and talents (name, text, prerequisites, core talent), and talent pages on the canvas, using #64's forms. _After #64._
- [x] #81 **Button and designer polish** (S) _(done 2026-12-18, PR #20)_ — (1) Primary and danger buttons: text that isn't wrapped in an element shows black, because `Button.vue` sets the light color only on child elements (`.btn__content *`); set `color: var(--background)` on `.btn__content` itself (Manage worlds' Use/Delete buttons show it). (2) Remove the `mini` prop from `Button.vue` and every use (Manage worlds modal, the designer's buttons). (3) Canvas Edit badge in the designer: icon only (pen, keep the aria-label) with a pointer cursor. (4) Canvas block frame: the border keeps the hover/selected thickness (2px) at all times, so hovering only changes style and color, not size.
- [x] #82 **Designer Edit/Test toggle uses ButtonBar** (S) _(done 2026-12-18, PR #21)_ — Restore `ui/ButtonBar.vue` (removed in #71; take it from `521df8d^` or legacy) and build the designer's Edit/Test toggle from `ButtonBar` + `Button` with `pressed`, replacing the custom olive segmented control in `DesignerTopBar.vue`. Keep icons, `aria-pressed`, `data-mode`. List other hand-rolled controls as follow-ups, don't change them.
- [x] #83 **Replace hand-rolled buttons with ui/ components** (M) _(done 2026-12-18, PR #22)_ — Go through the raw `<button>`s listed under #82 in REVIEW.md; switch clear duplicates to `Button`/`ButtonBar`/other `ui/` components; report any that would need a new or custom component instead of building it (user approves those).
- [~] #84 **Clickable list-row/card component** (S) _(in progress: feat/84-clickable-row)_ — User-approved new `ui/` component for two-line or multi-state clickable rows that `Button` can't express; use it for `designer/BlockPalette.vue` items and `ui/PlusMinusList.vue` rows. After #83 merges.
