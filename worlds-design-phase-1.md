I want to implement **Phase 1 of a Contextual "Worlds" system** in our Grimwild character creator, specifically targeting the first three steps of character creation: **1. Heritage**, **2. Background**, and **3. Personality & Look**.

**Core Concept:**
When a user selects a "World" preset (or custom World config), the app should dynamically drive the existing UI components—crucible word tables, clickable preset lists, Markov name generator tables, and trait/desire grids—using that World's configuration rather than only static default Grimwild lists.

**Step-by-Step UI & Data Requirements:**

1. **World Configuration Schema (Steps 1–3):**
   Create a clean TypeScript interface / JSON schema for `WorldConfig` (with a `"default"` standard Grimwild config as the baseline) covering:
   * **Metadata & Mode:** `id`, `name`, `description`, and `strictSelection` boolean (whether free-text overrides are locked or allowed).
   * **Step 1 — Heritage:**
     * Optional label override (e.g., `"Heritage"` vs `"Origin"` or `"Species"`).
     * `presets`: An optional array of curated Heritages (`{ id, name, defaultWises: [string, string, string] }`).
     * `crucibles`: Custom word arrays for `folk`, `mood`, `land`, and `wises` (plus a toggle to show/hide the Folk/Mood/Land crucibles when using strict presets).
   * **Step 2 — Background:**
     * `presets`: An array of Backgrounds (`{ id, name, allowedHeritageIds?: string[], wises: [string, string, string] }`).
     * Support filtering: If `allowedHeritageIds` is defined on a Background, only display it when the player has selected a matching Heritage in Step 1 (creating a *Dragon Age: Origins*-style paired origin flow).
   * **Step 3 — Personality & Look:**
     * `nameGenerator`: Array of enabled/visible Markov name table IDs, default pre-checked table IDs, and support for injecting custom World-specific Markov name tables.
     * `traits` & `desires`: Optional overrides for the 12-item (4×3) radio grids so Worlds can shift the genre tone.
     * `lookCrucibles`: Custom word arrays for the 6 Distinctive Features crucibles (`Age`, `Clothing`, `Voice`, `Body`, `Eyes`, `Hair Style`), plus optional label overrides for any crucible slot (e.g., renaming `Hair Style` to `Mark` or `Mutation`).

2. **Component Updates:**
   * **Heritage Step:** If the active World provides `heritage.presets`, render a clickable table below the Heritage input (matching the existing Background table UI) that auto-fills the Heritage name and its 3 default Wises on click. If `strictSelection` is true, make the Heritage text input read-only (while still allowing Wises edits unless locked).
   * **Background Step:** Source the clickable Background list from `activeWorld.backgrounds`, filtered by the character's currently selected Heritage ID.
   * **Personality & Look Step:** Source the Markov checkboxes, Traits/Desires radio options, and the 6 Look Crucible word pools from `activeWorld.personality`.
   * **Data Safety:** Save a snapshot of the selected values onto the character object so editing or deleting a World later never breaks existing characters.

**What I need from you first:**
Inspect the existing components and data structures for **Heritage**, **Background**, and **Personality & Look**, then propose:
1. Where the `WorldConfig` types and default Grimwild world data should live.
2. How the active World state should be provided to these three step components (including a clean placeholder World selector).
3. Any subtle UI adjustments needed so both standard Grimwild and strict World presets feel native to our existing layout.
