I want to redesign the **Grimoire Home Page** using a **Segmented Tab Card** layout that supports switching between **Characters** and **Worlds**, selecting an active World before creating a character, and launching the **World Builder**.

**Design & Layout Requirements:**

1. **Card Header & Separated Settings Trigger:**
   * Keep the centered parchment card aesthetic with the **Grimoire** logo and *"A Character Keeper for Grimwild"* subtitle.
   * Move the **Settings gear icon button** out of the primary CTA row and place it cleanly in the **top-right corner** of the main card.

2. **Segmented Tab Switcher (`Characters` vs. `Worlds`):**
   * Add a two-tab segmented control directly below the subtitle: **`Characters (N)`** and **`Worlds (N)`** (dynamically showing counts).
   * **`Characters` Tab View:**
     * **World Selector Row:** A `Selected World:` dropdown directly above the primary action button, defaulting to `"Standard Grimwild"` (or the last selected World).
     * **Primary CTA Button:** Full-width olive/primary button labeled **`+ New Character`** (renamed from *"New Adventurer"*). Clicking this starts character creation initialized with the currently selected World.
     * **Character List / Empty State:**
       * When characters exist: Render the saved character rows (`Name`, `Path`, and a subtle pill/tag showing which `World` they belong to).
       * When 0 characters exist: Render a clean dashed-border empty state card with a subtle quill/parchment icon, **"No Characters Yet"**, and helper text (*"Choose a world above and create your first character to begin."*).
   * **`Worlds` Tab View:**
     * Display the list of available Worlds (built-in presets + user-created/imported Worlds) with a brief 1-line description, an **"Edit in Builder"** action for custom/cloned Worlds, a **"Clone"** action for built-in presets, and an **"Import World JSON"** button.

3. **World Builder Footer Action:**
   * Add a subtle full-width footer bar at the bottom of the main card with a **`Launch World Builder →`** link/button (on mobile viewports `< 1024px`, either hide this or show a subtle *"Desktop only"* note).

**What I need from you first:**
Inspect our current Home Page component, character storage/listing logic, and routing, then implement this redesigned **Segmented Tab Card** Home Page wired up to a clean `worlds` state/store (starting with `"Standard Grimwild"` as the default built-in World).
