# Tasks

<!-- Next available ID: #267 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## Notes for the next session

- **Sheet decisions (final):** paper is the sheet and play happens in pencil; the app only previews and prints it. Free grid; long content shrinks, then continues on an extra page; only owned talents print; Letter and A4, half-size booklets later.
- **Style exceptions (approved 2026-12-23):** only these may set their own text size or opacity in a component: the printed sheet (`components/sheet/`), animations and overlays (fades, the background pattern), icon and picture sizes in `components/ui/`, and large display numbers (stat values). Any other exception needs the user's approval. Moving all styles into `components/ui/` was offered and not chosen.
- **Suggested next:** finish the open tasks, then groom `IDEAS.md`. #200 is in `longterm-ideas.md`.
- **Known limit, left as is:** a shared character doesn't carry its system's sheet, so someone without that system sees a message instead. Fixing it changes the saved-character format, which needs user approval.
- **Not tasks yet:** the remaining small cleanups in `codebase-report/codebase-review.md`. `future-plans-report/future-plans.md` predates the paper sheet decision, so its sheet parts are out of date.

## P1 — Grimoire Worlds (branch `main`)

- [x] **[S]** #258 Text toolbar without Undo and Redo — they duplicate the top bar's. Ctrl+Z and Ctrl+Y keep working while typing.
- [x] **[M]** #259 Insert a variable from a dialog — replaces the popover: a search field and the system's binds, including the parts of Stats and Pick and Reject answers. A click inserts one at the text cursor.
- [x] **[S]** #260 Pick a variable in a combo box — replaces the dialog of #259: the Variable button opens a combo box right under the text toolbar, with the binds shown as code. Picking one inserts it right away.
- [x] **[S]** #261 Markdown mode in a code font — the text area can't hold a `<code>` element, so it uses the same font.
- [x] **[S]** #262 Variable combo box inside the text header — it opens as a second row under the Bold and Italic buttons, within the text area's own frame and padding, and moves the text down instead of covering it.
- [x] **[S]** #263 Frame style as a button bar — None, Plain and Glass as three buttons, like the Layout field below it, instead of a dropdown.
- [x] **[S]** #264 No bold on a dropdown's selected item — the highlight and check mark stay.
- [x] **[M]** #265 Insert a variable from a dialog again — replaces the combo box in the text header (#260, #262). The dialog's combo box lists the binds as code and also takes a typed variable. A badge at the end of the input says VALID (green) when the variable is in the list, else INVALID (yellow); none while it is empty. Insert works for both; Cancel and Escape insert nothing.
- [ ] **[M]** #266 Rich text editor in every formatted field — Pick and Reject's Prompt and Example, a suggestion's Instructions, a path's Description, a talent's Text and Growth, a list item's Description, a stat's Description and the system's Description. No variable button there, since only Text blocks fill in variables. The bold and italic hints go away; the rest of a hint stays.
