I am expanding **Grimoire**, my web app character keeper for the **Grimwild TTRPG** (CC-BY Moxie engine), to support contextual, user-designed **"Worlds"** alongside a desktop **World Builder** and custom **Modular Talent Building Blocks**.

### Project & Design Context We've Established:
1. **Core Goal ("Worlds" System):**
   * Constrain and re-theme Grimwild's open-ended character creation to match specific campaign settings (e.g., High Fantasy, Blighted Realm/Dark Fantasy, Grimdark Renaissance, Woodland Hearth) while avoiding copyrighted/trademarked franchise IP.
   * **Step 1 (Heritage):** Supports either Sandbox Crucible word-chips (`Folk`, `Mood`, `Land`) or Curated Preset Heritage Tiles (with optional subrace pills, short 1-sentence lore descriptions, and 3 auto-populated Wises).
   * **Step 2 (Background):** Focused strictly on **professions & social roles**, optionally filtered by the character's selected Heritage/Subrace (inspired by *Dragon Age: Origins*).
   * **Step 3 (Personality & Look):** World overrides for active/custom Markov Name Generator tables, the 12-item tri-state (`+` / `−`) Traits & Desires grids, and the 6 Look Crucibles (`Age`, `Clothing`, `Voice`, `Body`, `Eyes`, `Hair Style`) accessed via inline table triggers inside `#1 / #2 / #3` inputs (opening a responsive desktop modal / mobile bottom-sheet).
   * **Steps 4–5 (Paths & Talents):** Path allowlists/reflavoring + **Modular Talent Building Blocks** (Identity, Interactive Trackers like Checkboxes/Diminishing Pools/Counters, Rule Hook Badges, and Advancement checkboxes) so users can create new talents or clone/edit existing ones.

2. **UI & Design System Direction:**
   * **Aesthetic:** Clean, minimal light vellum/parchment (`#FAF7F2` cards on `#EAE4D7` canvas), `1px` crisp borders, `2px–4px` micro-radius corners, and Moss Olive (`#5C6B3C`) primary accents (with World-specific CSS theme presets/overrides).
   * **Home Page:** Centered horizontal card deck of compact character cards + a `+ New Character` card, World selector dropdown, Worlds manager, Settings, and a `Launch World Builder` link.
   * **Desktop World Builder:** 3-pane Squarespace-inspired WYSIWYG editor (Top Bar with `Edit Mode` / `Test Mode` + `Theme`, `Settings`, and icon-only `Exit`; Left Step Rail; undimmed Center Live Canvas; Right Properties Drawer).

3. **Finalized "High Fantasy" Preset Heritages (12 Heritages + 3 Subraces Each):**
   1. **Human** *(Cosmopolitan, Frontier, Imperial)*
   2. **Elf** *(High, Wood, Dusk/Shadow)*
   3. **Dwarf** *(Mountain, Hill, Deep)*
   4. **Halfling** *(Hearth, Stout, Riverfolk)*
   5. **Gnome** *(Tinker, Forest, Deep)*
   6. **Half-Elf** *(High-Kin, Wood-Kin, Dusk-Kin)*
   7. **Half-Orc** *(Borderland, Clan-Raised, City-Born)*
   8. **Orc** *(Ashland, Mountain, Storm-Coast)*
   9. **Goliath** *(Stone-Kin, Frost-Kin, Storm-Kin)*
   10. **Clawborn** *(Jungle-Strider, Steppe-Runner, Shadow-Prowler)*
   11. **Hellborn** *(Infernal-Blood, Ash-Blood, Shadow-Blood)*
   12. **Scaleborn** *(Flame-Scale, Frost-Scale, Storm-Scale)*

### Where We Left Off & Next Steps:
We just finalized the 12 High Fantasy Heritages, subraces, and 1-sentence descriptions. Help me pick up from here by **[choose one when pasting: generating the 3 default Wises for each Heritage & Subrace / designing the High Fantasy Step 2 Backgrounds table / designing the Modular Custom Talent Building Blocks schema and UI]**.
