# Tasks

<!-- Next available ID: #26 -->

Sizes: S = 1 pt, M = 3 pts, L = 5 pts. Priority: P1 > P2 > P3. See `.agents/ORCHESTRATION.md`.

## P2 — Quality & architecture

- [x] #22 **Tailwind setup, layout utilities only** (S) — `client/package.json` + lockfile (`tailwindcss`, `@tailwindcss/vite`; dependency approved by the user), `client/vite.config.ts`, a new Tailwind CSS entry imported once, `AGENTS.md` Conventions.
  - Tailwind v4 via `@tailwindcss/vite`. No Preflight (keep `reset.scss`). In `@theme`, clear the color, font-family, text-size, font-weight, letter-spacing and line-height namespaces so those utilities don't exist; set the `md` breakpoint to 768px. Spacing stays the default 0.25rem.
  - AGENTS.md gets the Tailwind rules below.
  - Done: `flex gap-4 max-md:flex-col` works; `text-red-500` and `font-bold` generate nothing; every screen is unchanged (before/after screenshots).
  - Tailwind rules (user decisions): use utilities for padding, margin (incl. negatives and auto), gap, flex (display, direction, wrap, grow/shrink/basis, items/justify/self), simple grids (display:grid, equal-column grid-cols-N; custom templates stay SCSS), sizing, position/inset/z-index and overflow. Never for fonts, colors or anything a semantic element (`<strong>`, `<em>`, headings) should express. **No arbitrary `[…]` classes anywhere**: a value with no scale class stays in SCSS. Default spacing scale (1 step = 0.25rem = 2.5px, since `html` is 62.5%); off-scale spacing rounds to the nearest step (0.4rem→1.5, 0.8rem→3, 1.2rem→5, 1.6rem→6.5, 0.6rem→2.5, 0.2rem→1). Mobile overrides `@media (max-width: 768px)` become `max-md:` (md = 768px). `components/sheet/` stays SCSS.
- [~] #23 **Tailwind: convert ui/, modals/, tooltips/** (M) _(in progress: `feat/tw-ui-modals`)_ — `client/src/components/ui/**`, `modals/**`, `tooltips/**`. _After #22._
  - Move the covered declarations from scoped SCSS to utility classes per the #22 rules; fonts, colors, borders, shadows, effects and off-rule values stay in SCSS. Drop `<style>` blocks left empty.
  - Done: before/after screenshots of the main pages and every step at desktop and mobile widths, with any differences listed (only the sub-pixel rounding shifts are expected); build, tests and Prettier pass.
- [~] #24 **Tailwind: convert steps/regular/ and steps/core-talents/** (M) _(in progress: `feat/tw-steps-core`)_ — `client/src/components/steps/regular/**`, `steps/core-talents/**`. _After #22._
  - Same rules and Done as #23.
- [ ] #25 **Tailwind: convert steps/talents/, pages/ and root components** (M) — `client/src/components/steps/talents/**`, `pages/**`, `client/src/components/*.vue`, `client/src/App.vue`. _After #22._
  - Same rules and Done as #23.
