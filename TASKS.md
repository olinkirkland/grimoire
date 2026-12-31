# Tasks

<!-- Next available ID: #279 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## Notes for the next session

- **Sheet decisions (final):** paper is the sheet and play happens in pencil; the app only previews and prints it. Free grid; long content shrinks, then continues on an extra page; only owned talents print; Letter and A4, half-size booklets later.
- **Style exceptions (approved 2026-12-23):** only these may set their own text size or opacity in a component: the printed sheet (`components/sheet/`), animations and overlays (fades, the background pattern), icon and picture sizes in `components/ui/`, and large display numbers (stat values). Any other exception needs the user's approval. Moving all styles into `components/ui/` was offered and not chosen.
- **Suggested next:** finish the open tasks, then groom `IDEAS.md`. #200 is in `longterm-ideas.md`.
- **Known limit, left as is:** a shared character doesn't carry its system's sheet, so someone without that system sees a message instead. Fixing it changes the saved-character format, which needs user approval.
- **Not tasks yet:** the remaining small cleanups in `codebase-report/codebase-review.md`. `future-plans-report/future-plans.md` predates the paper sheet decision, so its sheet parts are out of date.

## P1 — Grimoire Worlds (branch `main`)

- [ ] **[M]** #278 Design of the Choice block — a "Design" field with two options. Tiles (default): today's tiles with a very small gap between them, each with its own full border, which it keeps when selected. List: a vertical table, one option per row, with the name in bold at the left and the description right-aligned. Both work in every theme.
