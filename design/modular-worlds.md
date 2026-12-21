# Modular Worlds: architecture and thin-slice plan

Status: **draft, decisions mostly settled** (2026-12-16). Branch: `grimoire-worlds` (branched from `main` at `f238dea`).

## Goal

Rebuild Grimoire so that a **World** (a JSON document) defines the whole character-creation flow, its content and the printed sheet. Nothing about a step, a path, a talent or a sheet section is hard-coded. A **World Designer** edits that JSON visually. The current app moves to `legacy/client/` and stays runnable for reference.

We start with a **thin end-to-end slice**: one test world with the Fighter and Wizard and a few talents. It runs the flow from world JSON → creation steps → character → sheet → designer, without worrying about content coverage.

## Decisions

| #   | Question                        | Decision                                                                                                                                                                                                                            |
| --- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Where does the old app go?      | Move the whole `client/` package to `legacy/client/` (still builds and runs). Scaffold a fresh `client/`, copying reusable `ui/` pieces. The server also moved to `legacy/server/` (2026-12-17); the new app has no server for now. |
| 2   | Where does game text live?      | **Confirmed (2026-12-16):** plain English inside world JSON; i18n only for the app's own interface text. See "Game text and i18n" below.                                                                                            |
| 3   | Are `bind` and `source` enough? | Yes for the slice; no conditions or formulas. See "Links between blocks".                                                                                                                                                           |
| 4   | Slice scope                     | No Arcs, no Bonds, no Review step. Add a **read-only JSON tree overlay** opened with the tilde key (see below).                                                                                                                     |
| 5   | Snapshots                       | A character embeds the definitions of the steps, blocks and talents it uses, so share links and imports work without the world. Measure size once save/share exists.                                                                |
| 6   | Workflow                        | Workers branch from `grimoire-worlds` and are reviewed into it with the user's approval. `main` stays deployable and is merged into `grimoire-worlds` now and then.                                                                 |

## Three layers

```
World ──► Steps ──► Blocks
  │                   ▲
  ├─ lists            │  (blocks read lists and other fields)
  └─ paths ──► talents ──► blocks + trackers
```

(The world's sheet layout was removed on 2026-12-17, together with the sheet; see [Sheet](#sheet).)

1. **World:** settings, content lists, paths, talents, an ordered list of steps, labels and (later) the theme. (The sheet layout is removed for now; see [Sheet](#sheet).)
2. **Step:** `{ id, label, blocks[] }`. Steps are data, so a world can add, remove, rename and reorder them. No step is special in code.
3. **Block:** the only unit written in code. Blocks have no `id` (removed 2026-12-20, #116); a block is found by its position and its `bind`. Each **block type** is one module with four parts:

| Part              | What it is                                                                      |
| ----------------- | ------------------------------------------------------------------------------- |
| **Config schema** | Typed settings and a validator for the block's JSON.                            |
| **Player view**   | The input the player uses during creation.                                      |
| **Designer form** | The properties-drawer form that edits the block's config in the World Designer. |
| **Sheet view**    | _Removed for now (2026-12-17), to be redesigned with the sheet._                |

Adding a new block type is code. Using one is pure JSON. Because every block type ships its designer form, every creation page gets its design page for free.

**Where the parts live** (decided 2026-12-17): the block module in `client/src/blocks/` holds the config schema, its links and its value schema, and has no Vue code. The views are listed per surface, keyed by block type: player views in `client/src/components/blocks/player/index.ts` and designer forms in `client/src/components/blocks/designer/index.ts` (#64; each type's default block for the palette is in `client/src/utils/block-defaults.ts`). A test checks that every block type has an entry in each list. This lets the player flow and the designer be built in parallel. (Sheet views lived in `client/src/components/blocks/sheet/index.ts` until the sheet was removed on 2026-12-17; the redesigned sheet will bring its own surface.)

## Block catalogue

Taken from what today's steps use (legacy `client/src/components/steps/`).

| Block                     | Purpose                                                                                                                | Today's uses                                              | Reuses from legacy `ui/`   |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | -------------------------- |
| `text`                    | Instructions, with an optional badge ribbon (free text, three colours)                                                 | every step                                                | `ReferenceCard`, `Card`    |
| `text-field`              | One labelled input                                                                                                     | name, heritage name, weapon origin                        | `InputGroup`               |
| `text-list`               | N inputs (fixed or growable)                                                                                           | 3 features, spell theorems                                | `InputGroup`               |
| `choice`                  | Pick N of M cards; an option may carry a payload (e.g. 3 wises) that fills other fields                                | backgrounds, weapon style, path picker, curated heritages | `ToggleCard`, `PickList`   |
| `plus-minus`              | Pick N "you are" and M "you aren't" from one list                                                                      | traits, desires                                           | —                          |
| `crucible`                | Click or roll a word from 1+ lists into a target field                                                                 | heritage, look, weapon origin, theorem words              | `CrucibleCard`, `ListCard` |
| `stats`                   | Base value, points to spend, max per stat                                                                              | Stats step                                                | —                          |
| `talent-picker`           | The core talent is given automatically, then N picks; its `mode` is path-only, open, or open with talent prerequisites | Talents step                                              | —                          |
| `tracker`                 | Boxes / die pool / counter: shape, count, growth boxes, label                                                          | all 57 tracker uses today (39 checkboxes, 18 pools)       | `Bubble`                   |
| `frame`                   | A panel (plain card or glass) around other blocks; one level deep                                                      | groups related fields on a step or talent page            | `Card`                     |
| _later:_ `repeat`         | A repeating group of blocks (one per PC, per creature…)                                                                | bonds, arcs, Monster Menagerie                            | —                          |
| _later:_ `name-generator` | Markov name lists                                                                                                      | name step                                                 | `NamePicker`               |

Anything that truly doesn't fit later gets a `builtin` block that names a code component. This is an escape hatch, not the default.

### Frames (decided 2026-12-18, #105)

A `frame` is a block that holds other blocks in its own `blocks` list and draws one panel around them. Its `style` is `plain` (a card) or `glass` (a translucent card with `backdrop-filter: blur(2px)`). The blocks inside drop their own panel and padding; the frame provides it.

- Frames go **one level deep**: a frame inside a frame fails validation ("A frame can't hold another frame").
- Frames have **no name**. The designer calls them "Frame 1", "Frame 2"… by their position among the frames of the step or talent page.
- Frames are allowed in steps and on talent pages.
- Everything that walks blocks sees the blocks inside frames: binds and answers, missing picks, talent pickers and talent pages, cross-refs and problems, the world snapshot. A block inside a frame has the JSON path `steps[0].blocks[1].blocks[2]` (or `talents[0].blocks[1].blocks[2]`).
- The snapshot keeps a frame only with its filled blocks, and drops a frame left with none.
- In the designer, blocks drag into and out of a frame by their drag handles; a frame itself never drops into another. A block inside a frame shows "Inside Frame N" with a button that selects the frame; the frame's properties list its blocks and its style.

```json
{
    "type": "frame",
    "style": "glass",
    "blocks": [
        { "type": "text-field", "label": "Name", "bind": "name" },
        { "type": "text", "body": "Pick a name your people would know." }
    ]
}
```

## Links between blocks

Every input block declares where its value lives, and blocks connect in only three ways. There are **no conditions, formulas or scripts**: once the JSON needs `if`, the designer turns into a programming tool.

- **`bind`** says where a block **writes** its answer on the character. A `text-list` with `"bind": "talents.spellcraft.theorems"` stores the four theorem names there.
- **`source`** says where a block **reads its options** from. It is either a world list (`"lists.weapon-styles"`) or another answer already on the character (`"talents.spellcraft.theorems"`). The second form is how Mastered Theorem lets you pick one of the theorems you just wrote in Spellcraft. A `choice` may list several sources (`"source": ["talents.spellcraft.theorems", "talents.arcane-training.theorems"]`); their options are offered together, without repeats, so Mastered Theorem offers the theorems of whichever spellcasting talent the character holds. Every entry is checked like a single source.
- **Lists** (`lists`, renamed from `tables` on 2026-12-18) are 1D columns of `items`. An item is a plain word (its own id and label) or an object `{ id, label, text?, payload? }`; picking an item with a payload writes those values into other binds (a background's three wises). A crucible block only displays lists: it rolls or picks a word from each. A list may also have an optional `tags` list (ids like path and talent tags): editor-only labels that help find lists in the Designer's Data search; they never count for `tag` prerequisites. The choice block's `filterBy` and per-item `tags` were removed on 2026-12-18; tags return later as a global feature (#108).

Anything beyond these three (for example "show this block only if you picked Wizard") is out on purpose until a concrete case needs it.

A character in the new app is therefore generic:

```json
{
    "schemaVersion": 1,
    "id": "…",
    "worldId": "test-world",
    "worldSnapshot": { "…": "the definitions this character uses" },
    "fields": {
        "identity.name": "Ilsa",
        "heritage.wises": ["cartography", "local spirits", "lost relics"],
        "path": "wizard",
        "talents.chosen": ["spellcraft", "countermagic"],
        "talents.spellcraft.theorems": ["Flaming Claw", "Slime Wall", "Dazzling Aura", "Dominion"]
    }
}
```

Values are validated against the block definitions on load (imports, share links, localStorage).

### The world snapshot

`worldSnapshot` holds the part of the world this one character needs, so an exported file or a share link can be read without that world (`client/src/utils/world-snapshot.ts`). It is rebuilt from the live world every time the character is saved, exported or shared:

```json
{
    "world": { "id": "test-world", "name": "Test World", "version": "…" },
    "steps": [{ "id": "path", "label": "Path", "blocks": ["only blocks whose bind the character fills"] }],
    "talents": ["the full definitions of the talents taken (or whose blocks hold an answer)"],
    "paths": ["only the paths the answers name"],
    "lists": { "backgrounds": { "label": "…", "items": ["only the items the answers name"] } }
}
```

Snapshots made before 2026-12-17 also carry a `sheet` key (the world's sheet layout); the reader ignores it, so those files and share links still load. New snapshots don't write it.

Text blocks, unused talents, other paths and unpicked list items are left out. A character of the live world is always checked against the live world; the snapshot is used only when its `worldId` is a different world, and then it is rebuilt into a world (`snapshotWorld`) to validate the answers. Such a character can be viewed (shared link) but not added to the saved list, which only keeps characters of the live world. For the test world the snapshot of a full Wizard (the sample character) is about 6 KB of JSON, and its share link is about 3,300 characters (about 620 without the snapshot); dropping the sheet layout on 2026-12-17 saved about 120 characters.

### Share links

`/sheet/shared#<payload>`: the character JSON, compressed with the browser's `CompressionStream('deflate-raw')` and written as base64url (`client/src/utils/share-link.ts`). The payload sits in the fragment, so it never reaches a server.

## Talents

Book page numbers were removed from the format (2026-12-18): paths, talents and `text` blocks no longer have a `page` field. Old documents that still carry one are cleaned when they load.

**Talents sit on paths** (decided 2026-12-18, #100). A talent no longer names its path; it only says whether it is a core talent (`core`). A path names its core talent (`coreTalent`, required, must be a talent with `"core": true`) and, optionally, the other talents that belong to it (`talents`, non-core ids). Each path has one core talent, and one core talent may serve several paths (a Knight and a Fighter could share Weapon Mastery). A non-core talent no path lists belongs to no path: `open` modes still offer it, `path-only` never does.

```json
{
    "id": "wizard",
    "name": "Wizard",
    "description": "…",
    "coreTalent": "spellcraft",
    "talents": ["alchemist", "archivist", "countermagic", "mastered-theorem"],
    "tags": ["spellcaster"]
}
```

A path may also carry an optional `tagline` (renamed from `also` on 2026-12-20, #113): a short italic line under its name, such as "Blademaster, Warrior, Sergeant".

Validation (and the World Problems list) flags a `coreTalent` that is missing or not a core talent, and a `talents` entry that is missing or is a core talent. When a world loads leniently, a bad `talents` entry is dropped on its own; a bad `coreTalent` drops the path.

```json
{
    "id": "mastered-theorem",
    "name": "Mastered Theorem",
    "core": false,
    "text": "Choose one of your spell theorems…",
    "growth": null,
    "prerequisites": [{ "kind": "tag", "tag": "spellcaster" }],
    "trackers": [{ "type": "tracker", "label": "Use", "kind": "boxes", "count": 1 }],
    "blocks": [
        {
            "type": "choice",
            "label": "Mastered theorem",
            "source": ["talents.spellcraft.theorems", "talents.arcane-training.theorems"],
            "pick": 1,
            "bind": "talents.mastered-theorem.theorem"
        }
    ]
}
```

### Text blocks (decided 2026-12-18, #100)

A `text` block is a `body` (rich text) with an optional badge ribbon: `badge` is free text (empty or missing means no ribbon) and `badgeColor` is `primary`, `secondary` or `surface` (the default). The ribbon colours are the design tokens `--primary`, `--secondary` and `--surface-dark`. There is no `title` or `variant` any more; a heading goes in the body as bold text. New text blocks in the designer start with the badge "Guide".

```json
{ "type": "text", "badge": "Optional", "badgeColor": "secondary", "body": "**Spell theorems**\nYou know four…" }
```

### Older documents

There is no conversion from the format before #100 (decided 2026-12-18): a saved world or character snapshot whose talents still name a `path`, or whose text blocks still carry `title` or `variant`, fails strict validation and loads leniently with problems.

A talent with `blocks` gets its own page in the flow, right after the step holding the `talent-picker`. Weapon Mastery and Spellcraft work this way today.

### Talent rules (decided 2026-12-17)

In Grimwild any path can take any talent, but talents belong to paths, and some groups prefer class-style lists. The talent picker's `mode` says how a world's talent list works, and `picks` says how many talents the player picks besides the core talent:

| `mode`                    | Offers                                                                            |
| ------------------------- | --------------------------------------------------------------------------------- |
| `path-only`               | Only the talents your path lists. Their prerequisites still apply.                |
| `open`                    | Any talent; only the core talent is bound to its path. Prerequisites are ignored. |
| `open-with-prerequisites` | Any talent whose prerequisites hold. The test world.                              |

Core talents are never picked, only given: the character gets their path's `coreTalent`. Talents the path lists come first in the picker, and each talent card names the path that lists it (the character's own path if it does). (`mode` replaced the earlier per-group `scopes`.)

**Prerequisites** sit on each talent: `prerequisites` is a list of rules that must all hold. None (or an empty list) means always available. A rule is one of:

```json
{ "kind": "path", "path": "wizard" }
{ "kind": "talent", "talent": "arcane-training" }
{ "kind": "tag", "tag": "spellcaster", "not": true, "message": "Not for spellcasters: you already cast spells." }
```

- `path`: the character follows that path. `talent`: they hold that talent (core or picked). `tag`: their path or one of their other talents gives that tag.
- **Tags** come from the optional `tags` list on paths and talents (list tags don't count; Spellcraft and Arcane Training give `spellcaster`).
- `"not": true` turns the rule around (not this path, not with this talent, not with this tag).
- A talent never counts towards its own rules, so Arcane Training can give `spellcaster` and still forbid it: a Fighter may take it, a Wizard (Spellcraft gives `spellcaster`) may not. That is its "[Prohibited: Wizard]".
- **Messages** are generated from the rule by the app (i18n): "Needs Spellcraft", "Not for the Wizard path", "Needs spellcaster", "Not for characters with spellcaster". A rule's optional `message` (game text) replaces it. Tags have no labels yet, so they show as written.

**In the picker** a talent whose prerequisites aren't met stays in the list: its name and source dimmed to 40%, the "+ Add" button disabled, and a lock button to its left. The lock opens the messages: a popover on desktop, a modal on mobile (`components/ui/LockPopover.vue`). A "Show unavailable talents" checkbox (on by default) hides or shows those talents. Prerequisites are checked before free picks, so the lock shows even when every pick is made. A talent that would break the prerequisites of one you hold can't be added either ("Can't be taken with Arcane Training").

**When a prerequisite stops holding** (you drop Arcane Training, or switch paths), the dependent pick is removed when the picks are synced (`syncTalentPicks` in `client/src/utils/talent-picks.ts`), and its answers are pruned like any talent you no longer hold. A prerequisite can be met by a pick anywhere in the list; when picks clash, the later one goes.

**Validation**: a rule must name an existing path or talent, or a tag some path or talent gives, and a talent can't be its own prerequisite; all are world errors with JSON paths.

## Steps

```json
{
    "id": "background",
    "label": "Background",
    "blocks": [
        { "type": "text", "body": "Your background represents your profession or social class…" },
        {
            "type": "choice",
            "source": "lists.backgrounds",
            "pick": 1,
            "bind": "background",
            "allowCustom": true
        }
    ]
}
```

A world's `steps` array is the flow.

## Sheet

**Removed for now (2026-12-17), to be redesigned from scratch.** The first version had a fixed frame of regions filled from a world `sheet` section, a per-block sheet view for every block type, and print CSS; all of that (the renderer, the sheet views, the world's `sheet` section and the snapshot's copy of it) was taken out, and the old code stays in git history. The character page (`/sheet/:characterId`, `/sheet/shared#…`) stays: it shows the character's name, a short "coming later" message, and Home, Edit, Export, Copy share link and Save to my characters. Print is gone until the new sheet.

## JSON inspector (tilde overlay)

A developer and designer aid, available everywhere in the new app:

- Press **`~`** (Backquote key) to toggle a full-screen overlay. **Esc** closes it.
- It's ignored while focus is in a text input, so typing a tilde still works.
- It shows an **interactive, read-only tree graph** with tabs for:
    - the current **world** JSON;
    - the current **character** JSON;
    - the current **step** definition, when one is open.
- Nodes expand and collapse; arrays and objects show their child counts. There's a search box that highlights matching keys and values, and a "copy path" action on each node (e.g. `steps[2].blocks[1].bind`).
- It's built as a reusable `ui/` component (props in, no store access); a small feature wrapper feeds it the stores.

## Game text and i18n

**Today's rule (`AGENTS.md`):**

- "All user-facing UI strings go through vue-i18n (`client/src/i18n/locales/en/translations.json`)."
- "Game data lives in `client/src/assets/data/*.json`; don't hardcode game content in components."

In practice this means game text sits in `translations.json`: its `Step` section holds about 2,700 strings (talent names, rules text, step instructions), and `Sheet` holds about 115. The data JSON files hold lists and ids.

**Rule for `grimoire-worlds` (confirmed 2026-12-16):**

- All game content (step labels and instructions, talent names and text, list items, sheet labels) lives as plain English in the world JSON, so the designer can edit it.
- vue-i18n keeps only the app's own interface text (buttons, menus, errors, designer UI).
- Translating a world becomes a world-level concern later (for example a translated copy of the world).

## World library (decided 2026-12-17)

There is no bundled world. Worlds live in a **world library** in the browser (localStorage, through `utils/storage-util.ts`), and exactly one is **active**: new characters are made in it.

- **Default world:** shipped with the app (today's `test-world.json`) and always in the library. It is **read-only**: it can be used and duplicated, not edited or deleted.
- **Half-finished worlds:** any world can be active, even an empty or invalid one. The creation flow skips the steps and blocks it can't use and shows a notice listing the problems, so a world can be tested while it is being built.
- **Home:** a panel at the bottom shows the current world, with a **Manage worlds** button opening a modal.
- **Manage worlds modal:** lists every world, marking the active one. Each row has **Use this world**, **Duplicate**, **Edit** (opens the World Designer; not on the default) and **Delete** (not on the default). Above the list: **New world** (named "Untitled World", with one empty step) and **Import** (a world `.json` file). The modal is the only way into the designer.
- **Characters:** Home shows every character, from every world. Opening one made in another world asks first ("This character belongs to {world}. Switch to that world?"); if its world is gone, it opens on its character page only.
- **Deleting a world** warns how many characters were made in it; they stay (character page, export, share) but can't be edited. Deleting the active world makes the default active.

## Themes (decided 2026-12-18, #107)

A world may name the theme the app shows while it is active: an optional top-level `theme`, one of `grimwild-light`, `grimwild-dark`, `high-fantasy` or `woodland` (`"theme": "woodland"`). Without one, the world shows **Grimwild Light**, today's look. Older saved worlds need no change. The lenient loader drops an unknown value (the world falls back to Grimwild Light); the strict check lists it as a problem. World Settings picks it as **Default Theme**.

Each theme sets the colour tokens and the logo, title and body fonts (`assets/scss/variables.scss` for Grimwild Light, `themes.scss` for the rest, as designed in `design/variations/themes.html`); the active one is a `data-theme` attribute on `<html>` (`utils/theme.ts`). **The theme always comes from the active world**: its `theme`, else Grimwild Light. There is no player-wide theme or override (decided 2026-12-18). App **Settings** (a button on Home) only lists the saved characters and worlds with their estimated sizes.

## World Designer (after the player side works)

Per `_prompts/world-builder-wysiwyg.md`: desktop ≥1024px, three panes.

- **Step rail:** add, reorder, rename and remove steps; Paths & Talents.
- **Data mode** of the left panel: one category at a time (Paths, Core talents, Talents, Lists; there is no "All"), a search box, and Add buttons per category. A list is edited in the properties panel: one row per item (label, a 2×3-dot grip to drag it, an expand button for its optional text and payload, remove) and Add item. Adding an item shows its category. The path form picks the core talent and the path's talents; the talent form has no path field.
- **Live canvas:** renders the real player blocks from the draft world.
    - Edit mode: dashed outlines; click a block to select it, click outside it or press Escape to let it go.
    - Test mode: click through it like a player.
- **Properties drawer:** the selected block's designer form, plus a block palette to add blocks.
- **Top bar:** World Settings (a dialog), Save, Export JSON, Exit.

Themes (`_prompts/builder-theme.md`) come later.

## Thin slice

**Test world** (`test-world.json`):

- **Steps:**
    - Heritage: `crucible` + `text-field` + `text-list` (3 wises).
    - Background: `choice` with wise payloads.
    - Personality: `plus-minus` ×2, `text-list` (features), `crucible`.
    - Path: `choice` of Fighter or Wizard.
    - Talents: `talent-picker` + talent pages.
    - Stats.
- **The end of the flow is the sheet**; there is no separate Review step. (Until the new sheet, the Done page's button opens the character page.)
- **Fighter:**
    - Weapon Mastery: `choice` + `text-field` + `crucible`, plus a box tracker with growth boxes.
    - Bulwark: pool.
    - Tactician: one box.
- **Wizard:**
    - Spellcraft: `text-list` + `crucible`, two box trackers with growth.
    - Countermagic: pool.
    - Mastered Theorem: a `choice` sourced from Spellcraft, which tests `source`.
- **Plus:** the tilde JSON inspector.
- **Left out of the slice:** Arcs, Bonds, names (need `repeat` / `name-generator`), the Review step, themes, curated heritages and the Home page redesign.

## Proposed task order on `grimoire-worlds`

1. **Legacy move + fresh client shell** (M):
    - Move `client/` to `legacy/client/` and keep it building.
    - Scaffold the new `client/` (Vite, Vue, Pinia, router, Tailwind, Prettier, Vitest) and copy the reusable `ui/` pieces.
    - Add an empty Home page.
    - Update the root scripts, `AGENTS.md` paths and the verify commands.
2. **World schema + validator + block registry** (M):
    - TypeScript types and validators for World, Step, Block, Talent, Sheet and Character.
    - The registry interface (config, player view, designer form, sheet view).
    - `test-world.json`.
3. **JSON inspector overlay** (S): the tilde overlay above. It's small and helps every later task, so it goes early.
4. **Player renderer + creation flow** (L): step renderer, block player views for the catalogue (minus later ones), `bind`/`source`, talent pages, and a character store with a new localStorage key.
5. **Sheet renderer** (M): frame + regions, block sheet views, trackers, print. Can run beside 4 once 2 is merged. _(Built, then removed on 2026-12-17 to be redesigned; see [Sheet](#sheet).)_
6. **Save / export / share** (M): JSON export and import, a share link that carries the character in the URL; no shortener for now, and the character snapshot. It also adds the `/sheet` page and route, the Finish → sheet link, and switches the sheet's talent text to `RichText`.
7. **Designer shell** (L): three panes, Edit/Test, step rail (add, reorder, rename, remove), save and export the world.
8. **Designer block forms** (L): designer forms for every block type, the block palette, and Paths & Talents editing.

Tasks 1–3 run one after another. 4 and 5 can run in parallel.

## Still open

Nothing. Tasks 1–8 are tracked as #57–#64 in `TASKS.md`.
