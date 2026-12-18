# Grimoire design system

Taken from the legacy app (`legacy/client/src/assets/scss/` and its `components/`). The HTML file next to this one
(`design-system.html`) is the reference: open it in a browser. This file says the same thing in words and is updated
after the HTML. Status: **approved**; round 5 (new logo and title typography) approved 2026-12-17.

## Principles

- **A worn rulebook, not a web app.** Warm parchment surfaces, an olive ink accent, one slab serif for everything and a
  swash script only for the name. Nothing is pure white and almost nothing is pure color.
- **Every style means one thing.** Bold introduces a game term. Italic is an example, a choice or something the player
  typed. Uppercase labels a section or a table. Olive marks what is chosen, active or primary. A style that carries none
  of these meanings isn't used.
- **Quiet by default, loud when chosen.** Unpicked options sit in muted taupe; picking one turns it olive.

## Color

Paper tones layer from darkest (page) to lightest (card), so a card always lifts off the page. Olive is the only accent
for interaction; red is only for destroying things.

| Token              | Value                 | Use                                                                                       |
| ------------------ | --------------------- | ----------------------------------------------------------------------------------------- |
| `surface`          | `#ded9cf`             | The page behind everything, under the floral pattern.                                     |
| `background`       | `#edeae3`             | Cards, inputs, buttons, the step row. Text on dark fills.                                 |
| `surface-border`   | `#c4bfb2`             | Card borders, dividers, the button's under-shadow.                                        |
| `surface-dark`     | `#a5998d`             | Section titles, table and crucible headers, unpicked hints, input borders, ribbon badges. |
| `overlay`          | `rgba(0,0,0,0.05)`    | Inset areas inside a card: pick lists, table zebra rows.                                  |
| `primary-light`    | `#dde0d2`             | Fill of a selected card (path, toggle).                                                   |
| `primary`          | `#717854`             | Primary button, active step, selected text, typed input values.                           |
| `primary-dark`     | `#5c614b`             | Primary button edge and shadow, focus ring, link hover.                                   |
| `secondary-light`  | `#e6ddd0`             | New. Light bronze tint for bronze-marked cards or badges.                                 |
| `secondary`        | `#7d643f`             | New. Bronze, for bronze-marked accents.                                                   |
| `secondary-dark`   | `#5e4b2e`             | New. Dark bronze: the h2 title colour.                                                    |
| `ink`              | `#3a3228`             | New. Espresso: the logo colour only.                                                      |
| `danger` / `-dark` | `#7a2727` / `#4b1313` | Only buttons that delete or discard.                                                      |
| `text`             | `#000000`             | Body text.                                                                                |

Theme colors (`forest`, `blood`, `gold`, `mud`, `bone`, `tapestry`) are defined in legacy but barely used.

**Background:** `surface` with the floral pattern (`legacy/client/src/assets/images/floral.png`) tiled at 200px and 5%
opacity.

## Typography

Arvo carries the page; size, weight, case and color do the ranking. Two display faces mark identity: Grenze Gotisch for
the logo only, Piazzolla for h2 titles. Oleo Script Swash Caps is retired. The root size is 10px (`html { font-size: 62.5% }`), so
`1.6rem` = 16px.

| Role               | Style                                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Logo               | Grenze Gotisch 900 64px, UPPERCASE, 0.06em tracking, `ink`, 2.5px shadow `rgba(101,109,81,.38)`                                             |
| Title (h2)         | Piazzolla 700 25px, 0.03em tracking, line-height 1.25, solid `secondary-dark`, no gradient, drop shadow `1.5px 1.5px 0 rgba(110,88,55,.22)` |
| Section title (h3) | Arvo bold 24px, UPPERCASE, `surface-dark`                                                                                                   |
| Body (p)           | Arvo 16px, line-height 1.4                                                                                                                  |
| Secondary          | Arvo 14px: labels, "also known as", core talent line, badges                                                                                |
| Small heading      | Arvo bold 12px, UPPERCASE, 1px tracking, `surface-dark`                                                                                     |
| Caption (h4)       | Arvo 12px, 50% opacity, centered                                                                                                            |
| Ribbon badge (h5)  | Arvo 10px, UPPERCASE, 1px tracking, notched ribbon fill                                                                                     |

### What each emphasis means

- **Bold (`<strong>`): a game term**, the first time a rule word appears in instructions (traits, desires, path), the
  word "not" in an example, and numbers the player must count.
- **Italic (`<em>`): an example or a choice**: examples of what to write, every pick-list option, input placeholders,
  the "also known as" line, links.
- **Muted italic (`<em class="muted">`): a hint**, such as "e.g., Brave and rash, not quiet."
- **UPPERCASE: a label, never a sentence**: only section titles, crucible and table headers, ribbon badges. Running text
  and buttons stay in sentence case.

## Shape, space and depth

- **Radius** 5px everywhere; 1px borders.
- **Shadow** `shadow-sm` lifts cards (toggles, selected path, step row); `shadow-md`/`lg` are for modals and tooltips.
- **Spacing** cards pad 20px with 10px gaps; a step is a column of cards with 10px gaps, at most 960px wide.

## Components

- **Button**: the only 3D element. A darker slab under the face; pressing drops the face onto it. Variants: default,
  primary (one per view: the next step), danger, pressed, disabled (40% opacity), icon-only, XL (home call to action).
- **Modal** (decided: Tab style, variation 2 in `design/variations/modal.html`, task #94): a `background` card with
  `shadow-lg` over a 40% black backdrop. The `primary-dark` title sits on a `surface` folder tab rising from the top-left
  edge; the buttons rest right-aligned in a recessed `surface` tray at the bottom. Escape or a backdrop click closes it.
- **World panel**: a plain `background` card at the foot of Home: a `surface-dark` globe and "World" label, the world's
  name in `primary-dark`, and a **Manage worlds** button. Context, not a call to action, so no shadow.
- **World list** (Manage worlds modal): rows split by `surface-border` rules inside one bordered box; the active world's
  row is on `primary-light`. Under each name an italic `surface-dark` line says "In use", "Read-only" and how many
  problems. Row buttons are mini; "Use this world" is primary and Delete is danger.
- **Input group**: the label is a tab inside the field on the left (`surface` fill, `surface-dark` border). Typed text is
  olive; placeholders are italic at 50%. Focus ring 2px `primary-dark`, offset 2px.
- **Card**: `background` fill, `surface-border` border. **Reference card** holds a step's instructions. It adds a notched ribbon
  label (h5 style) before the text by itself, so every reference card starts the same way; the label reads **Guide**. No book icon and no page numbers. **Toggle card**: decided Ledger style
  (variation 8 in `design/variations/toggle-card.html`, task #93): options share one ruled grid, a chosen cell fills
  `primary-light`, and at the pick limit the rest fade.
  **Badge** is a 10% olive tint at 14px.
- **Step row**: steps run left to right like chapter tabs, scrolling sideways on small screens; the active one turns
  olive with a 4px underline. ◈ marks a core-talent step, ⬦ a talent step; the path step reads "Path of the Wizard".
  **Footer**: home, settings and a primary button naming the next step.
- **Path cards**: a grid (min 280px columns, equal heights): name (h3), "also known as" in italic 14px, a one-line
  pitch, then "Core talent: ◈ …". Unpicked cards are borderless; the picked one gets a `primary-light` fill, olive
  border and olive text. _Decided: Book plate style (variation 4 in `design/variations/path-card.html`), task #92._
- **Personality and look**: one card per question. Trait and desire options sit in an inset grid; a click cycles
  ○ unpicked → ● picked → ⊘ "not this one". Features are three numbered input groups (#1–#3) above three crucible
  cards.
- **Crucible card**: uppercase small-heading header on an `overlay` strip; the rolled value in `primary-dark`, centered;
  Roll, pick-from-table and copy buttons. _Rework coming (to be specified)._
- **Table card**: centered `surface-dark` title over a dashed rule; zebra rows on `overlay`.
- **Talents**: chosen talents sit on top as `primary-light` cards with a shadow (info icon, name with ◈ or ⬦, Remove
  button, the path as an italic source line). Below, a search field and a zebra list: name, italic source line, and an
  Add button that turns into a disabled "Added" once chosen. **New, not in legacy:** a talent whose prerequisites aren't
  met shows its name and source at 40%, the same "+ Add" button disabled, and a lock icon button to its left. The lock
  opens the reason: a popover on desktop, a modal on mobile. A "Show unavailable talents" checkbox beside the search
  hides or shows those rows. A talent with no prerequisites is always available. The message is generated from the
  rule ("Needs Spellcraft", "Not for the Wizard path"); a rule may carry its own `message` to replace it.

## Icons and symbols

Unicode diamonds are game symbols from the rulebook; Font Awesome 5 icons are app controls. The two never swap roles.

- ⬥ bullet in rule text lists stays a text character.
- Talent and core-talent markers are SVG icons: an outline diamond for a talent, a diamond with a filled inset for a
  core talent. They replace the old ⬦ and ◈ characters.
- Font Awesome 5.15 solid, 12px by default.

## Decisions

- Body text stays pure black (`#000`); the undefined `--on-surface` is replaced by `--text`.
- Options (traits, desires, crucible entries) are lowercase; names of things (paths, talents, steps) are Title Case.
- The ⬥ bullet stays a text character; talent (⬦) and core talent (◈) markers become SVG diamonds (outline; filled inset for core).
- Reference cards drop the book icon and page numbers, and get an automatic "Guide" ribbon label.
- The step row gets a tab for each step and for each talent page, like legacy.
- Talents have prerequisites in their JSON; none means always available. Unmet ones stay listed, dimmed, with a lock
  that explains why. Messages are generated from each rule, with an optional `message` override.
- The crucible rework is not decided yet (note in IDEAS.md).
- Round 5 (from IDEAS-2): bronze `secondary` family (`secondary-light` #e6ddd0), espresso `ink` for the logo; Grenze
  Gotisch and Piazzolla self-hosted via `@fontsource` (approved). The h2's 1.55rem (16px root) becomes 2.5rem here
  (10px root).

## Popover

Decided: Ink style (variation 4 in `design/variations/popover.html`), task #91. A dark ink panel with background-colored text, sections split by faint light rules, a notch pointing at its anchor, shadow-lg. On mobile the same content opens as a full-screen modal.
