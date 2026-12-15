I want to add a **Contextual "Worlds" system** to this Grimwild TTRPG app. Right now, character creation is completely open-ended, which can cause choice paralysis and makes it hard to enforce a specific campaign tone or setting.

**Core Concept:**
A "World" acts as a setting configuration layer that sits on top of standard Grimwild rules. When a user selects a World for a character or campaign, it constrains and reflavors the character creation flow—similar to how *Dragon Age: Origins* pairs specific races/heritages with curated backgrounds—while keeping the underlying Moxie/Grimwild mechanics intact.

**Key Requirements:**
1. **Paired Origin Matrices (Heritage + Detail):** Instead of free-text inputs for Heritage and Background/Detail, a World can define a curated list of Heritages (e.g., *Field Mouse*, *Dwarf*) and Details/Callings (e.g., *Abbey Novice*, *Casteless*), where each Heritage maps to a specific subset of valid Details. (Include a toggle per World for whether free-text fallback is still allowed).
2. **Path Restrictions & Reflavoring:** A World should be able to enable/disable specific Grimwild Paths (e.g., banning Wizards in a low-magic setting) and override their display names and flavor descriptions (e.g., renaming *Paladin* to *Abbey Champion* or *Fighter* to *Mercenary*).
3. **Terminology & Tone Overrides:** Allow a World to override core UI labels (e.g., changing "Heritage" to "Species" or "Desire" to "Oath"), display a setting/magic-rules primer banner during character creation, and optionally provide curated starting gear/aesthetic tags.
4. **Extensibility & User Creation:** Design this around a clean, reusable configuration model (not hardcoded `if/else` checks per setting) so I can easily ship built-in presets (like High Fantasy, Low-Fantasy Hearth/Stonetop, Grimdark Renaissance, and Woodland Critters/Mausritter) **and** allow users to clone, edit, create, and import/export their own custom Worlds.
5. **Data Safety:** Ensure that if a World configuration is later edited or deleted, existing characters created under that World retain a snapshot of their chosen names/flavor and do not break.

**What I need from you first:**
Inspect our existing character data models, state management, and character creation components, then propose:
* How the World configuration model should integrate with our current codebase.
* Where the "World Selector" and "World Builder/Editor" should live in the UI.
* A phased implementation plan starting with the core data layer and one baseline preset.
