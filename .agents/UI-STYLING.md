# UI & Styling Rules

Many of these rules are enforced automatically by `client/src/test/*-scan.test.ts` during `npm run verify`.

- **Reuse UI Components:** Always use existing `client/src/components/ui/` components (or port from `legacy/client/src/components/ui/`). Never hand-roll buttons, toggles, bars, or form controls without user approval.
- **No Autofill:** Every text input must use `ui/TextInput` or `v-bind="NO_AUTOFILL"` from `utils/ui/no-autofill.ts`.
- **Tooltips:** Never use native `title` attributes (except on `<img>`). Use `v-tooltip="text"` (`directives/tooltip.ts`) alongside an `aria-label`.
- **Text Styles:** Never set `font-size` or `opacity` in component `<style>`. Inherit from `body` or use `<small>` (12px), `.secondary` (14px), `.muted`, `.disabled`, `.small-heading`, `ui/EmptyMessage`, or `.h2` / `.size-h2` / heading tags. (`components/sheet/` is exempt).
- **Boxes & Focus States:**
    - Never write `outline` in component `<style>` unless inset, drawn on a parent via `@include focus-ring` (`assets/scss/_focus-ring.scss`), or hidden on a script-focused element.
    - Bordered boxes (`--surface-border`, `--radius`, `--background`) use `class="panel"`; override only differences in scoped styles.
    - Interactive items use `hover-edge` (`--primary` border on hover) or `hover-fill` (`--overlay` fill on hover); omit both on selected/current items.
- **Disabled States:** Never use `cursor: not-allowed`. Disabled controls keep the default cursor and show no hover/active styles.
- **Tailwind v4 (Layout Only):** Configured in `client/src/assets/tailwind.css` (`reset.scss` is the only reset). Scale: 1 step = `0.25rem` (`2.5px` at `10px` root font-size). Avoid utility-colliding class names (`.flex`, `.table`, `.block`, `.hidden`).
    - **Allowed:** `padding`, `margin`, `gap`, `flex`, simple grids (`grid`, `grid-cols-N`), sizing, position/inset/z-index, overflow, and `max-md:` (`768px`) breakpoints. Do not set `padding`, `margin`, or `gap` in component `<style>` (except `components/sheet/` or unreachable/dynamic elements).
    - **Forbidden:** `font-*`, `text-*`, `leading-*`, `tracking-*`, `bg-*`, shadows, arbitrary `[...]` values, or custom grid templates (put these in SCSS).
