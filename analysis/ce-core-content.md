# Community Edition: core content vs. the app

Analysis of 2026-12-16, `main` after #44. Source: `references/Grimwild Community Edition (Pages).pdf` (book pages; PDF page = book page − 1) and `references/paths/wizard/wizard_sheet.pdf` (shared sheet parts). Covers everything **outside** path talents, which #36–#44 already brought to the CE.

## Already done

- All 17 paths match the CE: the 14 classic paths (#37–#39), the Artificer and Psion reworks (#40, #41), and the new Witch, Swashbuckler and Summoner (#42–#44). Core-talent Growth lines and page numbers are in.
- Schema v3 maps renamed talents and drops removed ones.
- These match the CE already: the traits and desires lists (12 each), the bond intensity and nature tables, the stats rule (1 each, +4, max 3), and the arc wording.

## Not done

### 1. Character-creation data (book pp.45–52)

| Area                      | CE                                                                                                                                                                                                        | App today                                             | Size         |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------ |
| Common backgrounds (p.49) | 18 backgrounds; **Investigator** is new (seedy areas, connecting the dots, body language; AKA Guard, Gumshoe)                                                                                             | 17                                                    | small        |
|                           | Healer AKA **Herbalist, Physicker**                                                                                                                                                                       | Chirurgeon, Herbalist                                 | small        |
|                           | Warrior wise **improvised weapons**                                                                                                                                                                       | military contacts                                     | small        |
|                           | Crafter wise **trade contracts**                                                                                                                                                                          | trade contacts (CE may be a typo, see REVIEW.md)      | small        |
| Heritage crucible (p.50)  | Folk has **Giants**                                                                                                                                                                                       | Goliaths (the other 107 words match)                  | small        |
| Expanded Wises (p.50)     | **New** 36-word crucible in 6 groups (Civil, Social, Historical, Natural, Mystical, Practical), e.g. laws of the land, gambling, cartography, arcane theory, cooking                                      | The heritage "wises" crucible reuses background wises | small–medium |
| Look crucibles (p.52)     | **5 tables:** Clothing, Voice, Eyes, **Personality** (new: aloof, ambitious, blunt…), **Body** (mixes the old Age and Body words plus new ones: old-timer, young, grizzled, spry…). No Hair, no Age table | 6 tables: Age, Clothing, Voice, Body, Eyes, Hair      | medium ⚠    |
|                           | Eyes: "smoldering"                                                                                                                                                                                        | "smouldering"                                         | trivial      |
| Arcs (p.27)               | 24 arcs; **6 new:** spread the word, ignore the problem, make something new, expand power, burn at both ends, take charge (a 4th column; its heading didn't extract cleanly, see REVIEW.md)               | 18 arcs in 3 groups                                   | small        |
| Features (p.52)           | "Choosing 2–3 distinctive features" (p.47 still says three)                                                                                                                                               | three                                                 | wording      |

⚠ The look-crucible change touches the saved format (`Adventurer.featuresCrucibles` has `age` and `hair` keys) and needs a migration. That is a saved-format change and needs your approval.

### 2. Background talents (book pp.89–90): missing entirely

- CE step 5: the second talent can be "another talent from your path's list, **a background talent**, or a path talent from another path". The app's Talents step offers only the path list or another path's talents.
- **11 background talents** (p.90): Aquatic, Teamwork, Simple Deduction, Salt of the Earth, Regeneration, Flight, Cultural Weapon, Pint-Sized, Clout (3d Favor pool), Thieves' Cant, Crowd Favorite.
    - No talent ids clash. `translations.json` still has a stale `Step.Thieves-cant` block, with no talent or step using it. Reuse it or delete it.
- A **"suggested talents for common heritages"** table (p.89, 20 heritages → a talent, e.g. Dwarf → Dauntless, Giant → Mighty). It could show as a hint on the Talents step.

### 3. Shared sheet parts (CE sheet, all paths)

| CE sheet                                                                                                                                                                                 | App sheet                                                           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Harm ladder: **Bloodied** (+1t Brawn & Agility) → **Desperate** (+1t all rolls) ← **Rattled** (+1t Wits & Presence); dropped is only reached past Desperate                              | Bloodied / Rattled / **Dropped**                                    |
| MARK: +1t to stat, then clear · HARM: **+1t connected stats**                                                                                                                            | Mark: +1t to stat, then clears · Harm: +1t to all rolls             |
| CRITICAL: greater effect—secondary effect—setup—**spark**                                                                                                                                | greater effect (drop 1)—secondary effect—setup                      |
| **Conditions** box (+1t related) with example words: daunted, winded, strained, battered, unsteady, confused                                                                             | "Conditions & Notes" box                                            |
| **Spark (+1d)** box with a TAKE SPARK list: roll a disaster (grim cut by thorn), introduce a tangle, resolve or move on from story arc, quarrel with an ally, ally changes bond with you | Spark bubbles; spark rules are spread over the Bonds and Arcs boxes |
| **Thread** box (2 bubbles) + SPEND THREAD: establish character, setting, or scene details within your vantage. Doubtful details may require a story roll.                                | "**Story**" bubbles                                                 |
| "Backgrounds & Wises" box; "Grimwild Community Edition" logo                                                                                                                             | footer "Grimwild v1.4 sheet layout"                                 |

Terminology: the CE still says **story roll**, **story details** and **story arc**. Only the _resource_ is renamed story → **thread**. So #45's "story → thread" means the tracker and any "spend story" text, not every "story".

### 4. Session-zero material (book pp.45, 51): not in the app (optional)

- **Adventuring Party** concepts: choose 2 you are and 1 you aren't, out of 12 (Conquerors, Heroes, Mystics, …).
- **Group-building questions**: 20 questions in 4 groups.
- The **Montage** step (step 10).

These are table activities, not character data. They could become a party or session-zero page later (and fit Worlds as well).

### 5. Adventurer pseudo-path

- The CE has an **Adventurer** sheet: no core talent, 2 extra path talents, and more with growth. The app has no Adventurer path. Its PDFs are in `references/paths/adventurer/`.

## Effect on Worlds (#46)

#46 builds the Default world from today's data. Doing 1 (the character-creation data, especially the 5 look tables and the Expanded Wises crucible) **before** #46 means `WorldConfig` is shaped around the CE tables from the start, rather than being reshaped later.

## Suggested tasks (not yet in TASKS.md)

1. **CE character-creation data** (S): backgrounds (+Investigator and the AKA/wise fixes), Giants, 6 arcs, the Expanded Wises crucible, the features "2–3" wording.
2. **CE look crucibles** (M, saved-format change): 5 tables with Personality and the merged Body; migrate `featuresCrucibles` (drop `hair`, fold `age` into `body`).
3. **Background talents** (M): 11 talents, a "background talent" option on the Talents step, heritage suggestions.
4. **Shared sheet to CE** (M): harm ladder with Desperate, mark/harm/critical text, the Conditions, Spark and Thread boxes, the CE logo/footer. Overlaps #45; fold #45's sheet part in here.
5. _Optional:_ Adventurer pseudo-path (M); session-zero page (M, maybe after Worlds).
