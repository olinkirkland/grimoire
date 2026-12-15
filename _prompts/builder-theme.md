I want to add **World Theme Customization** to our **World Builder**, allowing creators to customize the visual atmosphere (surface palette, accent colors, display typography, and corner radius) for each World and preview it live on the WYSIWYG canvas.

**1. World Theme Schema (`WorldConfig.theme`):**
Add an optional `theme` object to `WorldConfig` (backed by CSS custom properties so the entire app re-skins cleanly without duplicating component styles):
* **Theme Presets (Quick-Start Swatches):** Include built-in one-click theme presets that populate the tokens below:
  * **Standard Grimwild:** Warm Cream Vellum (`#FAF7F2`), Moss Olive (`#5C6B3C`), Burnished Spark (`#B58938`), Classic Serif, `4px` micro-radius.
  * **Classic High Fantasy:** Rich Vellum (`#FAF7F2`), Royal Cobalt (`#2B4C7E`), Burnished Gold (`#C59B27`), Regal Serif, `4px` radius.
  * **Grimdark Renaissance:** Ash-Stained Parchment (`#E2DDD5`), Blood Crimson (`#8A2424`), Tarnished Iron (`#4A4A48`), Engraved Serif, `2px` sharp radius.
  * **Blighted Realm:** Pale Slate-Stone (`#E6E9EC`), Deep Violet-Indigo (`#4B365F`), Blighted Ochre (`#B58938`), Etched Serif, `3px` radius.
  * **Woodland Hearth:** Warm Meadow Cream (`#FBF6EC`), Forest Moss (`#4A6741`), Acorn Terracotta (`#A85A3A`), Organic Serif, `6px` softer radius.
* **Granular Token Overrides:** Allow overriding individual CSS variables (`--bg-canvas`, `--surface-card`, `--surface-inset`, `--accent-primary`, `--accent-secondary`, `--border-color`, `--font-display`, and `--radius-card` / `--radius-control`).

**2. World Builder Top Header Updates:**
Update the World Builder top header bar so the right-hand utility controls sit cleanly together:
* Add a **`Theme`** button (palette/swatch icon + `"Theme"` label) directly alongside the **`Settings`** button and an **icon-only `Exit` button** (`✕` or door-exit icon with accessible `aria-label="Exit World Builder"` and tooltip).
* Keep **`Export JSON`** and **`Save World`** clearly separated or grouped as primary save actions next to those utility icons.

**3. Theme Editor in the Right Properties Drawer:**
* Clicking the **`Theme`** button in the top header opens the **Theme Properties** view in the Right Properties Drawer (and automatically switches the canvas into live preview so changes reflect immediately).
* Inside the drawer, provide:
  * A visual grid of **Theme Preset Cards** (showing the 4-color swatch bar + font preview).
  * Collapsible **Custom Colors & Typography** controls (Surface tint, Primary Accent, Secondary Accent, Display Font selector, and Corner Style: `Sharp 2px` / `Bookish 4px` / `Soft 6px`).
  * A **`Reset to Default`** link to revert theme overrides.

**4. Player-Facing Theme Application:**
* When a user selects a World on the Home Page, opens a character belonging to that World, or enters character creation, automatically apply that World's CSS theme variables to the active view wrapper.

**What I need from you first:**
Inspect our current CSS/Tailwind theme variables, `WorldConfig` model, and `WorldBuilder` header/drawer components, then implement the **Theme Preset & Custom Token system**, the **Header buttons (`Theme`, `Settings`, icon-only `Exit`)**, and the **Right Drawer Theme Editor**.
