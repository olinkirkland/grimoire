# Tasks

<!-- Next available ID: #125 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## P1 — Grimoire Worlds (branch `main`)

Design: `design/modular-worlds.md`.

- [x] #119 **Hidden step ids** (S): the designer generates a step's `id` when the step is created and never shows or edits it; remove the "Step id: …" hint from Step Properties and its i18n key. `id` stays in the World JSON (create-flow URLs, saved character pages and the JSON inspector use it).
- [x] #120 **Talent properties in the drawer** (M): remove the "Talent properties" button from the talent page header on the canvas. On a talent page, put it at the top of the drawer, where Step Properties sits for a step; it opens Designer › Data with that talent selected, instead of the talent form in the drawer. Add a horizontal rule between the Step Properties section and the Block Palette (on normal steps and talent pages).
- [x] #121 **No "Add block" button** (S): remove the "Add block" button under the canvas and its i18n key. Blocks are added only by dragging from the palette; closing a selected block's drawer brings the palette back.
- [x] #122 **Choice block: no label** (S): remove `label` from the choice block format (schema, Choice designer form, player view and its heading style, test world, tests, i18n). No migration.
- [x] #123 **Delete means trash** (S): the remove buttons in `ui/ListEditor.vue`, `ui/ListItemRow.vue` and the player's `blocks/player/TextListView.vue` use the trash icon instead of X. Tag chips in `ui/TagPicker.vue` keep their small X; close buttons (modals, drawer, notices) stay X.
- [x] #124 **Full-width lone rail buttons** (S): in the designer's left rail (Steps / Data) and right rail (properties drawer and the forms shown in it), a button alone on its row uses `ui/Button`'s `full-width` prop: e.g. Remove step (`StepProperties.vue`), Talent properties (`PropertiesDrawer.vue`), Add item (`ListProperties.vue`), and any other lone rail buttons. Buttons that share a row (the frame bar's "Select frame", Duplicate/Delete pairs) and modal buttons stay as they are.
