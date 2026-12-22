# Codebase review

2026-12-22, `main` at `8b55f7c`. Covers `client/` only; `legacy/` is frozen. Paths are relative to `client/src/` unless they start with `client/` or name a root file.

## Summary

The code is in good shape: strict types, few import cycles, storage behind one module, and 748 passing tests. The weak points are one data-loss bug, no automatic checks, and small patterns copied between files as features landed one PR at a time.

**Fix first:** deleting a system from Manage Systems can permanently lose the characters made in it. A temporary test reproduced this.

## Top improvements, in order

| # | Improvement | Why | Size |
|---|---|---|---|
| 1 | Make world deletion one shared action | Fixes the data-loss bug | S |
| 2 | Run tests, build and Prettier in CI; add ESLint | Nothing checks a PR automatically today | S-M |
| 3 | Protect saves when two tabs are open | The second tab can overwrite the first one's changes | M |
| 4 | Share the small data helpers | The same guard is copied in 8 files, and list moves in 5 | S |
| 5 | Add `ui/ConfirmModal` | Seven files build their own confirm dialog | S |
| 6 | Add shared composables for dismissal and listboxes | Dropdowns, popovers and modals repeat the same listener code | M |
| 7 | Untangle shared types, `PageName` and `use-sortable` | Removes the import cycles and `ui/`'s dependency on the Designer | S |
| 8 | Define each block type in one place | A new block touches about 7 places, and the compiler doesn't check them all | M |
| 9 | Split `utils/` into folders | 59 files covering unrelated concerns sit in one flat folder | S |
| 10 | Share a component mount helper in tests | 24 test files define their own | S |

Items 1, 4, 5 and 7 are small and independent. Do 9 when no other branches are open, because it moves many files. ESLint is a new dependency, so it needs your approval.

## Details

### 1. World deletion loses characters (bug)

A character carries a small copy of its world, so it can still be read after the world is deleted. Before deleting, the Designer calls `characterStore.keepWorld(id)` to put that copy in memory (`components/pages/TheDesignerPage.vue`, `onDeleteWorld`). Manage Systems doesn't: `onDelete` in `components/modals/ManageWorldsModal.vue` only calls `worldStore.remove`.

What the temporary test showed:

1. Create a character in a custom world, then delete that world the way Manage Systems does. The saved copy is still intact.
2. Edit any other character. The whole list is saved again, this time with an empty world copy for the first character.
3. Reload. The first character is dropped as an invalid save.

With `keepWorld` called first, the character survived all three steps.

**Fix:** one `deleteWorld(id)` action that does both, used in both places, with the steps above as a regression test. The delete dialog is meant to keep these characters, so this breaks its intended behavior.

### 2. No CI and no linter

There is no `.github/workflows` folder and no ESLint config. The verify command runs only when someone remembers it.

- Add a GitHub Actions workflow for PRs and `main` that runs the tests, build and Prettier check.
- Add a `verify` script to `client/package.json`, so people and CI run the same command.
- Add ESLint with the Vue and TypeScript rules. Its import rules can also enforce layers, such as "`ui/` never imports from `designer/`".
- Move `prettier` and `sass-embedded` from `dependencies` to `devDependencies`.

### 3. Two tabs overwrite each other

`utils/storage-util.ts` reads everything once at startup and writes whole lists back. Nothing tells a tab that another tab has saved, so an older tab replaces the full character list with its own copy. This comes from reading the code; it wasn't reproduced.

- **Smallest fix:** a `BroadcastChannel` message after each save, so other tabs reload the list or show a notice.
- **Better base for online play:** store each character and world under its own key, so that a save touches only what changed.

Also check whether closing the page right after an edit can lose it: nothing flushes pending writes when the page is hidden.

### 4. Copied data helpers

- **`record()`**, which checks that a value is a plain object, is defined in 8 files: `schema/lenient-trim.ts`, `schema/lenient-world.ts`, and in `utils/` `catalog-issues`, `designer-catalog`, `designer-data`, `designer-draft`, `frame-draft` and `list-items`. Inline variants in `utils/missing-picks.ts` and `StatsView.vue` differ: they accept arrays.
- **Move and remove by index** is hand-written in `combo-box`, `designer-catalog`, `designer-draft`, `list-items` and `frame-draft`, with differing signatures.
- **"Next free name"** loops exist in `list-items` and `block-defaults`, beside `slug-id` and `unique-name`.
- **Collecting tags** is done twice: `allTags` (sorted) in `designer-data` and `draftTags` (unsorted) in `designer-catalog`.

**Fix:** `utils/record.ts` and `utils/array.ts` (`moveItem`, `removeAt`), one name helper and one tag collector.

The Designer store has a similar repeat: 17 `if (!draft.value) return` guards, often followed by the same "compute, compare, update, move the selection" steps. One `edit(fn)` helper would absorb most of them.

### 5. One confirm dialog

These files each build a modal with an open flag, Cancel and a danger button: `ItemActions`, `StepProperties`, `ManageWorldsModal`, `CharacterSettings`, `TheDesignerPage`, `TheHomePage` and `JsonInspector`. Deleting a world and deleting a character each exist twice.

**Fix:** `ui/ConfirmModal` with a title, message, confirm label and `confirm`/`cancel` events. The hidden file input for imports, in `ManageWorldsModal` and `TheHomePage`, could become a small shared component too.

### 6. Shared composables

- `ui/SelectInput`, `ui/Popover` and `ui/Modal` each add and remove their own listeners for outside presses or Escape.
- `ui/SelectInput` and `ui/ComboBox` each have their own keyboard, highlight and scroll logic for a listbox.
- `placeListbox` in `utils/select-listbox.ts` repeats the above/below rule in `utils/popover-placement.ts`.

**Fix:** a `composables/` folder with `useEventListener`, `useDismiss` and `useListbox`. This also shrinks some of the largest files: `SelectInput` is at 300 lines and `ComboBox` at 294, against a guideline of about 300.

### 7. Import direction

- `ui/ComboBox` and `ui/ListEditor` import `useSortableList` from `components/designer/`. Move it to `composables/`.
- The app's one runtime cycle runs from the router through `TheHomePage` and back to the router, partly for the `PageName` enum. Give `PageName` its own file. The character controllers also use the router itself, so pass it in or import it lazily there.
- The Designer action files and `designer-store` import each other's types, as do `blocks/designer/index.ts` and its forms. Moving those types to their own files fixes both.
- `schema/` and `blocks/` import each other (13 imports each way, counting types), and both use `utils/`. Pick a direction, such as `blocks` → `schema` → basic helpers, and let ESLint enforce it.

### 8. One definition per block type

A new block touches its module, two parallel lists in `blocks/leaf-blocks.ts`, `leaf-views.ts`, `blocks/designer/index.ts`, `utils/block-defaults.ts` and the translations. The compiler catches a missing view, form or default. It doesn't catch a type missing from one of the parallel lists or from the translations.

**Fix:** keep the config and default in the block's own module, derive both lists from one array, and add a test that every type has its translations. Views and forms can stay in their typed maps.

### 9. Folders for `utils/`

Suggested split: `utils/designer/` (draft, catalog, frames, list items), `utils/character/`, `utils/storage/` and `utils/ui/`, with the generic helpers left at the top. Move the test helpers (`test-storage.ts`, `select-input-test-helper.ts`) to a `test/` folder.

`TheDesignerPage.vue` would benefit from a split too. It holds the layout, five dialogs, deletion, the unsaved-changes guard and selection handling. A `useUnsavedGuard` composable is a good first cut.

### 10. Tests

24 test files define their own `mount()`, and 44 call `createApp()`. One `mountComponent` helper covering Pinia, i18n and cleanup would replace most of that.

Some files have no test that names them, though page tests may cover them: the three Designer action files, `schema/lenient-trim.ts`, `controllers/open-character.ts`, `controllers/start-character.ts`, `StatsView` and `TrackerView`. Start with `lenient-trim`: it handles outside data and has six `as unknown as` casts.

## Small cleanups

- **Unused component:** `components/ui/ListCard.vue` isn't imported anywhere.
- **Old migration:** `migrateDraft` in `store/character-store.ts` looks dead, because the old localStorage data it was written for is now deleted unread. Confirm, then remove it and its tests.
- **Unused translations:** `Inspector.no-world`, `Create.title`, `Create.next`, `SheetPage.no-world`, `Designer.problems`, `Designer.Field.lists`, `Designer.Field.add-list`, `Designer.Field.target`, `Designer.Field.target-hint` and `Designer.Catalog.also`.
- **Misleading name:** the default world that ships with the app is `worlds/test-world.json`.
- **Hand-styled controls:** `WorldSettingsForm.vue` has its own input and textarea, `TheSheetPage.vue` its own link field, and `RailListItem.vue` its own button. `AGENTS.md` asks for `ui/` components.
- **Fixed colors:** `FrameView`, `CanvasBlockFrame`, `Bubble`, `Popover`, `Modal`, `ThemeCard` and `Tooltip` have hard-coded colors that ignore the theme. Check these after #179 merges, since it changes theme styles.
- **Outdated rule:** `AGENTS.md` protects `client/src/types/types.ts`, which doesn't exist. The shared shapes live in `schema/` and `blocks/`.

## What to keep

- No `any`, `@ts-ignore`, non-null assertions or TODO comments turned up in app code.
- Saved data goes through `storage-util.ts` and `idb.ts`. Writes are queued per key, and a failed read blocks overwriting.
- Draft edits are pure functions that return new documents, which keeps them easy to test.
- Imported worlds load leniently, with strict error reporting beside that.
- Scan tests enforce the project's own rules on tooltips, autofill and disabled cursors.

## Not worth changing now

**Editing speed.** Each Designer edit re-validates the whole world, which looked like a risk. Measured in Node on this machine with the default world, it takes about 0.7 ms (1.1 ms at the 90th percentile), and turning the document into text takes 0.03 ms. Vue's own rendering wasn't measured. Revisit only if a much larger world feels slow.

**Bundle size.** The main script is about 150 KB gzipped, and every page except Home loads on demand.

## How this was checked

The findings come from reading the code, plus scripts for the import graph, file sizes, duplicates and unused translation keys. The bug in item 1 and the timings in "Editing speed" come from temporary files that have been removed. No app code changed, and no browser was used. The in-progress Haunted City work (#179) isn't included.
