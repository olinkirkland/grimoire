I want to build **V1 of the Desktop "World Builder" UI** using a **3-pane Squarespace-inspired WYSIWYG layout** centered around our **existing character creation patterns** (Steps 1–3: **Heritage**, **Background**, and **Personality & Look**).

**Core Architecture (V1 Scope):**
Rather than inventing brand-new player-facing layout components yet, V1 treats a `WorldConfig` as a **data override layer** driving our existing components (crucible word tables, clickable preset lists, Markov name generator tables, and trait/desire grids) with live preview.

**1. 3-Pane Workspace Layout (`>= 1024px` Desktop View):**
* **Top Header Bar:**
  * Displays `Worlds / [World Name]` on the left.
  * Center segmented toggle: **`Edit Mode`** vs. **`Test Mode`**.
  * Right action buttons: **`Export JSON`**, **`Save World`**, and **`Exit Builder`**.
* **Left Step Rail (Docked Sidebar, ~260px):**
  * Lists the character creation steps (**1. Heritage**, **2. Background**, **3. Personality & Look**, plus placeholders for future steps) and a **`World Settings`** item at the bottom (for World Name, Description, and `strictSelection` toggle).
  * Clicking a step switches the center WYSIWYG canvas to that step and updates contextual step controls in the left rail (e.g., showing/hiding Heritage crucibles, toggling free-text locks).
* **Center Live WYSIWYG Canvas (Undimmed & Scrollable):**
  * Renders the actual Heritage, Background, and Personality & Look components driven by the draft `WorldConfig` in real time.
  * **In `Edit Mode`:** Editable sections/cards (such as Crucible pools, the Background preset table, Markov Name Generator config, and Traits/Desires grids) show a **subtle persistent dashed outline and an `Edit` badge**. Clicking an editable block selects it (highlighting its border) and opens its group of fields in the Right Properties Drawer—without dimming or locking scroll on the canvas so changes can be previewed live.
  * **In `Test Mode`:** Hides edit outlines and unlocks inputs/crucibles so the creator can click through their World like a player (rolling crucibles, picking a Heritage, and verifying filtered Backgrounds).
* **Right Properties Drawer (~340px, Contextual):**
  * Opens when an editable section on the canvas (or `World Settings` in the left rail) is clicked.
  * Renders clean form controls for that selected group:
    * **Heritage Settings & Crucibles:** Edit step label override (e.g., `"Origin"`), toggle `strictSelection`, or edit the 36-word arrays for `Folk`, `Mood`, `Land`, and `Wises` (supporting bulk comma/newline paste).
    * **Background Table Editor:** Add, reorder, edit, or delete Background rows (`Name`, `3 Default Wises`, and optional `allowedHeritageKeywords` to filter rows based on Step 1).
    * **Personality & Look Editor:** Toggle which Markov name tables are visible/default-checked, edit the 12-word `Traits` and `Desires` lists, or edit the 6 Look Crucible word arrays and slot labels.
  * Includes a **`Done` / `Close`** footer button (plus live state updates to the canvas as fields are edited).

**What I need from you first:**
Inspect our `WorldConfig` state/store and our existing **Heritage**, **Background**, and **Personality & Look** components, then propose:
1. How to make the existing step components accept an optional `builderProps` / `isEditMode` wrapper so we reuse 100% of our player-facing UI without duplicating layout code.
2. The folder/component structure for the `WorldBuilder` workspace (`TopBar`, `StepRail`, `LiveCanvas`, `PropertiesDrawer`).
3. A phased implementation starting with the 3-pane shell and Step 1 & Step 2 editing.
