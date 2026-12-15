# Test fixtures

Hand-written saved characters matching the `Adventurer` shape in `src/adventurer.ts`:

- `fresh.json` - a brand new character
- `wizard.json` - filled Wizard with spellcraft/familiar `talentsData` and unicode in the names
- `bard.json` - a non-default path with CJK in the name
- `v0-partial.json` - an old unversioned save missing many fields, with partial familiar/spellcraft `talentsData`
- `v2/<path>.json` - one schema v2 save per path holding every Grimwild v1.4 talent of that path (renamed ones included), migrated to v3 in `src/schema/v3.test.ts`
- `sheet/<path>.json` - schema v2 saves rendered by the sheet tests

Real exported saves (Export > JSON) can replace or extend these; drop them in this folder and add them to the list in `src/utils/adventurer-util.test.ts`.
