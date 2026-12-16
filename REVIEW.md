# Manual Review

Things for the user to check by hand: guesses workers made, open questions, and possible future fixes. The Repo Hub adds to this file after each review. When an item is settled, delete it (or move it to `IDEAS.md`/`TASKS.md` if it becomes work).

## Guesses to check against the CE

### Summoner (#44)

- [ ] Vassal has 4 aspect slots: 2 at start, plus one each at Level 3 and Level 6. Empty slots are left off the sheet.
- [ ] Monster Menagerie's "3 different creatures" counts the core vassal, so the step asks for 2 more creatures (form + free-text aspects).
- [ ] The crucible is three tables of 12 in the rules' column order. A random form reads like "gangly frog-like creature that leaps"; the movement table shows "-ing" forms.
- [ ] Mark, Harm and Use trackers are square boxes with the label beside them (as on the Swashbuckler).
- [ ] The sheet uses the sheet's Growth wording ("it gains +1 aspect"); the step uses the rules' wording ("you gain").
- [ ] The step shows the rules' italic tips for Fierce Protector and Shared Soul and the "Fallout" box as its own card; the sheet leaves them out.
- [ ] Binding Word's _contracts_ wise is not added to the character's wises; it only appears in the talent text.
- [ ] Portal Network got its own step to choose how you travel (shadows, trees, doorways, dreams, or custom).

### Earlier paths

- [ ] Tracker box counts the #38 (Fighter, Monk, Paladin, Ranger) and #41 (Psion) workers had to guess.
- [ ] Psion instability counts.
- [ ] Fighter (#38) weapon-origin table has only 18 entries but is called a d66.
- [ ] Ranger: Quarry takes 2 traps, but the CE says 3.
- [ ] Witch: the sheet heading says "Hidden Magic" where the CE sheet says "Words of Power".

### Community Edition core content (see `analysis/ce-core-content.md`)

- [ ] Crafter wise: the CE prints "trade contracts"; the app has "trade contacts". A CE typo, or a real change?
- [ ] Arcs: the CE lists 6 extra arcs (spread the word … take charge) in a 4th column whose heading didn't extract. Check its heading on p.27.

## Not yet checked in the app

- [ ] Summoner: the Monster Menagerie and Portal Network steps were never opened in the browser (they pass type check, build and tests).
- [ ] Reported bug, not confirmed: steps start blank until you scroll back to the top.

## Possible future fixes

- [ ] Stale `familiar`/`herbalism` entries in saves that are already v3 are kept. Only local data is affected (gh-pages was last deployed Nov 2025, before schema v3).
- [ ] `npx prettier --check src test` flags `client/test/fixtures/bard.json` and `fresh.json` (the required `src` check passes).
- [ ] 30+ leftover worktrees under `.claude/worktrees/` could be cleaned up.
