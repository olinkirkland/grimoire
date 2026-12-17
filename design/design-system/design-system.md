# Grimoire design system

Taken from the legacy app (`legacy/client/src/assets/scss/` and its `components/`). The HTML file next to this one
(`design-system.html`) is the reference: open it in a browser. This file says the same thing in words and is updated
after the HTML. Status: **draft, round 1**.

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

| Token             | Value                 | Use                                                                                       |
| ----------------- | --------------------- | ----------------------------------------------------------------------------------------- |
| `surface`         | `#ded9cf`             | The page behind everything, under the floral pattern.                                     |
| `background`      | `#edeae3`             | Cards, inputs, buttons, the step row. Text on dark fills.                                 |
| `surface-border`  | `#c4bfb2`             | Card borders, dividers, the button's under-shadow.                                        |
| `surface-alt`     | `#a5998d`             | Section titles, table and crucible headers, unpicked hints, input borders, ribbon badges. |
| `overlay`         | `rgba(0,0,0,0.05)`    | Inset areas inside a card: pick lists, table zebra rows.                                  |
| `primary-light`   | `#dde0d2`             | Fill of a selected card (path, toggle).                                                   |
| `primary`         | `#717854`             | Primary button, active step, selected text, typed input values.                           |
| `primary-alt`     | `#5c614b`             | Primary button edge and shadow, focus ring, link hover.                                   |
| `danger` / `-alt` | `#7a2727` / `#4b1313` | Only buttons that delete or discard.                                                      |
| `text`            | `#000000`             | Body text.                                                                                |

Theme colors (`forest`, `blood`, `gold`, `mud`, `bone`, `tapestry`) are defined in legacy but barely used.

**Background:** `surface` with the floral pattern (`legacy/client/src/assets/images/floral.png`) tiled at 200px and 5%
opacity.

## Typography

One family (Arvo) keeps the page calm; size, weight, case and color do the ranking. The script face (Oleo Script Swash
Caps) is the brand and appears once per screen at most. The root size is 10px (`html { font-size: 62.5% }`), so
`1.6rem` = 16px.

| Role               | Style                                                        |
| ------------------ | ------------------------------------------------------------ |
| Logo               | Oleo Script Swash Caps 64px, 2px `surface-alt` text shadow   |
| Section title (h3) | Arvo bold 24px, UPPERCASE, `surface-alt`                     |
| Body (p)           | Arvo 16px, line-height 1.4                                   |
| Secondary          | Arvo 14px: labels, "also known as", core talent line, badges |
| Small heading      | Arvo bold 12px, UPPERCASE, 1px tracking, `surface-alt`       |
| Caption (h4)       | Arvo 12px, 50% opacity, centered                             |
| Ribbon badge (h5)  | Arvo 10px, UPPERCASE, 1px tracking, notched ribbon fill      |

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
- **Input group**: the label is a tab inside the field on the left (`surface` fill, `surface-alt` border). Typed text is
  olive; placeholders are italic at 50%. Focus ring 2px `primary-alt`, offset 2px.
- **Card**: `background` fill, `surface-border` border. **Reference card** holds a step's instructions with a faint
  book icon for the rulebook page. **Toggle card** has a shadow when off and a flat `primary-light` fill when on.
  **Badge** is a 10% olive tint at 14px.
- **Step row**: steps run left to right like chapter tabs, scrolling sideways on small screens; the active one turns
  olive with a 4px underline. ◈ marks a core-talent step, ⬦ a talent step; the path step reads "Path of the Wizard".
  **Footer**: home, settings and a primary button naming the next step.
- **Path cards**: a grid (min 280px columns, equal heights): name (h3), "also known as" in italic 14px, a one-line
  pitch, then "Core talent: ◈ …". Unpicked cards are borderless; the picked one gets a `primary-light` fill, olive
  border and olive text.
- **Personality and look**: one card per question. Trait and desire options sit in an inset grid; a click cycles
  ○ unpicked → ● picked → ⊘ "not this one". Features are three numbered input groups (#1–#3) above three crucible
  cards.
- **Crucible card**: uppercase small-heading header on an `overlay` strip; the rolled value in `primary-alt`, centered;
  Roll, pick-from-table and copy buttons.
- **Table card**: centered `surface-alt` title over a dashed rule; zebra rows on `overlay`.

## Icons and symbols

Unicode diamonds are game symbols from the rulebook; Font Awesome 5 icons are app controls. The two never swap roles.

- ◈ core talent · ⬦ talent · ⬥ bullet in rule text lists.
- Font Awesome 5.15 solid, 12px by default.

## Open questions (round 1)

- Body text: pure black, or a dark warm brown? (Legacy uses an undefined `--on-surface`, so it falls back to black.)
- Option casing: lowercase or Title Case for trait and desire options?
- Diamonds: keep them as text (font fallback varies by device) or draw them as SVGs?
