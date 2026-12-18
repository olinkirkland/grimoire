# Tasks

<!-- Next available ID: #81 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## P1 — Grimoire Worlds (branch `grimoire-worlds`)

Design: `design/modular-worlds.md`. Workers branch from `grimoire-worlds` (not `main`) and are reviewed into it. Thin slice: Fighter + Wizard, no Arcs/Bonds/Review step.

- [x] Manual tests with the user — done 2026-12-17 (findings in `REVIEW.md`); the step row on a real phone is still to check.
- [x] #78 **Manual-test fixes** (L) _(done 2026-12-17, PR #15)_ — colour tokens renamed `-light` / base / `-dark` (every `-alt` → `-dark` in `client/src` and the design system docs; `--secondary` and `--secondary-dark` swap values); h2 a solid `--secondary-dark`, no gradient; no monogram on character cards (the logo font is for the logo only); no delete button on the cards, and the card row leaves room for the card shadows; a Settings button in the editor footer opens a modal with Delete, which opens a second confirmation modal and then goes Home.
- [x] #79 **World library + switcher** (L) _(done 2026-12-17, PR #16)_ — worlds live in a browser library, no bundled world; a read-only default world; any world (even half-finished) can be active, with warnings; a current-world panel at the bottom of Home opens a Manage worlds modal (Use, Duplicate, Edit → designer, Delete; New world, Import). See "World library" in `design/modular-worlds.md`.
- [x] #63 **Designer shell** (L) _(done 2026-12-18, PR #17)_ — three panes, Edit/Test, step rail (add/reorder/rename/remove), save/export world. _After #79; opened from the Manage worlds modal's Edit._
- [x] #64 **Designer block forms + palette** (L) _(done 2026-12-18, PR #18)_ — a properties-drawer form for every block type (fills `designerForms`, with a completeness test like `playerViews`); a block palette to add blocks to a step; move up/down and remove blocks.
- [~] #80 **Designer: Paths & Talents** (L) _(in progress: feat/80-paths-talents)_ — a "Paths & Talents" rail entry to add, edit and remove paths and talents (name, text, prerequisites, core talent), and talent pages on the canvas, using #64's forms. _After #64._
