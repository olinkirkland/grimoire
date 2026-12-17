# Tasks

<!-- Next available ID: #79 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## P1 — Grimoire Worlds (branch `grimoire-worlds`)

Design: `design/modular-worlds.md`. Workers branch from `grimoire-worlds` (not `main`) and are reviewed into it. Thin slice: Fighter + Wizard, no Arcs/Bonds/Review step.

- [x] Manual tests with the user — done 2026-12-17 (findings in `REVIEW.md`); the step row on a real phone is still to check.
- [~] #78 **Manual-test fixes** (L) _(in progress: feat/78-manual-test-fixes)_ — colour tokens renamed `-light` / base / `-dark` (every `-alt` → `-dark` in `client/src` and the design system docs; `--secondary` and `--secondary-dark` swap values); h2 a solid `--secondary-dark`, no gradient; no monogram on character cards (the logo font is for the logo only); no delete button on the cards, and the card row leaves room for the card shadows; a Settings button in the editor footer opens a modal with Delete, which opens a second confirmation modal and then goes Home.
- [ ] #63 **Designer shell** (L) — three panes, Edit/Test, step rail (add/reorder/rename/remove), save/export world. _After #78._
- [ ] #64 **Designer block forms** (L) — designer form per block type, block palette, Paths & Talents editing. _After #63._
