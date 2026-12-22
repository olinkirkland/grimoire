# Tasks

<!-- Next available ID: #159 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## P1 — Grimoire Worlds (branch `main`)

- [x] #154 **Designer header** (S): Exit moves to the far left, before the world name and Properties. Edit/Test is centered on the whole header width, however much sits on either side. The problems button drops its label: with no problems it shows a plain checkmark (`fa-check`, not the circled one), stays disabled, and has the tooltip "No problems" (make sure the tooltip still shows on the disabled button). With problems it shows the caution icon and the count; its tooltip lists up to 3 problems, then "+N other problems", and clicking it still opens the Problems panel. Save stays on the right.
- [x] #155 **Drag to reorder, no arrows** (S): every designer list that still has up/down arrow buttons (the shared list editor: Path talents, talent trackers, etc.) loses them and is reordered by dragging a grip, using the same drag-and-drop as list items and blocks (`components/designer/use-sortable.ts`). Trash stays. On the Path form, "Add talent" becomes "Add Talent", with a gap between the last talent and the button.
- [x] #156 **Hint panel: icon + darker text** (S): in `ui/FieldShell`, the hint keeps its panel background and italic text, but the text uses the full body-text color and gets a small (i) icon (`fa-info-circle`) on the left, with the text wrapping beside it rather than under it.
- [ ] #157 **Problems tooltip layout** (S): the Designer header's problems tooltip (`ui/Tooltip`, used with multi-line text) is narrow and center-aligned, so long messages wrap awkwardly. Left-align multi-line tooltip text and give it a wider max width (about 32rem), keeping short tooltips unchanged.
- [ ] #158 **Keyboard reordering** (M): every drag-to-reorder list (blocks on the canvas, steps in the rail, list items, `ui/ListEditor` rows) can only be reordered with a mouse. Make the drag grip focusable and let Alt+ArrowUp / Alt+ArrowDown move the focused row, keeping focus on it and announcing the new position via an aria-live region.
